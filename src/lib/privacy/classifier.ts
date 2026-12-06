import {
  ClassificationReport,
  DetectionSource,
  FieldCategory,
  FieldClassification,
  SensitivityLevel,
} from './types';

interface SchemaFieldRule {
  level: SensitivityLevel;
  category: FieldCategory;
  rationale: string;
  transformationRule: string;
  riskWeight: number;
}

const SCHEMA_METADATA_REGISTRY: Record<string, SchemaFieldRule> = {
  fullname: {
    level: 'STRICT_LOCAL',
    category: 'IDENTITY',
    rationale: 'Direct personal identifier (legal full name).',
    transformationRule: 'Strip completely; retain in local vault for UI greeting only.',
    riskWeight: 95,
  },
  name: {
    level: 'STRICT_LOCAL',
    category: 'IDENTITY',
    rationale: 'Direct personal name identifier.',
    transformationRule: 'Strip completely; never transmit.',
    riskWeight: 95,
  },
  nationalid: {
    level: 'STRICT_LOCAL',
    category: 'IDENTITY',
    rationale: 'Government-issued SSN / National ID.',
    transformationRule: 'Strip raw ID; contribute only to salted local SHA-256 cohort commitment.',
    riskWeight: 100,
  },
  ssn: {
    level: 'STRICT_LOCAL',
    category: 'IDENTITY',
    rationale: 'Social Security / Taxpayer Identifier.',
    transformationRule: 'Strip raw SSN; zero server transmission.',
    riskWeight: 100,
  },
  email: {
    level: 'STRICT_LOCAL',
    category: 'IDENTITY',
    rationale: 'Direct contact & cross-database correlation identifier.',
    transformationRule: 'Strip raw email; salt-hash locally only for anonymous deduplication.',
    riskWeight: 92,
  },
  phone: {
    level: 'STRICT_LOCAL',
    category: 'IDENTITY',
    rationale: 'Direct telecom personal identifier.',
    transformationRule: 'Strip completely; never transmit.',
    riskWeight: 90,
  },
  exactaddress: {
    level: 'STRICT_LOCAL',
    category: 'LOCATION',
    rationale: 'Exact street residence and/or GPS coordinates.',
    transformationRule: 'Strip street & GPS coordinates; coarsen ZIP separately to 3-digit prefix.',
    riskWeight: 96,
  },
  address: {
    level: 'STRICT_LOCAL',
    category: 'LOCATION',
    rationale: 'Physical home address.',
    transformationRule: 'Strip completely; never transmit.',
    riskWeight: 95,
  },
  medicalnotes: {
    level: 'STRICT_LOCAL',
    category: 'MEDICAL',
    rationale: 'Free-text clinical diagnoses (ICD-10) and prescription details.',
    transformationRule: 'Strip clinical notes; keep strictly inside browser vault.',
    riskWeight: 100,
  },
  annualincome: {
    level: 'DERIVABLE',
    category: 'FINANCIAL',
    rationale: 'Exact annual compensation reveals sensitive socioeconomic status.',
    transformationRule: 'Convert to coarse incomeBracket (bracket_1..5) + normalized incomeZScore.',
    riskWeight: 72,
  },
  income: {
    level: 'DERIVABLE',
    category: 'FINANCIAL',
    rationale: 'Exact compensation figure.',
    transformationRule: 'Bucket into coarse income bracket and z-score.',
    riskWeight: 72,
  },
  monthlydebt: {
    level: 'DERIVABLE',
    category: 'FINANCIAL',
    rationale: 'Exact debt obligations expose private liabilities.',
    transformationRule: 'Derive boolean threshold proofs (debtToIncomeSafe, severeDebtStressFlag).',
    riskWeight: 68,
  },
  liquidsavings: {
    level: 'DERIVABLE',
    category: 'FINANCIAL',
    rationale: 'Exact liquid asset balance.',
    transformationRule: 'Derive boolean proof (emergencyRunwayAdequate) without exposing balance.',
    riskWeight: 66,
  },
  creditscore: {
    level: 'DERIVABLE',
    category: 'FINANCIAL',
    rationale: 'Exact FICO/credit bureau score.',
    transformationRule: 'Coarsen into creditTier (subprime | near_prime | prime | super_prime).',
    riskWeight: 64,
  },
  age: {
    level: 'DERIVABLE',
    category: 'DEMOGRAPHIC',
    rationale: 'Exact age acts as a quasi-identifier when combined with ZIP.',
    transformationRule: 'Coarsen into multi-year ageBand (18_25..65_plus).',
    riskWeight: 52,
  },
  bmi: {
    level: 'DERIVABLE',
    category: 'MEDICAL',
    rationale: 'Biometric clinical body-mass measurement.',
    transformationRule: 'Fold into boolean cardiometabolicRiskElevated indicator.',
    riskWeight: 74,
  },
  systolicbp: {
    level: 'DERIVABLE',
    category: 'MEDICAL',
    rationale: 'Raw systolic blood pressure reading.',
    transformationRule: 'Fold into boolean cardiometabolicRiskElevated indicator.',
    riskWeight: 76,
  },
  diastolicbp: {
    level: 'DERIVABLE',
    category: 'MEDICAL',
    rationale: 'Raw diastolic blood pressure reading.',
    transformationRule: 'Fold into boolean cardiometabolicRiskElevated indicator.',
    riskWeight: 76,
  },
  monthlymedicalspend: {
    level: 'DERIVABLE',
    category: 'MEDICAL',
    rationale: 'Exact out-of-pocket healthcare spend.',
    transformationRule: 'Derive highMedicalBurdenFlag + normalized medicalBurdenZScore.',
    riskWeight: 75,
  },
  zipcode: {
    level: 'DERIVABLE',
    category: 'LOCATION',
    rationale: '5-digit ZIP code narrows re-identification cohort.',
    transformationRule: 'Truncate to 3-digit SCF regionPrefix (e.g., 941xx).',
    riskWeight: 58,
  },
  employmenttype: {
    level: 'PUBLIC',
    category: 'PUBLIC_PREF',
    rationale: 'Coarse occupational class safe for policy matching.',
    transformationRule: 'Pass validated enum directly.',
    riskWeight: 10,
  },
  householdsizebracket: {
    level: 'PUBLIC',
    category: 'PUBLIC_PREF',
    rationale: 'Pre-bucketed household size range.',
    transformationRule: 'Pass validated enum directly.',
    riskWeight: 10,
  },
  requestedprogramcategory: {
    level: 'PUBLIC',
    category: 'PUBLIC_PREF',
    rationale: 'Non-identifying benefit catalog category.',
    transformationRule: 'Pass validated enum directly.',
    riskWeight: 5,
  },
};

