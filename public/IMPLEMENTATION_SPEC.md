# auditmee Custom Connect — Implementation & Interaction Specification

> **Purpose:** Technical reference and product learning handbook for the **auditmee Custom Connect** prototype (`/Users/sourabhsharma/Documents/auditmeeAuditVisualizer`). Every UI element, text label, state transition, rule evaluation, and mock dataset documented below is verified directly against the final implemented source code.

---

## 1. Product Overview & Prototype Boundaries

The prototype is a **100% client-side Next.js 16.4.6 (App Router) + React 19 + Tailwind CSS v4** single-page application demonstrating the **auditmee Custom Connect** self-service framework (with Oracle Cloud Infrastructure + Rippling HRIS as the V1 implementation).

### Explicit Prototype Boundaries (Implemented vs. Simulated)
- **No production backend, database, or external API calls exist.** All state lives in React `useState` / `useMemo` hooks inside `HomePage` (`app/page.tsx`) and resets on browser reload.
- **Connection validation is simulated:** Submitting the Connect Cloud form triggers a `650ms` client-side timeout and sets status based on the local `simulateMissingPerm` flag.
- **Credentials are not sent to OCI:** OCIDs, fingerprints, and masked secrets remain strictly in browser state.
- **Private key contents are not uploaded or processed:** The `.pem` / `.key` file picker reads only `file.name` and displays `"Demo only: file name is captured; key contents are not uploaded or processed."`
- **Vault encryption is not implemented:** The UI explicitly labels the credential store as `"Mock Vault · Production encryption not implemented"`.
- **Data is seeded/mock data:** All 182 total source records across 6 canonical entities (`Identity`, `Employee`, `Group`, `Membership`, `AccessPolicy`, `AuditEvent`) are static mock arrays in `lib/mock-data.ts`.
- **AI mapping suggestions and rule drafting are simulated:** Mapping suggestions have pre-authored confidence scores and reasoning; rule drafting uses keyword matching (`draftRuleFromPrompt()`).
- **Test execution happens locally against sample records:** `runDeterministicRule()` evaluates only the `sampleRecords` array in memory.
- **Scheduling is not implemented:** Tests store a `schedule` value (`daily`, `every_6h`, `weekly`), but there is no background cron or automated runner.
- **Evidence hashes are demo hashes, not cryptographic SHA-256:** `simpleHash()` computes an FNV-1a-style string prefixed with `demo-hash:`.
- **Evidence exports are generated client-side:** Downloads use browser `Blob` + `URL.createObjectURL` to export JSON.

### Top-Level Application State (`app/page.tsx`)

| State Variable | Type | Initial Value | Purpose |
| :--- | :--- | :--- | :--- |
| `activeTab` | `AppTab` (`"overview" \| "connect" \| "discover" \| "tests" \| "evidence"`) | `"overview"` | Controls which primary screen is rendered in `<main>`. |
| `activeFramework` | `"SOC 2 Type II" \| "ISO 27001"` | `"SOC 2 Type II"` | Selected compliance scope displayed in Header and Overview. |
| `credentials` | `OciCredentials` | `DEFAULT_OCI_CREDENTIALS` | Mock OCI API credentials and vault metadata. |
| `integrationStatus` | `IntegrationStatus` (`"not_configured" \| "validating" \| "connected" \| "degraded" \| "error"`) | `"connected"` | Health state of the OCI connector. |
| `permissions` | `PermissionCheck[]` | `INITIAL_PERMISSION_CHECKS` | Static list of 5 OCI IAM permission checks (4 `granted`, 1 `warning`). |
| `simulateMissingPerm` | `boolean` | `false` | Toggles simulated `404` missing permission on `Identity`. |
| `selectedEntity` | `CanonicalEntityType` | `"Identity"` | Active entity tab in Step 2 (`DiscoverMapView`), controllable from Step 3's `Review Mappings`. |
| `mappings` | `FieldMapping[]` | `INITIAL_FIELD_MAPPINGS` | 16 canonical field mappings across 6 entities. |
| `tests` | `ComplianceTest[]` | `INITIAL_TESTS` | 5 preloaded compliance tests. |
| `baseline` | `ApprovedAccessBaseline` | `DEFAULT_APPROVED_BASELINE` | Customer-managed privileged access baseline. |
| `results` | `TestExecutionResult[]` | Seeded by `runDeterministicRule()` on `INITIAL_TESTS` | Latest execution results for active tests. |

---

