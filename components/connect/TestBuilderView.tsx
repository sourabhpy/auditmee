"use client";

import React, { useEffect, useState } from "react";
import {
  ApprovedAccessBaseline,
  CanonicalEntityType,
  ComplianceTest,
  DiscoveredEntity,
  FieldMapping,
  RuleCondition,
  RuleOperator,
  TestExecutionResult,
  TestSeverity,
} from "@/lib/types";
import { draftRuleFromPrompt, runDeterministicRule } from "@/lib/rules-engine";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  GitBranch,
  History,
  Play,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import clsx from "clsx";

interface TestBuilderViewProps {
  tests: ComplianceTest[];
  initialTestId?: string;
  entities: DiscoveredEntity[];
  mappings: FieldMapping[];
  baseline: ApprovedAccessBaseline;
  onUpdateBaseline: (baseline: ApprovedAccessBaseline) => void;
  integrationConnected: boolean;
  onSaveTest: (test: ComplianceTest, changelog?: string) => void;
  onProceedToEvidence: () => void;
  onNavigateToDiscover: (entity?: CanonicalEntityType) => void;
}

const ENTITY_FIELDS: Record<CanonicalEntityType, string[]> = {
  Identity: ["status", "mfa_enabled", "is_privileged", "email", "display_name"],
  Employee: [
    "employee_id",
    "email",
    "employment_status",
    "termination_date",
    "department",
    "manager_id",
  ],
  Group: ["name", "is_privileged", "member_count"],
  Membership: ["user_email", "group_name", "is_privileged_group"],
  AccessPolicy: ["name", "statement", "enforces_mfa", "scope"],
  AuditEvent: ["event_name", "actor_email", "target", "stream_active"],
};

