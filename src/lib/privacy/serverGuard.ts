import { RAW_PII_PATTERNS } from './classifier';
import {
  AgeBand,
  CreditTier,
  EmploymentType,
  HouseholdSizeBracket,
  IncomeBracket,
  MinimizedFeatureVector,
  PiiViolationFinding,
  ProgramCategory,
  ServerStoredRecord,
} from './types';
import { WireMinimizedPayload } from './transformer';

const SERVER_PROHIBITED_KEYS = new Set([
  'fullname',
  'name',
  'firstname',
  'lastname',
  'nationalid',
  'ssn',
  'taxid',
  'passport',
  'email',
  'emailaddress',
  'phone',
  'phonenumber',
  'mobile',
  'exactaddress',
  'address',
  'street',
  'gps',
  'lat',
  'lng',
  'latitude',
  'longitude',
  'medicalnotes',
  'clinicalnotes',
  'diagnosis',
  'icd10',
  'prescription',
  'annualincome',
  'income',
  'salary',
  'monthlydebt',
  'debt',
  'liquidsavings',
  'savings',
  'bankbalance',
  'creditscore',
  'fico',
  'age',
  'dob',
  'dateofbirth',
  'bmi',
  'systolicbp',
  'diastolicbp',
  'bloodpressure',
  'monthlymedicalspend',
  'medicalspend',
  'zipcode',
  'postalcode',
]);

const ALLOWED_MINIMIZED_KEYS = new Set([
  '__boundary',
  'schemaVersion',
  'anonCohortHash',
  'incomeBracket',
  'incomeZScore',
  'medicalBurdenZScore',
  'ageBand',
  'creditTier',
  'regionPrefix',
  'debtToIncomeSafe',
  'severeDebtStressFlag',
  'emergencyRunwayAdequate',
  'highMedicalBurdenFlag',
  'cardiometabolicRiskElevated',
  'employmentType',
  'householdSizeBracket',
  'requestedProgramCategory',
]);

const VALID_INCOME_BRACKETS = new Set<IncomeBracket>([
  'bracket_1',
  'bracket_2',
  'bracket_3',
  'bracket_4',
  'bracket_5',
]);
const VALID_AGE_BANDS = new Set<AgeBand>([
  '18_25',
  '26_35',
  '36_49',
  '50_64',
  '65_plus',
]);
const VALID_CREDIT_TIERS = new Set<CreditTier>([
  'subprime',
  'near_prime',
  'prime',
  'super_prime',
]);
const VALID_EMPLOYMENT = new Set<EmploymentType>([
  'salaried',
  'freelancer',
  'contract',
  'retired',
]);
const VALID_HOUSEHOLD = new Set<HouseholdSizeBracket>(['1', '2_3', '4_plus']);
const VALID_PROGRAMS = new Set<ProgramCategory>([
  'comprehensive_benefit',
  'medical_relief',
  'income_stabilization',
  'debt_restructure',
]);

function scanUntrustedNode(
  node: unknown,
  path: string,
  violations: PiiViolationFinding[],
  enforceStrictAllowlist: boolean
): void {
  if (node === null || node === undefined) return;

  if (Array.isArray(node)) {
    node.forEach((item, index) =>
      scanUntrustedNode(item, `${path}[${index}]`, violations, enforceStrictAllowlist)
    );
    return;
  }

  if (typeof node === 'object') {
    for (const [key, val] of Object.entries(node as Record<string, unknown>)) {
      const nextPath = path ? `${path}.${key}` : key;
      const normalized = key.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();

      if (SERVER_PROHIBITED_KEYS.has(normalized)) {
        violations.push({
          path: nextPath,
          reason: `Zero-Trust Firewall rejected raw sensitive key "${key}".`,
          ruleType: 'PROHIBITED_KEY',
        });
      } else if (enforceStrictAllowlist && path === '' && !ALLOWED_MINIMIZED_KEYS.has(key)) {
        violations.push({
          path: nextPath,
          reason: `Unrecognized unapproved field "${key}" rejected by strict Zero-Trust schema.`,
          ruleType: 'PROHIBITED_KEY',
        });
      }

      scanUntrustedNode(val, nextPath, violations, false);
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
        path,
        reason: 'Raw SSN / National ID value detected in request payload.',
        ruleType: 'RAW_PATTERN_MATCH',
      });
    } else if (RAW_PII_PATTERNS.EMAIL_REGEX.test(trimmed)) {
      violations.push({
        path,
        reason: 'Raw email address detected in request payload.',
        ruleType: 'RAW_PATTERN_MATCH',
      });
    } else if (RAW_PII_PATTERNS.PHONE_REGEX.test(trimmed)) {
      violations.push({
        path,
        reason: 'Raw phone number detected in request payload.',
        ruleType: 'RAW_PATTERN_MATCH',
      });
    } else if (
      RAW_PII_PATTERNS.GPS_COORDS_REGEX.test(trimmed) ||
      RAW_PII_PATTERNS.STREET_ADDRESS_REGEX.test(trimmed)
    ) {
      violations.push({
        path,
        reason: 'Exact physical street address or GPS coordinates detected.',
        ruleType: 'RAW_PATTERN_MATCH',
      });
    } else if (RAW_PII_PATTERNS.CLINICAL_NOTES_REGEX.test(trimmed)) {
      violations.push({
        path,
        reason: 'Raw clinical diagnosis or prescription note detected.',
        ruleType: 'RAW_PATTERN_MATCH',
      });
    } else if (/^\d{5}(?:-\d{4})?$/.test(trimmed)) {
      violations.push({
        path,
        reason: 'Exact 5-digit ZIP code detected; server accepts only 3-digit SCF prefix (NNNxx).',
        ruleType: 'UNMINIMIZED_SENSITIVE_VALUE',
      });
    }
  } else if (typeof node === 'number') {
    if (Math.abs(node) > 10) {
      violations.push({
        path,
        reason: `Unminimized raw numeric magnitude (${node}) detected; server only accepts normalized z-scores in [-5, 5].`,
        ruleType: 'UNMINIMIZED_SENSITIVE_VALUE',
      });
    }
  }
}

