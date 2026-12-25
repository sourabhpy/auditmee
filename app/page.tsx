"use client";

import React, { useMemo, useRef, useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import { BackStackProvider, useBackStack } from "@/lib/back-stack";
import { Header } from "@/components/layout/Header";
import { OverviewView } from "@/components/connect/OverviewView";
import { ConnectOciView } from "@/components/connect/ConnectOciView";
import { DiscoverMapView } from "@/components/connect/DiscoverMapView";
import { TestBuilderView } from "@/components/connect/TestBuilderView";
import { EvidenceRunsView } from "@/components/connect/EvidenceRunsView";
import {
  DEFAULT_APPROVED_BASELINE,
  DEFAULT_OCI_CREDENTIALS,
  DISCOVERED_ENTITIES,
  INITIAL_FIELD_MAPPINGS,
  INITIAL_PERMISSION_CHECKS,
  INITIAL_TESTS,
} from "@/lib/mock-data";
import { runDeterministicRule } from "@/lib/rules-engine";
import {
  AppTab,
  ApprovedAccessBaseline,
  CanonicalEntityType,
  ComplianceTest,
  FieldMapping,
  IntegrationStatus,
  OciCredentials,
  PermissionCheck,
  TestExecutionResult,
} from "@/lib/types";

function AuditmeeApp() {
  const { activeTab, setActiveTab } = useBackStack();
  const [activeFramework, setActiveFramework] = useState<
    "SOC 2 Type II" | "ISO 27001"
  >("SOC 2 Type II");

  // Step 1: OCI Connection State
  const [credentials, setCredentials] = useState<OciCredentials>(
    DEFAULT_OCI_CREDENTIALS
  );
  const [integrationStatus, setIntegrationStatus] =
    useState<IntegrationStatus>("connected");
  const [permissions, setPermissions] = useState<PermissionCheck[]>(
    INITIAL_PERMISSION_CHECKS
  );
  const [simulateMissingPerm, setSimulateMissingPerm] = useState(false);

  // Step 2: Discovered Entities & Mappings
  const [selectedEntity, setSelectedEntity] =
    useState<CanonicalEntityType>("Identity");
  const [mappings, setMappings] = useState<FieldMapping[]>(
    INITIAL_FIELD_MAPPINGS
  );

  const entities = useMemo(() => {
    if (!simulateMissingPerm) return DISCOVERED_ENTITIES;
    return DISCOVERED_ENTITIES.map((e) =>
      e.entityType === "Identity"
        ? {
          ...e,
          health: "missing_permission" as const,
          healthNote:
            "Missing OCI IAM permission 'inspect users in tenancy' (404 NotAuthorizedOrNotFound).",
        }
        : e
    );
  }, [simulateMissingPerm]);

  // Steps 3-4: Compliance Tests & Customer-Managed Baseline
  const [tests, setTests] = useState<ComplianceTest[]>(INITIAL_TESTS);
  const [selectedTestId, setSelectedTestId] = useState<string>(
    INITIAL_TESTS[0]?.id || ""
  );
  const [baseline, setBaseline] = useState<ApprovedAccessBaseline>(
    DEFAULT_APPROVED_BASELINE
  );

  // Step 5: Execution Results (seeded deterministically on first load)
  const [results, setResults] = useState<TestExecutionResult[]>(() =>
    INITIAL_TESTS.map((t) =>
      runDeterministicRule(
        t,
        DISCOVERED_ENTITIES,
        INITIAL_FIELD_MAPPINGS,
        true,
        DEFAULT_APPROVED_BASELINE
      )
    )
  );
  const [isRunningTests, setIsRunningTests] = useState(false);
  const [runToast, setRunToast] = useState<{
    message: string;
    timestamp: string;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleToggleMissingPerm = () => {
    const next = !simulateMissingPerm;
    setSimulateMissingPerm(next);
    setIntegrationStatus(next ? "degraded" : "connected");
  };

  const handleApproveMapping = (id: string) => {
    const now = new Date().toISOString();
    setMappings((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
            ...m,
            status: "approved",
            approvedBy: "Sourabh Sharma (GRC Lead)",
            approvedAt: now,
          }
          : m
      )
    );
  };

  const handleApproveAllAi = () => {
    const now = new Date().toISOString();
    setMappings((prev) =>
      prev.map((m) =>
        m.status === "ai_suggested"
          ? {
            ...m,
            status: "approved",
            approvedBy: "Sourabh Sharma (GRC Lead)",
            approvedAt: now,
          }
          : m
      )
    );
  };

  const handleUpdateCanonicalField = (id: string, canonicalField: string) => {
    setMappings((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
            ...m,
            canonicalField,
            status: canonicalField.trim() ? "ai_suggested" : "unmapped",
          }
          : m
      )
    );
  };

  const bumpVersion = (ver: string): string => {
    const match = ver.match(/^v(\d+)\.(\d+)$/);
    if (!match) return "v1.1";
    return `v${match[1]}.${Number(match[2]) + 1}`;
  };

  const handleSaveTest = (updated: ComplianceTest, changelog?: string) => {
    const exists = tests.some((t) => t.id === updated.id);
    const nextVersion = exists ? bumpVersion(updated.version) : "v1.0";
    const publishedTest: ComplianceTest = {
      ...updated,
      status: "active",
      aiDrafted: false,
      version: nextVersion,
      versions: [
        {
          version: nextVersion,
          publishedAt: new Date().toISOString(),
          publishedBy: "Sourabh Sharma",
          approvedBy: "Sourabh Sharma (GRC Lead)",
          changelog: changelog || "Published rule update.",
        },
        ...updated.versions,
      ],
    };

    const nextTests = exists
      ? tests.map((t) => (t.id === updated.id ? publishedTest : t))
      : [publishedTest, ...tests];

    setTests(nextTests);

    // Run deterministic rule immediately on publish
    const newResult = runDeterministicRule(
      publishedTest,
      entities,
      mappings,
      integrationStatus !== "not_configured",
      baseline
    );
    setResults((prev) => [
      newResult,
      ...prev.filter((r) => r.testId !== publishedTest.id),
    ]);
  };

  const handleRunAllTests = () => {
    setIsRunningTests(true);
    setActiveTab("evidence");

    setTimeout(() => {
      const active = tests.filter((t) => t.status === "active");
      const newResults = active.map((t) =>
        runDeterministicRule(
          t,
          entities,
          mappings,
          integrationStatus !== "not_configured",
          baseline
        )
      );
      setResults(newResults);
      setIsRunningTests(false);

      const pass = newResults.filter((r) => r.outcome === "Pass").length;
      const fail = newResults.filter((r) => r.outcome === "Fail").length;
      const inc = newResults.filter((r) => r.outcome === "Inconclusive").length;

      setRunToast({
        message: `Executed ${newResults.length} active test(s): ${pass} Pass, ${fail} Fail, ${inc} Inconclusive.`,
        timestamp: new Date().toLocaleTimeString(),
      });

      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        setRunToast(null);
      }, 4500);
    }, 350);
  };

  const handleExportEvidence = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      platform: "auditmee Custom Connect",
      connector: "Oracle Cloud Infrastructure (OCI)",
      framework: activeFramework,
      results,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `auditmee-custom-connect-oci-evidence-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const unapprovedAiCount = mappings.filter(
    (m) => m.status === "ai_suggested"
  ).length;
  const failedTestsCount = results.filter((r) => r.outcome === "Fail").length;

  return (
    <div className="flex-1 flex flex-col bg-neutral-50/40 text-neutral-900 font-fustat antialiased">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        integrationStatus={integrationStatus}
        activeFramework={activeFramework}
        setActiveFramework={setActiveFramework}
        onRunAllTests={handleRunAllTests}
        onExportEvidence={handleExportEvidence}
        unapprovedAiCount={unapprovedAiCount}
        failedTestsCount={failedTestsCount}
      />

      <main className="flex-1 flex flex-col">
        {activeTab === "overview" && (
          <OverviewView
            integrationStatus={integrationStatus}
            entities={entities}
            mappings={mappings}
            tests={tests}
            results={results}
            activeFramework={activeFramework}
            onNavigate={setActiveTab}
            onConfigureTest={(testId) => {
              setSelectedTestId(testId);
              setActiveTab("tests");
              if (typeof window !== "undefined") {
                window.scrollTo({ top: 0, behavior: "auto" });
              }
            }}
            onRunAllTests={handleRunAllTests}
          />
        )}

        {activeTab === "connect" && (
          <ConnectOciView
            credentials={credentials}
            setCredentials={setCredentials}
            status={integrationStatus}
            setStatus={setIntegrationStatus}
            permissions={permissions}
            setPermissions={setPermissions}
            simulateMissingPerm={simulateMissingPerm}
            onToggleMissingPerm={handleToggleMissingPerm}
            onProceedToDiscover={() => setActiveTab("discover")}
          />
        )}

        {activeTab === "discover" && (
          <DiscoverMapView
            entities={entities}
            mappings={mappings}
            selectedEntity={selectedEntity}
            onSelectEntity={setSelectedEntity}
            onApproveMapping={handleApproveMapping}
            onApproveAllAi={handleApproveAllAi}
            onUpdateCanonicalField={handleUpdateCanonicalField}
            onProceedToTests={() => setActiveTab("tests")}
          />
        )}

        {activeTab === "tests" && (
          <TestBuilderView
            tests={tests}
            initialTestId={selectedTestId}
            entities={entities}
            mappings={mappings}
            baseline={baseline}
            onUpdateBaseline={setBaseline}
            integrationConnected={integrationStatus !== "not_configured"}
            onSaveTest={handleSaveTest}
            onProceedToEvidence={() => setActiveTab("evidence")}
            onNavigateToDiscover={(entity) => {
              if (entity) setSelectedEntity(entity);
              setActiveTab("discover");
            }}
          />
        )}

        {activeTab === "evidence" && (
          <EvidenceRunsView
            results={results}
            isRunningTests={isRunningTests}
            onRunAllTests={handleRunAllTests}
            onExportAll={handleExportEvidence}
          />
        )}
      </main>

      {runToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-50 sm:max-w-md bg-neutral-950 text-white rounded-xl px-4 py-3 shadow-[0px_10px_30px_rgba(0,0,0,0.2)] flex items-start gap-3 animate-in fade-in slide-in-from-bottom-2 duration-200"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0 text-xs sm:text-sm">
            <p className="font-semibold text-white">{runToast.message}</p>
            <p className="text-[11px] text-neutral-400 mt-0.5">
              Completed at {runToast.timestamp} • Evaluated against sample records
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRunToast(null)}
            className="p-1 rounded-md text-neutral-400 hover:text-white hover:bg-neutral-800 flex-shrink-0 transition-colors"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <BackStackProvider>
      <AuditmeeApp />
    </BackStackProvider>
  );
}
