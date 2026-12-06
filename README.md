# DataShadow Web — Zero-Trust Personal Data Architecture

![DataShadow Web — Zero-Trust Personal Data Architecture Hero](./public/images/hero-zero-trust.jpg)

> **SNH'26 Web Development Track — Flagship Entry**  
> A production-grade, browser-first **Smart FinHealth & Benefit Eligibility Advisor** proving that web applications can deliver rich, personalized financial and healthcare intelligence while keeping **100% of raw personal, financial, and clinical PII sealed inside the user's browser**.

- **Live Cloud Deployment (Render):** [https://datashadow-web-zero-trust-personal-data.onrender.com/](https://datashadow-web-zero-trust-personal-data.onrender.com/)
- **Presentation Deck (View Inline on GitHub — `.pdf`):** [`DataShadow_Web_SNH26_Presentation.pdf`](./DataShadow_Web_SNH26_Presentation.pdf)
- **Presentation Deck (`.pptx` — Live Web Viewer / Download):** [View `.pptx` Online](https://view.officeapps.live.com/op/view.aspx?src=https%3A%2F%2Fraw.githubusercontent.com%2FVishwaPatel2004%2FDataShadow-Web-Zero-Trust-Personal-Data-Architecture%2Fmain%2FDataShadow_Web_SNH26_Presentation.pptx) · [Download `.pptx`](./DataShadow_Web_SNH26_Presentation.pptx)
- **Official Submission & Demo Script:** [`SUBMISSION.md`](./SUBMISSION.md)
- **Engineering & Security Invariants:** [`.agent/rules/architecture-rules.md`](./.agent/rules/architecture-rules.md)

---

## Table of Contents
1. [Problem Statement & Zero-Trust Vision](#1-problem-statement--zero-trust-vision)
2. [60-Second Interactive Judge Walkthrough](#2-60-second-interactive-judge-walkthrough)
3. [End-to-End System Architecture & Project Structure](#3-end-to-end-system-architecture--project-structure)
4. [All 6 Core Capabilities & Visual Proof](#4-all-6-core-capabilities--visual-proof)
5. [Zero-Trust API Reference](#5-zero-trust-api-reference)
6. [Tech Stack](#6-tech-stack)
7. [Local Setup, Testing & Cloud Deployment](#7-local-setup-testing--cloud-deployment)
8. [SNH'26 Third-Party & AI Tools Disclosure](#8-snh26-third-party--ai-tools-disclosure)

---

## 1. Problem Statement & Zero-Trust Vision

| Dimension | Legacy Centralized Web Apps | DataShadow Web (Zero-Trust Architecture) |
| --- | --- | --- |
| **Where Raw PII Lives** | Uploaded via `POST` forms directly into backend databases | Sealed exclusively inside browser memory & local **IndexedDB** |
| **Network Payload** | Raw names, SSNs, exact salaries, GPS addresses, clinical Rx notes | **90.48% smaller** derived vector: brackets, z-scores, boolean proofs & salted `SHA-256` |
| **Server Trust Model** | Trusted monolith (single breach leaks millions of identities) | **Untrusted Zero-Trust Zone** (`HTTP 400` firewall rejects any raw PII; DB holds `0` PII) |
| **Personalization** | Computed on raw server records | Reconstructed locally in browser by merging abstract policy IDs + local vault data |
| **Offline / Slow 2G** | Hard failure when APIs time out | Seamless auto-fallback to `LOCAL_ONLY` IndexedDB cached rules + deferred sync queue |

---

## 2. 60-Second Interactive Judge Walkthrough

Open **[https://datashadow-web-zero-trust-personal-data.onrender.com/](https://datashadow-web-zero-trust-personal-data.onrender.com/)** and click through the **Judge Demo Guide** banner at the top of the workspace:

1. **Step 1 — Load Sensitive Persona:** Loads *Eleanor Vance-Kowalski (Medical Expense Case)* and spotlights `STRICT_LOCAL` lock badges on Name, SSN, Email, Phone, Street/GPS Address, and Clinical Notes in Column 1.
2. **Step 2 — Inspect Edge Minimization:** Spotlights the dedicated Web Worker (`0.6 ms`) compressing `4,861 B` of raw vault data down to `463 B` (**`90.48% Minimized`**) with a salted `SHA-256` cohort commitment (`ds_...`).
3. **Step 3 — Test Offline Continuity:** Switches network simulation to **`OFFLINE`**, automatically shifting `HYBRID_MINIMIZED` to **`LOCAL_ONLY`** via IndexedDB cached benchmark rules (`0 B` wire bytes) and queuing the minimized vector locally.
4. **Step 4 — Simulate Breach & PII Attack:** Reconnects `ONLINE` (auto-flushing the IndexedDB queue), opens the red **SERVER DB EXFILTRATION DUMP** proving `0` leaked PII fields across multi-user records, and fires a diagnostic unminimized probe verifying live **`HTTP 400 ZERO_TRUST_PII_DETECTED`** rejection.

---

## 3. End-to-End System Architecture & Project Structure

![DataShadow Web End-to-End Zero-Trust Data Flow](./public/images/architecture-flow.png)

```mermaid
flowchart TD
    subgraph Client["Trusted Client Zone (User Browser)"]
        Input["Persona Presets & Live Input Editor"] --> Vault["IndexedDB Local Vault (Raw PII Sealed)"]
        Vault --> Classifier["1. Sensitive-Data Classifier (STRICT_LOCAL | DERIVABLE | PUBLIC)"]
        Classifier --> Router["2. Execution Router (Sensitivity + Benchmark Need + Network)"]
        Vault --> Worker["3. Dedicated Web Worker (Z-Scores, Brackets, SHA-256, Boolean Proofs)"]
        Worker --> Router
        Router -->|"OFFLINE / Slow 2G (LOCAL_ONLY)"| IDBCache["IndexedDB Cached Rules & Sync Queue"]
        IDBCache --> Reconstructor["5. Client Reconstructor (Exact $ Action Plan)"]
        Router -->|"ONLINE (HYBRID_MINIMIZED)"| Egress["Client Egress Firewall (assertClientEgressSafe)"]
    end

    subgraph Cloud["Untrusted Zero-Trust Cloud Zone (Next.js App Router)"]
        Egress -->|"463 B Derived JSON Over HTTPS"| Guard["4. Zero-Trust Server Guard (serverGuard.ts)"]
        Guard -->|"Any Raw PII Key/Pattern/Magnitude"| Block["HTTP 400 ZERO_TRUST_PII_DETECTED"]
        Guard -->|"Verified Minimized Vector"| Eval["Global Percentile & Subsidy Policy Engine (/api/evaluate)"]
        Eval --> Ledger["Breach-Proof Cohort Ledger (/api/aggregate)"]
        Eval -->|"Abstract Percentiles + Policy IDs"| Reconstructor
    end

    Vault -->|"Local Name, Exact $, Clinical Context"| Reconstructor
    Reconstructor --> UI["6. DataShadow X-Ray 3-Column Dashboard"]
    Ledger -.->|"Simulate Server Breach"| UI
```

### Repository Structure
```text
Hackthon/
├── .agent/rules/
│   └── architecture-rules.md            # Strict TypeScript & Zero-PII egress/ingress invariants
├── public/images/                       # Project images (rendered on GitHub & served statically by Next.js)
│   ├── hero-zero-trust.jpg
│   ├── architecture-flow.png
│   ├── minimization-chart.png
│   ├── live-xray-dashboard.png
│   ├── breach-immunity.jpg
│   └── live-breach-and-report.png
├── src/
│   ├── lib/
│   │   ├── privacy/
│   │   │   ├── types.ts                 # Nominal RawPersonalProfile vs MinimizedFeatureVector contracts
│   │   │   ├── presets.ts               # 3 realistic personas + national FinHealth policy ruleset
│   │   │   ├── classifier.ts            # [Req 1] Schema metadata + regex/heuristic PII classifier
│   │   │   ├── router.ts                # [Req 2] Automatic Execution Router (LOCAL_ONLY | HYBRID_MINIMIZED | REMOTE_FALLBACK)
│   │   │   ├── transformer.ts           # [Req 3] Z-scores, brackets, SHA-256, byte math & client egress firewall
│   │   │   ├── reconstructor.ts         # [Req 4] Local vault + abstract policy report synthesizer
│   │   │   ├── serverGuard.ts           # [Req 4] Recursive HTTP 400 PII firewall & cold-start cohort ledger
│   │   │   └── __tests__/
│   │   │       └── privacy.test.ts      # 9 automated Vitest security, minimization & offline tests
│   │   └── storage/
│   │       └── offlineQueue.ts          # [Req 5] IndexedDB (idb) vault, benchmark cache & deduplicated sync queue
│   ├── workers/
│   │   └── compute.worker.ts            # [Req 3] Isolated Web Worker for off-main-thread transformation
│   ├── app/
│   │   ├── api/evaluate/route.ts        # Zero-Trust evaluation endpoint (HTTP 400 on raw PII)
│   │   ├── api/aggregate/route.ts       # Cohort aggregation & Server Breach Simulation dump endpoint
│   │   ├── layout.tsx & globals.css     # App shell & dark cyber telemetry styling
│   │   └── page.tsx                     # Reactive pipeline orchestration & Web Worker lifecycle hook
│   └── components/
│       ├── DemoWalkthroughBar.tsx       # 1-Click 4-step Judge Demo Guide
│       ├── ConnectivityBar.tsx          # Online / Slow 2G / Offline simulator + IDB Queue sync pill
│       ├── PersonaInputPanel.tsx        # Freelancer, Salaried & Medical Case presets + live editor
│       ├── XRayInspector.tsx            # [Req 6] 3-Column Live X-Ray Inspector + Breach & Attack simulators
│       └── FinHealthReportCard.tsx      # Locally reconstructed personalized subsidy & action plan UI
├── DataShadow_Web_SNH26_Presentation.pdf   # Inline GitHub-renderable slide deck
├── DataShadow_Web_SNH26_Presentation.pptx  # PowerPoint presentation deck
├── SUBMISSION.md
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

---

## 4. All 6 Core Capabilities & Visual Proof

### 4.1 Sensitive-Data Classification Engine ([`src/lib/privacy/classifier.ts`](./src/lib/privacy/classifier.ts))
Combines **schema metadata lookup** with **runtime regex and value heuristics** (catching SSNs, emails, phone numbers, street/GPS coordinates, ICD-10/Rx medication notes, and 5-digit ZIPs even if placed inside arbitrary unknown keys):
- **`STRICT_LOCAL` (Rose Lock):** `fullName`, `nationalId`, `email`, `phone`, `exactAddress`, `medicalNotes` — *100% stripped; never leaves browser memory/IndexedDB.*
- **`DERIVABLE` (Amber Transform):** `annualIncome`, `monthlyDebt`, `liquidSavings`, `creditScore`, `age`, `bmi`, `systolicBp`, `diastolicBp`, `monthlyMedicalSpend`, `zipCode` — *transformed into coarse non-reversible primitives inside the Web Worker.*
- **`PUBLIC` (Emerald Globe):** `employmentType`, `householdSizeBracket`, `requestedProgramCategory` — *validated against strict categorical enums.*

### 4.2 Computation Classifier & Execution Router ([`src/lib/privacy/router.ts`](./src/lib/privacy/router.ts))
Evaluates **(a)** composite sensitivity score (`0–100`), **(b)** requirement for global cohort benchmarks, and **(c)** live network state (`ONLINE`, `DEGRADED` / Slow 2G, `OFFLINE`):
- **`HYBRID_MINIMIZED`:** High sensitivity (`89/100`) + Global benchmarks needed + `ONLINE` → strips PII in Web Worker and transmits only the `463 B` derived vector.
- **`LOCAL_ONLY`:** Pure local ratio check **OR** automatic fallback whenever network is `Restricted / Slow 2G` (`DEGRADED`) or `OFFLINE` → evaluates locally via IndexedDB cached rules (`0 B` transmitted).
- **`REMOTE_FALLBACK`:** Public catalog lookup (`0` sensitive fields) when `ONLINE`.

### 4.3 Dedicated Web Worker & 90.48% Byte Minimization ([`compute.worker.ts`](./src/workers/compute.worker.ts) & [`transformer.ts`](./src/lib/privacy/transformer.ts))

![Payload Byte Minimization Across Workflows](./public/images/minimization-chart.png)

Inside an isolated Web Worker thread (`0.6 ms` execution), raw personal metrics are converted into non-reversible mathematical representations:
- **Salted Cryptographic Cohort Commitment:** `SHA-256(salt :: digits(nationalId) :: lower(email))` → `ds_a5bbeba7844308a454867379` (enables anonymous server deduplication without identity exposure).
- **Coarse Brackets & Z-Scores:** `$46,200` income → `bracket_2` + `incomeZScore: -0.74`; `$780/mo` medical spend → `medicalBurdenZScore: 1.71`; `60647` ZIP → `606xx`.
- **Boolean Threshold Proofs:** `debtToIncomeSafe: false`, `severeDebtStressFlag: true`, `emergencyRunwayAdequate: false`, `highMedicalBurdenFlag: true`, `cardiometabolicRiskElevated: true`.

### 4.4 Live 3-Column "DataShadow X-Ray" Transparency Dashboard ([`XRayInspector.tsx`](./src/components/XRayInspector.tsx))

![Live DataShadow X-Ray 3-Column Inspector on Render](./public/images/live-xray-dashboard.png)

*Live capture from `https://datashadow-web-zero-trust-personal-data.onrender.com/` showing Column 1 (`4,861 B` Raw Browser Vault with `STRICT_LOCAL` locks), Column 2 (`HYBRID_MINIMIZED` router & `90.48%` byte reduction), and Column 3 (`463 B` outbound HTTPS JSON).*

### 4.5 Dual Zero-Trust Firewalls, Breach Immunity & Client Reconstruction

![Breach Immunity by Design](./public/images/breach-immunity.jpg)

DataShadow Web enforces **four independent layers of PII defense**:
1. **Compile-Time Nominal Types ([`types.ts`](./src/lib/privacy/types.ts)):** `RawPersonalProfile` (`__boundary: 'RAW_LOCAL_VAULT'`) and `MinimizedFeatureVector` (`__boundary: 'MINIMIZED_DERIVED_VECTOR'`) cannot be mixed under `tsc --noEmit` (`strict: true`).
2. **Client Egress Gate ([`transformer.ts`](./src/lib/privacy/transformer.ts)):** `assertClientEgressSafe()` inspects every outbound payload *before* `fetch()` and throws `ClientEgressSecurityError` if any prohibited key or PII regex is present.
3. **Zero-Trust Server Firewall ([`serverGuard.ts`](./src/lib/privacy/serverGuard.ts)):** `/api/evaluate` and `/api/aggregate` recursively scan untrusted JSON for raw keys, SSN/email/phone/GPS/clinical patterns, and unnormalized magnitudes (`|x| > 10`), returning **`HTTP 400 ZERO_TRUST_PII_DETECTED`**.
4. **Breach-Proof Ledger & Local Reconstruction ([`reconstructor.ts`](./src/lib/privacy/reconstructor.ts)):** Even a complete server database dump exposes **zero names, SSNs, emails, salaries, or clinical notes**, while the browser locally re-combines abstract server policy matches (`P5`, `POL-MED-CAP-01`) with vault data to render Eleanor's exact **`$6,225/yr`** relief plan:

![Live Server Breach Exfiltration Dump & Reconstructed FinHealth Report](./public/images/live-breach-and-report.png)

### 4.6 Restricted Connectivity & Offline Resilience ([`offlineQueue.ts`](./src/lib/storage/offlineQueue.ts))
- Built-in **Connectivity Simulator** (`Online`, `Restricted / Slow 2G`, `Offline`).
- Automatically persists the active vault profile, caches global FinHealth benchmark rulesets in **IndexedDB** (`idb`), deduplicates queued minimized vectors by `anonCohortHash` while offline, and auto-flushes queued vectors to `/api/aggregate` when connectivity returns to `Online`.

---

## 5. Zero-Trust API Reference

### `POST /api/evaluate`
Evaluates a single `MinimizedFeatureVector` against national FinHealth percentiles and subsidy policies.

**Valid Minimized Request (`463 B`):**
```json
{
  "schemaVersion": "1.0",
  "anonCohortHash": "ds_a5bbeba7844308a454867379",
  "incomeBracket": "bracket_2",
  "incomeZScore": -0.74,
  "medicalBurdenZScore": 1.71,
  "ageBand": "50_64",
  "creditTier": "near_prime",
  "regionPrefix": "606xx",
  "debtToIncomeSafe": false,
  "severeDebtStressFlag": true,
  "emergencyRunwayAdequate": false,
  "highMedicalBurdenFlag": true,
  "cardiometabolicRiskElevated": true,
  "employmentType": "contract",
  "householdSizeBracket": "2_3",
  "requestedProgramCategory": "medical_relief"
}
```

**Rogue Raw-PII Request → `HTTP 400 Bad Request`:**
```json
{
  "ok": false,
  "error": "ZERO_TRUST_PII_DETECTED",
  "message": "Security Violation: Zero-Trust Server rejected payload containing raw PII or unminimized sensitive fields.",
  "violations": [
    {
      "path": "nationalId",
      "reason": "Zero-Trust Firewall rejected raw sensitive key \"nationalId\".",
      "ruleType": "PROHIBITED_KEY"
    }
  ]
}
```

### `GET /api/aggregate` & `POST /api/aggregate`
- **`POST`:** Accepts batch `{ "vectors": [...] }` from the IndexedDB offline sync queue (enforcing the exact same `HTTP 400 ZERO_TRUST_PII_DETECTED` check on every item).
- **`GET`:** Returns cohort aggregate statistics and the live server ledger snapshot (`breachSimulationProof` confirming `0` raw PII fields stored; pre-seeded on cold start with 3 anonymized cohort records for stateless serverless deployments).

---

## 6. Tech Stack

- **Frontend & App Shell:** Next.js 15 (App Router), React 19, TypeScript 5.8 (`strict: true`), Tailwind CSS, Lucide Icons
- **Isolated Edge Compute:** Native Web Workers API (`compute.worker.ts`) + Web Crypto API (`crypto.subtle.digest('SHA-256', ...)`)
- **Offline-First Local Persistence:** IndexedDB via `idb` v8 (with deterministic in-memory fallback for headless SSR/test runtimes)
- **Zero-Trust Backend:** Next.js Route Handlers (`/api/evaluate`, `/api/aggregate`) deployed on **Render**
- **Automated Verification:** Vitest + `fake-indexeddb`

---

## 7. Local Setup, Testing & Cloud Deployment

### Prerequisites
- **Node.js** `>= 20.x` and **npm** `>= 10.x`

### Install & Run Locally
```bash
npm install
npm run dev
# Or on Windows using the bundled portable runtime:
.\start-dev.cmd
```
Open `http://localhost:3000` in your browser.

### Run Typecheck, Security Test Suite & Production Build
```bash
npm run typecheck     # tsc --noEmit -> 0 errors (strict: true)
npx vitest run        # 9/9 automated privacy, offline & HTTP 400 security tests
npm run build         # Production Next.js App Router + Web Worker bundle
```

### Automated Test Coverage ([`src/lib/privacy/__tests__/privacy.test.ts`](./src/lib/privacy/__tests__/privacy.test.ts))
1. Schema classification across `STRICT_LOCAL`, `DERIVABLE`, and `PUBLIC` fields.
2. Heuristic/regex detection of rogue SSNs, emails, GPS addresses, clinical notes, and 5-digit ZIPs inside arbitrary keys.
3. `100%` raw PII removal + **`90%+` UTF-8 byte minimization** verification.
4. Pre-`fetch()` `ClientEgressSecurityError` blocking on rogue PII payloads.
5. Router transitions across `HYBRID_MINIMIZED`, `LOCAL_ONLY` (`DEGRADED` / `OFFLINE`), and `REMOTE_FALLBACK`.
6. IndexedDB vault persistence, benchmark caching, queue deduplication, and offline report reconstruction.
7. `HTTP 400 ZERO_TRUST_PII_DETECTED` server rejection on injected SSNs, emails, and unbucketed salary magnitudes.
8. Valid `HTTP 200` policy evaluation + `0`-PII Server Breach Exfiltration verification.
9. Stateless cold-start cohort seed validation (`COLD_START_COHORT_SEEDS`).

---

## 8. SNH'26 Third-Party & AI Tools Disclosure

In compliance with **SNH'26 Official Hackathon Rules**, all external libraries, web standards, and AI engineering tools are disclosed below:

- **Open-Source Packages:** `next` (`MIT`), `react` / `react-dom` (`MIT`), `tailwindcss` (`MIT`), `lucide-react` (`ISC`), `idb` (`ISC`), `typescript` (`Apache-2.0`), `vitest` & `fake-indexeddb` (`MIT`).
- **Browser Standards:** Web Workers API, Web Crypto API (`SHA-256`), and IndexedDB (zero external SaaS APIs or third-party data processors).
- **AI-Assisted Development Disclosure:** Google DeepMind Antigravity assisted under developer architectural direction with scaffolding strict TypeScript contracts, modular privacy engines (`src/lib/privacy/`), Tailwind X-Ray inspector components, presentation visuals, and Vitest test assertions. All security boundaries, minimization math, and build outputs were verified via `npm run typecheck`, `npx vitest run`, `npm run build`, and live deployment testing on Render.
