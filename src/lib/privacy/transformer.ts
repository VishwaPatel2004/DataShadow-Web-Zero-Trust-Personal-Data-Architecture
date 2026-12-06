import { classifyDataObject, RAW_PII_PATTERNS } from './classifier';
import {
  AgeBand,
  CreditTier,
  IncomeBracket,
  LocalExactMetrics,
  MinimizedFeatureVector,
  PayloadMinimizationMetrics,
  PiiViolationFinding,
  RawPersonalProfile,
  TransformationArtifacts,
} from './types';

const NATIONAL_INCOME_MEAN = 74580;
const NATIONAL_INCOME_STD = 38500;
const NATIONAL_ANNUAL_MEDICAL_MEAN = 4320;
const NATIONAL_ANNUAL_MEDICAL_STD = 2950;

const CLIENT_BLOCKED_RAW_KEYS = new Set([
  'fullname',
  'name',
  'firstname',
  'lastname',
  'nationalid',
  'ssn',
  'taxid',
  'email',
  'phone',
  'phonenumber',
  'exactaddress',
  'address',
  'streetaddress',
  'gps',
  'coordinates',
  'medicalnotes',
  'diagnosis',
  'prescriptions',
  'annualincome',
  'income',
  'salary',
  'monthlydebt',
  'debt',
  'liquidsavings',
  'savings',
  'creditscore',
  'age',
  'bmi',
  'systolicbp',
  'diastolicbp',
  'bloodpressure',
  'monthlymedicalspend',
  'zipcode',
  'postalcode',
]);

export class ClientEgressSecurityError extends Error {
  public readonly code = 'CLIENT_EGRESS_PII_BLOCKED' as const;
  public readonly violations: PiiViolationFinding[];

  constructor(violations: PiiViolationFinding[]) {
    super(
      `Client Egress Firewall blocked outbound fetch(): ${violations
        .map((v) => `${v.path} (${v.reason})`)
        .join('; ')}`
    );
    this.name = 'ClientEgressSecurityError';
    this.violations = violations;
  }
}

export function computeIncomeBracket(annualIncome: number): IncomeBracket {
  if (annualIncome < 35000) return 'bracket_1';
  if (annualIncome < 65000) return 'bracket_2';
  if (annualIncome < 100000) return 'bracket_3';
  if (annualIncome < 150000) return 'bracket_4';
  return 'bracket_5';
}

export function computeAgeBand(age: number): AgeBand {
  if (age <= 25) return '18_25';
  if (age <= 35) return '26_35';
  if (age <= 49) return '36_49';
  if (age <= 64) return '50_64';
  return '65_plus';
}

export function computeCreditTier(creditScore: number): CreditTier {
  if (creditScore < 620) return 'subprime';
  if (creditScore < 680) return 'near_prime';
  if (creditScore < 740) return 'prime';
  return 'super_prime';
}

export function coarsenZipCode(zipCode: string): string {
  const digits = zipCode.replace(/\D/g, '');
  if (digits.length < 3) {
    return '000xx';
  }
  return `${digits.slice(0, 3)}xx`;
}

function roundToTwo(val: number): number {
  return Math.round(val * 100) / 100;
}

