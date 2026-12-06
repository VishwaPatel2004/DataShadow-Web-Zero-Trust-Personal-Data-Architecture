export type SensitivityLevel = 'STRICT_LOCAL' | 'DERIVABLE' | 'PUBLIC';

export type ConnectivityState = 'ONLINE' | 'DEGRADED' | 'OFFLINE';

export type ExecutionMode = 'LOCAL_ONLY' | 'HYBRID_MINIMIZED' | 'REMOTE_FALLBACK';

export type WorkflowIntent =
  | 'FULL_FINHEALTH_AUDIT'
  | 'LOCAL_VAULT_CHECK'
  | 'PUBLIC_CATALOG_LOOKUP';

export type IncomeBracket =
  | 'bracket_1'
  | 'bracket_2'
  | 'bracket_3'
  | 'bracket_4'
  | 'bracket_5';

export type AgeBand = '18_25' | '26_35' | '36_49' | '50_64' | '65_plus';

export type CreditTier = 'subprime' | 'near_prime' | 'prime' | 'super_prime';

export type EmploymentType = 'salaried' | 'freelancer' | 'contract' | 'retired';

export type HouseholdSizeBracket = '1' | '2_3' | '4_plus';

export type ProgramCategory =
  | 'comprehensive_benefit'
  | 'medical_relief'
  | 'income_stabilization'
  | 'debt_restructure';

export interface RawPersonalProfile {
  readonly __boundary: 'RAW_LOCAL_VAULT';
  personaId: string;
  // STRICT_LOCAL (Never leaves browser memory / IndexedDB)
  fullName: string;
  nationalId: string;
  email: string;
  phone: string;
  exactAddress: string;
  medicalNotes: string;
  // DERIVABLE (Must be transformed inside Web Worker before transmission)
  annualIncome: number;
  monthlyDebt: number;
  liquidSavings: number;
  creditScore: number;
  age: number;
  bmi: number;
  systolicBp: number;
  diastolicBp: number;
  monthlyMedicalSpend: number;
  zipCode: string;
  // PUBLIC (Safe categorical workflow parameters)
  employmentType: EmploymentType;
  householdSizeBracket: HouseholdSizeBracket;
  requestedProgramCategory: ProgramCategory;
}

export type FieldCategory =
  | 'IDENTITY'
  | 'FINANCIAL'
  | 'MEDICAL'
  | 'LOCATION'
  | 'DEMOGRAPHIC'
  | 'PUBLIC_PREF';

export type DetectionSource =
  | 'SCHEMA_METADATA'
  | 'PATTERN_REGEX'
  | 'VALUE_HEURISTIC';

export interface FieldClassification {
  field: string;
  level: SensitivityLevel;
  category: FieldCategory;
  detectedBy: DetectionSource[];
  rationale: string;
  transformationRule: string;
  riskWeight: number;
}

export interface ClassificationReport {
  fields: Record<string, FieldClassification>;
  strictLocalFields: string[];
  derivableFields: string[];
  publicFields: string[];
  overallSensitivityScore: number;
  containsStrictLocal: boolean;
  containsDerivable: boolean;
}

export interface MinimizedFeatureVector {
  readonly __boundary: 'MINIMIZED_DERIVED_VECTOR';
  schemaVersion: '1.0';
  anonCohortHash: string;
  incomeBracket: IncomeBracket;
  incomeZScore: number;
  medicalBurdenZScore: number;
  ageBand: AgeBand;
  creditTier: CreditTier;
  regionPrefix: string;
  debtToIncomeSafe: boolean;
  severeDebtStressFlag: boolean;
  emergencyRunwayAdequate: boolean;
  highMedicalBurdenFlag: boolean;
  cardiometabolicRiskElevated: boolean;
  employmentType: EmploymentType;
  householdSizeBracket: HouseholdSizeBracket;
  requestedProgramCategory: ProgramCategory;
}

