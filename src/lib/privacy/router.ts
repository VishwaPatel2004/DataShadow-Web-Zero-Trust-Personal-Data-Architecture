import {
  ClassificationReport,
  ConnectivityState,
  ExecutionMode,
  RoutingDecision,
  RoutingStep,
  WorkflowIntent,
} from './types';

export interface RouterEvaluationInput {
  classification: ClassificationReport;
  connectivity: ConnectivityState;
  workflowIntent?: WorkflowIntent;
  forceGlobalBenchmarks?: boolean;
}

/**
 * Computation Classifier & Automatic Execution Router
 * Determines whether the Smart FinHealth & Benefit Eligibility Advisor runs as:
 * - LOCAL_ONLY (100% browser execution using local vault + IndexedDB cached benchmarks)
 * - HYBRID_MINIMIZED (Web Worker transforms sensitive data locally -> minimized vector sent to Zero-Trust Server)
 * - REMOTE_FALLBACK (Non-sensitive public catalog queries when online)
 */
export function determineExecutionRoute(input: RouterEvaluationInput): RoutingDecision {
  const {
    classification,
    connectivity,
    workflowIntent = 'FULL_FINHEALTH_AUDIT',
    forceGlobalBenchmarks,
  } = input;

  const sensitivityScore = classification.overallSensitivityScore;
  const hasSensitiveData =
    classification.containsStrictLocal ||
    classification.containsDerivable ||
    sensitivityScore >= 25;

  const requiresGlobalBenchmarks =
    forceGlobalBenchmarks ?? workflowIntent !== 'LOCAL_VAULT_CHECK';

  // Case 1: Pure local audit (no global server models needed)
  if (!requiresGlobalBenchmarks) {
    const steps: RoutingStep[] = [
      {
        stepName: 'Vault Sensitivity Scan',
        executionTarget: 'BROWSER_VAULT',
        reason: 'Inspect raw personal fields strictly inside browser memory.',
      },
      {
        stepName: 'Financial & Clinical Ratio Computation',
        executionTarget: 'WEB_WORKER',
        reason: 'Compute exact DTI, savings runway, and MAP off the main UI thread.',
      },
      {
        stepName: 'Local Eligibility Heuristics',
        executionTarget: 'INDEXEDDB_CACHE',
        reason: 'Workflow does not require global server percentiles; zero network bytes needed.',
      },
    ];

    return {
      mode: 'LOCAL_ONLY',
      connectivity,
      sensitivityScore,
      requiresGlobalBenchmarks: false,
      usedOfflineFallback: false,
      rationale:
        'Task classified as pure local vault evaluation (sensitivity ' +
        `${sensitivityScore}/100). Executed 100% in-browser with zero network transmission.`,
      stepBreakdown: steps,
    };
  }

  // Case 2: Non-sensitive public query when ONLINE -> REMOTE_FALLBACK
  if (!hasSensitiveData && connectivity === 'ONLINE') {
    const steps: RoutingStep[] = [
      {
        stepName: 'Zero-PII Verification',
        executionTarget: 'BROWSER_VAULT',
        reason: `Sensitivity score is ${sensitivityScore}/100 with 0 STRICT_LOCAL or DERIVABLE fields.`,
      },
      {
        stepName: 'Global Benefit Catalog Query',
        executionTarget: 'ZERO_TRUST_SERVER',
        reason: 'Safe public categorical query routed directly to server benchmark engine.',
      },
    ];

    return {
      mode: 'REMOTE_FALLBACK',
      connectivity,
      sensitivityScore,
      requiresGlobalBenchmarks: true,
      usedOfflineFallback: false,
      rationale:
        `Payload contains only PUBLIC parameters (sensitivity ${sensitivityScore}/100) ` +
        'and network is ONLINE. Routed via REMOTE_FALLBACK for live catalog benchmarks.',
      stepBreakdown: steps,
    };
  }

  // Case 3: Restricted / Slow 2G (DEGRADED) or OFFLINE -> Automatic shift to LOCAL_ONLY fallback!
  if (connectivity === 'OFFLINE' || connectivity === 'DEGRADED') {
    const networkReason =
      connectivity === 'OFFLINE'
        ? 'Network is OFFLINE'
        : 'Network is Restricted / Slow 2G (DEGRADED latency & reliability risk)';

    const steps: RoutingStep[] = [
      {
        stepName: 'Vault PII Isolation',
        executionTarget: 'BROWSER_VAULT',
        reason: `${classification.strictLocalFields.length} STRICT_LOCAL fields sealed in browser memory.`,
      },
      {
        stepName: 'Isolated Feature Minimization',
        executionTarget: 'WEB_WORKER',
        reason: `Transform ${classification.derivableFields.length} DERIVABLE fields into minimized vector for deferred sync queue.`,
      },
      {
        stepName: 'Offline Benchmark Fallback Evaluation',
        executionTarget: 'INDEXEDDB_CACHE',
        reason: `${networkReason}; automatically shifted from HYBRID_MINIMIZED to LOCAL_ONLY using cached IndexedDB benchmark rules.`,
      },
    ];

    return {
      mode: 'LOCAL_ONLY',
      connectivity,
      sensitivityScore,
      requiresGlobalBenchmarks: true,
      usedOfflineFallback: true,
      rationale:
        `${networkReason}. Automatically shifted HYBRID_MINIMIZED FinHealth workflow to ` +
        'LOCAL_ONLY fallback heuristics using IndexedDB cached benchmark rules while queueing minimized vector for later sync.',
      stepBreakdown: steps,
    };
  }

  // Case 4: Sensitive personal data + Global benchmarks needed + ONLINE -> HYBRID_MINIMIZED
  const steps: RoutingStep[] = [
    {
      stepName: 'Strict Local PII Redaction',
      executionTarget: 'BROWSER_VAULT',
      reason: `Retain ${classification.strictLocalFields.length} STRICT_LOCAL identifiers exclusively in browser memory.`,
    },
    {
      stepName: 'Privacy-Preserving Feature Extraction',
      executionTarget: 'WEB_WORKER',
      reason: `Convert ${classification.derivableFields.length} DERIVABLE financial/medical inputs into z-scores, brackets, salted SHA-256 hash & boolean proofs.`,
    },
    {
      stepName: 'Zero-Trust Cohort Benchmarking',
      executionTarget: 'ZERO_TRUST_SERVER',
      reason: 'Evaluate minimized feature vector against live national percentiles and benefit policies.',
    },
    {
      stepName: 'Local Vault Result Reconstruction',
      executionTarget: 'BROWSER_VAULT',
      reason: 'Re-combine abstract server policy packet with raw local vault metrics for personalized UI.',
    },
  ];

  return {
    mode: 'HYBRID_MINIMIZED',
    connectivity,
    sensitivityScore,
    requiresGlobalBenchmarks: true,
    usedOfflineFallback: false,
    rationale:
      `High data sensitivity (${sensitivityScore}/100) combined with live global benchmark requirement ` +
      'on ONLINE connection. Selected HYBRID_MINIMIZED: stripping raw PII in Web Worker and sending only derived proofs.',
    stepBreakdown: steps,
  };
}
