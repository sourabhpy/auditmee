"use client";

import React, { useState } from "react";
import { ExecutionOutcome, TestExecutionResult } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  FileJson,
  HelpCircle,
  Play,
  ShieldAlert,
} from "lucide-react";
import clsx from "clsx";

interface EvidenceRunsViewProps {
  results: TestExecutionResult[];
  isRunningTests?: boolean;
  onRunAllTests: () => void;
  onExportAll: () => void;
}

export const EvidenceRunsView: React.FC<EvidenceRunsViewProps> = ({
  results,
  isRunningTests = false,
  onRunAllTests,
  onExportAll,
}) => {
  const [filter, setFilter] = useState<"All" | ExecutionOutcome>("All");
  const [selectedResult, setSelectedResult] =
    useState<TestExecutionResult | null>(null);

  const filtered = results.filter((r) =>
    filter === "All" ? true : r.outcome === filter
  );

  const passCount = results.filter((r) => r.outcome === "Pass").length;
  const failCount = results.filter((r) => r.outcome === "Fail").length;
  const incCount = results.filter((r) => r.outcome === "Inconclusive").length;

  const handleDownloadSingle = (res: TestExecutionResult) => {
    const blob = new Blob([JSON.stringify(res, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `auditmee-evidence-${res.testId}-${res.ruleVersion}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto w-full px-4 md:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-950">
            Step 4: Execute, Manage & Audit Evidence
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            Every execution links to the exact rule version, timestamp,
            pass/fail reasoning, and versioned source data snapshot.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" size="sm" onClick={onExportAll}>
            <Download className="w-4 h-4" />
            <span>Export Audit Bundle (JSON)</span>
          </Button>
          <Button
            variant="primary"
            size="sm"
            isLoading={isRunningTests}
            onClick={onRunAllTests}
          >
            <Play className="w-4 h-4" />
            <span>{isRunningTests ? "Executing..." : "Execute All Tests Now"}</span>
          </Button>
        </div>
      </div>

      {/* Outcome Filter Pills */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-base font-bold text-neutral-950">
          Versioned Evidence Snapshots
        </h2>
        <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: "All", label: `All (${results.length})` },
            { key: "Fail", label: `Fail (${failCount})` },
            { key: "Pass", label: `Pass (${passCount})` },
            { key: "Inconclusive", label: `Inconclusive (${incCount})` },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            className={clsx(
              "px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors",
              filter === item.key
                ? "bg-neutral-950 text-white border-neutral-950"
                : "bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50"
            )}
          >
            {item.label}
          </button>
        ))}
        </div>
      </div>

      {/* Results List */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 border border-neutral-200/80 text-center space-y-3">
            <p className="text-neutral-600 text-sm">
              No execution results match the selected filter.
            </p>
            <Button variant="primary" size="sm" onClick={onRunAllTests}>
              <Play className="w-4 h-4" />
              <span>Run Active Tests</span>
            </Button>
          </div>
        ) : (
          filtered.map((res) => (
            <div
              key={res.id}
              className="bg-white rounded-2xl p-5 border border-neutral-200/80 hover:border-neutral-300 transition-colors space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {res.outcome === "Pass" ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                    ) : res.outcome === "Fail" ? (
                      <ShieldAlert className="w-5 h-5 text-red-500 flex-shrink-0" />
                    ) : (
                      <HelpCircle className="w-5 h-5 text-amber-500 flex-shrink-0" />
                    )}
                    <h2 className="font-bold text-neutral-950 text-base">
                      {res.testName}
                    </h2>
                    <Badge
                      variant={
                        res.outcome === "Pass"
                          ? "pass"
                          : res.outcome === "Fail"
                          ? "fail"
                          : "inconclusive"
                      }
                    >
                      {res.outcome}
                    </Badge>
                    <Badge variant="outline">{res.ruleVersion}</Badge>
                  </div>

                  <p className="text-sm text-neutral-700">{res.reasoning}</p>

                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-neutral-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {new Date(res.executedAt).toLocaleString()}
                    </span>
                    <span className="font-mono">{res.evidenceHash}</span>
                    <div className="flex items-center gap-1">
                      {res.soc2Controls.map((c) => (
                        <span
                          key={c}
                          className="px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-700 font-semibold"
                        >
                          SOC 2 {c}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setSelectedResult(res)}
                  >
                    <FileJson className="w-4 h-4 text-blue-600" />
                    <span>Inspect Evidence ({res.findings.length})</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDownloadSingle(res)}
                    title="Download Evidence JSON"
                  >
                    <Download className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Detailed Evidence Inspection Modal */}
      <Modal
        isOpen={Boolean(selectedResult)}
        onClose={() => setSelectedResult(null)}
        title={selectedResult?.testName}
        description={
          selectedResult
            ? `Rule ${selectedResult.ruleVersion} • Executed ${new Date(
                selectedResult.executedAt
              ).toLocaleString()}`
            : undefined
        }
        maxWidth="4xl"
      >
        {selectedResult && (
          <div className="space-y-5">
            {/* Deterministic Evaluation Metadata */}
            <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2 text-xs sm:text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      selectedResult.outcome === "Pass"
                        ? "pass"
                        : selectedResult.outcome === "Fail"
                        ? "fail"
                        : "inconclusive"
                    }
                    size="md"
                  >
                    {selectedResult.outcome}
                  </Badge>
                  <Badge variant="outline">{selectedResult.ruleVersion}</Badge>
                </div>
                <code className="text-xs font-mono text-neutral-600 bg-white px-2 py-1 rounded border border-neutral-200">
                  {selectedResult.evidenceHash}
                </code>
              </div>

              <div className="text-neutral-800 font-medium">
                {selectedResult.reasoning}
              </div>

              <div className="pt-1 text-xs text-neutral-600">
                <span className="font-semibold text-neutral-800">
                  Rule Conditions Applied:{" "}
                </span>
                <code className="font-mono">
                  {selectedResult.ruleConditionsSummary}
                </code>
              </div>
            </div>

            {/* Flagged Records with Explicit Source Relationship */}
            {selectedResult.findings.length > 0 ? (
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                  Affected Identities & Source Record Correlation (
                  {selectedResult.findings.length})
                </h4>
                {selectedResult.findings.map((f) => (
                  <div
                    key={f.recordId}
                    className="rounded-xl border border-neutral-200 overflow-hidden"
                  >
                    <div className="px-4 py-2.5 bg-red-50/60 border-b border-red-100 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <span className="font-bold text-sm text-neutral-900">
                        {f.displayName} •{" "}
                        <span className="font-mono text-xs">
                          {f.identifier}
                        </span>
                      </span>
                      <span className="font-mono text-xs text-neutral-600">
                        {f.sourceRef}
                      </span>
                    </div>

                    <div className="p-4 space-y-3">
                      <p className="text-xs sm:text-sm text-neutral-800 font-medium">
                        {f.reason}
                      </p>

                      {/* Side-by-Side OCI vs HRIS Records when both exist */}
                      {f.ociRecord && f.hrisRecord ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <span className="text-[11px] font-bold uppercase text-neutral-500">
                              OCI Identity Record (Matched on email)
                            </span>
                            <pre className="p-3 rounded-lg bg-neutral-950 text-neutral-100 font-mono text-xs overflow-x-auto">
                              {JSON.stringify(f.ociRecord, null, 2)}
                            </pre>
                          </div>
                          <div className="space-y-1">
                            <span className="text-[11px] font-bold uppercase text-neutral-500">
                              Rippling HRIS Employee Record
                            </span>
                            <pre className="p-3 rounded-lg bg-neutral-950 text-neutral-100 font-mono text-xs overflow-x-auto">
                              {JSON.stringify(f.hrisRecord, null, 2)}
                            </pre>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <span className="text-[11px] font-bold uppercase text-neutral-500">
                            Source Data Snapshot
                          </span>
                          <pre className="p-3 rounded-lg bg-neutral-950 text-neutral-100 font-mono text-xs overflow-x-auto">
                            {JSON.stringify(f.snapshot, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : selectedResult.outcome === "Pass" ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
                Zero non-compliant records found. Full canonical dataset
                snapshot attached to evidence hash{" "}
                <code className="font-mono">{selectedResult.evidenceHash}</code>.
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
                Evaluation returned <strong>Inconclusive</strong>. Incomplete,
                stale, or unconfigured baseline data is never treated as Pass.
              </div>
            )}

            {/* Separate Unmatched & Ambiguous Identities Section */}
            {selectedResult.identityMatchIssues &&
              selectedResult.identityMatchIssues.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-neutral-100">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800">
                      Unmatched & Ambiguous Identities (
                      {selectedResult.identityMatchIssues.length})
                    </h4>
                  </div>
                  <div className="space-y-2">
                    {selectedResult.identityMatchIssues.map((issue) => (
                      <div
                        key={issue.recordId}
                        className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs space-y-1"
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
                </div>
              )}

            <div className="flex justify-end pt-2 border-t border-neutral-100">
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleDownloadSingle(selectedResult)}
              >
                <Download className="w-4 h-4" />
                <span>Download Evidence JSON</span>
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
