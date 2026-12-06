import { DEFAULT_BENCHMARK_RULESET } from './presets';
import {
  AbstractServerEvaluation,
  BenchmarkRuleset,
  IncomeBracket,
  LocalExactMetrics,
  MatchedBenefitPolicy,
  MinimizedFeatureVector,
  PersonalizedActionItem,
  RawPersonalProfile,
  ReconstructedAdvisorReport,
  RiskTier,
} from './types';
import { WireMinimizedPayload } from './transformer';

const BRACKET_ORDER: Record<IncomeBracket, number> = {
  bracket_1: 1,
  bracket_2: 2,
  bracket_3: 3,
  bracket_4: 4,
  bracket_5: 5,
};

/**
 * Shared deterministic evaluation logic operating strictly on MinimizedFeatureVector / WireMinimizedPayload.
 * Used both by the Zero-Trust Server (/api/evaluate) AND locally by the browser during Offline / Slow 2G fallback
 * against IndexedDB cached benchmark rules.
 */
export function evaluateMinimizedVectorWithRules(
  vector: WireMinimizedPayload | MinimizedFeatureVector,
  ruleset: BenchmarkRuleset = DEFAULT_BENCHMARK_RULESET,
  source: 'ZERO_TRUST_SERVER' | 'LOCAL_CACHED_BENCHMARK' = 'ZERO_TRUST_SERVER'
): AbstractServerEvaluation {
  const basePercentile = ruleset.basePercentileByBracket[vector.incomeBracket] ?? 50;

  let compositeScore = basePercentile;
  if (vector.debtToIncomeSafe) compositeScore += 11;
  if (vector.severeDebtStressFlag) compositeScore -= 16;
  if (vector.emergencyRunwayAdequate) compositeScore += 10;
  else compositeScore -= 7;
  if (vector.highMedicalBurdenFlag) compositeScore -= 12;
  if (vector.cardiometabolicRiskElevated) compositeScore -= 8;

  if (vector.creditTier === 'super_prime') compositeScore += 9;
  else if (vector.creditTier === 'prime') compositeScore += 4;
  else if (vector.creditTier === 'subprime') compositeScore -= 9;

  compositeScore = Math.max(5, Math.min(99, Math.round(compositeScore)));
  const finHealthPercentile = Math.max(1, Math.min(99, compositeScore));

  let riskTier: RiskTier = 'LOW_RISK';
  if (
    (vector.highMedicalBurdenFlag && vector.cardiometabolicRiskElevated) ||
    (vector.severeDebtStressFlag && !vector.emergencyRunwayAdequate)
  ) {
    riskTier = 'CRITICAL_RELIEF_PRIORITY';
  } else if (
    vector.highMedicalBurdenFlag ||
    vector.severeDebtStressFlag ||
    !vector.emergencyRunwayAdequate
  ) {
    riskTier = 'ELEVATED_PRIORITY';
  } else if (!vector.debtToIncomeSafe || vector.cardiometabolicRiskElevated) {
    riskTier = 'MODERATE_RISK';
  }

  const incomeOrder = BRACKET_ORDER[vector.incomeBracket];
  const matchedPolicies: MatchedBenefitPolicy[] = [];

  for (const policy of ruleset.policies) {
    if (incomeOrder > policy.maxIncomeBracketOrder) {
      continue;
    }
    if (policy.requiresSafeDti && !vector.debtToIncomeSafe) {
      continue;
    }
    if (policy.requiresHighMedicalBurden && !vector.highMedicalBurdenFlag) {
      continue;
    }
    if (
      policy.requiresSevereDebtOrLowRunway &&
      !vector.severeDebtStressFlag &&
      vector.emergencyRunwayAdequate
    ) {
      continue;
    }

    const categoryBoost = policy.category === vector.requestedProgramCategory ? 14 : 0;
    const matchConfidence = Math.min(99, 78 + categoryBoost + (5 - incomeOrder) * 2);

    const reasons: string[] = [`Income ${vector.incomeBracket}`];
    if (policy.requiresHighMedicalBurden) reasons.push('Verified high medical burden proof');
    if (policy.requiresSafeDti) reasons.push('Verified DTI <= 36% threshold proof');
    if (policy.requiresSevereDebtOrLowRunway) {
      reasons.push('Verified liquidity/debt stress proof');
    }
    if (policy.category === vector.requestedProgramCategory) {
      reasons.push('Aligned with requested benefit track');
    }

    matchedPolicies.push({
      policyId: policy.policyId,
      title: policy.title,
      subsidyRatePct: policy.subsidyRatePct,
      maxAnnualBenefitUsd: policy.maxAnnualBenefitUsd,
      matchConfidence,
      eligibilityReason: reasons.join(' • '),
    });
  }

  // Ensure every applicant gets at least one baseline advisory match
  if (matchedPolicies.length === 0) {
    matchedPolicies.push({
      policyId: 'POL-BASE-HSA-00',
      title: 'Standard Preventive Tax-Advantaged Wellness Allocation',
      subsidyRatePct: 15,
      maxAnnualBenefitUsd: 1250,
      matchConfidence: 82,
      eligibilityReason: `Baseline eligibility for ${vector.incomeBracket} (${vector.employmentType})`,
    });
  }

  matchedPolicies.sort((a, b) => b.matchConfidence - a.matchConfidence);

  const cohortComparisonNote =
    source === 'ZERO_TRUST_SERVER'
      ? `Benchmarked anonymously (${vector.anonCohortHash.slice(0, 11)}…) against national ${vector.ageBand} / ${vector.regionPrefix} cohort.`
      : `Evaluated locally offline via IndexedDB cached ruleset (${ruleset.version}) for ${vector.ageBand} / ${vector.regionPrefix} cohort.`;

  return {
    evaluationId: `eval_${vector.anonCohortHash.slice(3, 13)}_${Date.now().toString(36)}`,
    evaluatedAt: new Date().toISOString(),
    source,
    finHealthPercentile,
    riskTier,
    compositeScore,
    matchedPolicies,
    cohortComparisonNote,
  };
}

