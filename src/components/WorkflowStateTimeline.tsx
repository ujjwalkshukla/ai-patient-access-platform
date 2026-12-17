import React from 'react';
import { CheckCircle2, Circle, Loader2, XCircle } from 'lucide-react';
import type { BackendStep } from '../types/platform';
import { AutonomyBadge } from './StatusBadge';

export const BackendExecutionPanel: React.FC<{
  steps: BackendStep[];
  title?: string;
  compact?: boolean;
}> = ({ steps, title = 'Simulated Backend Execution & Verification', compact }) => {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-900 text-slate-100 p-3.5 shadow-sm">
      <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-teal-400 animate-pulse" />
          <span className="text-xs font-semibold tracking-wide uppercase text-slate-200">{title}</span>
        </div>
        <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-mono text-amber-300 border border-slate-700">
          MOCK ADAPTER
        </span>
      </div>
      <div className={`space-y-2 ${compact ? 'text-xs' : 'text-xs'}`}>
        {steps.map((step) => (
          <div key={step.id} className="flex items-start gap-2.5">
            <div className="mt-0.5 shrink-0">
              {step.status === 'completed' && <CheckCircle2 className="h-4 w-4 text-teal-400" />}
              {step.status === 'running' && <Loader2 className="h-4 w-4 text-sky-400 animate-spin" />}
              {step.status === 'failed' && <XCircle className="h-4 w-4 text-red-400" />}
              {step.status === 'pending' && <Circle className="h-4 w-4 text-slate-600" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`font-medium ${
                      step.status === 'completed'
                        ? 'text-teal-200'
                        : step.status === 'failed'
                        ? 'text-red-300'
                        : step.status === 'running'
                        ? 'text-sky-200'
                        : 'text-slate-400'
                    }`}
                  >
                    {step.label}
                  </span>
                  {step.autonomy && <AutonomyBadge level={step.autonomy} compact />}
                </div>
                {step.timestamp && (
                  <span className="text-[10px] font-mono text-slate-400 shrink-0">{step.timestamp}</span>
                )}
              </div>
              {step.detail && <p className="text-[11px] text-slate-400 leading-snug mt-0.5">{step.detail}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
