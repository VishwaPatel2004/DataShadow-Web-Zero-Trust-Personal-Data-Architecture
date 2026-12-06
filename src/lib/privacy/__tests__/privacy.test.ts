import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as aggregateGET, POST as aggregatePOST } from '@/app/api/aggregate/route';
import { POST as evaluatePOST } from '@/app/api/evaluate/route';
import { classifyDataObject, classifyField } from '@/lib/privacy/classifier';
import { PERSONA_PRESETS } from '@/lib/privacy/presets';
import {
  evaluateMinimizedVectorWithRules,
  reconstructPersonalizedReport,
} from '@/lib/privacy/reconstructor';
import { determineExecutionRoute } from '@/lib/privacy/router';
import {
  clearServerLedger,
  COLD_START_COHORT_SEEDS,
  getServerLedgerSnapshot,
  resetServerLedgerToSeeds,
  validateIncomingMinimizedPayload,
} from '@/lib/privacy/serverGuard';
import {
  assertClientEgressSafe,
  ClientEgressSecurityError,
  postZeroTrustJson,
  toWirePayload,
  transformProfileToMinimized,
} from '@/lib/privacy/transformer';
import {
  clearOfflineSyncQueue,
  enqueueMinimizedSync,
  getCachedBenchmarkRuleset,
  listQueuedSyncItems,
  loadProfileFromLocalVault,
  saveProfileToLocalVault,
} from '@/lib/storage/offlineQueue';