function maskNationalId(nationalId: string): string {
  const digits = nationalId.replace(/\D/g, '');
  if (digits.length >= 4) {
    return `***-**-${digits.slice(-4)}`;
  }
  return '***-**-XXXX';
}

function extractCityHint(exactAddress: string, zipCode: string): string {
  const cleaned = exactAddress.replace(/\([^)]*\)/g, '').trim();
  const parts = cleaned.split(',').map((p) => p.trim());
  if (parts.length >= 2) {
    return `${parts[1]} (${zipCode})`;
  }
  return `Postal Zone ${zipCode}`;
}

/**
 * Client-Side Reconstruction Engine
 * Re-combines the abstract zero-trust evaluation packet with the user's STRICT_LOCAL
 * and raw financial/clinical numbers inside browser memory to produce a deeply personalized report.
 */
export function reconstructPersonalizedReport(
  rawProfile: RawPersonalProfile,
  exactMetrics: LocalExactMetrics,
  evaluation: AbstractServerEvaluation
): ReconstructedAdvisorReport {
  const actionPlan: PersonalizedActionItem[] = [];

  // 1. Emergency Runway Action (uses exact liquidSavings & monthly figures locally)
  const monthlyIncome = rawProfile.annualIncome / 12;
  const monthlyEssentialEst = Math.round(
    Math.max(800, rawProfile.monthlyDebt + rawProfile.monthlyMedicalSpend + monthlyIncome * 0.32)
  );
  const targetThreeMonthBuffer = monthlyEssentialEst * 3;

  if (exactMetrics.emergencyRunwayMonths < 3) {
    const shortfall = Math.max(0, targetThreeMonthBuffer - rawProfile.liquidSavings);
    actionPlan.push({
      id: 'act-runway',
      priority: 'IMMEDIATE',
      title: 'Rebuild 3-Month Liquid Emergency Buffer',
      personalizedDetail: `Your current savings ($${rawProfile.liquidSavings.toLocaleString()}) cover ${exactMetrics.emergencyRunwayMonths} months of essential obligations (~$${monthlyEssentialEst.toLocaleString()}/mo). Automate $${Math.ceil(shortfall / 12).toLocaleString()}/mo to close the $${shortfall.toLocaleString()} buffer gap.`,
      estimatedAnnualImpactUsd: Math.min(2400, Math.round(shortfall * 0.35)),
    });
  } else {
    actionPlan.push({
      id: 'act-yield',
      priority: 'STRATEGIC',
      title: 'Optimize Excess Liquid Runway in Treasury/HSA Ladder',
      personalizedDetail: `Your $${rawProfile.liquidSavings.toLocaleString()} reserve provides ${exactMetrics.emergencyRunwayMonths} months of coverage—well above the 3.0-month safety threshold. Allocate surplus above $${targetThreeMonthBuffer.toLocaleString()} into tax-shielded instruments.`,
      estimatedAnnualImpactUsd: Math.round(
        Math.max(0, rawProfile.liquidSavings - targetThreeMonthBuffer) * 0.045
      ),
    });
  }

  // 2. Debt-to-Income Action (uses exact monthlyDebt & creditScore locally)
  if (exactMetrics.dtiRatioPct > 36) {
    const safeMonthlyDebtCap = Math.round(monthlyIncome * 0.34);
    const excessMonthlyDebt = Math.max(0, rawProfile.monthlyDebt - safeMonthlyDebtCap);
    actionPlan.push({
      id: 'act-dti',
      priority: 'IMMEDIATE',
      title: 'Reduce Debt-to-Income Below 36% Underwriting Threshold',
      personalizedDetail: `With $${rawProfile.monthlyDebt.toLocaleString()}/mo debt on $${rawProfile.annualIncome.toLocaleString()}/yr income (${exactMetrics.dtiRatioPct}% DTI, FICO ${rawProfile.creditScore}), trimming $${excessMonthlyDebt.toLocaleString()}/mo unlocks prime subsidy tiers.`,
      estimatedAnnualImpactUsd: excessMonthlyDebt * 12,
    });
  }

  // 3. Medical & Clinical Care Optimization (uses local medicalNotes + exact spend!)
  if (exactMetrics.medicalToIncomePct > 10 || rawProfile.systolicBp >= 140 || rawProfile.bmi >= 30) {
    const annualMedUsd = rawProfile.monthlyMedicalSpend * 12;
    actionPlan.push({
      id: 'act-medical',
      priority: 'IMMEDIATE',
      title: 'Activate Chronic Care & Out-of-Pocket Cap Protection',
      personalizedDetail: `Annual healthcare spend ($${annualMedUsd.toLocaleString()}/yr = ${exactMetrics.medicalToIncomePct}% of income; BP ${rawProfile.systolicBp}/${rawProfile.diastolicBp} mmHg, MAP ${exactMetrics.meanArterialPressure}) qualifies for subsidized Rx/formulary cap review referencing your local vault note ("${rawProfile.medicalNotes.slice(0, 68)}${rawProfile.medicalNotes.length > 68 ? '…' : ''}").`,
      estimatedAnnualImpactUsd: Math.round(annualMedUsd * 0.45),
    });
  } else {
    actionPlan.push({
      id: 'act-preventive',
      priority: 'SHORT_TERM',
      title: 'Claim Preventive Wellness & Biometric Rebate',
      personalizedDetail: `Healthy cardiometabolic readings (BP ${rawProfile.systolicBp}/${rawProfile.diastolicBp} mmHg, BMI ${rawProfile.bmi}) keep out-of-pocket spend at ${exactMetrics.medicalToIncomePct}% of income ($${rawProfile.monthlyMedicalSpend}/mo). Lock in annual wellness premium credits.`,
      estimatedAnnualImpactUsd: 650,
    });
  }

  const estimatedTotalAnnualBenefitUsd = evaluation.matchedPolicies.reduce(
    (sum, pol) => sum + Math.round((pol.maxAnnualBenefitUsd * pol.subsidyRatePct) / 100),
    0
  );

  return {
    applicantGreeting: `Personalized FinHealth Brief for ${rawProfile.fullName}`,
    localIdentitySummary: {
      maskedNationalId: maskNationalId(rawProfile.nationalId),
      cityRegionHint: extractCityHint(rawProfile.exactAddress, rawProfile.zipCode),
      clinicalContextNote: rawProfile.medicalNotes,
    },
    exactMetrics,
    evaluation,
    personalizedActionPlan: actionPlan,
    estimatedTotalAnnualBenefitUsd,
  };
}