## 2. Screen-by-Screen Specification

### Screen 0: Global Navigation & `DEMO ENVIRONMENT` Indicator (`components/layout/Header.tsx`)

1. **Purpose:** Persistent top navigation bar (`h-14`, sticky) providing brand identity, compliance scope switching, horizontally scrollable workflow navigation (`lg+`), a persistent `DEMO ENVIRONMENT` indicator, notification alerts, user profile summary, and a slide-in mobile drawer (`< lg`).
2. **Visible UI Elements & Exact Text:**
   - **Left Zone:**
     - Brand button (`AuditmeeBrand`): text-only `"auditmee"` (lowercase bold).
     - Pill badge (`hidden xl:inline-flex`): `"Custom Connect"`.
     - **Framework Switcher (`hidden sm:block`):** displays `"{activeFramework}"` (`"SOC 2 Type II"`).
       - Dropdown `"COMPLIANCE SCOPE"`: `"SOC 2 Type II"` (active), `"ISO 27001"` (disabled, badge `"Planned (Next Year)"`), footer `"Acme Cloud Inc. • 40 SaaS Tools"`.
   - **Center Zone (`hidden lg:flex`, horizontally scrollable via `overflow-x-auto no-scrollbar`):**
     - `"Overview"`, `"1. Connect Cloud"`, `"2. Discover & Map"`, `"3. Test Builder"`, `"4. Evidence & Runs"`.
   - **Right Zone:**
     - **Persistent Indicator:** `"DEMO ENVIRONMENT"` (`bg-amber-50 text-amber-800 border-amber-200`, `title="Simulated prototype using mocked OCI & HRIS data"`), visible across all screens and viewports.
     - **Notifications Bell (`Bell`):** Blue indicator dot when `alertCount > 0`. Popover lists failed tests (navigates to `"evidence"`) and unapproved AI mapping suggestions (navigates to `"discover"`).
     - **User Profile (`hidden lg:block`):** Avatar `"SS"`, `"Sourabh Sharma"`, popover `"Security & GRC Lead • Acme Cloud"`, `"GRC ADMIN"`, `"Rule Approver"` (display-only).
     - **Mobile Drawer (`lg:hidden`):** Quick Actions (`"Run All Active Tests"`, `"Export Evidence Bundle"`), Workflow tabs, Compliance Scope, Health Summary (`"OCI Connector: Healthy"`), and User Footer.

---

### Screen 1: Overview Dashboard (`components/connect/OverviewView.tsx`)

1. **Purpose:** Executive landing view summarizing ingested mock records, mapping approval coverage, active tests, SOC 2 coverage, the 4-step workflow, and prebuilt V1 OCI tests.
2. **Visible UI Elements & Exact Text:**
   - **Hero Card (`.plate-card`):**
     - Badges: `"FIRST IMPLEMENTATION: OCI"`, `"SOC 2 Type II"`, `"CONNECTOR HEALTHY"` (or `"SETUP REQUIRED"`).
     - Heading: `"auditmee Custom Connect"`.
     - CTAs: `"Open Test Builder"` and `"Run Test Suite"`.
   - **KPI Metrics Grid (4 cards, flat borders):**
     1. `"OCI DATA INGESTED"`: `"182 records"` (`totalRecords`), `"Across 6 canonical entities (OCI + HRIS Employee)"`.
     2. `"CANONICAL MAPPING"`: `"69% approved"` (11 of 16), `"4 AI suggestion(s) awaiting review"` (or `"All required fields normalized"`).
     3. `"AUTOMATED TESTS"`: `"5 active"`, `"1 Pass • 3 Fail • 1 Inconclusive"`.
     4. `"SOC 2 COVERAGE"`: `"CC6.1–CC7.2"`, `"Active SOC 2 Type II criteria; ISO 27001 planned next year"`.
   - **Workflow Card (`"End-to-End Custom Connect Workflow"`):** 4 clickable cards (`"Step 1"` `"Connect OCI"`, `"Step 2"` `"Discover & Map"`, `"Step 3"` `"Tests & AI Draft"`, `"Step 4"` `"Evidence & Runs"`).
   - **Prebuilt Tests Card (`"V1 Prebuilt OCI Compliance Tests"`):** Subtitle `"Designed for scheduled deterministic execution (rules engine, never an LLM)."`, `"View Results"` button, and all 5 tests with version, severity, SOC 2 tags, outcome badge, and `"Configure"` button.

---

