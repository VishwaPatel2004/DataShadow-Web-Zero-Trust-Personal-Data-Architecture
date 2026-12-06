import { BenchmarkRuleset, RawPersonalProfile } from './types';

export interface PersonaPreset {
  id: string;
  label: string;
  tagline: string;
  badge: string;
  profile: RawPersonalProfile;
}

export const PERSONA_PRESETS: PersonaPreset[] = [
  {
    id: 'freelancer',
    label: 'Freelancer',
    tagline: 'Variable creator income, lean cash runway, self-funded health coverage',
    badge: 'Self-Employed',
    profile: {
      __boundary: 'RAW_LOCAL_VAULT',
      personaId: 'freelancer',
      fullName: 'Maya Lin-Rodriguez',
      nationalId: '419-82-6704',
      email: 'maya.rodriguez@studio-lin.io',
      phone: '+1 (415) 891-3402',
      exactAddress:
        '742 Valencia St Apt 4B, Mission District, San Francisco, CA 94110 (GPS: 37.7609, -122.4215; Lease Unit #4B-West, Landlord: Valencia Holdings LLC)',
      medicalNotes:
        'Rx: Albuterol HFA 90mcg inhaler PRN + Fluticasone propionate 110mcg daily; mild persistent seasonal asthma (ICD-10 J45.30). Out-of-pocket preventive dental & ergonomic physical therapy sessions ($145/visit x 12/yr). Prior pulmonary spirometry FEV1 92% predicted at UCSF Parnassus Outpatient Clinic; zero hospitalizations; self-funded ACA Bronze HDHP ($6,900 individual deductible, non-subsidized). Local vault quarterly 1099-NEC ledger notes: Q1 $12,100, Q2 $16,800, Q3 $13,900, Q4 $15,600 across 4 design retainers; seeking income volatility smoothing & HSA match.',
      annualIncome: 58400,
      monthlyDebt: 1680,
      liquidSavings: 3900,
      creditScore: 688,
      age: 29,
      bmi: 23.8,
      systolicBp: 118,
      diastolicBp: 76,
      monthlyMedicalSpend: 490,
      zipCode: '94110',
      employmentType: 'freelancer',
      householdSizeBracket: '1',
      requestedProgramCategory: 'income_stabilization',
    },
  },
  {
    id: 'salaried',
    label: 'Salaried Applicant',
    tagline: 'Steady household salary, healthy DTI, seeking preventive family tax & wellness tier',
    badge: 'W-2 Salaried',
    profile: {
      __boundary: 'RAW_LOCAL_VAULT',
      personaId: 'salaried',
      fullName: 'Devon K. Subramanian',
      nationalId: '532-19-8841',
      email: 'devon.subramanian@protonmail.com',
      phone: '+1 (512) 644-9087',
      exactAddress:
        '1908 Barton Springs Rd Bldg C-210, Zilker Park Precinct, Austin, TX 78704 (GPS: 30.2638, -97.7695; Homestead Parcel #TX-884920)',
      medicalNotes:
        'Routine annual comprehensive metabolic & lipid panel clear (LDL 94 mg/dL, HDL 58 mg/dL, HbA1c 5.2%, fasting glucose 86 mg/dL) at Austin Regional Clinic South. Dependent spouse + 1 pediatric wellness plan under employer PPO; biometric wearable resting HR 58 bpm, VO2max 46 mL/kg/min. Zero chronic prescriptions; local vault tax planning notes: W-2 base $108,500, 401(k) deferral 10%, seeking family HSA preventive wellness rebate & treasury ladder optimization.',
      annualIncome: 108500,
      monthlyDebt: 2150,
      liquidSavings: 28500,
      creditScore: 768,
      age: 37,
      bmi: 25.4,
      systolicBp: 122,
      diastolicBp: 78,
      monthlyMedicalSpend: 240,
      zipCode: '78704',
      employmentType: 'salaried',
      householdSizeBracket: '2_3',
      requestedProgramCategory: 'comprehensive_benefit',
    },
  },
  {
    id: 'medical_case',
    label: 'Medical Expense Case',
    tagline: 'High chronic care expenditure + elevated cardiometabolic markers & debt strain',
    badge: 'Priority Relief',
    profile: {
      __boundary: 'RAW_LOCAL_VAULT',
      personaId: 'medical_case',
      fullName: 'Eleanor Vance-Kowalski',
      nationalId: '298-64-1193',
      email: 'e.vance.kowalski@fastmail.org',
      phone: '+1 (312) 709-4418',
      exactAddress:
        '2415 N Milwaukee Ave Unit 2R, Logan Square, Chicago, IL 60647 (GPS: 41.9252, -87.7011; Cook County PIN 13-36-204-019, Ground-Floor Mobility Access Required)',
      medicalNotes:
        'Type 2 Diabetes Mellitus without complications (ICD-10 E11.9) + Essential Stage 2 Hypertension (ICD-10 I10) + Mixed Hyperlipidemia (ICD-10 E78.5) + Mild Nonproliferative Diabetic Retinopathy (ICD-10 E11.329). Active Rx regimen: Semaglutide 1.0mg weekly subcutaneous pen ($410/mo OOP co-pay after tier exception #TX-90284), Lisinopril 20mg PO QD ($18/mo), Atorvastatin 40mg PO QHS ($22/mo), Metformin ER 1000mg PO BID ($15/mo), Empagliflozin 10mg PO QD ($150/mo OOP), and Dexcom G7 continuous glucose monitoring sensors + transmitter ($165/mo OOP durable medical equipment). Quarterly Northwestern Memorial Endocrinology & Cardiology Panel Timeline: [2026-03-14] HbA1c 8.6%, fasting plasma glucose 174 mg/dL, LDL-C 138 mg/dL, triglycerides 212 mg/dL, seated clinic BP 154/96 mmHg; [2026-07-19] HbA1c 8.1%, fasting glucose 149 mg/dL, LDL-C 104 mg/dL, eGFR 75 mL/min/1.73m2, urine albumin-to-creatinine ratio 26 mg/g, clinic BP 148/94 mmHg; [2026-11-12] HbA1c 7.8%, fasting glucose 134 mg/dL, LDL-C 88 mg/dL, HDL-C 46 mg/dL, eGFR 74 mL/min/1.73m2, uACR 24 mg/g, 14-day home ambulatory morning/evening oscillometric BP log averaging 146/94 mmHg (MAP 111.33 mmHg). Itemized 12-Month Local Vault Healthcare & Household Liability Ledger (strictly confidential, never leaves IndexedDB): Specialty Endocrinology Visits (4x $215 = $860), Preventive Retinal OCT Imaging ($310), Clinical Nutritionist Counseling ($380), Prescription & CGM Cumulative Annual Out-of-Pocket ($9,360/yr = 20.26% of $46,200 gross household contract income). Household cash-flow & caregiver context: spouse working reduced 24-hr/wk schedule due to care coordination; existing hospital zero-interest payment plan ($420/mo, 14 months remaining at Northwestern Medicine Billing Acct #NM-448102) + consolidated revolving credit obligation ($1,500/mo across Chase & local credit union); liquid checking + emergency savings down to $1,850 (0.52 months essential coverage). High-priority candidate for Catastrophic Out-of-Pocket Medical Relief Grant (POL-MED-CAP-01) and Zero-Interest Household Debt Consolidation Pathway (POL-DEBT-SAFE-03). Local Care-Team & Private Insurance Audit Notes (Browser Vault Only): Primary Attending Endocrinologist Dr. Priya Nair MD (NPI #1497820311, Northwestern Galter Pavilion Ste 20-150), Clinical Pharmacist Case Manager Marcus Bell PharmD; ACA Silver Marketplace Policy #IL-BCBS-8829410 ($4,850 individual OOP max / $9,400 family OOP max; formulary prior-authorization renewal due 2027-02-01 for GLP-1 + SGLT2 combination therapy). Documented 6-month dietary & lifestyle adherence log: sodium intake restricted <1,800 mg/day, 150 min/wk supervised low-impact aquatic walk regimen, weight trajectory 91.4 kg -> 86.2 kg (-5.2 kg), zero emergency department visits in past 18 months due to proactive continuous glucose telemetry alerts. All clinical narratives, provider identifiers, pharmacy account numbers, and itemized bank obligations are strictly sealed inside IndexedDB and stripped prior to Web Worker z-score & boolean proof extraction. Extended 12-Month Local Vault Financial & Tax Audit Attachment (Browser-Only Record #VLT-2026-CHI-094): Gross 1099/W-2 household inflows itemized across 4 quarters ($11,200 Q1 + $11,850 Q2 + $11,400 Q3 + $11,750 Q4 = $46,200.00); IRS Schedule A medical deduction worksheet tracking $9,360.00 eligible unreimbursed clinical/Rx out-of-pocket expenses exceeding the 7.5% AGI statutory floor ($3,465.00 threshold -> $5,895.00 itemizable excess); emergency utility & municipal property assistance cross-check (ComEd Residential Hardship Tier #CE-77102, Peoples Gas winter buffer eligible); private pharmacy mail-order coordination notes with Northwestern Specialty Pharmacy (refrigerated cold-chain courier delivery instructions for Unit 2R rear vestibule lockbox, emergency backup contact Sister: Marta Kowalski +1-312-555-0194). Zero characters of this raw clinical, tax, or contact record ever enter outbound network serialization; local vault integrity verified via IndexedDB key "active_user_profile" under SNH-26 Zero-Trust Personal Data Architecture compliance policy (Audit Checksum: LOCAL-ONLY-VAULT-CHI-60647-E119-I10-VERIFIED, Emergency Cardiology On-Call Line: +1-312-926-2000, Patient Portal MRN #NWM-88392014).',
      annualIncome: 46200,
      monthlyDebt: 1920,
      liquidSavings: 1850,
      creditScore: 634,
      age: 54,
      bmi: 32.1,
      systolicBp: 146,
      diastolicBp: 94,
      monthlyMedicalSpend: 780,
      zipCode: '60647',
      employmentType: 'contract',
      householdSizeBracket: '2_3',
      requestedProgramCategory: 'medical_relief',
    },
  },
];