export const TestBuilderView: React.FC<TestBuilderViewProps> = ({
  tests,
  initialTestId,
  entities,
  mappings,
  baseline,
  onUpdateBaseline,
  integrationConnected,
  onSaveTest,
  onProceedToEvidence,
  onNavigateToDiscover,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    initialTestId || tests[0]?.id || ""
  );
  const selectedTest = tests.find((t) => t.id === selectedId) || tests[0];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const [draft, setDraft] = useState<ComplianceTest>(selectedTest);
  const [aiPrompt, setAiPrompt] = useState("");
  const [simulationResult, setSimulationResult] =
    useState<TestExecutionResult | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [changelogNote, setChangelogNote] = useState(
    "Updated rule conditions and verified via simulation."
  );
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const usedDependencies: { entityType: CanonicalEntityType; field: string }[] = [
    ...draft.conditions.map((c) => ({
      entityType: draft.entityType,
      field: c.field,
    })),
    ...(draft.join?.enabled
      ? [
          { entityType: draft.entityType, field: draft.join.sourceKey },
          { entityType: draft.join.targetEntity, field: draft.join.targetKey },
          {
            entityType: draft.join.targetEntity,
            field: draft.join.matchConditionField,
          },
        ]
      : []),
  ];

  const unapprovedUsedMappings = mappings.filter((m) => {
    if (m.status === "approved") return false;
    const shortField = m.canonicalField.split(".").pop() || m.canonicalField;
    return usedDependencies.some(
      (dep) =>
        dep.entityType === m.entityType &&
        (shortField === dep.field || m.canonicalField === dep.field)
    );
  });

  const unapprovedRequiredMappings = unapprovedUsedMappings.filter(
    (m) => m.required
  );
  const canPublish = unapprovedRequiredMappings.length === 0;

  const selectTest = (test: ComplianceTest) => {
    setSelectedId(test.id);
    setDraft(test);
    setSimulationResult(null);
    setSavedBanner(null);
  };

  const handleCreateNew = () => {
    const newTest: ComplianceTest = {
      id: `test-custom-${Date.now()}`,
      name: "New Custom OCI Compliance Test",
      description: "Custom deterministic check on canonical OCI entities.",
      entityType: "Identity",
      conditions: [
        {
          id: `c-${Date.now()}`,
          field: "status",
          operator: "equals",
          value: "ACTIVE",
        },
      ],
      severity: "medium",
      soc2Controls: ["CC6.1"],
      isoControls: ["A.5.15"],
      schedule: "daily",
      status: "draft",
      version: "v1.0",
      versions: [],
    };
    setSelectedId(newTest.id);
    setDraft(newTest);
    setSimulationResult(null);
    setSavedBanner(null);
  };

  const handleAiDraft = () => {
    if (!aiPrompt.trim()) return;
    const suggestion = draftRuleFromPrompt(aiPrompt);
    const aiTest: ComplianceTest = {
      id: `test-ai-${Date.now()}`,
      name: suggestion.name || "AI Draft: Custom Compliance Test",
      description: suggestion.description || `Drafted from prompt: "${aiPrompt}"`,
      entityType: suggestion.entityType || "Identity",
      conditions: suggestion.conditions || [],
      join: suggestion.join,
      usesBaseline: suggestion.usesBaseline,
      severity: suggestion.severity || "medium",
      soc2Controls: suggestion.soc2Controls || ["CC6.1"],
      isoControls: suggestion.isoControls || ["A.5.15"],
      schedule: "daily",
      status: "draft",
      version: "v1.0",
      versions: [],
      aiDrafted: true,
      aiPrompt,
    };
    setSelectedId(aiTest.id);
    setDraft(aiTest);
    setSimulationResult(null);
    setSavedBanner(null);
  };

  const handleAddCondition = () => {
    const availableFields = ENTITY_FIELDS[draft.entityType];
    const newCond: RuleCondition = {
      id: `cond-${Date.now()}`,
      field: availableFields[0] || "status",
      operator: "equals",
      value: "",
    };
    setDraft({ ...draft, conditions: [...draft.conditions, newCond] });
  };

  const handleRemoveCondition = (id: string) => {
    setDraft({
      ...draft,
      conditions: draft.conditions.filter((c) => c.id !== id),
    });
  };

  const handleUpdateCondition = (
    id: string,
    patch: Partial<RuleCondition>
  ) => {
    setDraft({
      ...draft,
      conditions: draft.conditions.map((c) =>
        c.id === id ? { ...c, ...patch } : c
      ),
    });
  };

  const handleSimulate = () => {
    const sim = runDeterministicRule(
      draft,
      entities,
      mappings,
      integrationConnected,
      baseline
    );
    setSimulationResult(sim);
  };

  const handlePublish = () => {
    if (!canPublish) return;
    onSaveTest(draft, changelogNote);
    setSavedBanner(`Published ${draft.name} and scheduled (${draft.schedule}).`);
    setTimeout(() => setSavedBanner(null), 4000);
  };

  return (
    <div className="max-w-7xl mx-auto w-full px-4 md:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-950">
            Step 3: Custom Test Builder & Validation
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            Use prebuilt templates, visual rules, or AI-assisted drafting.
            Tests are simulated and approved before running deterministically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" size="sm" onClick={handleCreateNew}>
            <Plus className="w-4 h-4" />
            <span>New Custom Test</span>
          </Button>
          <Button variant="accent" size="sm" onClick={onProceedToEvidence}>
            <span>Next: Run & Evidence</span>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Test Templates & Active Rules List */}
        <div className="lg:col-span-4 space-y-3">
          <div className="bg-white rounded-2xl border border-neutral-200/80 p-4 space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Compliance Tests ({tests.length})
              </span>
            </div>

            <div className="space-y-2">
              {tests.map((t) => {
                const isSelected = t.id === draft.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => selectTest(t)}
                    className={clsx(
                      "w-full text-left p-3.5 rounded-xl border transition-all space-y-1.5",
                      isSelected
                        ? "bg-neutral-950 text-white border-neutral-950"
                        : "bg-white text-neutral-800 border-neutral-200 hover:bg-neutral-50"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider opacity-75">
                        {t.entityType} • {t.version}
                      </span>
                      <Badge
                        variant={
                          t.status === "active"
                            ? "pass"
                            : t.status === "draft"
                            ? "inconclusive"
                            : "neutral"
                        }
                      >
                        {t.status}
                      </Badge>
                    </div>
                    <div className="font-semibold text-sm line-clamp-2">
                      {t.name}
                    </div>
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {t.soc2Controls.map((c) => (
                        <span
                          key={c}
                          className={clsx(
                            "text-[10px] font-semibold px-1.5 py-0.5 rounded",
                            isSelected
                              ? "bg-white/15 text-white"
                              : "bg-neutral-100 text-neutral-600"
                          )}
                        >
                          SOC 2 {c}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* AI Assistant Box */}
          <div className="bg-white rounded-2xl border border-purple-200/80 p-4 space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center flex-shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-neutral-950">
                  AI Rule Drafter
                </h3>
                <p className="text-[11px] text-neutral-500">
                  Drafts deterministic rules; human approval required.
                </p>
              </div>
            </div>

            <textarea
              rows={3}
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="e.g., Flag privileged OCI users without MFA enrollment..."
              className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-900 focus:border-purple-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-purple-500"
            />

            <div className="flex flex-wrap gap-1.5">
              {[
                "Privileged users without MFA",
                "Terminated HRIS employees in OCI",
                "Unapproved Administrators",
              ].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setAiPrompt(chip)}
                  className="text-[11px] px-2 py-1 rounded-md bg-purple-50 text-purple-700 hover:bg-purple-100 font-medium transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>

            <Button
              variant="secondary"
              size="sm"
              className="w-full border-purple-200 text-purple-700 hover:bg-purple-50"
              onClick={handleAiDraft}
              disabled={!aiPrompt.trim()}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Draft Rule Proposal</span>
            </Button>
          </div>
        </div>

        {/* Right: Visual Rule Editor + Baseline + Simulation */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white rounded-2xl p-5 sm:p-6 plate-card space-y-5">
            {/* Top Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-100">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" size="md">
                  {draft.version}
                </Badge>
                {draft.soc2Controls.map((c) => (
                  <Badge key={c} variant="blue" size="sm">
                    SOC 2 {c}
                  </Badge>
                ))}
                {draft.aiDrafted && (
                  <Badge variant="ai" size="md">
                    AI Proposal — Review Required
                  </Badge>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsHistoryOpen(true)}
              >
                <History className="w-4 h-4" />
                <span>Version History ({draft.versions.length})</span>
              </Button>
            </div>

            {/* Mapping Approval Safeguard Banner */}
            {!canPublish && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-900 space-y-0.5">
                    <p className="font-bold">
                      Publishing Blocked: Unapproved Required Field Mappings
                    </p>
                    <p>
                      Approve required mappings (
                      {unapprovedRequiredMappings
                        .map((m) => m.canonicalField || m.sourceField)
                        .join(", ")}
                      ) in Step 2 before publishing.
                    </p>
                  </div>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    onNavigateToDiscover(
                      unapprovedRequiredMappings[0]?.entityType ||
                        draft.entityType
                    )
                  }
                  className="flex-shrink-0"
                >
                  Review Mappings
                </Button>
              </div>
            )}

            {savedBanner && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>{savedBanner}</span>
              </div>
            )}

            {/* Metadata */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <Input
                  label="Test Name"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-neutral-800">
                  Target Canonical Entity
                </label>
                <select
                  value={draft.entityType}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      entityType: e.target.value as CanonicalEntityType,
                    })
                  }
                  className="h-10 rounded-lg border border-neutral-200 bg-white px-3 text-base sm:text-sm text-neutral-900"
                >
                  <option value="Identity">Identity (OCI IAM Users)</option>
                  <option value="Employee">Employee (HRIS Directory)</option>
                  <option value="Group">Group (OCI IAM Groups)</option>
                  <option value="Membership">Membership (User-Group)</option>
                  <option value="AccessPolicy">AccessPolicy</option>
                  <option value="AuditEvent">AuditEvent</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-neutral-800">
                    Severity
                  </label>
                  <select
                    value={draft.severity}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        severity: e.target.value as TestSeverity,
                      })
                    }
                    className="h-10 rounded-lg border border-neutral-200 bg-white px-3 text-base sm:text-sm text-neutral-900"
                  >
                    <option value="critical">Critical</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-neutral-800">
                    Schedule
                  </label>
                  <select
                    value={draft.schedule}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        schedule: e.target.value as ComplianceTest["schedule"],
                      })
                    }
                    className="h-10 rounded-lg border border-neutral-200 bg-white px-3 text-base sm:text-sm text-neutral-900"
                  >
                    <option value="daily">Daily</option>
                    <option value="every_6h">Every 6 Hours</option>
                    <option value="weekly">Weekly</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Visual Conditions Builder */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-neutral-900">
                  Deterministic Rule Conditions (Flag records matching ALL)
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleAddCondition}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Condition</span>
                </Button>
              </div>

              <div className="space-y-2.5">
                {draft.conditions.map((cond) => (
                  <div
                    key={cond.id}
                    className="p-3 rounded-xl bg-neutral-50 border border-neutral-200/80 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                  >
                    <select
                      value={cond.field}
                      onChange={(e) =>
                        handleUpdateCondition(cond.id, { field: e.target.value })
                      }
                      className="sm:col-span-4 h-9 rounded-lg border border-neutral-200 bg-white px-2.5 text-xs font-mono text-neutral-900"
                    >
                      {ENTITY_FIELDS[draft.entityType].map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>

                    <select
                      value={cond.operator}
                      onChange={(e) =>
                        handleUpdateCondition(cond.id, {
                          operator: e.target.value as RuleOperator,
                        })
                      }
                      className="sm:col-span-3 h-9 rounded-lg border border-neutral-200 bg-white px-2.5 text-xs text-neutral-900"
                    >
                      <option value="equals">equals</option>
                      <option value="not_equals">not equals</option>
                      <option value="is_true">is true</option>
                      <option value="is_false">is false</option>
                      <option value="contains">contains</option>
                    </select>

                    <input
                      type="text"
                      value={cond.value}
                      disabled={
                        cond.operator === "is_true" ||
                        cond.operator === "is_false"
                      }
                      onChange={(e) =>
                        handleUpdateCondition(cond.id, { value: e.target.value })
                      }
                      placeholder="value..."
                      className="sm:col-span-4 h-9 rounded-lg border border-neutral-200 bg-white px-2.5 text-xs font-mono text-neutral-900 disabled:bg-neutral-100 disabled:text-neutral-400"
                    />

                    <button
                      type="button"
                      onClick={() => handleRemoveCondition(cond.id)}
                      className="sm:col-span-1 p-1.5 text-neutral-400 hover:text-red-600 rounded-lg justify-self-end sm:justify-self-center"
                      aria-label="Remove condition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Approved Access Baseline Configuration (for Membership allowlist tests) */}
            {(draft.usesBaseline || draft.entityType === "Membership") && (
              <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200/80 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-700" />
                    <span className="text-sm font-bold text-neutral-950">
                      Customer-Managed Approved Access Baseline
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateBaseline({
                        approvedGroups: [],
                        approvedUsersOrRoles: [],
                        owner: "",
                        lastReviewedAt: "",
                      })
                    }
                    className="text-xs font-semibold text-amber-700 hover:underline text-left"
                  >
                    Clear Baseline (Test Inconclusive)
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Approved Privileged Groups"
                    value={baseline.approvedGroups.join(", ")}
                    onChange={(e) =>
                      onUpdateBaseline({
                        ...baseline,
                        approvedGroups: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="Administrators, NetworkAdmins"
                  />
                  <Input
                    label="Approved Users or Roles"
                    value={baseline.approvedUsersOrRoles.join(", ")}
                    onChange={(e) =>
                      onUpdateBaseline({
                        ...baseline,
                        approvedUsersOrRoles: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="s.sharma@acme.io, m.chen@acme.io"
                  />
                  <Input
                    label="Baseline Owner"
                    value={baseline.owner}
                    onChange={(e) =>
                      onUpdateBaseline({ ...baseline, owner: e.target.value })
                    }
                    placeholder="Sourabh Sharma (GRC Lead)"
                  />
                  <Input
                    label="Last Review Date"
                    type="date"
                    value={baseline.lastReviewedAt}
                    onChange={(e) =>
                      onUpdateBaseline({
                        ...baseline,
                        lastReviewedAt: e.target.value,
                      })
                    }
                  />
                </div>
              </div>
            )}

            {/* Cross-Integration Join */}
            <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200/70 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <GitBranch className="w-4 h-4 text-blue-600" />
                  <span className="text-sm font-bold text-neutral-900">
                    Cross-Integration Join (HRIS Employee Correlation)
                  </span>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.join?.enabled)}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        join: e.target.checked
                          ? {
                              enabled: true,
                              targetIntegration: "Rippling HRIS",
                              targetEntity: "Employee",
                              sourceKey: "email",
                              targetKey: "email",
                              matchConditionField: "employment_status",
                              matchConditionValue: "TERMINATED",
                            }
                          : undefined,
                      })
                    }
                    className="rounded border-neutral-300"
                  />
                  <span>Enable Join</span>
                </label>
              </div>

              {draft.join?.enabled && (
                <div className="text-xs text-neutral-700 bg-white p-3 rounded-lg border border-blue-100 font-mono">
                  JOIN {draft.join.targetIntegration} ({draft.join.targetEntity}
                  ) ON {draft.entityType}.{draft.join.sourceKey} ={" "}
                  {draft.join.targetKey} WHERE{" "}
                  {draft.join.matchConditionField} = &quot;
                  {draft.join.matchConditionValue}&quot;
                </div>
              )}
            </div>

            {/* Changelog & Actions */}
            <div className="space-y-3 pt-2 border-t border-neutral-100">
              <Input
                label="Approval Changelog Note"
                value={changelogNote}
                onChange={(e) => setChangelogNote(e.target.value)}
                placeholder="Describe changes for audit trail..."
              />

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={handleSimulate}
                >
                  <Play className="w-4 h-4 text-blue-600" />
                  <span>Simulate Against Sample Records</span>
                </Button>

                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  disabled={!canPublish}
                  onClick={handlePublish}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Approve & Publish New Version</span>
                </Button>
              </div>
            </div>
          </div>

          {/* Simulation Result Preview */}
          {simulationResult && (
            <div className="bg-white rounded-2xl p-5 border border-neutral-200/80 space-y-3 animate-in fade-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-neutral-950">
                    Simulation Result ({simulationResult.ruleVersion})
                  </span>
                  <Badge
                    variant={
                      simulationResult.outcome === "Pass"
                        ? "pass"
                        : simulationResult.outcome === "Fail"
                        ? "fail"
                        : "inconclusive"
                    }
                    size="md"
                  >
                    {simulationResult.outcome}
                  </Badge>
                </div>
                <span className="text-xs text-neutral-500 font-mono">
                  {simulationResult.evaluatedCount} evaluated •{" "}
                  {simulationResult.failedCount} flagged
                </span>
              </div>

              <p className="text-sm text-neutral-700">
                {simulationResult.reasoning}
              </p>

              {unapprovedUsedMappings.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Unapproved Dependencies: </span>
                    <span>
                      This draft references unapproved field mapping(s):{" "}
                      {unapprovedUsedMappings
                        .map(
                          (m) =>
                            `${m.entityType}.${
                              m.canonicalField.split(".").pop() || m.sourceField
                            } (${m.required ? "required" : "optional"})`
                        )
                        .join(", ")}
                      .
                    </span>
                  </div>
                </div>
              )}

              {simulationResult.findings.length > 0 && (
                <div className="space-y-2 pt-1">
                  {simulationResult.findings.map((f) => (
                    <div
                      key={f.recordId}
                      className="p-3 rounded-xl bg-red-50/70 border border-red-200/80 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-red-950">
                          {f.displayName} ({f.identifier})
                        </span>
                        <span className="font-mono text-[11px] text-red-700">
                          {f.sourceRef}
                        </span>
                      </div>
                      <p className="text-red-900">{f.reason}</p>
                    </div>
                  ))}
                </div>
              )}

              {simulationResult.identityMatchIssues &&
                simulationResult.identityMatchIssues.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-neutral-100">
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                      Unmatched & Ambiguous Identities (Surfaced Separately)
                    </span>
                    {simulationResult.identityMatchIssues.map((issue) => (
                      <div
                        key={issue.recordId}
                        className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200 text-xs space-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-amber-950">
                            {issue.displayName} ({issue.email})
                          </span>
                          <Badge variant="inconclusive">
                            {issue.issueType}
                          </Badge>
                        </div>
                        <p className="text-amber-900">{issue.detail}</p>
                      </div>
                    ))}
                  </div>
                )}
            </div>
          )}
        </div>
      </div>

      {/* Version History Modal */}
      <Modal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        title="Rule Version & Approval History"
        description={draft.name}
        maxWidth="lg"
      >
        <div className="space-y-3">
          {draft.versions.length === 0 ? (
            <p className="text-sm text-neutral-500">
              Draft has not been published yet.
            </p>
          ) : (
            draft.versions.map((v) => (
              <div
                key={v.version}
                className="p-4 rounded-xl border border-neutral-200 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <Badge variant="outline" size="md">
                    {v.version}
                  </Badge>
                  <span className="text-xs text-neutral-500">
                    {new Date(v.publishedAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-sm font-medium text-neutral-900">
                  {v.changelog}
                </p>
                <p className="text-xs text-neutral-500">
                  Approved by:{" "}
                  <span className="font-semibold">{v.approvedBy}</span>
                </p>
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
};