### Screen 2: Step 1 — Connect Cloud (`components/connect/ConnectOciView.tsx`)

1. **Purpose:** Guided read-only OCI IAM setup, mocked credential vault UI, API permission health checks, and missing-permission failure simulation.
2. **Visible UI Elements & Exact Text:**
   - **Breadcrumb:** `"Integrations > Custom Connect > Cloud Providers > Oracle Cloud Infrastructure (OCI)"`
   - **Header:** `"Step 1: Connect Oracle Cloud Infrastructure"`, status badge (`"Connected & Verified"`, `"Degraded (Missing Perm)"`, `"Validating..."`, or `"Disconnected"`).
   - **Left Column:**
     - `"Read-Only Permission Scope"`: 4 OCI IAM `Allow group AuditmeeCustomConnect ...` statements + `"Copy"` button.
     - `"API Permission & Health Checks"`: `"Simulate Missing Permission"` / `"Restore Full Permissions"` toggle + 5 permission cards (`perm-1` to `perm-5`). Note: `perm-2` reports `"5 IAM groups and 14 group memberships"`, matching `Membership.recordCount: 14` (of which 5 are sampled in Step 2).
   - **Right Column — Mock Vault Form (`.plate-card`):**
     - Header: `"OCI API Credentials (Mock Vault)"`, subtitle `"Mock Vault · Production encryption not implemented"`, badges `"Mock Vault"` and `"Read-Only Scope"`.
     - Validation Bar: `"Demo Connection: Connected"` (or `Degraded (Permission Warning)` / `Disconnected`), subtitle `"Simulated validation only; credentials are not sent to OCI"`, buttons `"Replace / Rotate"` and `"Disconnect"`.
     - Inputs: `"Tenancy OCID"`, `"User OCID"`, `"API Key Fingerprint"`, `"Home Region"`, and `"API Signing Private Key (Encrypted Vault Credential)"` (`type="password"` masked input + `"Upload .pem Key"` button).
     - Explanatory note below upload field: `"Demo only: file name is captured; key contents are not uploaded or processed."`
     - Footer buttons: `"Validate & Sync OCI"` (650ms simulated validation) and `"Next: Discover & Map Data"`.

---

### Screen 3: Step 2 — Discover & Map Canonical Data (`components/connect/DiscoverMapView.tsx`)

1. **Purpose:** Inspect discovered OCI + HRIS entities, review AI-suggested field mappings, edit canonical targets, approve mappings with traceable attribution, and inspect sample records.
2. **Visible UI Elements & Exact Text:**
   - **Header:** `"Step 2: Discover & Map Canonical Data"`, CTAs `"Approve {aiSuggestedCount} AI Suggestions"` and `"Next: Create Tests"`.
   - **Entity Selector Tabs (horizontally scrollable, `no-scrollbar`):** `Identity (9)`, `Employee (9)`, `Group (5)`, `Membership (14)`, `AccessPolicy (3)`, `AuditEvent (142)`.
   - **Health Guardrail Banner:** Shown when `health === "missing_permission"` (red) or `"stale"` (amber, shown on `AccessPolicy`).
   - **Canonical Field Mappings Card:** Desktop table + Mobile cards showing Source Field (`REQUIRED` / `OPTIONAL` badge), editable Canonical Field input, Sample Value, Status (`Approved` + `By {approvedBy} • {date}`, `AI Proposal • {confidence}% (Unapproved)`, or `Required Unmapped` / `Optional Unmapped`), and `Approve` button.
   - **Sample Normalized Records Card:** Heading `"Sample Normalized Records ({sampleRecords.length} sampled of {recordCount} total source records)"` (e.g., `5 sampled of 14 total source records` for `Membership`), with `"JSON View"` / `"Table View"` toggle.

---

### Screen 4: Step 3 — Custom Test Builder & Validation (`components/connect/TestBuilderView.tsx`)

1. **Purpose:** Select prebuilt V1 tests or create custom tests, draft rules from natural language, configure the Approved Access Baseline and HRIS joins, simulate rules against sample records, and publish versioned rules.
2. **Dependency-Aware Publishing Validation:**
   - Computes `usedDependencies` from `draft.conditions` (on `draft.entityType`) and `draft.join` (`sourceKey` on `draft.entityType`; `targetKey` and `matchConditionField` on `draft.join.targetEntity`).
   - **Expected behaviour:**
     1. Unapproved **required** fields used by the selected test block publishing (`canPublish = false`).
     2. Unapproved **optional** fields do not block publishing.
     3. Unrelated fields (e.g., `Employee.department` and `Employee.manager_id` on `test-oci-1`) do **not** block publishing.
     4. Warning banner identifies the exact unapproved required mappings.
     5. `"Review Mappings"` navigates to `"discover"` and automatically selects the entity with the unapproved dependency.
     6. `"Simulate Against Sample Records"` runs in draft mode and displays an `"Unapproved Dependencies"` warning callout if any used mapping (required or optional) is unapproved.
