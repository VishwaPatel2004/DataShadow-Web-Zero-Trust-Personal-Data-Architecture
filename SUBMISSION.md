# DataShadow Web — SNH'26 Official Submission Package

**Track:** SNH'26 Web Development Track  
**Project Title:** DataShadow Web — Zero-Trust Personal Data Architecture  
**Reference Domain:** Smart FinHealth & Benefit Eligibility Advisor  

---

## 1. Project Pitch & Problem-Solution Mapping

### Executive Pitch
Modern personalization forces an unacceptable trade-off: to check benefit eligibility, benchmark financial health, or receive tailored healthcare relief plans, users must upload raw names, Social Security / National IDs, exact salaries, home addresses, and clinical notes to centralized backend servers—creating catastrophic breach liabilities.

**DataShadow Web** eliminates server-side PII liability by inverting the web architecture. Sensitive personal data stays strictly sealed inside the user's browser (`IndexedDB` + isolated `Web Worker`). Only mathematically minimized, non-reversible derived representations—coarse brackets, normalized z-scores, boolean threshold proofs, 3-digit postal prefixes, and salted `SHA-256` cohort tokens—ever cross the network to a **Zero-Trust Server** armed with an `HTTP 400` PII firewall. Even if an attacker dumps the entire backend database, **zero raw PII exists to steal**, while the client reconstructs a 100% personalized dollar-and-clinical action plan locally—online, on slow 2G, or completely offline.

### SNH'26 Requirement-to-Implementation Matrix

| # | Mandatory Requirement | Source File(s) | Live UI Control & Judge Verification |
| --- | --- | --- | --- |
| **1** | **Sensitive-Data Classification Engine** (`STRICT_LOCAL`, `DERIVABLE`, `PUBLIC` via schema + regex/heuristics) | [`src/lib/privacy/classifier.ts`](src/lib/privacy/classifier.ts) | **Judge Guide Step 1** & **X-Ray Column 1**: Edit any field (or paste an SSN/email/ICD-10 note) to watch live icon-coded badges (`STRICT_LOCAL`, `DERIVABLE`, `PUBLIC`) and detection sources (`SCHEMA_METADATA+PATTERN_REGEX`). |
| **2** | **Computation Classifier & Automatic Execution Router** (`LOCAL_ONLY`, `HYBRID_MINIMIZED`, `REMOTE_FALLBACK`) | [`src/lib/privacy/router.ts`](src/lib/privacy/router.ts) | **X-Ray Column 2** & **Top Workflow / Network Bar**: Displays live sensitivity score (`/100`), selected mode badge, rationale, and step-by-step execution pipeline targets. |
| **3** | **Isolated Web Worker Computation & Data Minimization** (z-scores, brackets, salted SHA-256, boolean proofs, byte `%`) | [`src/workers/compute.worker.ts`](src/workers/compute.worker.ts), [`src/lib/privacy/transformer.ts`](src/lib/privacy/transformer.ts) | **Judge Guide Step 2** & **X-Ray Column 2/3**: Shows Web Worker runtime (`ms`), **90%+ wire byte reduction** progress bar (`rawBytes` vs `transmittedBytes`), and Copy-JSON minimized vector. |
| **4** | **Zero-Trust Server Firewall & Client Reconstruction** (`HTTP 400` on raw PII + local report synthesis) | [`src/app/api/evaluate/route.ts`](src/app/api/evaluate/route.ts), [`src/app/api/aggregate/route.ts`](src/app/api/aggregate/route.ts), [`src/lib/privacy/serverGuard.ts`](src/lib/privacy/serverGuard.ts), [`src/lib/privacy/reconstructor.ts`](src/lib/privacy/reconstructor.ts) | **Judge Guide Step 4**, **Test Rogue PII Attack** button, & **Bottom FinHealth Report Card**: Proves `HTTP 400 ZERO_TRUST_PII_DETECTED` on unminimized payloads and reconstructs exact `$` action items locally. |
| **5** | **Restricted Connectivity & Offline Resilience** (`Online`, `Restricted / Slow 2G`, `Offline` + IndexedDB fallback & sync queue) | [`src/lib/storage/offlineQueue.ts`](src/lib/storage/offlineQueue.ts), [`src/components/ConnectivityBar.tsx`](src/components/ConnectivityBar.tsx) | **Judge Guide Step 3** & **Top Network Sim Bar**: Toggling `Restricted / Slow 2G` or `Offline` shifts `HYBRID_MINIMIZED` to `LOCAL_ONLY` via cached IndexedDB rules and queues minimized vectors until `Online` returns. |
| **6** | **Live "DataShadow X-Ray" Transparency Dashboard** (Personas + 3-Column Inspector + Breach Simulator) | [`src/components/DemoWalkthroughBar.tsx`](src/components/DemoWalkthroughBar.tsx), [`src/components/PersonaInputPanel.tsx`](src/components/PersonaInputPanel.tsx), [`src/components/XRayInspector.tsx`](src/components/XRayInspector.tsx), [`src/components/FinHealthReportCard.tsx`](src/components/FinHealthReportCard.tsx) | **Full Workspace**: 4-step 1-Click Judge Guide, 3 preset personas + live editor, 3-column X-Ray inspector, and **Simulate Server Breach** database dump toggle. |