// Pattern & heuristic regexes for runtime value inspection
const SSN_NATIONAL_ID_REGEX = /\b(?!000|666|9\d{2})\d{3}[-\s]?(?!00)\d{2}[-\s]?(?!0000)\d{4}\b|\b[A-Z]{2}\d{6,9}\b/;
const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
const PHONE_REGEX = /(?:\+\d{1,2}\s*)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/;
const GPS_COORDS_REGEX = /\(?-?\d{1,2}\.\d{3,},\s*-?\d{1,3}\.\d{3,}\)?/;
const STREET_ADDRESS_REGEX = /\b\d{2,5}\s+[A-Za-z0-9.\s]{2,30}\b(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Lane|Ln|Dr|Drive|Way|Ct)\b/i;
const CLINICAL_NOTES_REGEX = /\b(?:ICD-10|Rx:|Metformin|Semaglutide|Lisinopril|Albuterol|Diabetes|Hypertension|Asthma|mg\b)/i;
const FULL_ZIP_REGEX = /^\d{5}(?:-\d{4})?$/;
const SAFE_COHORT_HASH_REGEX = /^ds_[a-f0-9]{16,64}$/;
const COARSE_ZIP_PREFIX_REGEX = /^\d{3}xx$/;

const IGNORED_META_KEYS = new Set(['__boundary', 'personaId', 'schemaVersion']);

function normalizeKey(key: string): string {
  return key.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
}