3. **Other Key Elements:**
   - **AI Rule Drafter:** Natural-language textarea + 3 quick-fill chips + `"Draft Rule Proposal"`.
   - **Customer-Managed Approved Access Baseline (for `Membership` / `usesBaseline` tests):** Editable `Approved Privileged Groups`, `Approved Users or Roles`, `Baseline Owner`, `Last Review Date`, and `"Clear Baseline (Test Inconclusive)"`.
   - **Version History Modal:** Lists `versions[]` with version badge, timestamp, changelog, and approver.

---

### Screen 5: Step 4 — Execute, Manage & Audit Evidence (`components/connect/EvidenceRunsView.tsx`)

1. **Purpose:** Run all active tests on demand, filter results by outcome, inspect versioned evidence snapshots & side-by-side HRIS/OCI correlations, and export JSON evidence bundles.
2. **Visible UI Elements & Exact Text:**
   - **Header:** `"Step 4: Execute, Manage & Audit Evidence"`, subtitle `"...and versioned source data snapshot."`, buttons `"Export Audit Bundle (JSON)"` and `"Execute All Tests Now"`.
   - **Section Heading & Filter Pills:** `"Versioned Evidence Snapshots"` + `"All ({results.length})"`, `"Fail ({failCount})"`, `"Pass ({passCount})"`, `"Inconclusive ({incCount})"`.
   - **Result Cards:** Outcome icon, test name, outcome badge, version badge, reasoning, execution timestamp, `demo-hash:...` evidence hash, `"SOC 2 {c}"` tags, `"Inspect Evidence ({findings.length})"` button, and single-result `Download` button.
   - **Detailed Evidence Inspection Modal (`maxWidth="4xl"`):** Shows outcome/version, `demo-hash:...`, rule conditions applied, side-by-side `OCI Identity Record (Matched on email)` vs `Rippling HRIS Employee Record` for terminated employee findings, separate `Unmatched & Ambiguous Identities` section, and `"Download Evidence JSON"`.

---

## A. Complete Component Inventory

| File Path | Role |
| :--- | :--- |
| `app/page.tsx` | Root state container & tab router |
| `app/layout.tsx` | Root HTML/body, loads `Fustat` local variable font |
| `app/globals.css` | Tailwind v4 config, `.plate-card`, `.no-scrollbar` |
| `components/layout/Header.tsx` | Sticky top bar, scope menu, scrollable tabs, `DEMO ENVIRONMENT` badge, notifications, mobile drawer |
| `components/ui/AuditmeeBrand.tsx` | Text-only `"auditmee"` brand mark |
| `components/ui/Button.tsx` | Button variants & loading spinner |
| `components/ui/Badge.tsx` | Status/severity pills |
| `components/ui/Input.tsx` | Labeled text/date input |
| `components/ui/Modal.tsx` | Responsive bottom-sheet/centered modal |
| `components/connect/OverviewView.tsx` | Executive dashboard & workflow launcher |
| `components/connect/ConnectOciView.tsx` | OCI IAM guide, permission checks, Mock Vault form |
| `components/connect/DiscoverMapView.tsx` | Entity explorer, mapping approval table/cards, sample inspector |
| `components/connect/TestBuilderView.tsx` | Test list, AI drafter, rule builder, baseline editor, simulator, history modal |
| `components/connect/EvidenceRunsView.tsx` | Outcome filters, versioned evidence snapshots, detailed inspection modal, JSON export |

---

## B. Navigation & Workflow Diagram

```mermaid
flowchart LR
    H["Header / Mobile Drawer (DEMO ENVIRONMENT)"] --> OV["Overview Dashboard"]
    H --> S1["1. Connect Cloud"]
    H --> S2["2. Discover & Map"]
    H --> S3["3. Test Builder"]
    H --> S4["4. Evidence & Runs"]

    OV -->|"Step 1"| S1
    OV -->|"Step 2"| S2
    OV -->|"Open Test Builder / Step 3"| S3
    OV -->|"Run Test Suite / View Results"| S4

    S1 -->|"Next: Discover & Map Data"| S2
    S2 -->|"Next: Create Tests"| S3
    S3 -->|"Review Mappings (jumps to entity)"| S2
    S3 -->|"Next: Run & Evidence"| S4
```

