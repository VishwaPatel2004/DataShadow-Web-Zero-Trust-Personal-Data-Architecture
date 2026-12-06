'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ConnectivityBar } from '@/components/ConnectivityBar';
import {
  DemoWalkthroughBar,
  JudgeDemoStep,
} from '@/components/DemoWalkthroughBar';
import { FinHealthReportCard } from '@/components/FinHealthReportCard';
import { PersonaInputPanel } from '@/components/PersonaInputPanel';
import { HighlightTarget, XRayInspector } from '@/components/XRayInspector';
import { classifyDataObject } from '@/lib/privacy/classifier';
import { PERSONA_PRESETS } from '@/lib/privacy/presets';
import {
  evaluateMinimizedVectorWithRules,
  reconstructPersonalizedReport,
} from '@/lib/privacy/reconstructor';
import { determineExecutionRoute } from '@/lib/privacy/router';
import {
  postZeroTrustJson,
  toWirePayload,
  transformProfileToMinimized,
} from '@/lib/privacy/transformer';
import {
  AbstractServerEvaluation,
  BenchmarkRuleset,
  ConnectivityState,
  RawPersonalProfile,
  ReconstructedAdvisorReport,
  RoutingDecision,
  ServerStoredRecord,
  TransformationArtifacts,
  WorkerComputeError,
  WorkerComputeRequest,
  WorkerComputeResponse,
  WorkflowIntent,
} from '@/lib/privacy/types';
import {
  cacheBenchmarkRuleset,
  enqueueMinimizedSync,
  flushOfflineSyncQueue,
  getCachedBenchmarkRuleset,
  listQueuedSyncItems,
  loadProfileFromLocalVault,
  saveProfileToLocalVault,
} from '@/lib/storage/offlineQueue';

interface EvaluateApiResponse {
  ok: boolean;
  evaluation: AbstractServerEvaluation;
  benchmarkRuleset: BenchmarkRuleset;
  storedRecord: ServerStoredRecord;
  ledgerCount: number;
}

interface AggregateGetResponse {
  ok: boolean;
  storedLedger: ServerStoredRecord[];
}

const SESSION_SALT = 'datashadow-snh26-vault-salt-v1';

