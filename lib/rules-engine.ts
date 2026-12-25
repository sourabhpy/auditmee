import { DEFAULT_APPROVED_BASELINE } from "./mock-data";
import {
  ApprovedAccessBaseline,
  ComplianceTest,
  DiscoveredEntity,
  EvidenceFinding,
  FieldMapping,
  IdentityMatchIssue,
  RuleCondition,
  TestExecutionResult,
} from "./types";

function evaluateCondition(
  record: Record<string, string | boolean | number | string[]>,
  condition: RuleCondition
): boolean {
  const raw = record[condition.field];
  if (raw === undefined) return false;

  switch (condition.operator) {
    case "is_true":
      return raw === true || String(raw).toLowerCase() === "true";
    case "is_false":
      return raw === false || String(raw).toLowerCase() === "false";
    case "equals":
      return String(raw).toLowerCase() === condition.value.toLowerCase();
    case "not_equals":
      return String(raw).toLowerCase() !== condition.value.toLowerCase();
    case "contains":
      if (Array.isArray(raw)) {
        return raw.some((item) =>
          item.toLowerCase().includes(condition.value.toLowerCase())
        );
      }
      return String(raw).toLowerCase().includes(condition.value.toLowerCase());
    case "in": {
      const list = condition.value
        .split(",")
        .map((s) => s.trim().toLowerCase());
      return list.includes(String(raw).toLowerCase());
    }
    case "not_in": {
      const list = condition.value
        .split(",")
        .map((s) => s.trim().toLowerCase());
      return !list.includes(String(raw).toLowerCase());
    }
    default:
      return false;
  }
}

function simpleHash(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return "demo-hash:" + (hash >>> 0).toString(16).padStart(8, "0") + "9f4c82a1e3";
}

function summarizeConditions(test: ComplianceTest): string {
  const conds = test.conditions
    .map((c) => `${c.field} ${c.operator.replace("_", " ")} ${c.value}`)
    .join(" AND ");
  if (test.join?.enabled) {
    return `${conds} JOIN ${test.join.targetIntegration}.${test.join.targetEntity} ON ${test.join.sourceKey}=${test.join.targetKey} WHERE ${test.join.matchConditionField}=${test.join.matchConditionValue}`;
  }
  if (test.usesBaseline) {
    return `${conds} COMPARE AGAINST ApprovedAccessBaseline`;
  }
  return conds || "All records";
}

