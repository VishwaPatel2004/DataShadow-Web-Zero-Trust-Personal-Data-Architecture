# DataShadow Web — Zero-Trust Personal Data Architecture

> **SNH'26 Web Development Track Flagship Entry**  
> Browser-first **Smart FinHealth & Benefit Eligibility Advisor** demonstrating how sensitive personal, financial, and clinical data remains strictly local inside the user's browser while delivering global cohort benchmarking and policy matching over privacy-preserving derived feature vectors.
>
> 📄 **Judges & Evaluators:** See [`SUBMISSION.md`](SUBMISSION.md) for the complete requirement-to-file matrix, Mermaid architecture diagram, timed 2.5-minute demo script, and official SNH'26 disclosures—or use the built-in **60-Second Judge Demo Guide** banner directly at the top of the live app!

---

## 1. Zero-Trust Architecture Overview

Traditional web apps ship raw forms (full names, SSNs, exact salaries, street addresses, medical notes) directly to backend APIs, turning server databases into high-value breach targets. **DataShadow Web** inverts this trust boundary:

```mermaid
flowchart LR
    Vault["Browser Vault (IndexedDB Raw PII)"] --> Classifier["Classifier (STRICT_LOCAL | DERIVABLE | PUBLIC)"]
    Classifier --> Router["Execution Router (ONLINE | Slow 2G | OFFLINE)"]
    Router -->|"HYBRID_MINIMIZED"| Worker["Web Worker (90%+ Byte Reduction + Salted SHA-256)"]
    Router -->|"LOCAL_ONLY"| Offline["IndexedDB Cached Rules + Sync Queue"]
    Worker -->|"Client Egress Guard"| API["Zero-Trust Next.js API (HTTP 400 on Raw PII)"]
    API -->|"Abstract Percentiles & Policies"| Reconstruct["Client Reconstructor + X-Ray UI"]
    Offline --> Reconstruct
```

### Key Architectural Modules
| Module | Responsibility |
| --- | --- |
| [`src/lib/privacy/classifier.ts`](src/lib/privacy/classifier.ts) | Combines schema metadata + runtime regex/heuristics (SSN/National ID, email, phone, street/GPS, ICD-10/Rx notes, raw currency/biometrics) to classify fields into `STRICT_LOCAL`, `DERIVABLE`, or `PUBLIC`. |
| [`src/lib/privacy/router.ts`](src/lib/privacy/router.ts) | Automatic Execution Router selecting `LOCAL_ONLY`, `HYBRID_MINIMIZED`, or `REMOTE_FALLBACK` from sensitivity score, benchmark requirements, and simulated connectivity (`ONLINE`, `DEGRADED`, `OFFLINE`). |
| [`src/workers/compute.worker.ts`](src/workers/compute.worker.ts) & [`src/lib/privacy/transformer.ts`](src/lib/privacy/transformer.ts) | Dedicated Web Worker transforming raw data into z-scores, coarse brackets (`bracket_1`..`5`), boolean threshold proofs, and salted SHA-256 hashes; achieves **90%+ byte reduction** on rich clinical/financial profiles and enforces `assertClientEgressSafe()` before any `fetch()`. |
| [`src/app/api/evaluate/route.ts`](src/app/api/evaluate/route.ts), [`src/app/api/aggregate/route.ts`](src/app/api/aggregate/route.ts) & [`src/lib/privacy/serverGuard.ts`](src/lib/privacy/serverGuard.ts) | Zero-Trust Next.js API firewall rejecting any raw PII with `HTTP 400 ZERO_TRUST_PII_DETECTED`, evaluating global percentiles & subsidies on minimized vectors, and pre-seeding 3 cold-start anonymized cohort records for stateless serverless breach audits. |
| [`src/lib/privacy/reconstructor.ts`](src/lib/privacy/reconstructor.ts) | Re-combines abstract server benchmark results (or local cached benchmark evaluations) with local vault identity and exact financial/clinical numbers inside the browser. |
| [`src/lib/storage/offlineQueue.ts`](src/lib/storage/offlineQueue.ts) | IndexedDB (`idb`) storage for the local vault profile, cached global benchmark ruleset for 100% offline/2G operation, and deferred minimized sync queue. |
| [`src/components/DemoWalkthroughBar.tsx`](src/components/DemoWalkthroughBar.tsx) & [`src/components/XRayInspector.tsx`](src/components/XRayInspector.tsx) | 1-click **Judge 60-Second Walkthrough Guide** + 3-column **DataShadow X-Ray** inspector with Copy-JSON controls, live Rogue PII Attack verification, and **Simulate Server Breach** DB dump. |

---

## 2. Getting Started & Verification

### Prerequisites
- **Node.js** `>= 20.x` and **npm** `>= 10.x`

### Install Dependencies
```bash
npm install
```

### Run Development Server
```bash
npm run dev
# Or on Windows using the local portable Node.js runtime:
.\start-dev.cmd
```
Open `http://localhost:3000` in your browser and click through **Steps 1 → 4** in the top **Judge Demo Guide** banner to verify all capabilities in 60 seconds.

### Run Strict Typecheck, Automated Tests & Production Build
```bash
npm run typecheck
npx vitest run
npm run build
```

### Cloud Deployment (Vercel / Render / Node)
- Zero environment variables or external databases required.
- `.gitignore` and `tsconfig.json` exclude local `.tools/` binaries and `_legacy_prototype/` archives so standard cloud builds (`npm install && npm run build`) succeed out of the box.
- Stateless serverless cold starts on `/api/aggregate` come pre-seeded with 3 anonymized cohort benchmark vectors (`COLD_START_COHORT_SEEDS` in `serverGuard.ts`) so **Simulate Server Breach** immediately displays realistic multi-user minimized records.

---

## 3. SNH'26 Third-Party & AI Tools Disclosure

In compliance with **SNH'26 Hackathon** transparency and attribution guidelines, the following open-source libraries, browser standards, and AI engineering tools were used in building **DataShadow Web**:

### Open-Source Frameworks & Libraries
- **Next.js 15 (App Router) & React 19** (`MIT`) — Full-stack TypeScript frontend and Zero-Trust API route handlers (`/api/evaluate`, `/api/aggregate`).
- **Tailwind CSS** (`MIT`) — Responsive dark-mode X-Ray inspector and advisor interface styling.
- **Lucide React** (`ISC`) — Security, network, financial, and biometric telemetry icons.
- **`idb`** (`ISC`) — Lightweight typed Promise wrapper around browser **IndexedDB** for local vault storage, offline benchmark caching, and deferred sync queueing.
- **Web Platform APIs** — Native **Web Workers API** (`compute.worker.ts`) for isolated off-main-thread feature transformation and **Web Crypto API** (`crypto.subtle.digest('SHA-256', ...)`) for local salted cohort hashing.
- **Vitest & `fake-indexeddb`** (`MIT`) — Automated unit and API security test suite verifying classification, 90%+ byte reduction, offline routing, cold-start cohort seeding, and `HTTP 400` server PII rejection.

### AI Tools Usage Disclosure
- **Google DeepMind Antigravity (AI Pair-Programming Assistant)** — Used under developer direction and architectural review to scaffold TypeScript interfaces, draft privacy classification heuristics, structure Next.js App Router components, and generate Vitest unit test cases enforcing the zero-PII egress/ingress invariants codified in [`.agent/rules/architecture-rules.md`](.agent/rules/architecture-rules.md). All domain logic, zero-trust security boundaries, and verification tests were validated locally via `npm run typecheck`, `npx vitest run`, and `npm run build`.
