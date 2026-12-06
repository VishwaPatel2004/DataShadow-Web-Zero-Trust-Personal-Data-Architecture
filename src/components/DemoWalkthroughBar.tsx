'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CloudOff,
  Compass,
  Cpu,
  Play,
  RotateCcw,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';

export type JudgeDemoStep = 1 | 2 | 3 | 4;

interface DemoWalkthroughBarProps {
  activeStep: JudgeDemoStep | null;
  completedSteps: JudgeDemoStep[];
  onTriggerStep: (step: JudgeDemoStep) => void;
  onResetDemo: () => void;
}

const DEMO_STEPS: {
  step: JudgeDemoStep;
  title: string;
  subtitle: string;
  accent: string;
  icon: React.ReactNode;
}[] = [
  {
    step: 1,
    title: 'Load Sensitive Persona',
    subtitle: 'Medical Expense Case + STRICT_LOCAL locks',
    accent: 'border-rose-500/50 bg-rose-500/15 text-rose-200',
    icon: <UserCheck className="h-3.5 w-3.5 text-rose-400" />,
  },
  {
    step: 2,
    title: 'Inspect Edge Minimization',
    subtitle: '90%+ byte reduction & salted SHA-256 vector',
    accent: 'border-amber-500/50 bg-amber-500/15 text-amber-200',
    icon: <Cpu className="h-3.5 w-3.5 text-amber-400" />,
  },
  {
    step: 3,
    title: 'Test Offline Continuity',
    subtitle: 'Auto LOCAL_ONLY fallback + IndexedDB queue',
    accent: 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200',
    icon: <CloudOff className="h-3.5 w-3.5 text-cyan-400" />,
  },
  {
    step: 4,
    title: 'Simulate Breach & PII Attack',
    subtitle: '0 PII in DB dump + live HTTP 400 rejection',
    accent: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200',
    icon: <ShieldAlert className="h-3.5 w-3.5 text-emerald-400" />,
  },
];

export function DemoWalkthroughBar({
  activeStep,
  completedSteps,
  onTriggerStep,
  onResetDemo,
}: DemoWalkthroughBarProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <section
      aria-label="Judge 60-Second Guided Demo"
      className="rounded-2xl border border-cyan-500/35 bg-gradient-to-r from-slate-900/95 via-cyan-950/25 to-slate-900/95 p-3.5 shadow-lg shadow-cyan-950/20 sm:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-cyan-400/40 bg-cyan-500/15 text-cyan-300">
            <Compass className="h-4 w-4" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-300 sm:text-sm">
                Judge Demo Guide — 60-Second Interactive Walkthrough
              </span>
              <span className="rounded-full border border-slate-700 bg-slate-900/90 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                {completedSteps.length}/4 Verified
              </span>
            </div>
            {!collapsed && (
              <p className="text-xs text-slate-400">
                Click steps 1 → 4 in sequence to verify classification, 90%+ Web Worker minimization, offline resilience, and HTTP 400 Zero-Trust guardrails.
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {completedSteps.length > 0 && (
            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/80 px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-slate-600 hover:text-slate-100"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/80 px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-slate-600 hover:text-slate-100"
          >
            {collapsed ? (
              <>
                <span>Expand Guide</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                <span>Hide</span>
                <ChevronUp className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {DEMO_STEPS.map((item) => {
            const isActive = activeStep === item.step;
            const isDone = completedSteps.includes(item.step);
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => onTriggerStep(item.step)}
                className={`group flex min-w-0 flex-col justify-between rounded-xl border p-3 text-left transition-all ${
                  isActive
                    ? `${item.accent} ring-2 ring-cyan-400/70`
                    : isDone
                    ? 'border-emerald-500/35 bg-slate-950/80 text-slate-200 hover:border-emerald-400/60'
                    : 'border-slate-800 bg-slate-950/75 text-slate-200 hover:border-cyan-500/40 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-[10px] text-cyan-300">
                      {item.step}
                    </span>
                    {item.icon}
                  </span>
                  {isDone ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <Play className="h-3.5 w-3.5 shrink-0 text-slate-500 group-hover:text-cyan-400" />
                  )}
                </div>
                <div className="mt-2 min-w-0">
                  <div className="truncate text-xs font-semibold text-slate-100">
                    {item.title}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-slate-400">
                    {item.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