describe('DataShadow Web — Zero-Trust Personal Data Architecture Suite', () => {
  const freelancer = PERSONA_PRESETS[0].profile;
  const medicalCase = PERSONA_PRESETS[2].profile;

  beforeEach(async () => {
    clearServerLedger();
    await clearOfflineSyncQueue();
    vi.restoreAllMocks();
  });

  describe('1. Sensitive-Data Classification Engine (classifier.ts)', () => {
    it('accurately classifies STRICT_LOCAL, DERIVABLE, and PUBLIC fields on full personas', () => {
      const report = classifyDataObject({ ...freelancer });

      expect(report.containsStrictLocal).toBe(true);
      expect(report.containsDerivable).toBe(true);
      expect(report.overallSensitivityScore).toBeGreaterThanOrEqual(70);

      expect(report.strictLocalFields).toEqual(
        expect.arrayContaining([
          'fullName',
          'nationalId',
          'email',
          'phone',
          'exactAddress',
          'medicalNotes',
        ])
      );

      expect(report.derivableFields).toEqual(
        expect.arrayContaining([
          'annualIncome',
          'monthlyDebt',
          'liquidSavings',
          'creditScore',
          'age',
          'bmi',
          'systolicBp',
          'diastolicBp',
          'monthlyMedicalSpend',
          'zipCode',
        ])
      );

      expect(report.publicFields).toEqual(
        expect.arrayContaining([
          'employmentType',
          'householdSizeBracket',
          'requestedProgramCategory',
        ])
      );
    });

    it('detects rogue SSNs, emails, addresses, clinical notes, and 5-digit ZIPs hidden in arbitrary keys', () => {
      expect(classifyField('miscNote1', '419-82-6704').level).toBe('STRICT_LOCAL');
      expect(classifyField('contactBlob', 'hidden.user@domain.io').level).toBe('STRICT_LOCAL');
      expect(
        classifyField('dropLocation', '742 Valencia St, SF (37.7609, -122.4215)').level
      ).toBe('STRICT_LOCAL');
      expect(
        classifyField('healthComment', 'Patient takes Metformin 500mg for Diabetes').level
      ).toBe('STRICT_LOCAL');
      expect(classifyField('unlabeledPostal', '94110').level).toBe('DERIVABLE');
    });
  });

  describe('2. Local Transformation, Data Minimization & Client Egress Firewall (transformer.ts)', () => {
    it('strips 100% of raw PII, computes accurate buckets/proofs, and achieves positive byte reduction', async () => {
      const artifacts = await transformProfileToMinimized(medicalCase, 'unit-test-salt');
      const wirePayload = toWirePayload(artifacts.minimizedVector);
      const serialized = JSON.stringify(wirePayload);

      // Zero raw PII leakage checks
      expect(serialized).not.toContain(medicalCase.fullName);
      expect(serialized).not.toContain(medicalCase.nationalId);
      expect(serialized).not.toContain('1193');
      expect(serialized).not.toContain(medicalCase.email);
      expect(serialized).not.toContain(medicalCase.phone);
      expect(serialized).not.toContain('Milwaukee');
      expect(serialized).not.toContain('Semaglutide');
      expect(serialized).not.toContain(String(medicalCase.annualIncome));
      expect(serialized).not.toContain(medicalCase.zipCode);

      // Derived representations verified
      expect(wirePayload.anonCohortHash).toMatch(/^ds_[a-f0-9]{24}$/);
      expect(wirePayload.incomeBracket).toBe('bracket_2');
      expect(wirePayload.regionPrefix).toBe('606xx');
      expect(wirePayload.highMedicalBurdenFlag).toBe(true);
      expect(wirePayload.cardiometabolicRiskElevated).toBe(true);
      expect(wirePayload.emergencyRunwayAdequate).toBe(false);

      // Byte reduction accounting (Medical Expense Case achieves 90%+ minimization)
      expect(artifacts.metrics.rawBytes).toBeGreaterThan(artifacts.metrics.transmittedBytes);
      expect(artifacts.metrics.minimizationPct).toBeGreaterThanOrEqual(90);
    });

    it('blocks outbound fetch() via ClientEgressSecurityError if any raw PII key or pattern is present', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch');
      const artifacts = await transformProfileToMinimized(freelancer, 'egress-test-salt');
      const validWire = toWirePayload(artifacts.minimizedVector);

      expect(() =>
        assertClientEgressSafe({
          schemaVersion: '1.0',
          email: 'leak@example.com',
        })
      ).toThrow(ClientEgressSecurityError);

      await expect(
        postZeroTrustJson('/api/evaluate', {
          ...validWire,
          anonCohortHash: '419-82-6704', // Rogue unhashed SSN stuffed into string field!
        })
      ).rejects.toThrow(ClientEgressSecurityError);

      // Prove fetch() was NEVER called
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  });

  describe('3. Automatic Execution Router & Offline Resilience (router.ts & offlineQueue.ts)', () => {
    it('routes sensitive workflows to HYBRID_MINIMIZED when ONLINE and shifts to LOCAL_ONLY when DEGRADED or OFFLINE', () => {
      const classification = classifyDataObject({ ...freelancer });

      const onlineDecision = determineExecutionRoute({
        classification,
        connectivity: 'ONLINE',
        workflowIntent: 'FULL_FINHEALTH_AUDIT',
      });
      expect(onlineDecision.mode).toBe('HYBRID_MINIMIZED');
      expect(onlineDecision.usedOfflineFallback).toBe(false);

      const slow2gDecision = determineExecutionRoute({
        classification,
        connectivity: 'DEGRADED',
        workflowIntent: 'FULL_FINHEALTH_AUDIT',
      });
      expect(slow2gDecision.mode).toBe('LOCAL_ONLY');
      expect(slow2gDecision.usedOfflineFallback).toBe(true);

      const offlineDecision = determineExecutionRoute({
        classification,
        connectivity: 'OFFLINE',
        workflowIntent: 'FULL_FINHEALTH_AUDIT',
      });
      expect(offlineDecision.mode).toBe('LOCAL_ONLY');
      expect(offlineDecision.usedOfflineFallback).toBe(true);

      const publicCatalogDecision = determineExecutionRoute({
        classification: classifyDataObject({
          employmentType: 'salaried',
          householdSizeBracket: '2_3',
          requestedProgramCategory: 'comprehensive_benefit',
        }),
        connectivity: 'ONLINE',
        workflowIntent: 'PUBLIC_CATALOG_LOOKUP',
      });
      expect(publicCatalogDecision.mode).toBe('REMOTE_FALLBACK');
    });

    it('persists local vault profile, caches offline benchmark rules, and deduplicates sync queue in IndexedDB', async () => {
      await saveProfileToLocalVault(freelancer);
      const loaded = await loadProfileFromLocalVault();
      expect(loaded?.fullName).toBe(freelancer.fullName);

      const cachedRules = await getCachedBenchmarkRuleset();
      expect(cachedRules.policies.length).toBeGreaterThan(0);

      const artifacts = await transformProfileToMinimized(freelancer, 'queue-salt');
      const wire = toWirePayload(artifacts.minimizedVector);

      await enqueueMinimizedSync(wire, 'OFFLINE_MODE');
      await enqueueMinimizedSync(wire, 'DEGRADED_2G_MODE'); // Same cohort hash deduplicates!

      const queued = await listQueuedSyncItems();
      expect(queued).toHaveLength(1);
      expect(queued[0].payload.anonCohortHash).toBe(wire.anonCohortHash);

      // Verify full local evaluation + reconstruction works 100% offline
      const offlineEval = evaluateMinimizedVectorWithRules(
        artifacts.minimizedVector,
        cachedRules,
        'LOCAL_CACHED_BENCHMARK'
      );
      const report = reconstructPersonalizedReport(
        freelancer,
        artifacts.localExactMetrics,
        offlineEval
      );
      expect(report.evaluation.source).toBe('LOCAL_CACHED_BENCHMARK');
      expect(report.applicantGreeting).toContain(freelancer.fullName);
      expect(report.personalizedActionPlan.length).toBeGreaterThan(0);
    });
  });

  describe('4. Zero-Trust Server PII Rejection & Breach Simulation (/api/evaluate & /api/aggregate)', () => {
    it('returns HTTP 400 ZERO_TRUST_PII_DETECTED when raw PII keys, patterns, or unbucketed salaries hit /api/evaluate', async () => {
      const artifacts = await transformProfileToMinimized(freelancer, 'srv-salt');
      const validWire = toWirePayload(artifacts.minimizedVector);

      // Attack 1: Inject raw SSN field
      const reqWithSsn = new Request('http://localhost:3000/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...validWire, nationalId: '419-82-6704' }),
      });
      const resSsn = await evaluatePOST(reqWithSsn);
      const bodySsn = (await resSsn.json()) as { error: string; violations: unknown[] };
      expect(resSsn.status).toBe(400);
      expect(bodySsn.error).toBe('ZERO_TRUST_PII_DETECTED');
      expect(bodySsn.violations.length).toBeGreaterThan(0);

      // Attack 2: Smuggle raw salary magnitude inside z-score field
      const reqWithRawSalary = new Request('http://localhost:3000/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...validWire, incomeZScore: 58400 }),
      });
      const resSalary = await evaluatePOST(reqWithRawSalary);
      const bodySalary = (await resSalary.json()) as { error: string };
      expect(resSalary.status).toBe(400);
      expect(bodySalary.error).toBe('ZERO_TRUST_PII_DETECTED');

      // Attack 3: Rogue batch on /api/aggregate
      const reqAggAttack = new Request('http://localhost:3000/api/aggregate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vectors: [{ ...validWire, email: 'attacker@leak.com' }],
        }),
      });
      const resAggAttack = await aggregatePOST(reqAggAttack);
      expect(resAggAttack.status).toBe(400);

      // Ledger must remain completely empty after rejected attacks!
      expect(getServerLedgerSnapshot()).toHaveLength(0);
    });

    it('processes valid minimized vectors with HTTP 200 and proves zero raw PII during Server Breach dump', async () => {
      const artifacts = await transformProfileToMinimized(medicalCase, 'breach-test-salt');
      const validWire = toWirePayload(artifacts.minimizedVector);

      const validReq = new Request('http://localhost:3000/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validWire),
      });

      const res = await evaluatePOST(validReq);
      expect(res.status).toBe(200);
      const data = (await res.json()) as {
        ok: boolean;
        evaluation: { riskTier: string; matchedPolicies: { policyId: string }[] };
      };
      expect(data.ok).toBe(true);
      expect(data.evaluation.riskTier).toBe('CRITICAL_RELIEF_PRIORITY');
      expect(
        data.evaluation.matchedPolicies.some((p) => p.policyId === 'POL-MED-CAP-01')
      ).toBe(true);

      // Simulate Server Breach via GET /api/aggregate
      const breachRes = await aggregateGET();
      expect(breachRes.status).toBe(200);
      const breachDumpText = JSON.stringify(await breachRes.json());

      expect(breachDumpText).not.toContain(medicalCase.fullName);
      expect(breachDumpText).not.toContain(medicalCase.nationalId);
      expect(breachDumpText).not.toContain(medicalCase.email);
      expect(breachDumpText).not.toContain('Semaglutide');
      expect(breachDumpText).toContain(validWire.anonCohortHash);
    });

    it('pre-seeds stateless serverless cold starts with 3 valid anonymized cohort records containing zero PII', async () => {
      resetServerLedgerToSeeds();
      const seededLedger = getServerLedgerSnapshot();
      expect(seededLedger).toHaveLength(3);
      expect(COLD_START_COHORT_SEEDS).toHaveLength(3);

      for (const rec of seededLedger) {
        const { __boundary: _b, ...wireVec } = rec.vector;
        const validation = validateIncomingMinimizedPayload(wireVec);
        expect(validation.valid).toBe(true);
      }

      const breachRes = await aggregateGET();
      const breachPayload = (await breachRes.json()) as {
        storedLedger: unknown[];
        breachSimulationProof: { rawNamesExposed: number; rawNationalIdsExposed: number };
      };
      expect(breachPayload.storedLedger).toHaveLength(3);
      expect(breachPayload.breachSimulationProof.rawNamesExposed).toBe(0);
      expect(breachPayload.breachSimulationProof.rawNationalIdsExposed).toBe(0);
    });
  });
});