---

## C. Mock Data Dictionary & Record Counts

| Entity | Source Resource | Total Source Records (`recordCount`) | Sampled Records (`sampleRecords.length`) | Health |
| :--- | :--- | :---: | :---: | :--- |
| `Identity` | `oci.identity.users` | 9 | 9 | `healthy` (or `missing_permission` when toggled) |
| `Employee` | `rippling.hris.employees` | 9 | 9 | `healthy` |
| `Group` | `oci.identity.groups` | 5 | 5 | `healthy` |
| `Membership` | `oci.identity.user_group_memberships` | 14 | 5 | `healthy` |
| `AccessPolicy` | `oci.identity.policies` | 3 | 3 | `stale` (`>72h`) |
| `AuditEvent` | `oci.audit.events` | 142 | 3 | `healthy` |
| **Total** | **6 canonical entities** | **182** | **34** | — |

---

## D. Test Rule Definitions & Deterministic Execution Logic (`lib/rules-engine.ts`)

| Test ID | Name | Required Field Dependencies | SOC 2 | Initial Outcome |
| :--- | :--- | :--- | :--- | :--- |
| `test-oci-1` | Terminated Employees with Active OCI Accounts | `Identity.status`, `Identity.email`, `Employee.email`, `Employee.employment_status` | `CC6.2`, `CC6.3` | **Fail (2)** (`j.rodriguez`, `k.wilson`) + 2 match issues (`svc-terraform-ci` unmatched, `alex.m` ambiguous) |
| `test-oci-2` | Privileged Group Memberships Exceeding Approved List | `Membership.is_privileged_group` (optional/unmapped), `ApprovedAccessBaseline` | `CC6.1`, `CC6.3` | **Fail (1)** (`d.kim@acme.io`) |
| `test-oci-3` | Privileged Users Without MFA Enrollment | `Identity.is_privileged` (unmapped), `Identity.mfa_enabled` (optional AI suggestion) | `CC6.1` | **Fail (1)** (`d.kim@acme.io`) |
| `test-oci-4` | OCI Audit Event Stream Active | `AuditEvent.stream_active` | `CC7.2` | **Pass (0)** |
| `test-oci-5` | Tenancy IAM Policy MFA Condition Coverage | `AccessPolicy.enforces_mfa` | `CC6.1` | **Inconclusive** (`AccessPolicy.health === "stale"`) |

---

## E. State Transition Diagrams

```mermaid
stateDiagram-v2
    [*] --> connected : Initial Mock State
    connected --> validating : Submit Credential Form
    validating --> connected : 650ms (Full Permissions)
    validating --> degraded : 650ms (Missing Perm Toggled)
    connected --> degraded : Simulate Missing Permission
    degraded --> connected : Restore Full Permissions
    connected --> not_configured : Disconnect
    degraded --> not_configured : Disconnect
    not_configured --> validating : Submit Credential Form
```

```mermaid
stateDiagram-v2
    [*] --> ai_suggested : AI Proposal / Edited Canonical Field
    [*] --> unmapped : Cleared Canonical Field
    ai_suggested --> approved : Human Approves
    unmapped --> approved : Human Approves
    approved --> ai_suggested : User Edits Canonical Field
    approved --> unmapped : User Clears Canonical Field
```

---

## F. Remaining Known Limitations

1. **No Persistence:** All state changes (credential updates, mapping approvals, custom tests, baseline edits) reset on page refresh.
2. **No Background Scheduler:** Test `schedule` (`daily`, `every_6h`, `weekly`) is metadata only; execution is manual.
3. **SOC 2 / ISO Control Tag Editing:** Test Builder inherits `soc2Controls` and `isoControls` from templates or AI drafts; there is no UI input to add/remove control tags.
4. **`in` / `not_in` Operators:** Supported in `lib/rules-engine.ts`, but the Test Builder condition dropdown exposes only `equals`, `not_equals`, `is_true`, `is_false`, and `contains`.
5. **Mobile Mapping Card Detail:** On `< md` screens, the `Discover & Map` card view omits the `Required`/`Optional` badge and `approvedBy`/`approvedAt` attribution shown in the desktop table.