export const DEFAULT_BENCHMARK_RULESET: BenchmarkRuleset = {
  version: '2026.4-SNH',
  updatedAt: '2026-12-01T00:00:00.000Z',
  nationalMedianIncomeUsd: 74580,
  basePercentileByBracket: {
    bracket_1: 22,
    bracket_2: 44,
    bracket_3: 64,
    bracket_4: 81,
    bracket_5: 93,
  },
  policies: [
    {
      policyId: 'POL-MED-CAP-01',
      title: 'Catastrophic Out-of-Pocket Medical Relief Grant',
      category: 'medical_relief',
      subsidyRatePct: 65,
      maxAnnualBenefitUsd: 5400,
      maxIncomeBracketOrder: 3,
      requiresHighMedicalBurden: true,
    },
    {
      policyId: 'POL-INC-FLEX-02',
      title: 'Independent Worker Income Volatility Buffer & HSA Match',
      category: 'income_stabilization',
      subsidyRatePct: 40,
      maxAnnualBenefitUsd: 3200,
      maxIncomeBracketOrder: 3,
    },
    {
      policyId: 'POL-DEBT-SAFE-03',
      title: 'Zero-Interest Household Debt Consolidation Pathway',
      category: 'debt_restructure',
      subsidyRatePct: 35,
      maxAnnualBenefitUsd: 4100,
      maxIncomeBracketOrder: 4,
      requiresSevereDebtOrLowRunway: true,
    },
    {
      policyId: 'POL-COMP-WELL-04',
      title: 'Preventive FinHealth & Cardiometabolic Wellness Credit',
      category: 'comprehensive_benefit',
      subsidyRatePct: 25,
      maxAnnualBenefitUsd: 1800,
      maxIncomeBracketOrder: 5,
      requiresSafeDti: true,
    },
  ],
};
