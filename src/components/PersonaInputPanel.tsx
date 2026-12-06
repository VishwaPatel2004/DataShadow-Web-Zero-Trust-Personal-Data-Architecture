'use client';

import React, { useState } from 'react';
import {
  DollarSign,
  HeartPulse,
  Lock,
  Sliders,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { PERSONA_PRESETS } from '@/lib/privacy/presets';
import {
  EmploymentType,
  HouseholdSizeBracket,
  ProgramCategory,
  RawPersonalProfile,
} from '@/lib/privacy/types';

interface PersonaInputPanelProps {
  profile: RawPersonalProfile;
  onSelectPreset: (presetProfile: RawPersonalProfile) => void;
  onUpdateProfile: (next: RawPersonalProfile) => void;
}

export function PersonaInputPanel({
  profile,
  onSelectPreset,
  onUpdateProfile,
}: PersonaInputPanelProps) {
  const [expandedEditor, setExpandedEditor] = useState(true);

  const updateField = <K extends keyof RawPersonalProfile>(
    key: K,
    value: RawPersonalProfile[K]
  ) => {
    onUpdateProfile({
      ...profile,
      personaId: 'custom',
      [key]: value,
    });
  };

  return (
    <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3.5">
        <div className="flex items-center gap-2.5">
          <UserCheck className="h-5 w-5 text-cyan-400" />
          <div>
            <h2 className="text-sm font-semibold text-slate-100 sm:text-base">
              Applicant Persona &amp; Live Local Vault Input
            </h2>
            <p className="text-xs text-slate-400">
              Switch sample personas or edit fields—all raw PII stays sealed in browser memory &amp; IndexedDB.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpandedEditor((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-600 hover:bg-slate-800"
        >
          <Sliders className="h-3.5 w-3.5 text-cyan-400" />
          {expandedEditor ? 'Collapse Live Fields' : 'Edit Raw Vault Fields'}
        </button>
      </div>

      {/* Preset Persona Switcher */}
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        {PERSONA_PRESETS.map((preset) => {
          const isSelected = profile.personaId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset.profile)}
              className={`group rounded-xl border p-3.5 text-left transition-all ${
                isSelected
                  ? 'border-cyan-500/60 bg-cyan-500/10 shadow-sm shadow-cyan-950'
                  : 'border-slate-800 bg-slate-950/60 hover:border-slate-700 hover:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-100">
                  <Sparkles
                    className={`h-3.5 w-3.5 ${
                      isSelected ? 'text-cyan-400' : 'text-slate-500 group-hover:text-slate-300'
                    }`}
                  />
                  {preset.label}
                </span>
                <span className="rounded-md border border-slate-700/80 bg-slate-900 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                  {preset.badge}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{preset.tagline}</p>
            </button>
          );
        })}
      </div>

      {/* Editable Form Grid */}
      {expandedEditor && (
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* STRICT_LOCAL Identity & Location */}
          <div className="rounded-xl border border-rose-500/20 bg-slate-950/70 p-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-rose-300">
                <Lock className="h-3.5 w-3.5" />
                Identity &amp; Location (STRICT_LOCAL)
              </span>
              <span className="rounded bg-rose-500/15 px-1.5 py-0.5 font-mono text-[10px] text-rose-300">
                Never Leaves Browser
              </span>
            </div>
            <div className="space-y-2.5 text-xs">
              <div>
                <label className="mb-1 block text-slate-400">Full Legal Name</label>
                <input
                  type="text"
                  value={profile.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-slate-100 focus:border-cyan-500 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-slate-400">National ID / SSN</label>
                  <input
                    type="text"
                    value={profile.nationalId}
                    onChange={(e) => updateField('nationalId', e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-100 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-400">ZIP Code (DERIVABLE)</label>
                  <input
                    type="text"
                    value={profile.zipCode}
                    onChange={(e) => updateField('zipCode', e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-100 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-slate-400">Email</label>
                  <input
                    type="email"
                    value={profile.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-slate-100 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-400">Phone</label>
                  <input
                    type="text"
                    value={profile.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-slate-100 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-slate-400">Exact Street &amp; GPS Coordinates</label>
                <input
                  type="text"
                  value={profile.exactAddress}
                  onChange={(e) => updateField('exactAddress', e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-slate-100 focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* DERIVABLE Financial Metrics */}
          <div className="rounded-xl border border-amber-500/20 bg-slate-950/70 p-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
                <DollarSign className="h-3.5 w-3.5" />
                Financial &amp; Policy Inputs (DERIVABLE)
              </span>
              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                Worker Minimization
              </span>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-slate-400">Annual Income ($)</label>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={profile.annualIncome}
                    onChange={(e) => updateField('annualIncome', Number(e.target.value) || 0)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-100 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-400">Monthly Debt ($)</label>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={profile.monthlyDebt}
                    onChange={(e) => updateField('monthlyDebt', Number(e.target.value) || 0)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-100 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-slate-400">Liquid Savings ($)</label>
                  <input
                    type="number"
                    min={0}
                    step={250}
                    value={profile.liquidSavings}
                    onChange={(e) => updateField('liquidSavings', Number(e.target.value) || 0)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-100 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-400">Credit Score</label>
                  <input
                    type="number"
                    min={300}
                    max={850}
                    value={profile.creditScore}
                    onChange={(e) => updateField('creditScore', Number(e.target.value) || 300)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-100 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-slate-400">Employment (PUBLIC)</label>
                  <select
                    value={profile.employmentType}
                    onChange={(e) =>
                      updateField('employmentType', e.target.value as EmploymentType)
                    }
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-slate-100 focus:border-cyan-500 focus:outline-none"
                  >
                    <option value="salaried">Salaried</option>
                    <option value="freelancer">Freelancer</option>
                    <option value="contract">Contract</option>
                    <option value="retired">Retired</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-slate-400">Household (PUBLIC)</label>
                  <select
                    value={profile.householdSizeBracket}
                    onChange={(e) =>
                      updateField(
                        'householdSizeBracket',
                        e.target.value as HouseholdSizeBracket
                      )
                    }
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-slate-100 focus:border-cyan-500 focus:outline-none"
                  >
                    <option value="1">1 Member</option>
                    <option value="2_3">2–3 Members</option>
                    <option value="4_plus">4+ Members</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-slate-400">Requested Benefit Track (PUBLIC)</label>
                <select
                  value={profile.requestedProgramCategory}
                  onChange={(e) =>
                    updateField(
                      'requestedProgramCategory',
                      e.target.value as ProgramCategory
                    )
                  }
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-slate-100 focus:border-cyan-500 focus:outline-none"
                >
                  <option value="comprehensive_benefit">Comprehensive Wellness Credit</option>
                  <option value="medical_relief">Catastrophic Medical Relief</option>
                  <option value="income_stabilization">Income Volatility Buffer</option>
                  <option value="debt_restructure">Debt Consolidation Pathway</option>
                </select>
              </div>
            </div>
          </div>

          {/* Health & Lifestyle Metrics */}
          <div className="rounded-xl border border-cyan-500/20 bg-slate-950/70 p-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-300">
                <HeartPulse className="h-3.5 w-3.5" />
                Health &amp; Clinical Metrics
              </span>
              <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                Boolean Risk Proofs
              </span>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-slate-400">Age</label>
                  <input
                    type="number"
                    min={18}
                    max={100}
                    value={profile.age}
                    onChange={(e) => updateField('age', Number(e.target.value) || 18)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-100 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-400">BMI</label>
                  <input
                    type="number"
                    step={0.1}
                    min={12}
                    max={60}
                    value={profile.bmi}
                    onChange={(e) => updateField('bmi', Number(e.target.value) || 20)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-100 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-400">Med $/mo</label>
                  <input
                    type="number"
                    min={0}
                    step={25}
                    value={profile.monthlyMedicalSpend}
                    onChange={(e) =>
                      updateField('monthlyMedicalSpend', Number(e.target.value) || 0)
                    }
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-100 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-slate-400">Systolic BP (mmHg)</label>
                  <input
                    type="number"
                    min={70}
                    max={240}
                    value={profile.systolicBp}
                    onChange={(e) => updateField('systolicBp', Number(e.target.value) || 120)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-100 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-400">Diastolic BP (mmHg)</label>
                  <input
                    type="number"
                    min={40}
                    max={150}
                    value={profile.diastolicBp}
                    onChange={(e) => updateField('diastolicBp', Number(e.target.value) || 80)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-slate-100 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-slate-400">
                  Clinical Notes &amp; Rx (STRICT_LOCAL)
                </label>
                <textarea
                  rows={2}
                  value={profile.medicalNotes}
                  onChange={(e) => updateField('medicalNotes', e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-slate-100 focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