export function classifyField(field: string, value: unknown): FieldClassification {
  const normalized = normalizeKey(field);
  const schemaMatch = SCHEMA_METADATA_REGISTRY[normalized];
  const detectedBy: DetectionSource[] = [];

  let level: SensitivityLevel = schemaMatch ? schemaMatch.level : 'PUBLIC';
  let category: FieldCategory = schemaMatch ? schemaMatch.category : 'PUBLIC_PREF';
  let rationale = schemaMatch
    ? schemaMatch.rationale
    : 'Non-sensitive categorical or structural parameter.';
  let transformationRule = schemaMatch
    ? schemaMatch.transformationRule
    : 'Transmit only if part of MinimizedFeatureVector contract.';
  let riskWeight = schemaMatch ? schemaMatch.riskWeight : 8;

  if (schemaMatch) {
    detectedBy.push('SCHEMA_METADATA');
  }

  // Runtime pattern & heuristic inspection (overrides upward if stricter PII is found!)
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!SAFE_COHORT_HASH_REGEX.test(trimmed) && !COARSE_ZIP_PREFIX_REGEX.test(trimmed)) {
      if (SSN_NATIONAL_ID_REGEX.test(trimmed)) {
        detectedBy.push('PATTERN_REGEX');
        level = 'STRICT_LOCAL';
        category = 'IDENTITY';
        rationale = 'Matched National ID / SSN pattern in string value.';
        transformationRule = 'Strip raw National ID; never transmit.';
        riskWeight = 100;
      } else if (EMAIL_REGEX.test(trimmed)) {
        detectedBy.push('PATTERN_REGEX');
        level = 'STRICT_LOCAL';
        category = 'IDENTITY';
        rationale = 'Matched RFC email address pattern in value.';
        transformationRule = 'Strip raw email; salt-hash locally if needed.';
        riskWeight = Math.max(riskWeight, 94);
      } else if (PHONE_REGEX.test(trimmed)) {
        detectedBy.push('PATTERN_REGEX');
        level = 'STRICT_LOCAL';
        category = 'IDENTITY';
        rationale = 'Matched telephone number pattern in value.';
        transformationRule = 'Strip raw phone number.';
        riskWeight = Math.max(riskWeight, 90);
      } else if (GPS_COORDS_REGEX.test(trimmed) || STREET_ADDRESS_REGEX.test(trimmed)) {
        detectedBy.push('PATTERN_REGEX');
        level = 'STRICT_LOCAL';
        category = 'LOCATION';
        rationale = 'Matched exact street address or GPS lat/lng coordinates.';
        transformationRule = 'Strip street/GPS; use coarse 3-digit region prefix only.';
        riskWeight = Math.max(riskWeight, 96);
      } else if (CLINICAL_NOTES_REGEX.test(trimmed)) {
        detectedBy.push('PATTERN_REGEX');
        level = 'STRICT_LOCAL';
        category = 'MEDICAL';
        rationale = 'Matched clinical diagnosis (ICD-10) or prescription medication token.';
        transformationRule = 'Keep clinical text strictly in local browser vault.';
        riskWeight = 100;
      } else if (FULL_ZIP_REGEX.test(trimmed) && level === 'PUBLIC') {
        detectedBy.push('PATTERN_REGEX');
        level = 'DERIVABLE';
        category = 'LOCATION';
        rationale = 'Detected exact 5/9-digit postal ZIP code.';
        transformationRule = 'Coarsen to 3-digit SCF prefix (e.g., 941xx).';
        riskWeight = Math.max(riskWeight, 58);
      } else if (
        !schemaMatch &&
        /^[A-Z][a-z]+\s+[A-Z][a-zA-Z-]+$/.test(trimmed) &&
        /(name|applicant|holder|patient|user)/i.test(field)
      ) {
        detectedBy.push('VALUE_HEURISTIC');
        level = 'STRICT_LOCAL';
        category = 'IDENTITY';
        rationale = 'Heuristic match for full person name on identity-like key.';
        transformationRule = 'Strip raw person name.';
        riskWeight = 92;
      }
    }
  } else if (typeof value === 'number' && Number.isFinite(value)) {
    if (/(income|salary|wage|savings|networth|debt|balance|medicalspend)/i.test(normalized)) {
      detectedBy.push('VALUE_HEURISTIC');
      if (level === 'PUBLIC') {
        level = 'DERIVABLE';
        category = 'FINANCIAL';
        rationale = 'Heuristic match for raw monetary figure.';
        transformationRule = 'Convert to coarse bracket, z-score, or boolean threshold proof.';
        riskWeight = 70;
      }
    } else if (/(bp|systolic|diastolic|bmi|glucose|heartrate|cholesterol)/i.test(normalized)) {
      detectedBy.push('VALUE_HEURISTIC');
      if (level === 'PUBLIC') {
        level = 'DERIVABLE';
        category = 'MEDICAL';
        rationale = 'Heuristic match for raw clinical biometric reading.';
        transformationRule = 'Fold into boolean clinical risk indicator.';
        riskWeight = 75;
      }
    }
  }

  if (detectedBy.length === 0) {
    detectedBy.push('VALUE_HEURISTIC');
  }

  return {
    field,
    level,
    category,
    detectedBy,
    rationale,
    transformationRule,
    riskWeight,
  };
}

export function classifyDataObject(input: Record<string, unknown>): ClassificationReport {
  const fields: Record<string, FieldClassification> = {};
  const strictLocalFields: string[] = [];
  const derivableFields: string[] = [];
  const publicFields: string[] = [];

  for (const [key, value] of Object.entries(input)) {
    if (IGNORED_META_KEYS.has(key)) {
      continue;
    }
    const classification = classifyField(key, value);
    fields[key] = classification;
    switch (classification.level) {
      case 'STRICT_LOCAL':
        strictLocalFields.push(key);
        break;
      case 'DERIVABLE':
        derivableFields.push(key);
        break;
      case 'PUBLIC':
        publicFields.push(key);
        break;
    }
  }

  const allEntries = Object.values(fields);
  const weightedAvg =
    allEntries.length > 0
      ? allEntries.reduce((acc, item) => acc + item.riskWeight, 0) / allEntries.length
      : 0;
  const strictPenalty = strictLocalFields.length > 0 ? 22 : 0;
  const overallSensitivityScore = Math.min(100, Math.round(weightedAvg + strictPenalty));

  return {
    fields,
    strictLocalFields,
    derivableFields,
    publicFields,
    overallSensitivityScore,
    containsStrictLocal: strictLocalFields.length > 0,
    containsDerivable: derivableFields.length > 0,
  };
}

export const RAW_PII_PATTERNS = {
  SSN_NATIONAL_ID_REGEX,
  EMAIL_REGEX,
  PHONE_REGEX,
  GPS_COORDS_REGEX,
  STREET_ADDRESS_REGEX,
  CLINICAL_NOTES_REGEX,
  SAFE_COHORT_HASH_REGEX,
};
