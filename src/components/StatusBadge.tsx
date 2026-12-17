import React from 'react';
import type { AutonomyLevel, Priority, WorkflowState } from '../types/platform';

const STATE_STYLES: Record<WorkflowState, string> = {
  Created: 'bg-slate-100 text-slate-700 border-slate-200',
  'Identity Verification': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Intent Classified': 'bg-blue-50 text-blue-700 border-blue-200',
  'Awaiting Patient Input': 'bg-blue-50 text-blue-700 border-blue-200',
  'Awaiting Policy Validation': 'bg-amber-50 text-amber-800 border-amber-200',
  Executing: 'bg-blue-100 text-blue-800 border-blue-300',
  'Pending Verification': 'bg-amber-50 text-amber-800 border-amber-300',
  'Verified Resolved': 'bg-cyan-50 text-[#007A85] border-cyan-300',
  'Human Escalation': 'bg-amber-100 text-amber-900 border-amber-300',
  Failed: 'bg-red-50 text-red-700 border-red-300',
  Cancelled: 'bg-slate-100 text-slate-600 border-slate-300'
};

export const WorkflowStateBadge: React.FC<{ state: WorkflowState; compact?: boolean }> = ({
  state,
  compact
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      } ${STATE_STYLES[state]}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          state === 'Verified Resolved'
            ? 'bg-teal-600'
            : state === 'Failed'
            ? 'bg-red-600'
            : state === 'Human Escalation' || state === 'Pending Verification'
            ? 'bg-amber-600'
            : 'bg-blue-600'
        }`}
      />
      {state}
    </span>
  );
};

export const PriorityBadge: React.FC<{ priority: Priority }> = ({ priority }) => {
  const styles: Record<Priority, string> = {
    Normal: 'bg-slate-100 text-slate-700 border-slate-200',
    High: 'bg-amber-50 text-amber-800 border-amber-300',
    Urgent: 'bg-red-100 text-red-800 border-red-300 font-semibold'
  };
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs ${styles[priority]}`}>
      {priority}
    </span>
  );
};

export const AutonomyBadge: React.FC<{ level: AutonomyLevel; compact?: boolean }> = ({ level, compact }) => {
  const styles: Record<AutonomyLevel, string> = {
    Auto: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    'Needs approval': 'bg-amber-50 text-amber-900 border-amber-300',
    'Human only': 'bg-indigo-50 text-indigo-800 border-indigo-300'
  };
  return (
    <span
      className={`inline-flex items-center rounded-md border font-semibold ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
      } ${styles[level]}`}
    >
      {level}
    </span>
  );
};
