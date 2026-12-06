# DataShadow Web — Zero-Trust Architecture & Engineering Rules

These architecture rules govern all source code in **DataShadow Web** (SNH'26 Web Development Track). Every module, API route, Web Worker, and UI component MUST comply with these invariants without exception.

---

## 1. Strict TypeScript Discipline
- **`strict: true` Everywhere:** All TypeScript code must compile cleanly with `npx tsc --noEmit` (`strict: true`, `noImplicitAny: true`, zero `any` types).
- **Nominal Boundary Separation:**
  - `RawPersonalProfile` (`__boundary: 'RAW_LOCAL_VAULT'`) and `MinimizedFeatureVector` (`__boundary: 'MINIMIZED_DERIVED_VECTOR'`) MUST remain distinct, incompatible types so raw personal profiles can never be passed to network transport functions.
- **Exhaustive Union Checks:** Sensitivity classes (`'STRICT_LOCAL' | 'DERIVABLE' | 'PUBLIC'`), execution modes (`'LOCAL_ONLY' | 'HYBRID_MINIMIZED' | 'REMOTE_FALLBACK'`), and connectivity states (`'ONLINE' | 'DEGRADED' | 'OFFLINE'`) must be handled exhaustively.

---

## 2. Zero Raw PII in Any `fetch()` Body (Dual Client Egress + Server Ingress Firewalls)
- **Client-Side Egress Gate (`src/lib/privacy/transformer.ts`):**
  - `STRICT_LOCAL` fields (`fullName`, `nationalId`, `email`, `phone`, `exactAddress`, `medicalNotes`, etc.) NEVER leave browser memory or IndexedDB.
  - `DERIVABLE` fields (`annualIncome`, `monthlyDebt`, `liquidSavings`, `creditScore`, `age`, `bmi`, `systolicBp`, `diastolicBp`, `monthlyMedicalSpend`, `zipCode`) MUST be transformed inside `compute.worker.ts` into normalized z-scores, coarse brackets (`bracket_1`..`bracket_5`), boolean threshold proofs (`debtToIncomeSafe`, `emergencyRunwayAdequate`, etc.), coarse region prefixes, and salted SHA-256 hashes.
  - Before **any** `fetch()` call to `/api/evaluate` or `/api/aggregate`, the client MUST invoke `assertClientEgressSafe(payload)` in `src/lib/privacy/transformer.ts` and throw a `ClientEgressSecurityError` if any raw PII key or pattern exists.
- **Server-Side Zero-Trust Guard (`src/lib/privacy/serverGuard.ts` & `/api/evaluate`, `/api/aggregate`):**
  - Server endpoints inspect incoming untrusted JSON recursively for prohibited raw PII keys and regex/heuristic patterns (SSN/National ID, email, phone, street address, unbucketed raw income/clinical fields).
  - Any violation immediately returns **`HTTP 400` (`ZERO_TRUST_PII_DETECTED`)** without storing or evaluating the payload.
  - Server storage retains ONLY minimized derived vectors and anonymous cohort hashes.

---

## 3. Web Worker Lifecycle & Modular Separation
- **Dedicated Web Worker (`src/workers/compute.worker.ts`):**
  - Must end with `export {};` so TypeScript treats it as an isolated ES module under `strict: true`.
  - UI hooks/components must instantiate the worker inside a `useEffect` hook via `new Worker(new URL('../workers/compute.worker.ts', import.meta.url))` and call `worker.terminate()` on unmount cleanup.
- **Clean Module Layout:**
  - `src/lib/privacy/types.ts` — Shared strict interfaces and union types.
  - `src/lib/privacy/classifier.ts` — Schema metadata + regex/heuristic Sensitive-Data Classification Engine.
  - `src/lib/privacy/router.ts` — Computation Classifier & Automatic Execution Router.
  - `src/lib/privacy/transformer.ts` — Feature extraction, salted hashing, byte reduction metrics, and client egress PII firewall.
  - `src/lib/privacy/reconstructor.ts` — Local synthesis of abstract server benchmarks + raw local vault data.
  - `src/lib/privacy/serverGuard.ts` — Server-side `ZERO_TRUST_PII_DETECTED` guard and breach-proof minimized ledger.
  - `src/lib/storage/offlineQueue.ts` — IndexedDB (`idb`) vault, cached benchmark rules, and offline sync queue.