---

## 2. System Architecture Diagram

```mermaid
flowchart TD
    subgraph Browser["Trusted Client Zone (User Browser)"]
        Input["Persona Switcher & Live Form Input"]
        IDBVault["IndexedDB Local Vault (Raw PII Sealed)"]
        IDBCache["IndexedDB Cached Benchmark Rules & Offline Sync Queue"]
        Classifier["1. Sensitive-Data Classifier (STRICT_LOCAL | DERIVABLE | PUBLIC)"]
        Router["2. Automatic Execution Router (Sensitivity + Benchmark Need + Network State)"]
        Worker["3. Dedicated Web Worker (compute.worker.ts: Z-Scores, Brackets, SHA-256, Boolean Proofs)"]
        EgressGuard["Client Egress PII Firewall (assertClientEgressSafe)"]
        Reconstructor["5. Client-Side Reconstructor (Merges Server Policy Packet + Raw Local Vault)"]
        XRay["6. DataShadow X-Ray 3-Column Inspector & FinHealth Report UI"]
    end

    subgraph Server["Untrusted Zero-Trust Cloud Zone (Next.js App Router API)"]
        ServerGuard["4. Zero-Trust Server Guard (Recursive Key + Regex + Magnitude Scanner)"]
        Reject400["HTTP 400 Security Violation (ZERO_TRUST_PII_DETECTED)"]
        Evaluator["Global Cohort Percentile & Subsidy Policy Matcher (/api/evaluate)"]
        Ledger["Anonymized Cohort Ledger (/api/aggregate - Pre-Seeded & Breach-Proof)"]
    end

    Input --> IDBVault
    IDBVault --> Classifier
    Classifier --> Router
    IDBVault --> Worker
    Worker -->|"MinimizedFeatureVector + Byte Metrics"| Router

    Router -->|"OFFLINE or DEGRADED (LOCAL_ONLY)"| IDBCache
    IDBCache -->|"Local Cached Evaluation"| Reconstructor

    Router -->|"ONLINE (HYBRID_MINIMIZED / REMOTE_FALLBACK)"| EgressGuard
    EgressGuard -->|"HTTPS POST (Minimized Vector Only)"| ServerGuard

    ServerGuard -->|"Any Raw PII Detected"| Reject400
    ServerGuard -->|"Verified Zero-PII Vector"| Evaluator
    Evaluator --> Ledger
    Evaluator -->|"Abstract Percentiles & Matched Policy IDs"| Reconstructor

    IDBVault -->|"Local Name, Exact $, Clinical Notes"| Reconstructor
    Reconstructor --> XRay
    Ledger -.->|"GET /api/aggregate (Simulate Server Breach)"| XRay
```

