'use client';

import React from 'react';
import {
  Activity,
  CloudOff,
  Gauge,
  RefreshCw,
  ShieldCheck,
  Wifi,
} from 'lucide-react';
import { ConnectivityState, WorkflowIntent } from '@/lib/privacy/types';

interface ConnectivityBarProps {
  connectivity: ConnectivityState;
  onConnectivityChange: (next: ConnectivityState) => void;
  workflowIntent: WorkflowIntent;
  onWorkflowIntentChange: (next: WorkflowIntent) => void;
  queuedCount: number;
  onFlushQueue: () => void;
  isSyncing: boolean;
}

export function ConnectivityBar({
  connectivity,
  onConnectivityChange,
  workflowIntent,
  onWorkflowIntentChange,
  queuedCount,
  onFlushQueue,
  isSyncing,
}: ConnectivityBarProps) {
  const modes: {
    id: ConnectivityState;
    label: string;
    sublabel: string;
    icon: React.ReactNode;
    activeClass: string;
  }[] = [
    {
      id: 'ONLINE',
      label: 'Online',
      sublabel: 'Hybrid Zero-Trust Sync',
      icon: <Wifi className="h-4 w-4" />,
      activeClass:
        'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-sm shadow-emerald-950',
    },
    {
      id: 'DEGRADED',
      label: 'Restricted / Slow 2G',
      sublabel: 'Auto Local Fallback',
      icon: <Gauge className="h-4 w-4" />,
      activeClass:
        'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-sm shadow-amber-950',
    },
    {
      id: 'OFFLINE',
      label: 'Offline',
      sublabel: '100% Air-Gapped IDB',
      icon: <CloudOff className="h-4 w-4" />,
      activeClass:
        'bg-rose-500/20 text-rose-300 border-rose-500/50 shadow-sm shadow-rose-950',
    },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/40 bg-cyan-500/10 text-cyan-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-slate-100 sm:text-lg">
                DataShadow Web
              </h1>
              <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-cyan-300">
                SNH&apos;26 Zero-Trust
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Smart FinHealth &amp; Benefit Eligibility Advisor — Local Vault + Derived Vector Architecture
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Workflow Mode Selector */}
          <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5">
            <Activity className="h-3.5 w-3.5 text-cyan-400" />
            <label htmlFor="workflow-intent" className="text-xs font-medium text-slate-400">
              Workflow:
            </label>
            <select
              id="workflow-intent"
              value={workflowIntent}
              onChange={(e) => onWorkflowIntentChange(e.target.value as WorkflowIntent)}
              className="bg-transparent text-xs font-semibold text-slate-200 focus:outline-none"
            >
              <option value="FULL_FINHEALTH_AUDIT" className="bg-slate-900">
                Full FinHealth + Global Benchmarks
              </option>
              <option value="LOCAL_VAULT_CHECK" className="bg-slate-900">
                Local-Only Vault Ratio Check
              </option>
              <option value="PUBLIC_CATALOG_LOOKUP" className="bg-slate-900">
                Public Benefit Catalog Lookup
              </option>
            </select>
          </div>

          {/* Connectivity Simulator */}
          <div
            role="group"
            aria-label="Connectivity Simulator"
            className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/90 p-1"
          >
            <span className="px-2 text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Network Sim:
            </span>
            {modes.map((m) => {
              const active = connectivity === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onConnectivityChange(m.id)}
                  className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all ${
                    active
                      ? m.activeClass
                      : 'border-transparent text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                  }`}
                  title={m.sublabel}
                >
                  {m.icon}
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          {/* Deferred IndexedDB Sync Queue Pill */}
          <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-1.5 text-xs">
            <span className="text-slate-400">IDB Queue:</span>
            <span
              className={`font-mono font-semibold ${
                queuedCount > 0 ? 'text-amber-300' : 'text-emerald-400'
              }`}
            >
              {queuedCount} pending
            </span>
            {queuedCount > 0 && connectivity === 'ONLINE' && (
              <button
                type="button"
                onClick={onFlushQueue}
                disabled={isSyncing}
                className="ml-1 inline-flex items-center gap-1 rounded bg-cyan-500/20 px-2 py-0.5 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-500/30 disabled:opacity-50"
              >
                <RefreshCw className={`h-3 w-3 ${isSyncing ? 'animate-spin' : ''}`} />
                Sync
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