export interface PayloadMinimizationMetrics {
  rawBytes: number;
  transmittedBytes: number;
  bytesSaved: number;
  minimizationPct: number;
  strippedFieldCount: number;
  derivedFieldCount: number;
}

export interface LocalExactMetrics {
  dtiRatioPct: number;
  emergencyRunwayMonths: number;
  medicalToIncomePct: number;
  meanArterialPressure: number;
}

export interface TransformationArtifacts {
  minimizedVector: MinimizedFeatureVector;
  metrics: PayloadMinimizationMetrics;
  localExactMetrics: LocalExactMetrics;
  classification: ClassificationReport;
  workerDurationMs: number;
}

export interface RoutingStep {
  stepName: string;
  executionTarget:
    | 'BROWSER_VAULT'
    | 'WEB_WORKER'
    | 'ZERO_TRUST_SERVER'
    | 'INDEXEDDB_CACHE';
  reason: string;
}

export interface RoutingDecision {
  mode: ExecutionMode;
  connectivity: ConnectivityState;
  sensitivityScore: number;
  requiresGlobalBenchmarks: boolean;
  usedOfflineFallback: boolean;
  rationale: string;
  stepBreakdown: RoutingStep[];
}

export interface MatchedBenefitPolicy {
  policyId: string;
  title: string;
  subsidyRatePct: number;
  maxAnnualBenefitUsd: number;
  matchConfidence: number;
  eligibilityReason: string;
}

export type RiskTier =
  | 'LOW_RISK'
  | 'MODERATE_RISK'
  | 'ELEVATED_PRIORITY'
  | 'CRITICAL_RELIEF_PRIORITY';

export interface AbstractServerEvaluation {
  evaluationId: string;
  evaluatedAt: string;
  source: 'ZERO_TRUST_SERVER' | 'LOCAL_CACHED_BENCHMARK';
  finHealthPercentile: number;
  riskTier: RiskTier;
  compositeScore: number;
  matchedPolicies: MatchedBenefitPolicy[];
  cohortComparisonNote: string;
}

export interface PersonalizedActionItem {
  id: string;
  priority: 'IMMEDIATE' | 'SHORT_TERM' | 'STRATEGIC';
  title: string;
  personalizedDetail: string;
  estimatedAnnualImpactUsd: number;
}

export interface ReconstructedAdvisorReport {
  applicantGreeting: string;
  localIdentitySummary: {
    maskedNationalId: string;
    cityRegionHint: string;
    clinicalContextNote: string;
  };
  exactMetrics: LocalExactMetrics;
  evaluation: AbstractServerEvaluation;
  personalizedActionPlan: PersonalizedActionItem[];
  estimatedTotalAnnualBenefitUsd: number;
}

export interface BenchmarkRuleset {
  version: string;
  updatedAt: string;
  nationalMedianIncomeUsd: number;
  basePercentileByBracket: Record<IncomeBracket, number>;
  policies: {
    policyId: string;
    title: string;
    category: ProgramCategory;
    subsidyRatePct: number;
    maxAnnualBenefitUsd: number;
    maxIncomeBracketOrder: number;
    requiresSafeDti?: boolean;
    requiresHighMedicalBurden?: boolean;
    requiresSevereDebtOrLowRunway?: boolean;
  }[];
}

export interface PiiViolationFinding {
  path: string;
  reason: string;
  ruleType: 'PROHIBITED_KEY' | 'RAW_PATTERN_MATCH' | 'UNMINIMIZED_SENSITIVE_VALUE';
}

export interface ServerStoredRecord {
  recordId: string;
  receivedAt: string;
  anonCohortHash: string;
  vector: MinimizedFeatureVector;
  riskTier: RiskTier;
  finHealthPercentile: number;
}

export interface WorkerComputeRequest {
  requestId: string;
  profile: RawPersonalProfile;
  salt: string;
}

export interface WorkerComputeResponse {
  requestId: string;
  ok: true;
  artifacts: TransformationArtifacts;
}

export interface WorkerComputeError {
  requestId: string;
  ok: false;
  error: string;
}
