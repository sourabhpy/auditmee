"use client";

import React from "react";
import {
  AppTab,
  ComplianceTest,
  DiscoveredEntity,
  FieldMapping,
  IntegrationStatus,
  TestExecutionResult,
} from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import {
  ArrowRight,
  CheckCircle2,
  Cloud,
  Database,
  FileCheck2,
  GitCompare,
  Play,
  Plug,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import clsx from "clsx";

interface OverviewViewProps {
  integrationStatus: IntegrationStatus;
  entities: DiscoveredEntity[];
  mappings: FieldMapping[];
  tests: ComplianceTest[];
  results: TestExecutionResult[];
  activeFramework: "SOC 2 Type II" | "ISO 27001";
  onNavigate: (tab: AppTab) => void;
  onConfigureTest: (testId: string) => void;
  onRunAllTests: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  integrationStatus,
  entities,
  mappings,
  tests,
  results,
  activeFramework,
  onNavigate,
  onConfigureTest,
  onRunAllTests,
}) => {
  const totalRecords = entities.reduce((acc, e) => acc + e.recordCount, 0);
  const approvedMappings = mappings.filter((m) => m.status === "approved").length;
  const aiPendingMappings = mappings.filter((m) => m.status === "ai_suggested").length;
  const mappingCoverage = Math.round((approvedMappings / Math.max(mappings.length, 1)) * 100);

  const activeTests = tests.filter((t) => t.status === "active").length;
  const passCount = results.filter((r) => r.outcome === "Pass").length;
  const failCount = results.filter((r) => r.outcome === "Fail").length;
  const inconclusiveCount = results.filter((r) => r.outcome === "Inconclusive").length;

  const journeySteps: {
    step: string;
    title: string;
    desc: string;
    tab: AppTab;
    done: boolean;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
      {
        step: "Step 1",
        title: "Connect OCI",
        desc: "Read-only API key & vault",
        tab: "connect",
        done: integrationStatus === "connected",
        icon: Plug,
      },
      {
        step: "Step 2",
        title: "Discover & Map",
        desc: `${approvedMappings}/${mappings.length} canonical fields`,
        tab: "discover",
        done: aiPendingMappings === 0,
        icon: GitCompare,
      },
      {
        step: "Step 3",
        title: "Tests & AI Draft",
        desc: `${activeTests} deterministic rules`,
        tab: "tests",
        done: activeTests >= 3,
        icon: Sparkles,
      },
      {
        step: "Step 4",
        title: "Evidence & Runs",
        desc: `${results.length} audit snapshots`,
        tab: "evidence",
        done: results.length > 0,
        icon: ShieldCheck,
      },
    ];

  return (
    <div className="max-w-7xl mx-auto w-full px-4 md:px-6 py-6 space-y-6">
      {/* Hero Banner */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 plate-card flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="blue">First Implementation: OCI</Badge>
            <Badge variant="neutral">{activeFramework}</Badge>
            {integrationStatus === "connected" ? (
              <Badge variant="pass">Connector Healthy</Badge>
            ) : (
              <Badge variant="inconclusive">Setup Required</Badge>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">
            auditmee Custom Connect
          </h1>
          <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
            Turn any cloud service IAM & audit data into
            continuous, audit-ready compliance evidence. Ingestion is decoupled
            from auditmee&apos;s deterministic rules engine so tests work uniformly
            across vendors.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-shrink-0">
          <Button
            variant="secondary"
            size="md"
            onClick={() => onNavigate("tests")}
          >
            <Sparkles className="w-4 h-4 text-blue-600" />
            <span>Open Test Builder</span>
          </Button>
          <Button variant="primary" size="md" onClick={onRunAllTests}>
            <Play className="w-4 h-4 text-white" />
            <span>Run Test Suite</span>
          </Button>
        </div>
      </div>

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-neutral-200/80 space-y-2">
          <div className="flex items-center justify-between text-neutral-500 text-xs font-bold uppercase tracking-wider">
            <span>OCI Data Ingested</span>
            <Cloud className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-neutral-950">
            {totalRecords} records
          </div>
          <p className="text-xs text-neutral-500">
            Across 6 canonical entities (OCI + HRIS Employee)
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-neutral-200/80 space-y-2">
          <div className="flex items-center justify-between text-neutral-500 text-xs font-bold uppercase tracking-wider">
            <span>Canonical Mapping</span>
            <Database className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-bold text-neutral-950">
            {mappingCoverage}% approved
          </div>
          <p className="text-xs text-neutral-500">
            {aiPendingMappings > 0 ? (
              <span className="text-purple-700 font-semibold">
                {aiPendingMappings} AI suggestion(s) awaiting review
              </span>
            ) : (
              "All required fields normalized"
            )}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-neutral-200/80 space-y-2">
          <div className="flex items-center justify-between text-neutral-500 text-xs font-bold uppercase tracking-wider">
            <span>Automated Tests</span>
            <FileCheck2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-neutral-950">
            {activeTests} active
          </div>
          <p className="text-xs text-neutral-500">
            {passCount} Pass • {failCount} Fail • {inconclusiveCount} Inconclusive
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-neutral-200/80 space-y-2">
          <div className="flex items-center justify-between text-neutral-500 text-xs font-bold uppercase tracking-wider">
            <span>SOC 2 Coverage</span>
            <ShieldAlert className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-neutral-950">
            CC6.1–CC7.2
          </div>
          <p className="text-xs text-neutral-500">
            Active SOC 2 Type II criteria; ISO 27001 planned next year
          </p>
        </div>
      </div>

      {/* End-to-End 5-Step Journey */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-neutral-200/80 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-neutral-950">
              End-to-End Custom Connect Workflow
            </h2>
            <p className="text-sm text-neutral-500">
              Walk through the self-service pipeline from OCI authentication to
              verifiable audit evidence.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {journeySteps.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.tab}
                type="button"
                onClick={() => onNavigate(item.tab)}
                className="group text-left p-4 rounded-xl border border-neutral-200 hover:border-neutral-400 hover:bg-neutral-50/70 transition-all flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                    {item.step}
                  </span>
                  {item.done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                  ) : (
                    <Icon className="w-4 h-4 text-blue-600 flex-shrink-0" />
                  )}
                </div>
                <div>
                  <div className="font-bold text-neutral-950 text-base flex items-center justify-between">
                    <span>{item.title}</span>
                    <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:translate-x-0.5 group-hover:text-neutral-900 transition-transform" />
                  </div>
                  <p className="text-xs text-neutral-500 mt-0.5">{item.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active V1 OCI Test Templates Summary */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-neutral-200/80 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-neutral-950">
              V1 Prebuilt OCI Compliance Tests
            </h2>
            <p className="text-sm text-neutral-500">
              Designed for scheduled deterministic execution (rules engine,
              never an LLM).
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigate("evidence")}
          >
            <span>View Results</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>

        <div className="divide-y divide-neutral-100">
          {tests.map((test) => {
            const latestResult = results.find((r) => r.testId === test.id);
            return (
              <div
                key={test.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-neutral-900 text-sm sm:text-base">
                      {test.name}
                    </span>
                    <Badge variant="outline">{test.version}</Badge>
                    <Badge variant={test.severity}>{test.severity}</Badge>
                  </div>
                  <p className="text-xs sm:text-sm text-neutral-500 line-clamp-2">
                    {test.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {test.soc2Controls.map((c) => (
                      <span
                        key={c}
                        className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-700"
                      >
                        SOC 2 {c}
                      </span>
                    ))}
                    {test.join?.enabled && (
                      <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">
                        Join: {test.join.targetIntegration}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  {latestResult ? (
                    <Badge
                      variant={
                        latestResult.outcome === "Pass"
                          ? "pass"
                          : latestResult.outcome === "Fail"
                            ? "fail"
                            : "inconclusive"
                      }
                      size="md"
                    >
                      {latestResult.outcome}
                      {latestResult.failedCount > 0
                        ? ` (${latestResult.failedCount})`
                        : ""}
                    </Badge>
                  ) : (
                    <Badge variant="neutral" size="md">
                      Not Run Yet
                    </Badge>
                  )}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onConfigureTest(test.id)}
                  >
                    Configure
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
