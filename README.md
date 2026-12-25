# auditmee Custom Connect

Interactive product prototype for **auditmee Custom Connect** — a self-service framework that lets compliance teams connect unsupported tools (starting with **Oracle Cloud Infrastructure (OCI)**), normalize data into auditmee's canonical data model, and execute deterministic automated compliance tests.

> **Demo Environment Notice:** This is a client-side Next.js prototype using seeded/mock OCI and Rippling HRIS data. No production backend, database, vault encryption, or external API calls are implemented. See [IMPLEMENTATION_SPEC.md](./IMPLEMENTATION_SPEC.md) for full details.

## Key Workflows

1. **Overview Dashboard:** Summary of ingested mock records (`182` total across 6 canonical entities), mapping approval coverage, active tests, SOC 2 Type II criteria coverage (`CC6.1–CC7.2`), and prebuilt V1 OCI tests.
2. **Step 1 — Connect Cloud (OCI):** Guided read-only IAM policy setup, Mock Vault credential UI (`.pem` file name capture / masked input), API permission health checks, and missing-permission simulation.
3. **Step 2 — Discover & Map Canonical Data:** Explore 6 canonical entities (`Identity`, `Employee`, `Group`, `Membership`, `AccessPolicy`, `AuditEvent`), review AI-suggested field mappings, approve required/optional mappings with traceable attribution, and inspect sampled vs. total source records.
4. **Step 3 — Custom Test Builder & Validation:** Select prebuilt V1 tests or create custom tests, draft rules from natural language, configure the customer-managed Approved Access Baseline, set up HRIS cross-integration joins, simulate against sample records with dependency-aware publishing validation, and inspect version history.
5. **Step 4 — Execute, Manage & Audit Evidence:** Run all active tests with completion toast feedback, filter by `Pass` / `Fail` / `Inconclusive`, inspect side-by-side OCI vs. HRIS records and unmatched/ambiguous identities, and export JSON evidence bundles.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npx tsc --noEmit
npx next build --webpack
npm run start
```

## Tech Stack

- **Framework:** Next.js 16.4.6 (App Router) + React 19
- **Styling:** Tailwind CSS v4 + `Fustat` local variable font
- **Icons:** `lucide-react`
- **Documentation:** [IMPLEMENTATION_SPEC.md](./IMPLEMENTATION_SPEC.md)

---

Made by Sourabh, ChatGPT 6 and Gemini 4 Hydrogen  
for auditmee
