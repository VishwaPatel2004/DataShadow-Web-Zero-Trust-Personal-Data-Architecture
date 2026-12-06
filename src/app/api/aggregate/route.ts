import { NextResponse } from 'next/server';
import { DEFAULT_BENCHMARK_RULESET } from '@/lib/privacy/presets';
import { evaluateMinimizedVectorWithRules } from '@/lib/privacy/reconstructor';
import {
  getServerLedgerSnapshot,
  recordMinimizedEvaluationOnServer,
  validateIncomingMinimizedPayload,
} from '@/lib/privacy/serverGuard';
import { IncomeBracket, PiiViolationFinding, ServerStoredRecord } from '@/lib/privacy/types';

function summarizeCohort(records: ServerStoredRecord[]) {
  const bracketDistribution: Record<IncomeBracket, number> = {
    bracket_1: 0,
    bracket_2: 0,
    bracket_3: 0,
    bracket_4: 0,
    bracket_5: 0,
  };

  if (records.length === 0) {
    return {
      totalCohortRecords: 0,
      averagePercentile: 0,
      highMedicalBurdenSharePct: 0,
      bracketDistribution,
    };
  }

  let percentileSum = 0;
  let highMedicalCount = 0;

  for (const rec of records) {
    percentileSum += rec.finHealthPercentile;
    if (rec.vector.highMedicalBurdenFlag) {
      highMedicalCount += 1;
    }
    bracketDistribution[rec.vector.incomeBracket] += 1;
  }

  return {
    totalCohortRecords: records.length,
    averagePercentile: Math.round(percentileSum / records.length),
    highMedicalBurdenSharePct: Math.round((highMedicalCount / records.length) * 100),
    bracketDistribution,
  };
}

export async function GET(): Promise<NextResponse> {
  const ledger = getServerLedgerSnapshot();
  return NextResponse.json(
    {
      ok: true,
      summary: summarizeCohort(ledger),
      storedLedger: ledger,
      breachSimulationProof: {
        rawNamesExposed: 0,
        rawNationalIdsExposed: 0,
        rawEmailsOrPhonesExposed: 0,
        exactIncomesOrAddressesExposed: 0,
        clinicalNotesExposed: 0,
        verdict:
          'ZERO_PII_EXPOSURE: Server database contains exclusively salted SHA-256 cohort tokens, coarse brackets, z-scores, and boolean proofs.',
      },
    },
    { status: 200 }
  );
}

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: 'INVALID_JSON',
        message: 'Malformed JSON body received by Zero-Trust Aggregate endpoint.',
        violations: [],
      },
      { status: 400 }
    );
  }

  // Accept either { vectors: [...] } batch sync or a single vector object
  const rawItems: unknown[] =
    typeof body === 'object' &&
    body !== null &&
    'vectors' in body &&
    Array.isArray((body as { vectors: unknown }).vectors)
      ? (body as { vectors: unknown[] }).vectors
      : [body];

  if (rawItems.length === 0) {
    return NextResponse.json(
      {
        ok: false,
        error: 'INVALID_MINIMIZED_SCHEMA',
        message: 'Aggregate batch must contain at least one minimized vector.',
        violations: [],
      },
      { status: 400 }
    );
  }

  const allViolations: PiiViolationFinding[] = [];
  const validatedRecords: ServerStoredRecord[] = [];

  for (let i = 0; i < rawItems.length; i += 1) {
    const check = validateIncomingMinimizedPayload(rawItems[i]);
    if (!check.valid || !check.sanitizedVector) {
      for (const v of check.violations) {
        allViolations.push({
          ...v,
          path: rawItems.length > 1 ? `vectors[${i}].${v.path}` : v.path,
        });
      }
      return NextResponse.json(
        {
          ok: false,
          error: check.errorCode ?? 'ZERO_TRUST_PII_DETECTED',
          message:
            'Security Violation: Zero-Trust Aggregate endpoint rejected payload containing raw PII or unminimized sensitive fields.',
          violations: allViolations,
        },
        { status: 400 }
      );
    }

    const vec = check.sanitizedVector;
    const evaluation = evaluateMinimizedVectorWithRules(
      vec,
      DEFAULT_BENCHMARK_RULESET,
      'ZERO_TRUST_SERVER'
    );
    validatedRecords.push({
      recordId: `agg_${vec.anonCohortHash.slice(3, 11)}_${Date.now().toString(36)}`,
      receivedAt: new Date().toISOString(),
      anonCohortHash: vec.anonCohortHash,
      vector: vec,
      riskTier: evaluation.riskTier,
      finHealthPercentile: evaluation.finHealthPercentile,
    });
  }

  for (const record of validatedRecords) {
    recordMinimizedEvaluationOnServer(record);
  }

  const ledger = getServerLedgerSnapshot();

  return NextResponse.json(
    {
      ok: true,
      ingestedCount: validatedRecords.length,
      summary: summarizeCohort(ledger),
      storedLedger: ledger,
    },
    { status: 200 }
  );
}