export default function DataShadowPage() {
  const [profile, setProfile] = useState<RawPersonalProfile>(PERSONA_PRESETS[0].profile);
  const [connectivity, setConnectivity] = useState<ConnectivityState>('ONLINE');
  const [workflowIntent, setWorkflowIntent] =
    useState<WorkflowIntent>('FULL_FINHEALTH_AUDIT');

  const [artifacts, setArtifacts] = useState<TransformationArtifacts | null>(null);
  const [routing, setRouting] = useState<RoutingDecision | null>(null);
  const [report, setReport] = useState<ReconstructedAdvisorReport | null>(null);
  const [serverLedger, setServerLedger] = useState<ServerStoredRecord[]>([]);
  const [queuedCount, setQueuedCount] = useState<number>(0);
  const [isTransmitting, setIsTransmitting] = useState<boolean>(false);
  const [isSyncingQueue, setIsSyncingQueue] = useState<boolean>(false);
  const [vaultHydrated, setVaultHydrated] = useState<boolean>(false);

  // Judge 1-Click Walkthrough UI state
  const [activeDemoStep, setActiveDemoStep] = useState<JudgeDemoStep | null>(null);
  const [completedDemoSteps, setCompletedDemoSteps] = useState<JudgeDemoStep[]>([]);
  const [highlightTarget, setHighlightTarget] = useState<HighlightTarget>(null);
  const [securityAuditTrigger, setSecurityAuditTrigger] = useState<number>(0);

  const workerRef = useRef<Worker | null>(null);
  const pendingResolversRef = useRef<
    Map<
      string,
      {
        resolve: (value: TransformationArtifacts) => void;
        reject: (reason?: unknown) => void;
      }
    >
  >(new Map());

  // Instantiate dedicated Web Worker inside useEffect with clean terminate() on unmount
  useEffect(() => {
    if (typeof Worker === 'undefined') {
      return undefined;
    }

    const worker = new Worker(
      new URL('../workers/compute.worker.ts', import.meta.url)
    );
    workerRef.current = worker;

    worker.onmessage = (
      event: MessageEvent<WorkerComputeResponse | WorkerComputeError>
    ) => {
      const msg = event.data;
      const pending = pendingResolversRef.current.get(msg.requestId);
      if (!pending) return;
      pendingResolversRef.current.delete(msg.requestId);

      if (msg.ok) {
        pending.resolve(msg.artifacts);
      } else {
        pending.reject(new Error(msg.error));
      }
    };

    const resolversSnapshot = pendingResolversRef.current;

    return () => {
      worker.terminate();
      workerRef.current = null;
      resolversSnapshot.clear();
    };
  }, []);

  // Hydrate saved local profile & pending sync queue count from IndexedDB
  useEffect(() => {
    let active = true;
    (async () => {
      const [storedProfile, queued] = await Promise.all([
        loadProfileFromLocalVault(),
        listQueuedSyncItems(),
      ]);
      if (!active) return;
      if (storedProfile) {
        setProfile(storedProfile);
      }
      setQueuedCount(queued.length);
      setVaultHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  const refreshServerBreachView = useCallback(async () => {
    if (connectivity === 'OFFLINE') return;
    try {
      const res = await fetch('/api/aggregate', { method: 'GET' });
      if (res.ok) {
        const data = (await res.json()) as AggregateGetResponse;
        setServerLedger(data.storedLedger);
      }
    } catch {
      // Keep existing snapshot if offline
    }
  }, [connectivity]);

  const handleFlushQueue = useCallback(async () => {
    if (connectivity !== 'ONLINE') return;
    setIsSyncingQueue(true);
    try {
      await flushOfflineSyncQueue();
      const remaining = await listQueuedSyncItems();
      setQueuedCount(remaining.length);
      await refreshServerBreachView();
    } catch {
      // Retain queue items for next retry
    } finally {
      setIsSyncingQueue(false);
    }
  }, [connectivity, refreshServerBreachView]);

  // Auto-flush queued minimized vectors when connectivity returns to ONLINE
  useEffect(() => {
    if (connectivity === 'ONLINE' && queuedCount > 0) {
      void handleFlushQueue();
    }
  }, [connectivity, queuedCount, handleFlushQueue]);

  const runWorkerTransformation = useCallback(
    async (targetProfile: RawPersonalProfile): Promise<TransformationArtifacts> => {
      if (!workerRef.current) {
        return transformProfileToMinimized(targetProfile, SESSION_SALT);
      }

      const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      return new Promise<TransformationArtifacts>((resolve, reject) => {
        pendingResolversRef.current.set(requestId, { resolve, reject });
        const message: WorkerComputeRequest = {
          requestId,
          profile: targetProfile,
          salt: SESSION_SALT,
        };
        workerRef.current?.postMessage(message);
      });
    },
    []
  );

  // Core Zero-Trust Pipeline Execution whenever profile, connectivity, or workflow changes
  useEffect(() => {
    if (!vaultHydrated) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        await saveProfileToLocalVault(profile);

        const computed = await runWorkerTransformation(profile);
        if (cancelled) return;
        setArtifacts(computed);

        const effectiveClassification =
          workflowIntent === 'PUBLIC_CATALOG_LOOKUP'
            ? classifyDataObject({
                employmentType: profile.employmentType,
                householdSizeBracket: profile.householdSizeBracket,
                requestedProgramCategory: profile.requestedProgramCategory,
              })
            : computed.classification;

        const decision = determineExecutionRoute({
          classification: effectiveClassification,
          connectivity,
          workflowIntent,
        });
        setRouting(decision);

        const wireVector = toWirePayload(computed.minimizedVector);

        if (decision.mode === 'LOCAL_ONLY') {
          const cachedRules = await getCachedBenchmarkRuleset();
          const localEval = evaluateMinimizedVectorWithRules(
            computed.minimizedVector,
            cachedRules,
            'LOCAL_CACHED_BENCHMARK'
          );

          if (decision.usedOfflineFallback) {
            await enqueueMinimizedSync(
              wireVector,
              connectivity === 'OFFLINE' ? 'OFFLINE_MODE' : 'DEGRADED_2G_MODE'
            );
            const queued = await listQueuedSyncItems();
            if (!cancelled) setQueuedCount(queued.length);
          }

          const localReport = reconstructPersonalizedReport(
            profile,
            computed.localExactMetrics,
            localEval
          );
          if (!cancelled) setReport(localReport);
          return;
        }

        // HYBRID_MINIMIZED or REMOTE_FALLBACK -> Client Egress Firewall + Zero-Trust API
        setIsTransmitting(true);
        try {
          const apiResult = await postZeroTrustJson<EvaluateApiResponse>(
            '/api/evaluate',
            wireVector
          );
          if (cancelled) return;

          await cacheBenchmarkRuleset(apiResult.benchmarkRuleset);
          const reconstructed = reconstructPersonalizedReport(
            profile,
            computed.localExactMetrics,
            apiResult.evaluation
          );
          setReport(reconstructed);
          await refreshServerBreachView();
        } catch {
          const cachedRules = await getCachedBenchmarkRuleset();
          const fallbackEval = evaluateMinimizedVectorWithRules(
            computed.minimizedVector,
            cachedRules,
            'LOCAL_CACHED_BENCHMARK'
          );
          await enqueueMinimizedSync(wireVector, 'OFFLINE_MODE');
          const queued = await listQueuedSyncItems();
          if (!cancelled) {
            setQueuedCount(queued.length);
            setReport(
              reconstructPersonalizedReport(
                profile,
                computed.localExactMetrics,
                fallbackEval
              )
            );
          }
        } finally {
          if (!cancelled) setIsTransmitting(false);
        }
      } catch (err) {
        console.error('Zero-Trust pipeline execution error:', err);
      }
    }, 100);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    profile,
    connectivity,
    workflowIntent,
    vaultHydrated,
    runWorkerTransformation,
    refreshServerBreachView,
  ]);

  const scrollToXRay = () => {
    const el = document.getElementById('xray-inspector-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const markStepCompleted = (step: JudgeDemoStep) => {
    setCompletedDemoSteps((prev) => (prev.includes(step) ? prev : [...prev, step]));
  };

  const handleTriggerDemoStep = (step: JudgeDemoStep) => {
    setActiveDemoStep(step);
    markStepCompleted(step);

    const medicalPreset = PERSONA_PRESETS.find((p) => p.id === 'medical_case')?.profile;

    switch (step) {
      case 1: {
        // Load Medical Expense Case & spotlight Column 1 STRICT_LOCAL locks
        setConnectivity('ONLINE');
        setWorkflowIntent('FULL_FINHEALTH_AUDIT');
        if (medicalPreset) {
          setProfile({ ...medicalPreset });
        }
        setHighlightTarget('COL_1');
        scrollToXRay();
        break;
      }
      case 2: {
        // Ensure sensitive persona loaded & spotlight 90%+ byte reduction + SHA-256 vector
        if (profile.personaId !== 'medical_case' && medicalPreset) {
          setProfile({ ...medicalPreset });
        }
        setConnectivity('ONLINE');
        setWorkflowIntent('FULL_FINHEALTH_AUDIT');
        setHighlightTarget('COL_2_3');
        scrollToXRay();
        break;
      }
      case 3: {
        // Toggle OFFLINE -> Automatic shift to LOCAL_ONLY + IndexedDB sync queue
        setConnectivity('OFFLINE');
        setWorkflowIntent('FULL_FINHEALTH_AUDIT');
        setHighlightTarget('COL_2_OFFLINE');
        scrollToXRay();
        break;
      }
      case 4: {
        // Restore ONLINE, open Breach Dump & fire Dual Security Attack Simulation
        setConnectivity('ONLINE');
        setHighlightTarget('COL_3_SECURITY');
        setSecurityAuditTrigger((c) => c + 1);
        scrollToXRay();
        break;
      }
    }
  };

  const handleResetDemo = () => {
    setActiveDemoStep(null);
    setCompletedDemoSteps([]);
    setHighlightTarget(null);
    setConnectivity('ONLINE');
    setWorkflowIntent('FULL_FINHEALTH_AUDIT');
    setProfile({ ...PERSONA_PRESETS[0].profile });
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-950 pb-14">
      <ConnectivityBar
        connectivity={connectivity}
        onConnectivityChange={setConnectivity}
        workflowIntent={workflowIntent}
        onWorkflowIntentChange={setWorkflowIntent}
        queuedCount={queuedCount}
        onFlushQueue={handleFlushQueue}
        isSyncing={isSyncingQueue}
      />

      <main className="mx-auto max-w-[1440px] space-y-5 px-4 pt-5 sm:px-6">
        <DemoWalkthroughBar
          activeStep={activeDemoStep}
          completedSteps={completedDemoSteps}
          onTriggerStep={handleTriggerDemoStep}
          onResetDemo={handleResetDemo}
        />

        <PersonaInputPanel
          profile={profile}
          onSelectPreset={(presetProfile) => setProfile({ ...presetProfile })}
          onUpdateProfile={setProfile}
        />

        <XRayInspector
          rawProfile={profile}
          artifacts={artifacts}
          routing={routing}
          serverLedger={serverLedger}
          onRefreshServerBreachView={refreshServerBreachView}
          isTransmitting={isTransmitting}
          highlightTarget={highlightTarget}
          securityAuditTrigger={securityAuditTrigger}
        />

        <FinHealthReportCard report={report} />
      </main>
    </div>
  );
}