---

## 3. 2.5-Minute Video Demo Script (Timed Scene-by-Scene)

> **Total Runtime:** `2:30` (150 seconds)  
> **Setup Before Recording:** Run `npm run dev` (or `.\start-dev.cmd`), open `http://localhost:3000` at 100% zoom on a 1280px+ browser window with the **Judge Demo Guide** visible at the top.

### Scene 1 — Hook & Architecture Premise (`0:00 – 0:25`)
- **Screen Action:** Start on the full DataShadow Web dashboard (`Freelancer` persona loaded by default). Briefly hover over the top **DataShadow Web — SNH'26 Zero-Trust** header and the **Judge Demo Guide** bar.
- **Narration:**
  > *"Every day, financial and healthcare apps ask users for Social Security numbers, exact salaries, home GPS addresses, and clinical prescriptions—shipping raw PII straight into backend databases that become high-value breach targets. DataShadow Web solves this with a browser-first Zero-Trust Personal Data Architecture: raw data stays sealed in the browser, while a Zero-Trust server computes global benchmarks strictly on minimized derived proofs."*

### Scene 2 — Sensitive Classification & Live Vault Inspection (`0:25 – 0:55`)
- **Screen Action:** Click **Step 1: Load Sensitive Persona** in the Judge Demo Guide. Smooth-scroll highlights **Column 1 (Browser Local Vault)**. Scroll briefly through `fullName`, `nationalId`, `exactAddress`, `medicalNotes` (`STRICT_LOCAL` rose lock badges), `annualIncome`, `systolicBp` (`DERIVABLE` amber badges), and `employmentType` (`PUBLIC` emerald badge). Edit `annualIncome` by `$1,000` to show instant reactivity.
- **Narration:**
  > *"Clicking Step 1 loads our Medical Expense Case—Eleanor Vance-Kowalski, complete with SSN, street GPS coordinates, $46,200 contract income, and detailed Type 2 Diabetes and prescription history. In Column 1, our Sensitive-Data Classification Engine combines schema metadata with regex and clinical heuristics to lock 6 direct identifiers as STRICT_LOCAL and flag 10 financial and biometric metrics as DERIVABLE."*

### Scene 3 — Isolated Web Worker & 90%+ Byte Minimization (`0:55 – 1:25`)
- **Screen Action:** Click **Step 2: Inspect Edge Minimization**. Spotlight shifts to **Column 2 (Edge Transformation & Router)** and **Column 3 (Server Wire View)**. Point out the Web Worker execution badge (`ms`), the **90%+ Minimized** progress bar (`~3,700 B` raw vault compressed to `~355 B` wire JSON), and click **Copy JSON** on the outbound payload in Column 3.
- **Narration:**
  > *"In Step 2, an isolated Web Worker strips 100% of STRICT_LOCAL fields off the main thread and transforms DERIVABLE numbers into coarse income brackets, normalized z-scores, a 3-digit postal prefix, boolean threshold proofs like highMedicalBurdenFlag, and a salted SHA-256 deduplication hash. Outbound wire size drops by over 90%, sending just ~355 bytes of anonymous mathematical proofs."*

### Scene 4 — Offline & Slow 2G Resilience (`1:25 – 1:55`)
- **Screen Action:** Click **Step 3: Test Offline Continuity** (or toggle `Restricted / Slow 2G` then `Offline` in the top Network Simulator). Show Column 2 automatically switching from `HYBRID_MINIMIZED` to `LOCAL_ONLY` (`0 B Wire`), `IDB Queue: 1 pending` lighting up in the header, and the bottom **FinHealth Report Card** remaining 100% responsive when editing `liquidSavings`.
- **Narration:**
  > *"What happens on flaky rural 2G or complete offline loss? Clicking Step 3 cuts network access. Our Computation Router automatically shifts from HYBRID_MINIMIZED to LOCAL_ONLY—evaluating eligibility against benchmark rules cached in IndexedDB while queueing the minimized vector locally. Even completely air-gapped, the app remains 100% functional."*