export interface ZeroTrustValidationResult {
  valid: boolean;
  errorCode?: 'ZERO_TRUST_PII_DETECTED' | 'INVALID_MINIMIZED_SCHEMA';
  violations: PiiViolationFinding[];
  sanitizedVector?: MinimizedFeatureVector;
}

export function validateIncomingMinimizedPayload(
  payload: unknown
): ZeroTrustValidationResult {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    return {
      valid: false,
      errorCode: 'INVALID_MINIMIZED_SCHEMA',
      violations: [
        {
          path: '$',
          reason: 'Payload must be a JSON object matching MinimizedFeatureVector.',
          ruleType: 'UNMINIMIZED_SENSITIVE_VALUE',
        },
      ],
    };
  }

  const violations: PiiViolationFinding[] = [];
  scanUntrustedNode(payload, '', violations, true);

  if (violations.length > 0) {
    return {
      valid: false,
      errorCode: 'ZERO_TRUST_PII_DETECTED',
      violations,
    };
  }

  const candidate = payload as Partial<WireMinimizedPayload>;

  if (
    candidate.schemaVersion !== '1.0' ||
    typeof candidate.anonCohortHash !== 'string' ||
    !RAW_PII_PATTERNS.SAFE_COHORT_HASH_REGEX.test(candidate.anonCohortHash) ||
    !candidate.incomeBracket ||
    !VALID_INCOME_BRACKETS.has(candidate.incomeBracket) ||
    typeof candidate.incomeZScore !== 'number' ||
    typeof candidate.medicalBurdenZScore !== 'number' ||
    !candidate.ageBand ||
    !VALID_AGE_BANDS.has(candidate.ageBand) ||
    !candidate.creditTier ||
    !VALID_CREDIT_TIERS.has(candidate.creditTier) ||
    typeof candidate.regionPrefix !== 'string' ||
    !/^\d{3}xx$/.test(candidate.regionPrefix) ||
    typeof candidate.debtToIncomeSafe !== 'boolean' ||
    typeof candidate.severeDebtStressFlag !== 'boolean' ||
    typeof candidate.emergencyRunwayAdequate !== 'boolean' ||
    typeof candidate.highMedicalBurdenFlag !== 'boolean' ||
    typeof candidate.cardiometabolicRiskElevated !== 'boolean' ||
    !candidate.employmentType ||
    !VALID_EMPLOYMENT.has(candidate.employmentType) ||
    !candidate.householdSizeBracket ||
    !VALID_HOUSEHOLD.has(candidate.householdSizeBracket) ||
    !candidate.requestedProgramCategory ||
    !VALID_PROGRAMS.has(candidate.requestedProgramCategory)
  ) {
    return {
      valid: false,
      errorCode: 'INVALID_MINIMIZED_SCHEMA',
      violations: [
        {
          path: '$',
          reason: 'Missing or malformed fields in MinimizedFeatureVector contract.',
          ruleType: 'UNMINIMIZED_SENSITIVE_VALUE',
        },
      ],
    };
  }

  return {
    valid: true,
    violations: [],
    sanitizedVector: {
      __boundary: 'MINIMIZED_DERIVED_VECTOR',
      schemaVersion: '1.0',
      anonCohortHash: candidate.anonCohortHash,
      incomeBracket: candidate.incomeBracket,
      incomeZScore: candidate.incomeZScore,
      medicalBurdenZScore: candidate.medicalBurdenZScore,
      ageBand: candidate.ageBand,
      creditTier: candidate.creditTier,
      regionPrefix: candidate.regionPrefix,
      debtToIncomeSafe: candidate.debtToIncomeSafe,
      severeDebtStressFlag: candidate.severeDebtStressFlag,
      emergencyRunwayAdequate: candidate.emergencyRunwayAdequate,
      highMedicalBurdenFlag: candidate.highMedicalBurdenFlag,
      cardiometabolicRiskElevated: candidate.cardiometabolicRiskElevated,
      employmentType: candidate.employmentType,
      householdSizeBracket: candidate.householdSizeBracket,
      requestedProgramCategory: candidate.requestedProgramCategory,
    },
  };
}