export function runDeterministicRule(
  test: ComplianceTest,
  entities: DiscoveredEntity[],
  mappings: FieldMapping[],
  integrationConnected: boolean,
  baseline: ApprovedAccessBaseline = DEFAULT_APPROVED_BASELINE
): TestExecutionResult {
  const executedAt = new Date().toISOString();
  const targetEntity = entities.find((e) => e.entityType === test.entityType);
  const ruleConditionsSummary = summarizeConditions(test);

  if (!integrationConnected || !targetEntity) {
    return {
      id: `res-${test.id}-${Date.now()}`,
      testId: test.id,
      testName: test.name,
      ruleVersion: test.version,
      ruleConditionsSummary,
      executedAt,
      outcome: "Inconclusive",
      evaluatedCount: 0,
      failedCount: 0,
      reasoning:
        "Inconclusive: OCI connector is disconnected or target entity data is unavailable. Missing data never produces Pass.",
      soc2Controls: test.soc2Controls,
      findings: [],
      evidenceHash: simpleHash(`${test.id}-${executedAt}-inconclusive`),
    };
  }

  if (
    targetEntity.health === "missing_permission" ||
    targetEntity.health === "stale"
  ) {
    return {
      id: `res-${test.id}-${Date.now()}`,
      testId: test.id,
      testName: test.name,
      ruleVersion: test.version,
      ruleConditionsSummary,
      executedAt,
      outcome: "Inconclusive",
      evaluatedCount: targetEntity.recordCount,
      failedCount: 0,
      reasoning: `Inconclusive: ${targetEntity.healthNote || "Target entity data is stale or missing permissions."} Incomplete or stale data never produces Pass.`,
      soc2Controls: test.soc2Controls,
      findings: [],
      evidenceHash: simpleHash(`${test.id}-${executedAt}-stale-or-missing`),
    };
  }

  const entityMappings = mappings.filter(
    (m) => m.entityType === test.entityType
  );
  const hasMismatch = entityMappings.some((m) => m.status === "mismatch");
  const hasUnapprovedRequired = entityMappings.some(
    (m) => m.required && m.status !== "approved"
  );

  if (hasMismatch) {
    return {
      id: `res-${test.id}-${Date.now()}`,
      testId: test.id,
      testName: test.name,
      ruleVersion: test.version,
      ruleConditionsSummary,
      executedAt,
      outcome: "Inconclusive",
      evaluatedCount: targetEntity.recordCount,
      failedCount: 0,
      reasoning:
        "Inconclusive: Schema mismatch detected on canonical field mapping. Resolve mapping before deterministic evaluation.",
      soc2Controls: test.soc2Controls,
      findings: [],
      evidenceHash: simpleHash(`${test.id}-${executedAt}-mismatch`),
    };
  }

  if (test.usesBaseline) {
    const baselineMissing =
      !baseline ||
      baseline.approvedGroups.length === 0 ||
      baseline.approvedUsersOrRoles.length === 0 ||
      !baseline.owner.trim();

    if (baselineMissing) {
      return {
        id: `res-${test.id}-${Date.now()}`,
        testId: test.id,
        testName: test.name,
        ruleVersion: test.version,
        ruleConditionsSummary,
        executedAt,
        outcome: "Inconclusive",
        evaluatedCount: targetEntity.recordCount,
        failedCount: 0,
        reasoning:
          "Inconclusive: No customer-managed Approved Access Baseline is configured (missing approved groups, users, or baseline owner). Missing baseline never produces Pass.",
        soc2Controls: test.soc2Controls,
        findings: [],
        evidenceHash: simpleHash(`${test.id}-${executedAt}-no-baseline`),
      };
    }
  }

  const records = targetEntity.sampleRecords;
  const findings: EvidenceFinding[] = [];
  const identityMatchIssues: IdentityMatchIssue[] = [];

  for (const rec of records) {
    const conditionsMatch =
      test.conditions.length === 0 ||
      test.conditions.every((cond) => evaluateCondition(rec, cond));

    if (!conditionsMatch) continue;

    if (test.usesBaseline) {
      const groupName = String(rec.group_name || "");
      const userEmail = String(rec.user_email || "").toLowerCase();
      const isApprovedGroup = baseline.approvedGroups.some(
        (g) => g.toLowerCase() === groupName.toLowerCase()
      );
      const isApprovedUser = baseline.approvedUsersOrRoles.some(
        (u) => u.toLowerCase() === userEmail
      );

      if (!isApprovedGroup || !isApprovedUser) {
        findings.push({
          recordId: String(rec.id),
          displayName: userEmail,
          identifier: `${userEmail} -> ${groupName}`,
          reason: !isApprovedGroup
            ? `Privileged group "${groupName}" is not listed in Approved Access Baseline (owner: ${baseline.owner}).`
            : `User "${userEmail}" in privileged group "${groupName}" is not on the Approved Access Baseline roster (last reviewed ${baseline.lastReviewedAt}).`,
          sourceRef: `${targetEntity.sourceResource}/${rec.id}`,
          ociRecord: rec,
          snapshot: {
            ...rec,
            baseline_owner: baseline.owner,
            baseline_last_reviewed: baseline.lastReviewedAt,
            approved_groups: baseline.approvedGroups,
            approved_users: baseline.approvedUsersOrRoles,
          },
        });
      }
      continue;
    }

    if (test.join?.enabled) {
      const joinedEntity = entities.find(
        (e) => e.entityType === test.join!.targetEntity
      );
      const joinRecords = joinedEntity?.sampleRecords || [];
      const sourceVal = String(rec[test.join.sourceKey] || "").toLowerCase();

      const matches = joinRecords.filter(
        (emp) =>
          String(emp[test.join!.targetKey] || "").toLowerCase() === sourceVal
      );

      if (matches.length === 0) {
        identityMatchIssues.push({
          recordId: String(rec.id),
          email: sourceVal,
          displayName: String(rec.display_name || rec.id),
          issueType: "unmatched",
          detail: `No ${test.join.targetEntity} record in ${test.join.targetIntegration} matched email "${sourceVal}" (e.g., service or non-HRIS account).`,
        });
        continue;
      }

      if (matches.length > 1) {
        identityMatchIssues.push({
          recordId: String(rec.id),
          email: sourceVal,
          displayName: String(rec.display_name || rec.id),
          issueType: "ambiguous",
          detail: `Ambiguous match: ${matches.length} ${test.join.targetEntity} records share email "${sourceVal}" (${matches
            .map((m) => `${m.employee_id}:${m.employment_status}`)
            .join(", ")}). Requires manual disambiguation.`,
        });
        continue;
      }

      const hrisMatch = matches[0];
      const joinVal = String(
        hrisMatch[test.join.matchConditionField] || ""
      ).toLowerCase();
      if (joinVal !== test.join.matchConditionValue.toLowerCase()) continue;

      findings.push({
        recordId: String(rec.id),
        displayName: String(rec.display_name || rec.id),
        identifier: String(rec.email || rec.id),
        reason: `OCI Identity (${rec.id}) is ${rec.status}, while ${test.join.targetIntegration} Employee (${hrisMatch.employee_id}) has employment_status=${hrisMatch.employment_status} (termination_date=${hrisMatch.termination_date || "N/A"}).`,
        sourceRef: `${targetEntity.sourceResource}/${rec.id}`,
        ociRecord: rec,
        hrisRecord: hrisMatch,
        snapshot: {
          oci_identity: rec as unknown as string,
          hris_employee: hrisMatch as unknown as string,
          matched_email: sourceVal,
        },
      });
    } else {
      const condSummary = test.conditions
        .map((c) => `${c.field} ${c.operator.replace("_", " ")} ${c.value}`)
        .join(" AND ");

      findings.push({
        recordId: String(rec.id),
        displayName: String(
          rec.display_name || rec.user_email || rec.name || rec.id
        ),
        identifier: String(rec.email || rec.user_email || rec.group_name || rec.id),
        reason: `Matched rule condition (${condSummary}).`,
        sourceRef: `${targetEntity.sourceResource}/${rec.id}`,
        ociRecord: rec,
        snapshot: rec,
      });
    }
  }

  // Ambiguous identity matching or unapproved required mappings must never produce Pass
  let outcome: "Pass" | "Fail" | "Inconclusive" =
    findings.length > 0 ? "Fail" : "Pass";

  if (
    outcome === "Pass" &&
    (hasUnapprovedRequired ||
      identityMatchIssues.some((i) => i.issueType === "ambiguous"))
  ) {
    outcome = "Inconclusive";
  }

  const issueNote =
    identityMatchIssues.length > 0
      ? ` ${identityMatchIssues.length} identity match issue(s) (${
          identityMatchIssues.filter((i) => i.issueType === "unmatched").length
        } unmatched, ${
          identityMatchIssues.filter((i) => i.issueType === "ambiguous").length
        } ambiguous) surfaced separately.`
      : "";

  const reasoning =
    outcome === "Pass"
      ? `Pass: Evaluated ${records.length} canonical ${test.entityType} records under ${test.version}. Zero non-compliant records detected.${issueNote}`
      : outcome === "Fail"
      ? `Fail: Evaluated ${records.length} canonical ${test.entityType} records under ${test.version}. ${findings.length} non-compliant record(s) flagged.${issueNote}`
      : `Inconclusive: Evaluated ${records.length} canonical ${test.entityType} records under ${test.version}, but ambiguous identity matching or unapproved required mappings prevent a Pass determination.${issueNote}`;

  return {
    id: `res-${test.id}-${Date.now()}`,
    testId: test.id,
    testName: test.name,
    ruleVersion: test.version,
    ruleConditionsSummary,
    executedAt,
    outcome,
    evaluatedCount: records.length,
    failedCount: findings.length,
    reasoning,
    soc2Controls: test.soc2Controls,
    findings,
    identityMatchIssues:
      identityMatchIssues.length > 0 ? identityMatchIssues : undefined,
    evidenceHash: simpleHash(
      `${test.id}-${test.version}-${executedAt}-${findings.length}`
    ),
  };
}