export async function computeSaltedCohortHash(
  nationalId: string,
  email: string,
  salt: string
): Promise<string> {
  const normalizedPayload = `${salt}::${nationalId.replace(/\D/g, '')}::${email
    .trim()
    .toLowerCase()}`;
  const encoded = new TextEncoder().encode(normalizedPayload);
  const digestBuffer = await globalThis.crypto.subtle.digest('SHA-256', encoded);
  const hex = Array.from(new Uint8Array(digestBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `ds_${hex.slice(0, 24)}`;
}

export function computeLocalExactMetrics(profile: RawPersonalProfile): LocalExactMetrics {
  const safeAnnualIncome = Math.max(1, profile.annualIncome);
  const monthlyIncome = safeAnnualIncome / 12;
  const dtiRatioPct = roundToTwo((profile.monthlyDebt / monthlyIncome) * 100);

  const estimatedMonthlyEssentialOutflow = Math.max(
    800,
    profile.monthlyDebt + profile.monthlyMedicalSpend + monthlyIncome * 0.32
  );
  const emergencyRunwayMonths = roundToTwo(
    profile.liquidSavings / estimatedMonthlyEssentialOutflow
  );

  const annualMedicalSpend = profile.monthlyMedicalSpend * 12;
  const medicalToIncomePct = roundToTwo((annualMedicalSpend / safeAnnualIncome) * 100);

  const meanArterialPressure = roundToTwo(
    profile.diastolicBp + (profile.systolicBp - profile.diastolicBp) / 3
  );

  return {
    dtiRatioPct,
    emergencyRunwayMonths,
    medicalToIncomePct,
    meanArterialPressure,
  };
}

export function measureUtf8Bytes(value: unknown): number {
  const serialized = JSON.stringify(value);
  return new TextEncoder().encode(serialized).byteLength;
}

export async function transformProfileToMinimized(
  profile: RawPersonalProfile,
  salt = 'datashadow-snh26-local-salt-v1'
): Promise<TransformationArtifacts> {
  const startTime = performance.now();

  const rawRecord: Record<string, unknown> = { ...profile };
  const classification = classifyDataObject(rawRecord);
  const localExactMetrics = computeLocalExactMetrics(profile);

  const anonCohortHash = await computeSaltedCohortHash(
    profile.nationalId,
    profile.email,
    salt
  );

  const safeIncome = Math.max(0, profile.annualIncome);
  const annualMedicalSpend = Math.max(0, profile.monthlyMedicalSpend * 12);

  const incomeZScore = roundToTwo(
    Math.max(-3, Math.min(4, (safeIncome - NATIONAL_INCOME_MEAN) / NATIONAL_INCOME_STD))
  );
  const medicalBurdenZScore = roundToTwo(
    Math.max(
      -2.5,
      Math.min(
        4.5,
        (annualMedicalSpend - NATIONAL_ANNUAL_MEDICAL_MEAN) / NATIONAL_ANNUAL_MEDICAL_STD
      )
    )
  );

  const minimizedVector: MinimizedFeatureVector = {
    __boundary: 'MINIMIZED_DERIVED_VECTOR',
    schemaVersion: '1.0',
    anonCohortHash,
    incomeBracket: computeIncomeBracket(safeIncome),
    incomeZScore,
    medicalBurdenZScore,
    ageBand: computeAgeBand(profile.age),
    creditTier: computeCreditTier(profile.creditScore),
    regionPrefix: coarsenZipCode(profile.zipCode),
    debtToIncomeSafe: localExactMetrics.dtiRatioPct <= 36,
    severeDebtStressFlag: localExactMetrics.dtiRatioPct > 45,
    emergencyRunwayAdequate: localExactMetrics.emergencyRunwayMonths >= 3,
    highMedicalBurdenFlag: localExactMetrics.medicalToIncomePct > 10,
    cardiometabolicRiskElevated:
      profile.bmi >= 30 || profile.systolicBp >= 140 || profile.diastolicBp >= 90,
    employmentType: profile.employmentType,
    householdSizeBracket: profile.householdSizeBracket,
    requestedProgramCategory: profile.requestedProgramCategory,
  };

  // Validate egress cleanliness immediately upon construction
  assertClientEgressSafe(minimizedVector);

  // Exclude internal __boundary tag from raw vs wire byte comparison for honest payload accounting
  const { __boundary: _rawBoundary, personaId: _pid, ...rawComparable } = profile;
  const wirePayload = toWirePayload(minimizedVector);

  const rawBytes = measureUtf8Bytes(rawComparable);
  const transmittedBytes = measureUtf8Bytes(wirePayload);
  const bytesSaved = Math.max(0, rawBytes - transmittedBytes);
  const minimizationPct =
    rawBytes > 0 ? roundToTwo((bytesSaved / rawBytes) * 100) : 0;

  const workerDurationMs = Math.max(0.05, roundToTwo(performance.now() - startTime));

  const metrics: PayloadMinimizationMetrics = {
    rawBytes,
    transmittedBytes,
    bytesSaved,
    minimizationPct,
    strippedFieldCount: classification.strictLocalFields.length,
    derivedFieldCount: classification.derivableFields.length,
  };

  return {
    minimizedVector,
    metrics,
    localExactMetrics,
    classification,
    workerDurationMs,
  };
}

export type WireMinimizedPayload = Omit<MinimizedFeatureVector, '__boundary'>;

export function toWirePayload(vector: MinimizedFeatureVector): WireMinimizedPayload {
  const { __boundary: _boundary, ...rest } = vector;
  return rest;
}

function scanClientObjectForRawPii(
  node: unknown,
  currentPath: string,
  violations: PiiViolationFinding[]
): void {
  if (node === null || node === undefined) return;

  if (Array.isArray(node)) {
    node.forEach((item, idx) =>
      scanClientObjectForRawPii(item, `${currentPath}[${idx}]`, violations)
    );
    return;
  }

  if (typeof node === 'object') {
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      const nextPath = currentPath ? `${currentPath}.${key}` : key;
      const normalized = key.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();

      if (CLIENT_BLOCKED_RAW_KEYS.has(normalized)) {
        violations.push({
          path: nextPath,
          reason: `Prohibited raw personal or unminimized field "${key}" cannot exit browser.`,
          ruleType: 'PROHIBITED_KEY',
        });
      }

      scanClientObjectForRawPii(value, nextPath, violations);
    }
    return;
  }

  if (typeof node === 'string') {
    const trimmed = node.trim();
    if (
      RAW_PII_PATTERNS.SAFE_COHORT_HASH_REGEX.test(trimmed) ||
      /^\d{3}xx$/.test(trimmed)
    ) {
      return;
    }
    if (RAW_PII_PATTERNS.SSN_NATIONAL_ID_REGEX.test(trimmed)) {
      violations.push({
        path: currentPath,
        reason: 'Raw SSN / National ID pattern detected in outbound string.',
        ruleType: 'RAW_PATTERN_MATCH',
      });
    } else if (RAW_PII_PATTERNS.EMAIL_REGEX.test(trimmed)) {
      violations.push({
        path: currentPath,
        reason: 'Raw email address detected in outbound string.',
        ruleType: 'RAW_PATTERN_MATCH',
      });
    } else if (RAW_PII_PATTERNS.PHONE_REGEX.test(trimmed)) {
      violations.push({
        path: currentPath,
        reason: 'Raw phone number detected in outbound string.',
        ruleType: 'RAW_PATTERN_MATCH',
      });
    } else if (
      RAW_PII_PATTERNS.GPS_COORDS_REGEX.test(trimmed) ||
      RAW_PII_PATTERNS.STREET_ADDRESS_REGEX.test(trimmed)
    ) {
      violations.push({
        path: currentPath,
        reason: 'Exact street address or GPS coordinates detected in outbound string.',
        ruleType: 'RAW_PATTERN_MATCH',
      });
    } else if (RAW_PII_PATTERNS.CLINICAL_NOTES_REGEX.test(trimmed)) {
      violations.push({
        path: currentPath,
        reason: 'Clinical diagnosis or prescription note detected in outbound string.',
        ruleType: 'RAW_PATTERN_MATCH',
      });
    } else if (/^\d{5}(?:-\d{4})?$/.test(trimmed)) {
      violations.push({
        path: currentPath,
        reason: 'Unmasked 5-digit ZIP code detected; must be coarsened to 3-digit SCF prefix.',
        ruleType: 'UNMINIMIZED_SENSITIVE_VALUE',
      });
    }
  }
}

/**
 * Mandatory Client-Side Egress Firewall.
 * Must be invoked prior to ANY fetch() call to /api/evaluate or /api/aggregate.
 */
export function assertClientEgressSafe(payload: unknown): void {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    throw new ClientEgressSecurityError([
      {
        path: '$',
        reason: 'Outbound payload must be a structured minimized feature object.',
        ruleType: 'UNMINIMIZED_SENSITIVE_VALUE',
      },
    ]);
  }

  const violations: PiiViolationFinding[] = [];
  scanClientObjectForRawPii(payload, '', violations);

  if (violations.length > 0) {
    throw new ClientEgressSecurityError(violations);
  }
}

/**
 * Safe Zero-Trust Fetch Helper enforcing client-side egress verification before serialization.
 */
export async function postZeroTrustJson<TResponse>(
  endpoint: '/api/evaluate' | '/api/aggregate',
  payload: WireMinimizedPayload | { vectors: WireMinimizedPayload[] }
): Promise<TResponse> {
  assertClientEgressSafe(payload);

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-DataShadow-Boundary': 'MINIMIZED_DERIVED_VECTOR',
    },
    body: JSON.stringify(payload),
  });

  const data: unknown = await response.json();
  if (!response.ok) {
    const errMsg =
      typeof data === 'object' && data !== null && 'message' in data
        ? String((data as { message: unknown }).message)
        : `Server rejected request with status ${response.status}`;
    throw new Error(errMsg);
  }

  return data as TResponse;
}