### Scene 5 — Server Breach Simulation, HTTP 400 Firewall & Local Reconstruction (`1:55 – 2:30`)
- **Screen Action:** Click **Step 4: Simulate Breach & PII Attack**. Watch connectivity return `Online` (auto-flushing the IndexedDB queue!), **Column 3** open the red **SERVER DB EXFILTRATION DUMP** showing `0` leaked names, SSNs, salaries, or medical notes across multi-user cohort records, plus the **HTTP 400 ZERO_TRUST_PII_DETECTED** verification banner. Scroll down to the **Personalized FinHealth Brief** at the bottom.
- **Narration:**
  > *"Finally, Step 4 reconnects, auto-syncs our offline queue, and runs two adversarial proofs. First, simulating a rogue unminimized payload triggers both our client egress firewall and a live HTTP 400 ZERO_TRUST_PII_DETECTED rejection on the backend. Second, simulating a full server database breach reveals only salted hashes, brackets, and booleans—zero raw PII can ever leak. Yet down below, our Client Reconstructor merges the server's abstract P18 priority match with Eleanor's local vault to deliver exact dollar savings and clinical relief actions. That is DataShadow Web—full personalization, zero server trust."*

---

## 4. Mandatory SNH'26 Third-Party & AI Tools Disclosure

In full compliance with **SNH'26 Official Hackathon Rules**, we disclose all external libraries, web standards, and AI development tools utilized in this project:

### Third-Party Open-Source Packages
| Package | Version | License | Role in DataShadow Web |
| --- | --- | --- | --- |
| `next` | `15.2.4` | MIT | Full-stack App Router framework & `/api/evaluate`, `/api/aggregate` Zero-Trust API routes |
| `react` / `react-dom` | `19.0.0` | MIT | Reactive UI rendering & Web Worker lifecycle hooks (`useEffect`) |
| `tailwindcss` | `^3.4.17` | MIT | Responsive dark-theme styling for X-Ray Inspector & Advisor cards |
| `lucide-react` | `^0.475.0` | ISC | Security, privacy lock, connectivity, and clinical iconography |
| `idb` | `^8.0.2` | ISC | Typed IndexedDB wrapper for local vault, cached benchmark rules & offline sync queue |
| `vitest` & `fake-indexeddb` | `^3.0.8` / `^6.0.0` | MIT | Automated unit & API route security verification suite (`9` test cases) |
| `typescript` | `^5.8.2` | Apache-2.0 | Compile-time `strict: true` boundary enforcement (`RawPersonalProfile` vs `MinimizedFeatureVector`) |

### Native Browser Platform APIs (Zero External SaaS / Zero Third-Party Cloud Calls)
- **Web Workers API** (`src/workers/compute.worker.ts`) — Isolated background thread for local feature extraction.
- **Web Crypto API** (`crypto.subtle.digest('SHA-256', ...)`) — Deterministic local salted cohort hashing.
- **IndexedDB API** — Browser-native offline persistence.

### AI-Assisted Workflow Disclosure
- **Tool Used:** Google DeepMind Antigravity (AI Pair-Programming Assistant).
- **Scope of Assistance:** Assisted with scaffolding strict TypeScript domain models, structuring modular privacy engines under `src/lib/privacy/` per [`.agent/rules/architecture-rules.md`](.agent/rules/architecture-rules.md), implementing responsive Tailwind UI panels, and authoring Vitest security assertions.
- **Human Verification & Governance:** All architectural invariants (zero raw PII in outbound `fetch()`, recursive `HTTP 400` server guardrails, offline IndexedDB fallback semantics, and 90%+ payload minimization math) were directed, reviewed, and verified locally via `npm run typecheck`, `npx vitest run`, and `npm run build`.
