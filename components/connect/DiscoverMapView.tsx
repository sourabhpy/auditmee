"use client";

import React, { useState } from "react";
import {
  CanonicalEntityType,
  DiscoveredEntity,
  FieldMapping,
} from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCheck,
  ChevronRight,
  Database,
  Sparkles,
  Table as TableIcon,
} from "lucide-react";
import clsx from "clsx";

interface DiscoverMapViewProps {
  entities: DiscoveredEntity[];
  mappings: FieldMapping[];
  selectedEntity: CanonicalEntityType;
  onSelectEntity: (entity: CanonicalEntityType) => void;
  onApproveMapping: (id: string) => void;
  onApproveAllAi: () => void;
  onUpdateCanonicalField: (id: string, canonicalField: string) => void;
  onProceedToTests: () => void;
}

export const DiscoverMapView: React.FC<DiscoverMapViewProps> = ({
  entities,
  mappings,
  selectedEntity,
  onSelectEntity,
  onApproveMapping,
  onApproveAllAi,
  onUpdateCanonicalField,
  onProceedToTests,
}) => {
  const [showSampleJson, setShowSampleJson] = useState(false);

  const currentEntity =
    entities.find((e) => e.entityType === selectedEntity) || entities[0];
  const entityMappings = mappings.filter(
    (m) => m.entityType === selectedEntity
  );
  const aiSuggestedCount = mappings.filter(
    (m) => m.status === "ai_suggested"
  ).length;

  return (
    <div className="max-w-7xl mx-auto w-full px-4 md:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-950">
            Step 2: Discover & Map Canonical Data
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            Normalize OCI IAM & audit resources into auditmee&apos;s canonical
            entities. AI suggests mappings, but human approval is required.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {aiSuggestedCount > 0 && (
            <Button variant="secondary" size="sm" onClick={onApproveAllAi}>
              <CheckCheck className="w-4 h-4 text-purple-600" />
              <span>Approve {aiSuggestedCount} AI Suggestions</span>
            </Button>
          )}
          <Button variant="accent" size="sm" onClick={onProceedToTests}>
            <span>Next: Create Tests</span>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Entity Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {entities.map((entity) => {
          const isSelected = entity.entityType === selectedEntity;
          const pendingForEntity = mappings.filter(
            (m) =>
              m.entityType === entity.entityType && m.status === "ai_suggested"
          ).length;

          return (
            <button
              key={entity.entityType}
              type="button"
              onClick={() => onSelectEntity(entity.entityType)}
              className={clsx(
                "flex items-center gap-2 px-3.5 py-2 rounded-xl border text-sm font-semibold whitespace-nowrap transition-all flex-shrink-0",
                isSelected
                  ? "bg-neutral-950 text-white border-neutral-950"
                  : "bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50"
              )}
            >
              <Database className="w-3.5 h-3.5" />
              <span>{entity.entityType}</span>
              <span
                className={clsx(
                  "text-xs px-1.5 py-0.5 rounded-md",
                  isSelected
                    ? "bg-white/20 text-white"
                    : "bg-neutral-100 text-neutral-600"
                )}
              >
                {entity.recordCount}
              </span>
              {entity.health === "missing_permission" && (
                <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
              )}
              {pendingForEntity > 0 && (
                <span className="w-2 h-2 rounded-full bg-purple-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Missing Permission / Stale / Incomplete Data Guardrail */}
      {(currentEntity.health === "missing_permission" ||
        currentEntity.health === "stale") && (
        <div
          className={clsx(
            "p-4 rounded-2xl border flex items-start gap-3",
            currentEntity.health === "missing_permission"
              ? "bg-red-50 border-red-200"
              : "bg-amber-50 border-amber-200"
          )}
        >
          <AlertTriangle
            className={clsx(
              "w-5 h-5 flex-shrink-0 mt-0.5",
              currentEntity.health === "missing_permission"
                ? "text-red-600"
                : "text-amber-600"
            )}
          />
          <div className="space-y-1">
            <h3
              className={clsx(
                "text-sm font-bold",
                currentEntity.health === "missing_permission"
                  ? "text-red-900"
                  : "text-amber-900"
              )}
            >
              {currentEntity.health === "missing_permission"
                ? "Inaccessible Resource — Missing OCI Permission"
                : "Stale Synchronization — Incomplete Verification"}
            </h3>
            <p
              className={clsx(
                "text-xs sm:text-sm",
                currentEntity.health === "missing_permission"
                  ? "text-red-800"
                  : "text-amber-800"
              )}
            >
              {currentEntity.healthNote ||
                `auditmee could not reliably ingest ${currentEntity.sourceResource}.`}{" "}
              Dependent compliance tests will report{" "}
              <strong>Inconclusive</strong> because missing or stale data never
              produces Pass.
            </p>
          </div>
        </div>
      )}

      {/* Field Mappings Card */}
      <div className="bg-white rounded-2xl border border-neutral-200/80 overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-neutral-950 text-base">
              Canonical Field Mappings ({currentEntity.entityType})
            </h2>
            <p className="text-xs text-neutral-500">
              Source: <code className="font-mono">{currentEntity.sourceResource}</code>
            </p>
          </div>
          <Badge variant="outline" size="sm">
            {entityMappings.length} mapped attributes
          </Badge>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-100 bg-neutral-50/70 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                <th className="py-3 px-5">Source OCI Field</th>
                <th className="py-3 px-4">Canonical auditmee Field</th>
                <th className="py-3 px-4">Sample Value</th>
                <th className="py-3 px-4">Status / AI Proposal</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-sm">
              {entityMappings.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-sm text-neutral-500"
                  >
                    Default canonical schema auto-applied for{" "}
                    {currentEntity.entityType}.
                  </td>
                </tr>
              ) : (
                entityMappings.map((m) => (
                  <tr key={m.id} className="hover:bg-neutral-50/50">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-xs font-semibold text-neutral-900">
                          {m.sourceField}
                        </span>
                        <span
                          className={clsx(
                            "text-[10px] font-bold uppercase px-1.5 py-0.5 rounded",
                            m.required
                              ? "bg-neutral-900 text-white"
                              : "bg-neutral-100 text-neutral-600"
                          )}
                        >
                          {m.required ? "Required" : "Optional"}
                        </span>
                      </div>
                      <div className="text-[11px] text-neutral-500">
                        {m.sourceType}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <ArrowRight className="w-3.5 h-3.5 text-neutral-400 flex-shrink-0" />
                        <input
                          type="text"
                          value={m.canonicalField}
                          onChange={(e) =>
                            onUpdateCanonicalField(m.id, e.target.value)
                          }
                          placeholder="unmapped (optional)"
                          className="font-mono text-xs px-2 py-1 rounded border border-neutral-200 bg-white text-neutral-900 focus:border-blue-500 focus:outline-none w-48"
                        />
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <code className="text-xs bg-neutral-100 px-2 py-0.5 rounded text-neutral-700 max-w-[180px] truncate inline-block">
                        {m.sampleValue}
                      </code>
                    </td>
                    <td className="py-3.5 px-4">
                      {m.status === "approved" && (
                        <div className="space-y-0.5">
                          <Badge variant="pass">Approved</Badge>
                          {m.approvedBy && (
                            <p className="text-[11px] text-neutral-500">
                              By {m.approvedBy}
                              {m.approvedAt
                                ? ` • ${new Date(m.approvedAt).toLocaleDateString()}`
                                : ""}
                            </p>
                          )}
                        </div>
                      )}
                      {m.status === "ai_suggested" && (
                        <div className="space-y-1">
                          <Badge variant="ai">
                            <Sparkles className="w-3 h-3 mr-1" />
                            AI Proposal • {m.confidence}% (Unapproved)
                          </Badge>
                          {m.aiReasoning && (
                            <p className="text-[11px] text-neutral-500 max-w-xs">
                              {m.aiReasoning}
                            </p>
                          )}
                        </div>
                      )}
                      {m.status === "unmapped" && (
                        <Badge variant="neutral">
                          {m.required ? "Required Unmapped" : "Optional Unmapped"}
                        </Badge>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      {m.status !== "approved" ? (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => onApproveMapping(m.id)}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </Button>
                      ) : (
                        <span className="text-xs font-semibold text-emerald-600">
                          Verified
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Card View (< md) */}
        <div className="md:hidden divide-y divide-neutral-100">
          {entityMappings.length === 0 ? (
            <div className="p-5 text-center text-sm text-neutral-500">
              Default canonical schema auto-applied for{" "}
              {currentEntity.entityType}.
            </div>
          ) : (
            entityMappings.map((m) => (
              <div key={m.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-bold text-neutral-900 break-all">
                      {m.sourceField}
                    </div>
                    <div className="text-[11px] text-neutral-500">
                      {m.sourceType}
                    </div>
                  </div>
                  {m.status === "approved" ? (
                    <Badge variant="pass">Approved</Badge>
                  ) : m.status === "ai_suggested" ? (
                    <Badge variant="ai">AI {m.confidence}%</Badge>
                  ) : (
                    <Badge variant="neutral">Unmapped</Badge>
                  )}
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-semibold text-neutral-500 uppercase">
                    Canonical Field
                  </span>
                  <input
                    type="text"
                    value={m.canonicalField}
                    onChange={(e) =>
                      onUpdateCanonicalField(m.id, e.target.value)
                    }
                    placeholder="unmapped (optional)"
                    className="font-mono text-xs px-2.5 py-2 rounded-lg border border-neutral-200 bg-white text-neutral-900 w-full"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <code className="bg-neutral-100 px-2 py-1 rounded text-neutral-700 truncate max-w-[60%]">
                    {m.sampleValue}
                  </code>
                  {m.status !== "approved" && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => onApproveMapping(m.id)}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Sample Records Inspector */}
      <div className="bg-white rounded-2xl border border-neutral-200/80 overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <TableIcon className="w-4 h-4 text-neutral-500" />
            <h3 className="font-bold text-neutral-950 text-sm sm:text-base">
              Sample Normalized Records ({currentEntity.sampleRecords.length} sampled of{" "}
              {currentEntity.recordCount} total source records)
            </h3>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowSampleJson(!showSampleJson)}
          >
            {showSampleJson ? "Table View" : "JSON View"}
          </Button>
        </div>

        {showSampleJson ? (
          <pre className="p-4 bg-neutral-950 text-neutral-100 text-xs font-mono overflow-x-auto max-h-72">
            {JSON.stringify(currentEntity.sampleRecords.slice(0, 4), null, 2)}
          </pre>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-100 text-neutral-500 uppercase font-bold">
                  {Object.keys(currentEntity.sampleRecords[0] || {})
                    .slice(0, 5)
                    .map((key) => (
                      <th key={key} className="py-2.5 px-4 whitespace-nowrap">
                        {key}
                      </th>
                    ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {currentEntity.sampleRecords.slice(0, 5).map((rec, idx) => (
                  <tr key={idx} className="hover:bg-neutral-50/60">
                    {Object.keys(currentEntity.sampleRecords[0] || {})
                      .slice(0, 5)
                      .map((key) => (
                        <td
                          key={key}
                          className="py-2.5 px-4 font-mono text-neutral-800 whitespace-nowrap max-w-[220px] truncate"
                        >
                          {Array.isArray(rec[key])
                            ? (rec[key] as string[]).join(", ")
                            : String(rec[key])}
                        </td>
                      ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