export function draftRuleFromPrompt(prompt: string): Partial<ComplianceTest> {
  const lower = prompt.toLowerCase();

  if (
    lower.includes("mfa") ||
    lower.includes("multi-factor") ||
    lower.includes("2fa")
  ) {
    return {
      name: "AI Draft: Privileged Users Without MFA Enrollment",
      description: `Drafted from prompt: "${prompt}". Checks oci.user.isMfaActivated (MFA enrollment, not authentication policy enforcement).`,
      entityType: "Identity",
      conditions: [
        {
          id: `ai-${Date.now()}-1`,
          field: "is_privileged",
          operator: "is_true",
          value: "true",
        },
        {
          id: `ai-${Date.now()}-2`,
          field: "mfa_enabled",
          operator: "is_false",
          value: "false",
        },
      ],
      severity: "high",
      soc2Controls: ["CC6.1"],
      isoControls: ["A.8.5"],
      aiDrafted: true,
      aiPrompt: prompt,
    };
  }

  if (
    lower.includes("terminated") ||
    lower.includes("hris") ||
    lower.includes("offboard")
  ) {
    return {
      name: "AI Draft: Terminated Employees with Active OCI Accounts",
      description: `Drafted from prompt: "${prompt}". Joins OCI Identity with Rippling HRIS Employee on email.`,
      entityType: "Identity",
      conditions: [
        {
          id: `ai-${Date.now()}-1`,
          field: "status",
          operator: "equals",
          value: "ACTIVE",
        },
      ],
      join: {
        enabled: true,
        targetIntegration: "Rippling HRIS",
        targetEntity: "Employee",
        sourceKey: "email",
        targetKey: "email",
        matchConditionField: "employment_status",
        matchConditionValue: "TERMINATED",
      },
      severity: "critical",
      soc2Controls: ["CC6.2", "CC6.3"],
      isoControls: ["A.5.18"],
      aiDrafted: true,
      aiPrompt: prompt,
    };
  }

  if (
    lower.includes("admin") ||
    lower.includes("privileged") ||
    lower.includes("group")
  ) {
    return {
      name: "AI Draft: Unapproved Privileged Group Membership",
      description: `Drafted from prompt: "${prompt}". Compares OCI Membership against Approved Access Baseline.`,
      entityType: "Membership",
      conditions: [
        {
          id: `ai-${Date.now()}-1`,
          field: "is_privileged_group",
          operator: "is_true",
          value: "true",
        },
      ],
      usesBaseline: true,
      severity: "high",
      soc2Controls: ["CC6.1", "CC6.3"],
      isoControls: ["A.5.15"],
      aiDrafted: true,
      aiPrompt: prompt,
    };
  }

  return {
    name: "AI Draft: Custom OCI Identity Compliance Check",
    description: `Drafted from prompt: "${prompt}"`,
    entityType: "Identity",
    conditions: [
      {
        id: `ai-${Date.now()}-1`,
        field: "status",
        operator: "equals",
        value: "ACTIVE",
      },
      {
        id: `ai-${Date.now()}-2`,
        field: "mfa_enabled",
        operator: "is_false",
        value: "false",
      },
    ],
    severity: "medium",
    soc2Controls: ["CC6.1"],
    isoControls: ["A.5.15"],
    aiDrafted: true,
    aiPrompt: prompt,
  };
}
