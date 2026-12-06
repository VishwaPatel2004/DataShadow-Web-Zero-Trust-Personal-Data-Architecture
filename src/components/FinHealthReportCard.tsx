'use client';

import React from 'react';
import {
  Award,
  CheckCircle2,
  HeartPulse,
  Layers,
  Shield,
  TrendingUp,
} from 'lucide-react';
import { ReconstructedAdvisorReport, RiskTier } from '@/lib/privacy/types';

interface FinHealthReportCardProps {
  report: ReconstructedAdvisorReport | null;
}

function riskTierBadge(tier: RiskTier): { label: string; style: string } {
  switch (tier) {
    case 'LOW_RISK':
      return {
        label: 'Low Financial/Health Risk',
        style: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
      };
    case 'MODERATE_RISK':
      return {
        label: 'Moderate Risk Tier',
        style: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300',
      };
    case 'ELEVATED_PRIORITY':
      return {
        label: 'Elevated Subsidy Priority',
        style: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
      };
    case 'CRITICAL_RELIEF_PRIORITY':
      return {
        label: 'Critical Relief Priority',
        style: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
      };
  }
}

export function FinHealthReportCard({ report }: FinHealthReportCardProps) {
  if (!report) {
    return (
      <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 text-center text-sm text-slate-400">
        Synthesizing personalized FinHealth &amp; Benefit Eligibility report…
      </section>
    );
  }

  const tierInfo = riskTierBadge(report.evaluation.riskTier);

  return (
    <section className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-4 sm:p-5">
      {/* Header Banner Reconstructed Locally */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[11px] text-cyan-300">
              <Layers className="h-3 w-3" />
              Reconstructed in Browser
            </span>
            <span className="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 font-mono text-[11px] text-slate-300">
              Source: {report.evaluation.source}
            </span>
          </div>
          <h2 className="mt-2 text-lg font-bold text-slate-100 sm:text-xl">
            {report.applicantGreeting}
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Vault ID {report.localIdentitySummary.maskedNationalId} •{' '}
            {report.localIdentitySummary.cityRegionHint} • {report.evaluation.cohortComparisonNote}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2 text-right">
            <div className="text-[11px] text-slate-400">Global FinHealth Percentile</div>
            <div className="font-mono text-xl font-bold text-cyan-300">
              P{report.evaluation.finHealthPercentile}
              <span className="ml-1 text-xs font-normal text-slate-400">
                ({report.evaluation.compositeScore}/100)
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-right">
            <div className="text-[11px] text-emerald-300/90">Est. Matched Subsidies</div>
            <div className="font-mono text-xl font-bold text-emerald-300">
              ${report.estimatedTotalAnnualBenefitUsd.toLocaleString()}/yr
            </div>
          </div>
        </div>
      </div>

      {/* Exact Local Vault Metrics Strip */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <span className="text-[11px] text-slate-400">Exact Debt-to-Income (Local)</span>
          <div className="mt-1 font-mono text-base font-bold text-slate-100">
            {report.exactMetrics.dtiRatioPct}%
          </div>
          <span className="text-[10px] text-slate-500">
            Threshold proof: {report.exactMetrics.dtiRatioPct <= 36 ? 'Safe (≤36%)' : 'Elevated (>36%)'}
          </span>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <span className="text-[11px] text-slate-400">Liquid Cash Runway (Local)</span>
          <div className="mt-1 font-mono text-base font-bold text-slate-100">
            {report.exactMetrics.emergencyRunwayMonths} mos
          </div>
          <span className="text-[10px] text-slate-500">
            Target ≥ 3.0 months essential cover
          </span>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <span className="text-[11px] text-slate-400">Medical Burden Share (Local)</span>
          <div className="mt-1 font-mono text-base font-bold text-slate-100">
            {report.exactMetrics.medicalToIncomePct}% of income
          </div>
          <span className="text-[10px] text-slate-500">
            Relief trigger &gt; 10% annual income
          </span>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-slate-400">Assigned Risk Tier</span>
            <HeartPulse className="h-3.5 w-3.5 text-cyan-400" />
          </div>
          <div className="mt-1.5">
            <span
              className={`inline-block rounded-md border px-2 py-0.5 text-xs font-semibold ${tierInfo.style}`}
            >
              {tierInfo.label}
            </span>
          </div>
          <span className="mt-1 block text-[10px] text-slate-500">
            MAP: {report.exactMetrics.meanArterialPressure} mmHg
          </span>
        </div>
      </div>

      {/* Matched Policies + Personalized Action Plan */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Matched Benefit Policies */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
          <div className="mb-3 flex items-center gap-2">
            <Award className="h-4 w-4 text-emerald-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Matched Benefit &amp; Subsidy Programs
            </h3>
          </div>
          <div className="space-y-2.5">
            {report.evaluation.matchedPolicies.map((pol) => (
              <div
                key={pol.policyId}
                className="rounded-lg border border-slate-800/90 bg-slate-900/70 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10px] text-cyan-400">{pol.policyId}</span>
                    <h4 className="text-xs font-semibold text-slate-100">{pol.title}</h4>
                  </div>
                  <span className="shrink-0 rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-xs font-bold text-emerald-300">
                    {pol.subsidyRatePct}% Subsidy (up to ${pol.maxAnnualBenefitUsd.toLocaleString()})
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                  <span>{pol.eligibilityReason}</span>
                  <span className="font-mono text-slate-300">{pol.matchConfidence}% match</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Locally Reconstructed Action Plan */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-cyan-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                Tailored Action Plan (Vault + Server Hybrid)
              </h3>
            </div>
            <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
              <Shield className="h-3 w-3 text-emerald-400" />
              Exact $ figures added locally
            </span>
          </div>

          <div className="space-y-2.5">
            {report.personalizedActionPlan.map((act) => (
              <div
                key={act.id}
                className="rounded-lg border border-slate-800/90 bg-slate-900/70 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                    <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400" />
                    {act.title}
                  </span>
                  <span className="rounded bg-cyan-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
                    {act.priority}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {act.personalizedDetail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
