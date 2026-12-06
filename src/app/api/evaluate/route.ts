import { NextResponse } from 'next/server';
import { DEFAULT_BENCHMARK_RULESET } from '@/lib/privacy/presets';
import { evaluateMinimizedVectorWithRules } from '@/lib/privacy/reconstructor';
import {
  getServerLedgerSnapshot,
  recordMinimizedEvaluationOnServer,
  validateIncomingMinimizedPayload,
} from '@/lib/privacy/serverGuard';
import { ServerStoredRecord } from '@/lib/privacy/types';

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: 'INVALID_JSON',
        message: 'Malformed JSON body received by Zero-Trust Server.',
        violations: [],
      },
      { status: 400 }
    );
  }

  const validation = validateIncomingMinimizedPayload(body);

  if (!validation.valid || !validation.sanitizedVector) {
    return NextResponse.json(
      {
        ok: false,
        error: validation.errorCode ?? 'ZERO_TRUST_PII_DETECTED',
        message:
          'Security Violation: Zero-Trust Server rejected payload containing raw PII or unminimized sensitive fields.',
        violations: validation.violations,
      },
      { status: 400 }
    );
  }

  const vector = validation.sanitizedVector;
  const evaluation = evaluateMinimizedVectorWithRules(
    vector,
    DEFAULT_BENCHMARK_RULESET,
    'ZERO_TRUST_SERVER'
  );

  const storedRecord: ServerStoredRecord = {
    recordId: `srv_${vector.anonCohortHash.slice(3, 11)}_${Date.now().toString(36)}`,
    receivedAt: new Date().toISOString(),
    anonCohortHash: vector.anonCohortHash,
    vector,
    riskTier: evaluation.riskTier,
    finHealthPercentile: evaluation.finHealthPercentile,
  };

  recordMinimizedEvaluationOnServer(storedRecord);

  return NextResponse.json(
    {
      ok: true,
      evaluation,
      benchmarkRuleset: DEFAULT_BENCHMARK_RULESET,
      storedRecord,
      ledgerCount: getServerLedgerSnapshot().length,
    },
    { status: 200 }
  );
}
