# DataShadow Web — Zero-Trust Personal Data Architecture

![DataShadow Web — Zero-Trust Personal Data Architecture Hero]
("C:\Users\vishw\Downloads\DataShadow Web\DataShadow-Web-Zero-Trust-Personal-Data-Architecture\architecture-flow.png")

> [!IMPORTANT]
> **SNH'26 Web Development Track — Flagship Entry**  
> **Live Cloud Deployment (Render):** https://datashadow-web-zero-trust-personal-data.onrender.com/  
> **Workspace README:** [README.md](file:///c:/Users/vishw/Downloads/Hackthon/README.md) • **PowerPoint Deck:** [DataShadow_Web_SNH26_Presentation.pptx](file:///c:/Users/vishw/Downloads/Hackthon/DataShadow_Web_SNH26_Presentation.pptx) • **Submission Doc:** [SUBMISSION.md](file:///c:/Users/vishw/Downloads/Hackthon/SUBMISSION.md)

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

Open https://datashadow-web-zero-trust-personal-data.onrender.com/ and click through the **Judge Demo Guide** banner at the top of the workspace:

1. **Step 1 — Load Sensitive Persona:** Loads *Eleanor Vance-Kowalski (Medical Expense Case)* and spotlights `STRICT_LOCAL` lock badges on Name, SSN, Email, Phone, Street/GPS Address, and Clinical Notes in Column 1.
2. **Step 2 — Inspect Edge Minimization:** Spotlights the dedicated Web Worker (`0.6 ms`) compressing `4,861 B` of raw vault data down to `463 B` (**`90.48% Minimized`**) with a salted `SHA-256` cohort commitment (`ds_...`).
3. **Step 3 — Test Offline Continuity:** Switches network simulation to **`OFFLINE`**, automatically shifting `HYBRID_MINIMIZED` to **`LOCAL_ONLY`** via IndexedDB cached benchmark rules (`0 B` wire bytes) and queuing the minimized vector locally.
4. **Step 4 — Simulate Breach & PII Attack:** Reconnects `ONLINE` (auto-flushing the IndexedDB queue), opens the red **SERVER DB EXFILTRATION DUMP** proving `0` leaked PII fields across multi-user records, and fires a diagnostic unminimized probe verifying live **`HTTP 400 ZERO_TRUST_PII_DETECTED`** rejection.

---

## 3. End-to-End System Architecture & Project Structure

![DataShadow Web End-to-End Zero-Trust Data Flow](C:/Users/vishw/.gemini/antigravity/brain/31dc227b-4e4e-4e50-9560-a60afd6bf572/architecture-flow.png)

```mermaid
flowchart TD
    subgraph Client["Trusted Client Zone (User Browser)"]
        Input["Persona Presets & Live Input Editor"] --> Vault["IndexedDB Local Vault (Raw PII Sealed)"]
        Vault --> Classifier["1. Sensitive-Data Classifier (STRICT_LOCAL | DERIVABLE | PUBLIC)"]
        Classifier --> Router["2. Execution Router (Sensitivity + Benchmark Need + Network)"]
        Vault --> Worker["3. Dedicated Web Worker (Z-Scores, Brackets, SHA-256, Boolean Proofs)"]
        Worker --> Router
        Router -->|"OFFLINE / Slow 2G (LOCAL_ONLY)"| IDBCache["IndexedDB Cached Rules & Sync Queue"]
        IDBCache --> Reconstructor["5. Client Reconstructor (Exact Dollar Action Plan)"]
        Router -->|"ONLINE (HYBRID_MINIMIZED)"| Egress["Client Egress Firewall (assertClientEgressSafe)"]
    end

    subgraph Cloud["Untrusted Zero-Trust Cloud Zone (Next.js App Router)"]
        Egress -->|"463 B Derived JSON Over HTTPS"| Guard["4. Zero-Trust Server Guard (serverGuard.ts)"]
        Guard -->|"Any Raw PII Key/Pattern/Magnitude"| Block["HTTP 400 ZERO_TRUST_PII_DETECTED"]
        Guard -->|"Verified Minimized Vector"| Eval["Global Percentile & Subsidy Policy Engine (/api/evaluate)"]
        Eval --> Ledger["Breach-Proof Cohort Ledger (/api/aggregate)"]
        Eval -->|"Abstract Percentiles + Policy IDs"| Reconstructor
    end

    Vault -->|"Local Name, Exact Dollars, Clinical Context"| Reconstructor
    Reconstructor --> UI["6. DataShadow X-Ray 3-Column Dashboard"]
    Ledger -.->|"Simulate Server Breach"| UI
```

### Key Project Modules
- [architecture-rules.md](file:///c:/Users/vishw/Downloads/Hackthon/.agent/rules/architecture-rules.md) — Strict TypeScript & Zero-PII egress/ingress invariants
- [classifier.ts](file:///c:/Users/vishw/Downloads/Hackthon/src/lib/privacy/classifier.ts) — Schema metadata + runtime regex/heuristic PII classifier
- [router.ts](file:///c:/Users/vishw/Downloads/Hackthon/src/lib/privacy/router.ts) — Context-aware router (`HYBRID_MINIMIZED`, `LOCAL_ONLY`, `REMOTE_FALLBACK`)
- [compute.worker.ts](file:///c:/Users/vishw/Downloads/Hackthon/src/workers/compute.worker.ts) & [transformer.ts](file:///c:/Users/vishw/Downloads/Hackthon/src/lib/privacy/transformer.ts) — Isolated Web Worker transformation, byte accounting & pre-`fetch()` firewall
- [serverGuard.ts](file:///c:/Users/vishw/Downloads/Hackthon/src/lib/privacy/serverGuard.ts), [route.ts](file:///c:/Users/vishw/Downloads/Hackthon/src/app/api/evaluate/route.ts) & [route.ts](file:///c:/Users/vishw/Downloads/Hackthon/src/app/api/aggregate/route.ts) — Zero-Trust `HTTP 400` API guardrails & breach-proof cohort ledger
- [reconstructor.ts](file:///c:/Users/vishw/Downloads/Hackthon/src/lib/privacy/reconstructor.ts) — Browser-local synthesis of abstract server policy results + vault metrics
- [offlineQueue.ts](file:///c:/Users/vishw/Downloads/Hackthon/src/lib/storage/offlineQueue.ts) — `IndexedDB` (`idb`) vault, cached ruleset & deduplicated offline sync queue
- [XRayInspector.tsx](file:///c:/Users/vishw/Downloads/Hackthon/src/components/XRayInspector.tsx) & [DemoWalkthroughBar.tsx](file:///c:/Users/vishw/Downloads/Hackthon/src/components/DemoWalkthroughBar.tsx) — 3-column transparency dashboard & 1-click Judge Guide

---

## 4. All 6 Core Capabilities & Visual Proof

### 4.1 Dedicated Web Worker & 90.48% Byte Minimization

![Payload Byte Minimization Across Workflows](C:/Users/vishw/.gemini/antigravity/brain/31dc227b-4e4e-4e50-9560-a60afd6bf572/minimization-chart.png)

Inside an isolated Web Worker thread (`0.6 ms` execution), raw personal metrics are converted into non-reversible mathematical representations:
- **Salted Cryptographic Cohort Commitment:** `SHA-256(salt :: digits(nationalId) :: lower(email))` → `ds_a5bbeba7844308a454867379`.
- **Coarse Brackets & Z-Scores:** \$46,200 income → `bracket_2` + `incomeZScore: -0.74`; \$780/mo medical spend → `medicalBurdenZScore: 1.71`; `60647` ZIP → `606xx`.
- **Boolean Threshold Proofs:** `debtToIncomeSafe: false`, `severeDebtStressFlag: true`, `emergencyRunwayAdequate: false`, `highMedicalBurdenFlag: true`, `cardiometabolicRiskElevated: true`.

### 4.2 Live 3-Column "DataShadow X-Ray" Transparency Dashboard

![Live DataShadow X-Ray 3-Column Inspector on Render](C:/Users/vishw/.gemini/antigravity/brain/31dc227b-4e4e-4e50-9560-a60afd6bf572/live-xray-dashboard.png)

### 4.3 Dual Zero-Trust Firewalls, Breach Immunity & Client Reconstruction

![Breach Immunity by Design](C:/Users/vishw/.gemini/antigravity/brain/31dc227b-4e4e-4e50-9560-a60afd6bf572/breach_immunity_visual_1796539844005.jpg)

Even a complete server database dump exposes **zero names, SSNs, emails, salaries, or clinical notes**, while the browser locally re-combines abstract server policy matches (`P5`, `POL-MED-CAP-01`) with vault data to render Eleanor's exact **\$6,225/yr** relief plan:

![Live Server Breach Exfiltration Dump & Reconstructed FinHealth Report](C:/Users/vishw/.gemini/antigravity/brain/31dc227b-4e4e-4e50-9560-a60afd6bf572/live-breach-and-report.png)

---

## 5. Zero-Trust API Contract (`POST /api/evaluate`)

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

> [!WARNING]
> Any raw PII key (`ssn`, `nationalId`, `email`, `annualIncome`), pattern match, or unnormalized number (`|x| > 10`) is rejected immediately with **`HTTP 400 ZERO_TRUST_PII_DETECTED`**.

---

## 6. Setup, Automated Tests & Disclosures

```bash
npm install
npm run dev           # Launch http://localhost:3000 (or .\start-dev.cmd on Windows)
npm run typecheck     # tsc --noEmit -> 0 errors (strict: true)
npx vitest run        # 9/9 automated privacy, offline & HTTP 400 security tests
npm run build         # Production Next.js App Router + Web Worker bundle
```

- **Open-Source Stack:** Next.js 15, React 19, TypeScript 5.8, Tailwind CSS, Lucide Icons, `idb`, Web Workers + Web Crypto API, Vitest, `fake-indexeddb`.
- **AI-Assisted Workflow Disclosure (SNH'26):** Built with assistance from Google DeepMind Antigravity under developer direction and verified locally via `tsc --noEmit`, `vitest run`, `next build`, and live Render testing.
