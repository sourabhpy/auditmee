export type AppTab =
  | "overview"
  | "connect"
  | "discover"
  | "tests"
  | "evidence";

export type IntegrationStatus =
  | "not_configured"
  | "validating"
  | "connected"
  | "degraded"
  | "error";

export interface OciCredentials {
  tenancyOcid: string;
  userOcid: string;
  fingerprint: string;
  privateKeyMasked: string;
  privateKeyFileName?: string;
  region: string;
  lastRotatedAt: string;
}

export interface PermissionCheck {
  id: string;
  resource: string;
  permission: string;
  status: "granted" | "missing" | "warning";
  detail: string;
}

export type CanonicalEntityType =
  | "Identity"
  | "Employee"
  | "Group"
  | "Membership"
  | "AccessPolicy"
  | "AuditEvent";

export interface FieldMapping {
  id: string;
  entityType: CanonicalEntityType;
  sourceField: string;
  sourceType: string;
  canonicalField: string;
  canonicalType: string;
  sampleValue: string;
  confidence: number;
  required: boolean;
  status: "approved" | "ai_suggested" | "unmapped" | "mismatch";
  aiReasoning?: string;
  approvedBy?: string;
  approvedAt?: string;
}

export interface DiscoveredEntity {
  entityType: CanonicalEntityType;
  sourceResource: string;
  recordCount: number;
  lastSynced: string;
  health: "healthy" | "partial" | "missing_permission" | "stale";
  healthNote?: string;
  sampleRecords: Record<string, string | boolean | number | string[]>[];
}

export interface ApprovedAccessBaseline {
  approvedGroups: string[];
  approvedUsersOrRoles: string[];
  owner: string;
  lastReviewedAt: string;
}

export type RuleOperator =
  | "equals"
  | "not_equals"
  | "in"
  | "not_in"
  | "contains"
  | "is_true"
  | "is_false";

export interface RuleCondition {
  id: string;
  field: string;
  operator: RuleOperator;
  value: string;
}

export interface CrossIntegrationJoin {
  enabled: boolean;
  targetIntegration: string;
  targetEntity: CanonicalEntityType;
  sourceKey: string;
  targetKey: string;
  matchConditionField: string;
  matchConditionValue: string;
}

export type TestSeverity = "critical" | "high" | "medium" | "low";

export interface TestVersion {
  version: string;
  publishedAt: string;
  publishedBy: string;
  approvedBy: string;
  changelog: string;
}

export interface ComplianceTest {
  id: string;
  name: string;
  description: string;
  templateId?: string;
  entityType: CanonicalEntityType;
  conditions: RuleCondition[];
  join?: CrossIntegrationJoin;
  usesBaseline?: boolean;
  severity: TestSeverity;
  soc2Controls: string[];
  isoControls: string[];
  schedule: "daily" | "weekly" | "every_6h";
  status: "draft" | "approved" | "active" | "paused";
  version: string;
  versions: TestVersion[];
  aiDrafted?: boolean;
  aiPrompt?: string;
}

export type ExecutionOutcome = "Pass" | "Fail" | "Inconclusive";

export interface EvidenceFinding {
  recordId: string;
  displayName: string;
  identifier: string;
  reason: string;
  sourceRef: string;
  snapshot: Record<string, string | boolean | number | string[]>;
  hrisRecord?: Record<string, string | boolean | number | string[]>;
  ociRecord?: Record<string, string | boolean | number | string[]>;
}

export interface IdentityMatchIssue {
  recordId: string;
  email: string;
  displayName: string;
  issueType: "unmatched" | "ambiguous";
  detail: string;
}

export interface TestExecutionResult {
  id: string;
  testId: string;
  testName: string;
  ruleVersion: string;
  ruleConditionsSummary: string;
  executedAt: string;
  outcome: ExecutionOutcome;
  evaluatedCount: number;
  failedCount: number;
  reasoning: string;
  soc2Controls: string[];
  findings: EvidenceFinding[];
  identityMatchIssues?: IdentityMatchIssue[];
  evidenceHash: string;
}