/**
 * Cold-start anonymized cohort benchmark records.
 * Ensures stateless serverless deployments (e.g., Vercel) always exhibit realistic
 * multi-user anonymized records during "Simulate Server Breach" audits with zero PII.
 */
export const COLD_START_COHORT_SEEDS: ServerStoredRecord[] = [
  {
    recordId: 'srv_seed_cohort_a1',
    receivedAt: '2026-12-01T08:15:00.000Z',
    anonCohortHash: 'ds_9f81c402e7a14b88c019d3e2',
    vector: {
      __boundary: 'MINIMIZED_DERIVED_VECTOR',
      schemaVersion: '1.0',
      anonCohortHash: 'ds_9f81c402e7a14b88c019d3e2',
      incomeBracket: 'bracket_2',
      incomeZScore: -0.49,
      medicalBurdenZScore: 1.42,
      ageBand: '50_64',
      creditTier: 'near_prime',
      regionPrefix: '606xx',
      debtToIncomeSafe: false,
      severeDebtStressFlag: true,
      emergencyRunwayAdequate: false,
      highMedicalBurdenFlag: true,
      cardiometabolicRiskElevated: true,
      employmentType: 'contract',
      householdSizeBracket: '2_3',
      requestedProgramCategory: 'medical_relief',
    },
    riskTier: 'CRITICAL_RELIEF_PRIORITY',
    finHealthPercentile: 18,
  },
  {
    recordId: 'srv_seed_cohort_b2',
    receivedAt: '2026-12-01T08:42:10.000Z',
    anonCohortHash: 'ds_3a70b914d52c88e014fa72b9',
    vector: {
      __boundary: 'MINIMIZED_DERIVED_VECTOR',
      schemaVersion: '1.0',
      anonCohortHash: 'ds_3a70b914d52c88e014fa72b9',
      incomeBracket: 'bracket_4',
      incomeZScore: 0.94,
      medicalBurdenZScore: -0.58,
      ageBand: '36_49',
      creditTier: 'super_prime',
      regionPrefix: '787xx',
      debtToIncomeSafe: true,
      severeDebtStressFlag: false,
      emergencyRunwayAdequate: true,
      highMedicalBurdenFlag: false,
      cardiometabolicRiskElevated: false,
      employmentType: 'salaried',
      householdSizeBracket: '2_3',
      requestedProgramCategory: 'comprehensive_benefit',
    },
    riskTier: 'LOW_RISK',
    finHealthPercentile: 92,
  },
  {
    recordId: 'srv_seed_cohort_c3',
    receivedAt: '2026-12-01T09:05:44.000Z',
    anonCohortHash: 'ds_6e12f08cb43971ad5502e8c4',
    vector: {
      __boundary: 'MINIMIZED_DERIVED_VECTOR',
      schemaVersion: '1.0',
      anonCohortHash: 'ds_6e12f08cb43971ad5502e8c4',
      incomeBracket: 'bracket_2',
      incomeZScore: -0.38,
      medicalBurdenZScore: 0.36,
      ageBand: '26_35',
      creditTier: 'prime',
      regionPrefix: '941xx',
      debtToIncomeSafe: true,
      severeDebtStressFlag: false,
      emergencyRunwayAdequate: false,
      highMedicalBurdenFlag: false,
      cardiometabolicRiskElevated: false,
      employmentType: 'freelancer',
      householdSizeBracket: '1',
      requestedProgramCategory: 'income_stabilization',
    },
    riskTier: 'ELEVATED_PRIORITY',
    finHealthPercentile: 52,
  },
];

const MAX_SERVER_RECORDS = 50;
const serverMinimizedLedger: ServerStoredRecord[] = [...COLD_START_COHORT_SEEDS];

export function recordMinimizedEvaluationOnServer(record: ServerStoredRecord): void {
  const existingIdx = serverMinimizedLedger.findIndex(
    (r) => r.anonCohortHash === record.anonCohortHash
  );
  if (existingIdx >= 0) {
    serverMinimizedLedger[existingIdx] = record;
  } else {
    serverMinimizedLedger.unshift(record);
    if (serverMinimizedLedger.length > MAX_SERVER_RECORDS) {
      serverMinimizedLedger.pop();
    }
  }
}

export function getServerLedgerSnapshot(): ServerStoredRecord[] {
  return [...serverMinimizedLedger];
}

export function clearServerLedger(): void {
  serverMinimizedLedger.length = 0;
}

export function resetServerLedgerToSeeds(): void {
  serverMinimizedLedger.length = 0;
  serverMinimizedLedger.push(...COLD_START_COHORT_SEEDS);
}
