import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Bot,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  FileText,
  FileUp,
  Filter,
  History,
  Inbox,
  LayoutDashboard,
  ListChecks,
  MessageSquare,
  Mic,
  MicOff,
  PauseCircle,
  PhoneCall,
  PhoneForwarded,
  PhoneOff,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserCheck
} from 'lucide-react';
import { usePlatform } from '../store/PlatformContext';
import type { Priority, QueueItem, WorkflowCategory, WorkflowInstance } from '../types/platform';
import { AutonomyBadge, PriorityBadge, WorkflowStateBadge } from '../components/StatusBadge';
import { ALL_WORKFLOW_STATES, TARGET_SEGMENT_PROFILE } from '../data/mockData';

type StaffNav = 'overview' | 'queue' | 'workspace' | 'workflows' | 'escalations' | 'sampling';

export const StaffDashboardView: React.FC<{ onNavigate?: (tab: 'patient' | 'manager' | 'architecture') => void }> = ({
  onNavigate
}) => {
  const {
    state,
    selectStaffQueueItem,
    staffTakeOwnership,
    staffSendResponse,
    staffAddTranscriptTurn,
    staffAnswerInteraction,
    simulateWebChatAgentExperience,
    staffTriggerPatientAction,
    staffUpdateVerificationAndCase,
    staffRunAgentApiCall,
    staffBookAppointmentOnBehalf,
    staffMarkResolved,
    staffEscalateTeam,
    staffReturnToAi,
    triggerEdgeScenario,
    triggerVoiceFallback,
    simulateMultiDayReturn,
    simulateConcurrentSmsAndVoice,
    reviewSamplingAudit
  } = usePlatform();

  const [activeNav, setActiveNav] = useState<StaffNav>('workspace');
  const [replyText, setReplyText] = useState('');
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [showTechDetails, setShowTechDetails] = useState(false);
  const [liveCallConsoleOpen, setLiveCallConsoleOpen] = useState(true);
  const [expandedStaffEpId, setExpandedStaffEpId] = useState<string | null>(null);
  const [escalateTeamName, setEscalateTeamName] = useState('Billing Specialist Team');

  // Queue Filters
  const [filterWorkflow, setFilterWorkflow] = useState<string>('All');
  const [filterPriority, setFilterPriority] = useState<string>('All');
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [filterChannel, setFilterChannel] = useState<string>('All');
  const [filterEhr, setFilterEhr] = useState<string>('All');

  const isInterventionAllowed = (status: string) =>
    status === 'Human Escalation' || status === 'Failed' || status === 'Identity Verification';

  const escalatedQueueItems = state.queue.filter((item) => isInterventionAllowed(item.status));
  const aiManagedQueueItems = state.queue.filter((item) => !isInterventionAllowed(item.status));

  const selectedQueue =
    state.queue.find((q) => q.id === state.selectedStaffQueueId) ?? escalatedQueueItems[0] ?? state.queue[0];

  const canIntervene = selectedQueue ? isInterventionAllowed(selectedQueue.status) : false;

  const isSarahSelected = selectedQueue?.patientId === state.patient.patientId;
  const callerPhone = selectedQueue
    ? isSarahSelected
      ? state.patient.phone
      : selectedQueue.phone ?? '(555) 890-3321'
    : '(555) 234-8910';
  const activeWorkflow =
    state.workflows.find((w) => w.id === selectedQueue?.workflowId) ?? state.workflows[0];

  const threadMessages = isSarahSelected
    ? state.messages
    : (selectedQueue?.staffMessages ?? []).map((m) => ({
        ...m,
        channel: selectedQueue.channel,
        autonomy: selectedQueue.autonomy
      }));

  const totalActive = state.workflows.filter((w) => w.state !== 'Verified Resolved' && w.state !== 'Cancelled').length;
  const pendingEscalations = state.workflows.filter((w) => w.state === 'Human Escalation').length;
  const awaitingVerification = state.workflows.filter(
    (w) => w.state === 'Pending Verification' || w.state === 'Executing'
  ).length;
  const resolvedLive = state.workflows.filter((w) => w.verifiedResolution).length;
  const baseResolvedToday = 142 + resolvedLive;
  const baseTotalEligible = 164 + state.workflows.length;
  const verifiedRate = Math.round((baseResolvedToday / baseTotalEligible) * 1000) / 10;

  const filteredQueue = escalatedQueueItems.filter((item) => {
    if (filterWorkflow !== 'All' && item.requestCategory !== filterWorkflow) return false;
    if (filterPriority !== 'All' && item.priority !== filterPriority) return false;
    if (filterStatus !== 'All' && item.status !== filterStatus) return false;
    if (filterChannel !== 'All' && item.channel !== filterChannel) return false;
    if (filterEhr !== 'All' && item.ehrSource !== filterEhr) return false;
    return true;
  });

  const uniqueWorkflows = Array.from(new Set(state.queue.map((q) => q.requestCategory)));
  const uniqueStatuses = Array.from(new Set(state.queue.map((q) => q.status)));
  const uniqueChannels = Array.from(new Set(state.queue.map((q) => q.channel)));
  const uniqueEhrs = Array.from(new Set(state.queue.map((q) => q.ehrSource)));

  const handleOpenConversation = (queueId: string) => {
    selectStaffQueueItem(queueId);
    setActiveNav('workspace');
  };

  const pendingAuditCount = state.samplingAudits.filter((a) => a.auditStatus === 'Pending Sample Review').length;

  const navItems: Array<{
    id: StaffNav;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'workspace', label: 'Agent View', icon: MessageSquare },
    { id: 'queue', label: 'Live Queue (Escalated)', icon: Inbox, badge: escalatedQueueItems.length },
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'workflows', label: 'Tasks & Workflows', icon: ListChecks },
    { id: 'escalations', label: 'Escalations', icon: AlertCircle, badge: pendingEscalations },
    { id: 'sampling', label: 'Supervisor Sampling Audit', icon: ClipboardCheck, badge: pendingAuditCount }
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 py-5">
      <div className="flex flex-col lg:flex-row gap-5">
        {/* Left Operations Navigation */}
        <aside className="lg:w-64 shrink-0">
          <div className="rounded-xl border border-slate-200 bg-[#0B1E40] text-white p-3.5 shadow-sm">
            <div className="px-2 pb-3 mb-2 border-b border-white/10">
              <div className="text-xs font-semibold uppercase tracking-wider text-teal-300">
                Staff Operations Desk
              </div>
              <div className="text-sm font-bold mt-0.5">Multi-EHR Conductor View</div>
              <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-md bg-white/10 border border-white/20 px-2 py-1 text-[10px] font-bold text-cyan-200">
                <UserCheck className="h-3 w-3 text-emerald-300 shrink-0" />
                Patient Access Resolution Team — Ujjwal
              </div>
              <div className="text-[11px] text-slate-300 mt-1">
                12 Clinics • 3 Post-M&amp;A EHRs • 1 CCaaS Desk
              </div>
            </div>

            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveNav(item.id)}
                    className={`w-full min-h-[40px] flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition cursor-pointer ${
                      active ? 'bg-[#0052CC] text-white shadow-xs' : 'text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="text-left">{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && (
                      <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-bold">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="mt-4 pt-3 border-t border-white/10 space-y-2">
              <button
                type="button"
                onClick={() => {
                  triggerEdgeScenario('BILLING_DISPUTE');
                  selectStaffQueueItem('Q-SARAH');
                  setActiveNav('workspace');
                }}
                className="w-full rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-2 text-left text-[11px] text-amber-100 hover:bg-amber-500/25 transition cursor-pointer"
              >
                <div className="font-semibold">Simulate Billing Escalation</div>
                <div className="text-[10px] text-amber-200/80 mt-0.5">
                  Creates $120 dispute handoff packet
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  selectStaffQueueItem('Q-SARAH');
                  setActiveNav('workspace');
                  setLiveCallConsoleOpen(true);
                }}
                className="w-full rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-2 text-left text-[11px] text-emerald-100 hover:bg-emerald-500/30 transition cursor-pointer"
              >
                <div className="font-semibold flex items-center gap-1.5">
                  <PhoneCall className="h-3.5 w-3.5" />
                  Simulate Incoming Call Received
                </div>
                <div className="text-[10px] text-emerald-200/80 mt-0.5">
                  Open live agent softphone, chart, APIs &amp; booking
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  simulateWebChatAgentExperience();
                  setActiveNav('workspace');
                  setLiveCallConsoleOpen(true);
                }}
                className="w-full rounded-lg border border-blue-400/50 bg-blue-500/25 px-2.5 py-2 text-left text-[11px] text-blue-50 hover:bg-blue-500/35 transition cursor-pointer"
              >
                <div className="font-semibold flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5 text-cyan-300" />
                  Simulate Web Chat (Agent ↔ Patient)
                </div>
                <div className="text-[10px] text-cyan-100/85 mt-0.5">
                  AI Bot → Live Agent Web Chat handoff
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerVoiceFallback();
                  selectStaffQueueItem('Q-SARAH');
                  setActiveNav('workspace');
                }}
                className="w-full rounded-lg border border-indigo-300/40 bg-indigo-500/20 px-2.5 py-2 text-left text-[11px] text-indigo-100 hover:bg-indigo-500/30 transition cursor-pointer"
              >
                <div className="font-semibold flex items-center gap-1.5">
                  <PhoneForwarded className="h-3.5 w-3.5" />
                  Simulate Voice Warm Transfer
                </div>
                <div className="text-[10px] text-indigo-200/80 mt-0.5">
                  2h SMS silence → CCaaS-88401 packet
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  simulateMultiDayReturn();
                  selectStaffQueueItem('Q-SARAH');
                  setActiveNav('workspace');
                }}
                className="w-full rounded-lg border border-cyan-300/40 bg-cyan-500/20 px-2.5 py-2 text-left text-[11px] text-cyan-100 hover:bg-cyan-500/30 transition cursor-pointer"
              >
                <div className="font-semibold">Simulate Day +6 Return</div>
                <div className="text-[10px] text-cyan-200/80 mt-0.5">
                  SMS → IVR/Voice → Web Chatbot
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  simulateConcurrentSmsAndVoice();
                  selectStaffQueueItem('Q-SARAH');
                  setActiveNav('workspace');
                }}
                className="w-full rounded-lg border border-emerald-300/40 bg-emerald-500/20 px-2.5 py-2 text-left text-[11px] text-emerald-100 hover:bg-emerald-500/30 transition cursor-pointer"
              >
                <div className="font-semibold">Simulate Dual SMS + Voice</div>
                <div className="text-[10px] text-emerald-200/80 mt-0.5">
                  Patient active on both simultaneously
                </div>
              </button>

              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('patient')}
                  className="w-full rounded-lg border border-white/15 bg-white/5 px-2.5 py-2 text-[11px] text-slate-200 hover:bg-white/10 transition cursor-pointer"
                >
                  View Patient Experience →
                </button>
              )}
            </div>
          </div>
        </aside>

        {/* Main Operations Content */}
        <main className="flex-1 min-w-0 space-y-5">
          {/* Segment Footprint Banner */}
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <span className="font-bold text-[#0F2744]">Deployment Footprint:</span>{' '}
              <span className="text-slate-700">{TARGET_SEGMENT_PROFILE.headline}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <span className="rounded bg-slate-100 border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                EHR-A: Epic Downtown
              </span>
              <span className="rounded bg-slate-100 border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                EHR-B: Cerner Westside
              </span>
              <span className="rounded bg-slate-100 border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                EHR-C: athenaNorth
              </span>
            </div>
          </div>

          {/* Overview KPI Row */}
          {(activeNav === 'overview' || activeNav === 'queue') && (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
              {[
                { label: 'Active Conversations', value: String(totalActive + 18), sub: 'Across 12 clinics' },
                {
                  label: 'Pending Escalations',
                  value: String(pendingEscalations),
                  sub: 'Full context attached',
                  highlight: pendingEscalations > 0 ? 'text-amber-700' : 'text-slate-900'
                },
                { label: 'Awaiting Verification', value: String(awaitingVerification), sub: 'Backend readback' },
                { label: 'Tasks Resolved Today', value: String(baseResolvedToday), sub: '7d repeat-free' },
                { label: 'Avg Time to Resolution', value: '2m 14s', sub: 'vs 11m 40s baseline' },
                { label: 'Verified Resolution Rate', value: `${verifiedRate}%`, sub: 'vs 38.4% baseline', highlight: 'text-teal-700' }
              ].map((kpi) => (
                <div key={kpi.label} className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
                  <div className="text-[11px] font-medium text-slate-600">{kpi.label}</div>
                  <div className={`text-2xl font-bold mt-1 ${kpi.highlight ?? 'text-slate-900'}`}>{kpi.value}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{kpi.sub}</div>
                </div>
              ))}
            </div>
          )}

          {/* OVERVIEW */}
          {activeNav === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-bold text-slate-900">Escalated Cases Requiring Staff Action</h2>
                  <button
                    type="button"
                    onClick={() => setActiveNav('queue')}
                    className="text-xs font-semibold text-teal-700 hover:underline cursor-pointer"
                  >
                    Open Live Queue →
                  </button>
                </div>
                <div className="space-y-2.5">
                  {escalatedQueueItems.map((q) => (
                    <div
                      key={q.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 hover:bg-slate-50"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-semibold text-slate-900">{q.patientName}</span>
                          <AutonomyBadge level={q.autonomy} compact />
                          <PriorityBadge priority={q.priority} />
                          <WorkflowStateBadge state={q.status} compact />
                        </div>
                        <p className="text-xs text-slate-600 truncate mt-1">
                          {q.clinicSite} ({q.ehrSource}) — {q.summary}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenConversation(q.id)}
                        className="shrink-0 rounded-lg bg-[#0052CC] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0041A3] cursor-pointer"
                      >
                        Open
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                <h2 className="text-sm font-bold text-slate-900 mb-3">
                  11-State Workflow Orchestration Distribution
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {ALL_WORKFLOW_STATES.map((st) => {
                    const count = state.workflows.filter((w) => w.state === st).length;
                    return (
                      <div key={st} className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                        <div className="text-[11px] font-medium text-slate-700 truncate">{st}</div>
                        <div className="text-lg font-bold text-slate-900 mt-0.5">{count}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* LIVE QUEUE (STRICTLY ESCALATED / EXCEPTION CASES) */}
          {activeNav === 'queue' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Actionable Staff Queue — Escalated &amp; Exception Cases Only ({filteredQueue.length})
                    </h2>
                    <p className="text-xs text-slate-600">
                      Only cases that triggered Human Escalation, Policy Failure, or Identity Conflict enter the staff intervention queue.
                    </p>
                  </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                    <Filter className="h-3.5 w-3.5" /> Filters:
                  </span>
                  <select
                    value={filterEhr}
                    onChange={(e) => setFilterEhr(e.target.value)}
                    aria-label="Filter by EHR instance"
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                  >
                    <option value="All">All EHRs</option>
                    {uniqueEhrs.map((ehr) => (
                      <option key={ehr} value={ehr}>
                        {ehr}
                      </option>
                    ))}
                  </select>
                  <select
                    value={filterWorkflow}
                    onChange={(e) => setFilterWorkflow(e.target.value)}
                    aria-label="Filter by workflow type"
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                  >
                    <option value="All">All Workflows</option>
                    {uniqueWorkflows.map((wf) => (
                      <option key={wf} value={wf}>
                        {wf}
                      </option>
                    ))}
                  </select>
                  <select
                    value={filterPriority}
                    onChange={(e) => setFilterPriority(e.target.value)}
                    aria-label="Filter by priority"
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                  >
                    <option value="All">All Priorities</option>
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    aria-label="Filter by status"
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                  >
                    <option value="All">All Statuses</option>
                    {uniqueStatuses.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <select
                    value={filterChannel}
                    onChange={(e) => setFilterChannel(e.target.value)}
                    aria-label="Filter by channel"
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                  >
                    <option value="All">All Channels</option>
                    {uniqueChannels.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* INTUITIVE AGENT INCOMING QUEUE CARDS */}
              <div className="p-4 space-y-3 bg-slate-50/70">
                {filteredQueue.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
                    No escalated conversations match the selected filters.
                  </div>
                ) : (
                  filteredQueue.map((row) => {
                    const isWeb = row.channel === 'Web Chat' || row.channel === 'Patient Portal';
                    const isVoice = row.channel === 'Voice';
                    const latestIncoming =
                      row.id === 'Q-SARAH'
                        ? state.messages[state.messages.length - 1]?.text ?? row.summary
                        : row.staffMessages?.[row.staffMessages.length - 1]?.text ??
                          row.escalationContext?.reason ??
                          row.summary;
                    const assignedDisplay = row.assignedAgent.includes('Ujjwal')
                      ? row.assignedAgent
                      : row.assignedAgent.startsWith('Unassigned')
                      ? `${row.requestCategory} Team — Ready for Ujjwal`
                      : row.assignedAgent;

                    return (
                      <div
                        key={row.id}
                        className={`rounded-xl border bg-white p-4 shadow-2xs transition hover:shadow-sm ${
                          row.priority === 'High' || row.priority === 'Urgent'
                            ? 'border-l-4 border-l-amber-500 border-slate-200'
                            : isWeb
                            ? 'border-l-4 border-l-[#0052CC] border-slate-200'
                            : 'border-l-4 border-l-emerald-600 border-slate-200'
                        }`}
                      >
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            {/* Channel Icon Badge */}
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                                isWeb
                                  ? 'bg-blue-50 border-blue-200 text-[#0052CC]'
                                  : isVoice
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                  : 'bg-indigo-50 border-indigo-200 text-indigo-700'
                              }`}
                            >
                              {isWeb ? (
                                <MessageSquare className="h-5 w-5" />
                              ) : isVoice ? (
                                <PhoneCall className="h-5 w-5" />
                              ) : (
                                <Smartphone className="h-5 w-5" />
                              )}
                            </div>

                            <div className="space-y-1.5 min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-bold text-[#0B1E40]">{row.patientName}</span>
                                <span className="text-[11px] font-mono text-slate-500">
                                  {row.patientId} {row.phone ? `• ${row.phone}` : ''}
                                </span>
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                                    isWeb
                                      ? 'bg-blue-50 border-blue-200 text-[#0052CC]'
                                      : isVoice
                                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                      : 'bg-indigo-50 border-indigo-200 text-indigo-900'
                                  }`}
                                >
                                  {row.concurrentChannels && row.concurrentChannels.length > 1
                                    ? `${row.concurrentChannels.join(' + ')} (Dual)`
                                    : isVoice
                                    ? 'Voice Call'
                                    : row.channel}
                                </span>
                                <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                                  {row.requestCategory} • {row.ehrSource}
                                </span>
                                {row.id === 'Q-SARAH' && (
                                  <span className="rounded bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 text-[10px] font-bold text-[#5B47FB]">
                                    Returning ({state.episodeHistory.length} eps)
                                  </span>
                                )}
                              </div>

                              {/* Latest Incoming Message / Context Bubble */}
                              <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-800">
                                <span className="font-bold text-[#0B1E40]">Latest Message: </span>
                                <span className="text-slate-700">“{latestIncoming}”</span>
                              </div>

                              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                                <span>
                                  <strong className="text-[#0B1E40]">Assigned:</strong> {assignedDisplay}
                                </span>
                                <span>•</span>
                                <span>
                                  <strong className="text-[#0B1E40]">Wait:</strong> {row.waitTime}
                                </span>
                                <span>•</span>
                                <span>
                                  <strong className="text-[#0B1E40]">Site:</strong> {row.clinicSite}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap lg:flex-col items-end justify-between gap-2 shrink-0">
                            <div className="flex items-center gap-1.5">
                              <AutonomyBadge level={row.autonomy} compact />
                              <PriorityBadge priority={row.priority} />
                              <WorkflowStateBadge state={row.status} compact />
                            </div>
                            <button
                              type="button"
                              onClick={() => handleOpenConversation(row.id)}
                              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer ${
                                isWeb
                                  ? 'bg-[#0052CC] hover:bg-[#0041A3]'
                                  : isVoice
                                  ? 'bg-emerald-600 hover:bg-emerald-700'
                                  : 'bg-indigo-700 hover:bg-indigo-800'
                              }`}
                            >
                              {isWeb ? (
                                <MessageSquare className="h-3.5 w-3.5" />
                              ) : (
                                <PhoneCall className="h-3.5 w-3.5" />
                              )}
                              Accept &amp; Open in Agent View
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              </div>

              {/* AI-Managed Sessions (Read-Only Telemetry — Not Escalated) */}
              {aiManagedQueueItems.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        AI-Managed Active Sessions — Read-Only Observer ({aiManagedQueueItems.length})
                      </h3>
                      <p className="text-[11px] text-slate-600">
                        These conversations have not escalated. Staff cannot intervene unless the patient requests a human or a policy exception triggers.
                      </p>
                    </div>
                    <span className="rounded-full bg-blue-100 border border-blue-200 px-2.5 py-0.5 text-[10px] font-bold text-[#0052CC]">
                      AI-Owned (No Human Intervention)
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {aiManagedQueueItems.map((row) => (
                      <div
                        key={row.id}
                        className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900">{row.patientName}</span>
                            <WorkflowStateBadge state={row.status} compact />
                          </div>
                          <div className="text-[11px] text-slate-600 truncate mt-0.5">
                            {row.requestCategory} • {row.ehrSource} • {row.assignedAgent}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenConversation(row.id)}
                          className="shrink-0 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          Observe (Read-Only)
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* PATIENT CONVERSATION WORKSPACE (DE-CLUTTERED 2-ROW LAYOUT) */}
          {activeNav === 'workspace' && selectedQueue && (
            <div className="space-y-4">
              {/* INTUITIVE AGENT INCOMING QUEUE INBOX + ACTIVE CASE TOOLBAR */}
              <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#0B1E40]">
                    <Inbox className="h-4 w-4 text-[#0052CC]" />
                    Agent Incoming Queue — Patient Access Resolution Team — Ujjwal
                    <span className="rounded-full bg-[#0052CC] px-2 py-0.5 text-[10px] font-bold text-white">
                      {escalatedQueueItems.length} Escalated
                    </span>
                    <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                      {aiManagedQueueItems.length} AI-Owned
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <AutonomyBadge level={selectedQueue.autonomy} compact />
                    <PriorityBadge priority={selectedQueue.priority} />
                    <WorkflowStateBadge state={selectedQueue.status} compact />
                  </div>
                </div>

                {/* Intuitive Incoming Queue Cards Strip */}
                <div className="p-3 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5 bg-slate-50/50">
                  {state.queue.map((q) => {
                    const isSelected = q.id === selectedQueue.id;
                    const isEscalated = isInterventionAllowed(q.status);
                    const isWeb = q.channel === 'Web Chat' || q.channel === 'Patient Portal';
                    const isVoice = q.channel === 'Voice';
                    const msgPreview =
                      q.id === 'Q-SARAH'
                        ? state.messages[state.messages.length - 1]?.text ?? q.summary
                        : q.staffMessages?.[q.staffMessages.length - 1]?.text ?? q.escalationContext?.reason ?? q.summary;

                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => selectStaffQueueItem(q.id)}
                        className={`text-left rounded-xl border p-2.5 transition cursor-pointer flex flex-col justify-between gap-1.5 ${
                          isSelected
                            ? 'bg-blue-50/70 border-2 border-[#0052CC] shadow-xs'
                            : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5 w-full">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              isWeb
                                ? 'bg-blue-100 text-[#0052CC]'
                                : isVoice
                                ? 'bg-emerald-100 text-emerald-900'
                                : 'bg-indigo-100 text-indigo-900'
                            }`}
                          >
                            {isWeb ? (
                              <MessageSquare className="h-3 w-3" />
                            ) : isVoice ? (
                              <PhoneCall className="h-3 w-3" />
                            ) : (
                              <Smartphone className="h-3 w-3" />
                            )}
                            {isVoice ? 'Voice Call' : q.channel}
                          </span>
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                              isEscalated
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {isEscalated ? `Escalated • ${q.waitTime}` : 'AI-Owned'}
                          </span>
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold text-[#0B1E40] truncate">{q.patientName}</span>
                            <span className="text-[10px] font-semibold text-slate-500 shrink-0">{q.requestCategory}</span>
                          </div>
                          <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5 leading-snug">
                            “{msgPreview}”
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-100 text-[10px]">
                          <span className="font-semibold text-slate-700 truncate">
                            {q.assignedAgent.includes('Ujjwal')
                              ? q.assignedAgent
                              : isEscalated
                              ? 'Ready for Ujjwal'
                              : 'AI Orchestrator'}
                          </span>
                          {isSelected && (
                            <span className="font-bold text-[#0052CC] shrink-0">Active</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Case Controls Bar */}
                <div className="px-4 py-2.5 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-700">
                    Selected: <strong className="text-[#0B1E40]">{selectedQueue.patientName}</strong> ({selectedQueue.ehrSource})
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setLiveCallConsoleOpen((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      liveCallConsoleOpen
                        ? selectedQueue.channel === 'Web Chat' || selectedQueue.channel === 'Patient Portal'
                          ? 'bg-[#0052CC] text-white hover:bg-[#0041A3]'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'border border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                    }`}
                  >
                    {selectedQueue.channel === 'Web Chat' || selectedQueue.channel === 'Patient Portal' ? (
                      <MessageSquare className="h-3.5 w-3.5" />
                    ) : (
                      <PhoneCall className="h-3.5 w-3.5" />
                    )}
                    {liveCallConsoleOpen
                      ? selectedQueue.channel === 'Web Chat' || selectedQueue.channel === 'Patient Portal'
                        ? 'Incoming Chat Console (Primary)'
                        : 'Incoming Call Console (Primary)'
                      : selectedQueue.channel === 'Web Chat' || selectedQueue.channel === 'Patient Portal'
                      ? 'Simulate Incoming Chat Received'
                      : 'Simulate Incoming Call Received'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      simulateWebChatAgentExperience();
                      setLiveCallConsoleOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-[#0052CC] hover:bg-blue-100 transition cursor-pointer"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Simulate Web Chat
                  </button>
                  <button
                    type="button"
                    disabled={!canIntervene}
                    onClick={() => staffTakeOwnership(selectedQueue.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0052CC] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0041A3] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    Take Ownership
                  </button>
                  <button
                    type="button"
                    disabled={!canIntervene}
                    onClick={() => staffMarkResolved(selectedQueue.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#00A8B5] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#008F9B] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mark Resolved
                  </button>
                  <button
                    type="button"
                    disabled={!canIntervene}
                    onClick={() => staffReturnToAi(selectedQueue.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Bot className="h-3.5 w-3.5" />
                    Return to AI
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAuditModal((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <History className="h-3.5 w-3.5" />
                    Audit
                  </button>
                  </div>
                </div>
              </div>

              {/* LIVE AGENT INTERACTION CONSOLE (INCOMING PICKUP -> VOICE CALL / WEB CHAT WORKSPACE) */}
              {liveCallConsoleOpen && (
                <AgentCallSimulationPanel
                  key={selectedQueue.id}
                  selectedQueue={selectedQueue}
                  activeWorkflow={activeWorkflow}
                  isSarahSelected={isSarahSelected}
                  callerPhone={callerPhone}
                  canIntervene={canIntervene}
                  threadMessages={threadMessages}
                  replyText={replyText}
                  onReplyTextChange={setReplyText}
                  escalateTeamName={escalateTeamName}
                  onEscalateTeamNameChange={setEscalateTeamName}
                  onSendResponse={(noteText) => staffSendResponse(selectedQueue.id, noteText)}
                  onAddTranscriptTurn={(speaker, text, mode) =>
                    staffAddTranscriptTurn(selectedQueue.id, speaker, text, mode)
                  }
                  onPickUpInteraction={() => {
                    staffAnswerInteraction(
                      selectedQueue.id,
                      selectedQueue.channel === 'Web Chat' || selectedQueue.channel === 'Patient Portal'
                        ? 'chat'
                        : 'voice'
                    );
                  }}
                  onEscalateTeam={(team, reason) => staffEscalateTeam(selectedQueue.id, team, reason)}
                  onClose={() => setLiveCallConsoleOpen(false)}
                  onUpdateVerificationAndCase={staffUpdateVerificationAndCase}
                  onRunApiCall={staffRunAgentApiCall}
                  onBookSlotOnBehalf={staffBookAppointmentOnBehalf}
                  onTriggerPatientAction={staffTriggerPatientAction}
                />
              )}

              {/* Status Alerts (Compact Single-Line Notices) */}
              {!canIntervene && (
                <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs text-[#0B1E40] flex items-center justify-between gap-2">
                  <span>
                    <strong>Read-Only AI Observer Mode:</strong> {selectedQueue.patientName}’s case is handled autonomously ({selectedQueue.status}). Staff controls unlock automatically on escalation.
                  </span>
                  <span className="rounded-full bg-[#0052CC] px-2.5 py-0.5 text-[10px] font-bold text-white shrink-0">
                    Locked
                  </span>
                </div>
              )}

              {((selectedQueue.concurrentChannels && selectedQueue.concurrentChannels.length > 1) ||
                (isSarahSelected && state.scenarioFlags.dualChannelSmsAndVoice)) && (
                <div className="rounded-xl border border-[#00A8B5] bg-cyan-50 px-4 py-2.5 text-xs text-[#0B1E40] flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#00A8B5] animate-pulse shrink-0" />
                    <strong>Dual-Channel Active:</strong> SMS + Live Voice Call synchronized in real time.
                  </span>
                  <span className="rounded-full bg-[#00A8B5] px-2.5 py-0.5 text-[10px] font-bold text-white">
                    SMS + Voice
                  </span>
                </div>
              )}

              {showAuditModal && (
                <div className="rounded-xl border border-slate-200 bg-slate-900 text-slate-100 p-4 text-xs">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold uppercase tracking-wide text-teal-300">
                      Immutable Audit Trail — {selectedQueue.patientName} ({selectedQueue.ehrSource})
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAuditModal(false)}
                      className="text-slate-300 hover:text-white cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {selectedQueue.auditTrail.map((a, i) => (
                      <div key={i} className="flex flex-wrap gap-2 border-b border-slate-800 pb-1.5">
                        <span className="font-mono text-slate-400">{a.timestamp}</span>
                        <span className="font-semibold text-teal-300">[{a.actor}]</span>
                        <span className="font-medium text-white">{a.action}:</span>
                        <span className="text-slate-300">{a.detail}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ROW 1: PATIENT SNAPSHOT (Left 4 cols) + COMPREHENSIVE OMNICHANNEL AI SUMMARY (Right 8 cols) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* LEFT: Clean Patient Snapshot, Session Auth, Secure Docs & Ledger */}
                <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <div>
                      <div className="text-sm font-bold text-[#0B1E40]">{selectedQueue.patientName}</div>
                      <div className="text-[11px] text-slate-600">
                        {selectedQueue.patientId} • {selectedQueue.ehrSource}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-2.5 py-0.5 text-[10px] font-bold text-teal-900">
                      <ShieldCheck className="h-3 w-3" />
                      {state.authSession.authenticated || !isSarahSelected ? 'Verified' : 'Verify Needed'}
                    </span>
                  </div>

                  {isSarahSelected ? (
                    <>
                      <div className="grid grid-cols-2 gap-y-1.5 gap-x-2 text-[11px]">
                        <span className="text-slate-500">DOB</span>
                        <span className="font-semibold text-slate-900 text-right">{state.patient.dob}</span>
                        <span className="text-slate-500">Provider</span>
                        <span className="font-semibold text-slate-900 text-right">{state.patient.existingProvider}</span>
                        <span className="text-slate-500">Site</span>
                        <span className="font-semibold text-slate-900 text-right">{state.patient.preferredLocation}</span>
                        <span className="text-slate-500">Channel</span>
                        <span className="font-semibold text-slate-900 text-right">{selectedQueue.channel}</span>
                        <span className="text-slate-500">Session Reuse</span>
                        <span className="font-semibold text-teal-800 text-right">
                          {state.authSession.authenticated
                            ? `Verified Once (${state.authSession.reusedCount}x)`
                            : 'Step-Up Required'}
                        </span>
                      </div>

                      {state.submittedDocuments.length > 0 && (
                        <div className="border-t border-slate-100 pt-2.5 space-y-1.5">
                          <div className="font-bold text-[#0052CC] uppercase text-[10px] tracking-wider">
                            Submitted Documents ({state.submittedDocuments.length})
                          </div>
                          {state.submittedDocuments.map((doc) => (
                            <div key={doc.id} className="rounded-lg bg-blue-50/70 border border-blue-200 p-2 text-[11px]">
                              <div className="flex items-center justify-between font-bold text-[#0B1E40]">
                                <span>{doc.docType}</span>
                                <span className="text-[9px] text-teal-800">{doc.validationStatus}</span>
                              </div>
                              <div className="font-mono text-[10px] text-slate-600 truncate">{doc.fileName}</div>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="border-t border-slate-100 pt-2.5 space-y-1.5">
                        <div className="font-bold text-slate-700 uppercase text-[10px] tracking-wider">
                          Verified Outcomes ({state.resolutionLedger.length})
                        </div>
                        {state.resolutionLedger.length === 0 ? (
                          <div className="text-[11px] text-slate-500 italic">No verified actions yet in this session.</div>
                        ) : (
                          state.resolutionLedger.map((l) => (
                            <div key={l.id} className="rounded-lg bg-teal-50/70 border border-teal-200 px-2.5 py-1.5 text-[11px]">
                              <span className="font-semibold text-teal-900">✔ {l.category}:</span>{' '}
                              <span className="text-slate-700">{l.summary}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="space-y-1.5 text-xs text-slate-700">
                      <div><strong>Site:</strong> {selectedQueue.clinicSite}</div>
                      <div><strong>Channel:</strong> {selectedQueue.channel}</div>
                      <div><strong>Request:</strong> {selectedQueue.requestCategory}</div>
                      <div><strong>Assigned:</strong> {selectedQueue.assignedAgent}</div>
                    </div>
                  )}
                </div>

                {/* RIGHT: Clean, Recent-First Omnichannel AI Summary (SMS, Web & Voice) */}
                <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-[#0052CC]" />
                      <h3 className="text-sm font-bold text-[#0B1E40]">
                        AI Summary — Most Recent First (SMS, Web &amp; Voice)
                      </h3>
                    </div>
                    {selectedQueue.escalationContext && (
                      <span className="rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                        SLA: {selectedQueue.escalationContext.sla}
                      </span>
                    )}
                  </div>

                  {/* #1 MOST RECENT INTERACTION (TOP) */}
                  <div className="rounded-xl border border-[#0052CC]/25 bg-blue-50/40 p-3 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#0052CC]">
                        <span className="h-2 w-2 rounded-full bg-[#0052CC]" />
                        Most Recent Interaction ({selectedQueue.channel})
                      </span>
                      <span className="text-[10px] font-semibold text-slate-600">
                        {selectedQueue.requestCategory} • {selectedQueue.status}
                      </span>
                    </div>
                    <p className="text-slate-900 leading-relaxed font-medium">
                      {activeWorkflow?.aiSummary ?? selectedQueue.summary}
                    </p>
                    {selectedQueue.escalationContext && (
                      <div className="pt-1.5 border-t border-blue-200/60 flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-slate-700">
                        <span>
                          <strong className="text-[#0B1E40]">Reason:</strong> {selectedQueue.escalationContext.reason}
                        </span>
                        <span>
                          <strong className="text-[#0B1E40]">Next Step:</strong> {selectedQueue.escalationContext.recommendedNextAction}
                        </span>
                      </div>
                    )}
                    {selectedQueue.voiceWarmTransfer?.voiceTranscript &&
                      selectedQueue.voiceWarmTransfer.voiceTranscript.length > 0 && (
                        <details className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 mt-1">
                          <summary className="font-bold text-indigo-800 cursor-pointer text-[10px] uppercase tracking-wider">
                            Voicebot / Handoff Transcript ({selectedQueue.voiceWarmTransfer.voiceTranscript.length} turns)
                          </summary>
                          <div className="mt-1.5 space-y-1 max-h-28 overflow-y-auto pt-1 border-t border-indigo-100">
                            {selectedQueue.voiceWarmTransfer.voiceTranscript.map((line, idx) =>
                              line.sender === 'system' ? (
                                <div key={idx} className="my-1 rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-900 text-center">
                                  ⚡ {line.text}
                                </div>
                              ) : (
                                <div key={idx} className="text-[10px] text-slate-800">
                                  <strong
                                    className={
                                      line.sender === 'patient'
                                        ? 'text-emerald-800'
                                        : line.sender === 'staff'
                                        ? 'text-[#0052CC]'
                                        : 'text-[#5B47FB]'
                                    }
                                  >
                                    {line.sender === 'patient'
                                      ? `Patient (${line.senderName}):`
                                      : line.sender === 'staff'
                                      ? `Agent (${line.senderName}):`
                                      : `Voicebot (${line.senderName}):`}
                                  </strong>{' '}
                                  <span className="text-slate-400">[{line.timestamp}]</span> {line.text}
                                </div>
                              )
                            )}
                          </div>
                        </details>
                      )}
                  </div>

                  {/* Note linking to full Previous Interaction History directly below */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 flex items-center justify-between gap-2 text-[11px] text-slate-700">
                    <span>
                      <strong className="text-[#0B1E40]">Cross-Channel History Linked:</strong>{' '}
                      {(isSarahSelected ? state.episodeHistory : (selectedQueue.previousInteractions ?? [])).length} previous interaction(s) with full transcripts shown below.
                    </span>
                    <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-[#0052CC]">
                      Mode • Status • Date/Time • Transcript
                    </span>
                  </div>

                  {/* Collapsible Technical Logs & Re-route */}
                  <div className="border-t border-slate-100 pt-2.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setShowTechDetails((v) => !v)}
                        className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 hover:text-[#0052CC] cursor-pointer"
                      >
                        {showTechDetails ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                        Backend Execution &amp; EHR API Responses ({activeWorkflow?.actionsAttempted?.length ?? 0})
                      </button>

                      <div className="flex items-center gap-1.5">
                        <select
                          value={escalateTeamName}
                          onChange={(e) => setEscalateTeamName(e.target.value)}
                          aria-label="Target escalation team"
                          className="rounded-lg border border-slate-300 px-2 py-1 text-[11px]"
                        >
                          <option>Billing Specialist Team</option>
                          <option>Cardiology Triage RN</option>
                          <option>Prior Authorization Desk</option>
                          <option>Registration &amp; Identity Team</option>
                        </select>
                        <button
                          type="button"
                          disabled={!canIntervene}
                          onClick={() =>
                            staffEscalateTeam(
                              selectedQueue.id,
                              escalateTeamName,
                              `Coordinator routed case to ${escalateTeamName} with full context.`
                            )
                          }
                          className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          Re-route Team
                        </button>
                      </div>
                    </div>

                    {showTechDetails && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-1">
                          <div className="text-[10px] font-bold uppercase text-slate-500">Execution Steps</div>
                          <ul className="space-y-1 text-[11px] text-slate-800">
                            {(activeWorkflow?.actionsAttempted ?? []).map((act, idx) => (
                              <li key={idx} className="flex items-start gap-1.5">
                                <CheckCircle2 className="h-3.5 w-3.5 text-teal-700 shrink-0 mt-0.5" />
                                <span>{act}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div className="rounded-lg bg-slate-900 text-teal-300 p-2.5 font-mono text-[10px] space-y-1">
                          <div className="text-slate-400 uppercase font-sans font-bold text-[10px]">EHR Responses</div>
                          {(activeWorkflow?.ehrResponses ?? ['No external responses recorded yet']).map((res, idx) => (
                            <div key={idx}>{res}</div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* ROW 2 (BOTTOM, FULL-WIDTH): PREVIOUS INTERACTION HISTORY WITH TRANSCRIPTS FOR ALL CASES */}
              {(() => {
                const previousHistory = isSarahSelected
                  ? state.episodeHistory
                  : (selectedQueue.previousInteractions ?? []);

                return (
                  <div className="rounded-xl border border-slate-200 bg-white shadow-xs flex flex-col">
                    <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#0B1E40] flex items-center gap-2">
                          <History className="h-4 w-4 text-[#0052CC]" />
                          Previous Interaction History (With Transcripts) — {selectedQueue.patientName}
                        </h3>
                        <p className="text-[11px] text-slate-600">
                          Latest first across SMS, Voice/IVR &amp; Web Chat • Mode of contact, status, date/timestamp &amp; full transcripts preserved
                        </p>
                      </div>
                      <span className="rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-[11px] font-bold text-[#0B1E40]">
                        {previousHistory.length} Previous Interaction{previousHistory.length === 1 ? '' : 's'}
                      </span>
                    </div>

                    <div className="p-4 space-y-3 bg-slate-50/70">
                      {previousHistory.length === 0 ? (
                        <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-500">
                          No prior historical interactions on record before the active session.
                        </div>
                      ) : (
                        previousHistory.map((ep, idx) => {
                          const isEpOpen = expandedStaffEpId ? expandedStaffEpId === ep.id : idx === 0;
                          return (
                            <div
                              key={ep.id}
                              className="rounded-xl border border-slate-200 bg-white shadow-2xs overflow-hidden text-xs"
                            >
                              <div className="px-4 py-3 flex flex-wrap items-start justify-between gap-3">
                                <div className="space-y-1.5 min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="rounded bg-[#0B1E40] px-2 py-0.5 text-[10px] font-bold text-white">
                                      #{idx + 1}
                                    </span>
                                    {/* Mode of Contact */}
                                    <span
                                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                                        ep.channel.includes('Voice')
                                          ? 'bg-indigo-100 border-indigo-200 text-indigo-900'
                                          : ep.channel.includes('Chatbot')
                                          ? 'bg-blue-100 border-blue-200 text-[#0052CC]'
                                          : 'bg-cyan-100 border-cyan-200 text-cyan-900'
                                      }`}
                                    >
                                      Mode: {ep.channel}
                                    </span>
                                    {/* Status */}
                                    <span
                                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                                        ep.status === 'Verified Resolved'
                                          ? 'bg-teal-50 border-teal-300 text-teal-900'
                                          : ep.status === 'Active Now'
                                          ? 'bg-blue-50 border-blue-300 text-blue-900'
                                          : 'bg-amber-50 border-amber-300 text-amber-900'
                                      }`}
                                    >
                                      Status: {ep.status}
                                    </span>
                                    {/* Date & Timestamp */}
                                    <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[10px] font-semibold text-slate-700">
                                      {ep.dateLabel} ({ep.dayLabel})
                                    </span>
                                  </div>

                                  <div className="font-bold text-sm text-[#0B1E40]">{ep.topic}</div>
                                  <p className="text-[11px] text-slate-700 leading-relaxed">
                                    {ep.aiSummary}
                                  </p>
                                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-500">
                                    <span>
                                      <strong className="text-slate-700">Outcome:</strong> {ep.outcome}
                                    </span>
                                    <span>
                                      <strong className="text-slate-700">Context Carried:</strong> {ep.contextCarried}
                                    </span>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => setExpandedStaffEpId(isEpOpen ? '__NONE__' : ep.id)}
                                  className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-[#0052CC] cursor-pointer"
                                >
                                  {isEpOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                                  {isEpOpen ? 'Hide Transcript' : `View Transcript (${ep.transcript.length})`}
                                </button>
                              </div>

                              {isEpOpen && (
                                <div className="border-t border-slate-200 bg-slate-50 px-4 py-3 space-y-2">
                                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                    Interaction Transcript ({ep.channel} • {ep.dateLabel})
                                  </div>
                                  <div className="space-y-1.5">
                                    {ep.transcript.map((line, i) =>
                                      line.sender === 'system' ? (
                                        <div
                                          key={i}
                                          className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-[11px] font-semibold text-amber-950"
                                        >
                                          ⚡ {line.senderName} [{line.timestamp}]: {line.text}
                                        </div>
                                      ) : (
                                        <div
                                          key={i}
                                          className="rounded-lg bg-white border border-slate-200 px-3 py-2 text-[11px] text-slate-800"
                                        >
                                          <div className="flex items-center justify-between gap-2 mb-0.5 text-[10px]">
                                            <span
                                              className={`font-extrabold ${
                                                line.sender === 'patient'
                                                  ? 'text-emerald-800'
                                                  : line.sender === 'staff'
                                                  ? 'text-[#0052CC]'
                                                  : 'text-[#5B47FB]'
                                              }`}
                                            >
                                              {line.sender === 'patient'
                                                ? `Patient (${line.senderName}):`
                                                : line.sender === 'staff'
                                                ? `Agent (${line.senderName}):`
                                                : `${ep.channel.includes('Voice') ? 'Voicebot' : 'AI Bot'} (${line.senderName}):`}
                                            </span>
                                            <span className="text-slate-400">{line.timestamp}</span>
                                          </div>
                                          <p className="leading-snug">{line.text}</p>
                                        </div>
                                      )
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* TASKS & WORKFLOWS */}
          {activeNav === 'workflows' && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">All Multi-EHR Orchestrated Workflows</h2>
                <p className="text-xs text-slate-600">
                  Every workflow shows its EHR source, clinic site, autonomy level, and backend-verified state.
                </p>
              </div>
              <div className="space-y-2.5">
                {state.workflows.map((wf) => (
                  <div key={wf.id} className="rounded-xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-700">{wf.id}</span>
                        <span className="text-sm font-bold text-slate-900">{wf.patientName}</span>
                        <span className="text-xs text-slate-600">
                          • {wf.category} • {wf.clinicSite} ({wf.ehrSource})
                        </span>
                      </div>
                      <p className="text-xs text-slate-700">{wf.aiSummary}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <AutonomyBadge level={wf.autonomy} />
                      <PriorityBadge priority={wf.priority} />
                      <WorkflowStateBadge state={wf.state} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ESCALATIONS */}
          {activeNav === 'escalations' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Human Escalation Queue</h2>
                  <p className="text-xs text-slate-600">
                    Structured handoffs containing full conversation summary, EHR responses, and recommended next actions.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    triggerEdgeScenario('BILLING_DISPUTE');
                    selectStaffQueueItem('Q-SARAH');
                  }}
                  className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 cursor-pointer"
                >
                  + Trigger Sarah Billing Dispute Handoff
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {state.queue
                  .filter((q) => q.status === 'Human Escalation' || q.escalationContext)
                  .map((q) => (
                    <div key={q.id} className="rounded-xl border border-amber-200 bg-white p-4 shadow-xs space-y-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="text-sm font-bold text-slate-900">{q.patientName}</span>
                          <span className="ml-2 text-slate-600">
                            {q.requestCategory} • {q.ehrSource}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <AutonomyBadge level={q.autonomy} compact />
                          <PriorityBadge priority={q.priority} />
                        </div>
                      </div>
                      {q.escalationContext && (
                        <div className="rounded-lg bg-amber-50 p-3 space-y-1 text-amber-950 border border-amber-200">
                          <div><strong>Reason:</strong> {q.escalationContext.reason}</div>
                          <div><strong>Context:</strong> {q.escalationContext.context}</div>
                          <div><strong>Recommended next action:</strong> {q.escalationContext.recommendedNextAction}</div>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => handleOpenConversation(q.id)}
                        className="w-full rounded-lg bg-[#0052CC] py-2 text-xs font-semibold text-white hover:bg-[#0041A3] cursor-pointer"
                      >
                        Take Ownership &amp; Respond
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* SUPERVISOR SAMPLING AUDIT (Item A8) */}
          {activeNav === 'sampling' && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Supervisor Sampling-Audit Queue (Autonomous Actions QA)
                  </h2>
                  <p className="text-xs text-slate-600">
                    10% random sample of <strong>Auto</strong>-executed workflows reviewed by supervisors to validate write-back accuracy and backend verification quality.
                  </p>
                </div>
                <span className="rounded-full bg-emerald-100 border border-emerald-300 px-3 py-1 text-xs font-bold text-emerald-900">
                  Supervised Autonomy Audit Active
                </span>
              </div>

              <div className="space-y-3">
                {state.samplingAudits.map((aud) => (
                  <div
                    key={aud.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-slate-700">{aud.id}</span>
                        <span className="text-sm font-bold text-slate-900">{aud.patientName}</span>
                        <AutonomyBadge level="Auto" compact />
                        <span className="rounded bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {aud.ehrSource}
                        </span>
                      </div>
                      <div className="text-slate-800 font-medium">{aud.actionSummary}</div>
                      <div className="text-[11px] text-teal-800 font-semibold">
                        Verification Check: {aud.verificationCheck} • {aud.timestamp}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          aud.auditStatus === 'Audit Approved'
                            ? 'bg-teal-100 text-teal-900'
                            : aud.auditStatus === 'Flagged for Calibration'
                            ? 'bg-red-100 text-red-900'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {aud.auditStatus}
                      </span>
                      <button
                        type="button"
                        onClick={() => reviewSamplingAudit(aud.id, 'Audit Approved')}
                        className="rounded-lg bg-[#00A8B5] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#008F9B] cursor-pointer"
                      >
                        Approve Sample
                      </button>
                      <button
                        type="button"
                        onClick={() => reviewSamplingAudit(aud.id, 'Flagged for Calibration')}
                        className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-50 cursor-pointer"
                      >
                        Flag
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

interface StaffThreadMessageView {
  id: string;
  sender: 'patient' | 'ai' | 'system' | 'staff';
  senderName: string;
  timestamp: string;
  text: string;
  channel: string;
}

interface AgentCallSimulationPanelProps {
  selectedQueue: QueueItem;
  activeWorkflow?: WorkflowInstance;
  isSarahSelected: boolean;
  callerPhone: string;
  canIntervene: boolean;
  threadMessages: StaffThreadMessageView[];
  replyText: string;
  onReplyTextChange: (v: string) => void;
  escalateTeamName: string;
  onEscalateTeamNameChange: (v: string) => void;
  onSendResponse: (noteText: string) => void;
  onAddTranscriptTurn: (speaker: 'agent' | 'patient', text: string, mode: 'voice' | 'chat') => void;
  onPickUpInteraction: () => void;
  onEscalateTeam: (team: string, reason: string) => void;
  onClose: () => void;
  onUpdateVerificationAndCase: (
    queueId: string,
    updates: {
      dob?: string;
      phone?: string;
      preferredLocation?: string;
      verificationMethod?: string;
      markVerified?: boolean;
      category?: WorkflowCategory;
      priority?: Priority;
      reason?: string;
      recommendedNextAction?: string;
    }
  ) => void;
  onRunApiCall: (
    queueId: string,
    endpointKey: 'CHART' | 'PHARMACY' | 'BILLING' | 'ELIGIBILITY_PA' | 'SLOTS',
    department?: string
  ) => void;
  onBookSlotOnBehalf: (
    queueId: string,
    slot: { slotId: string; dateTime: string; provider: string; specialty: string; location: string }
  ) => void;
  onTriggerPatientAction: (
    queueId: string,
    action: 'BOOK_APPOINTMENT' | 'SHARE_DOC_LINK' | 'ASSIST_OTHER_ITEMS'
  ) => void;
}

const CALL_SLOTS_CATALOG = [
  { slotId: 'CALL-CARD-1', dateTime: 'Thursday, January 7, 2027 at 10:30 AM', provider: 'Dr. Emily Carter', specialty: 'Cardiology', location: 'Downtown Medical Center', timing: 'Morning' },
  { slotId: 'CALL-CARD-2', dateTime: 'Friday, January 8, 2027 at 2:15 PM', provider: 'Dr. Emily Carter', specialty: 'Cardiology', location: 'Downtown Medical Center', timing: 'Afternoon' },
  { slotId: 'CALL-CARD-3', dateTime: 'Tuesday, January 12, 2027 at 5:15 PM', provider: 'Dr. Alan Brooks', specialty: 'Cardiology', location: 'Westside Specialty Clinic', timing: 'Evening' },
  { slotId: 'CALL-PCP-1', dateTime: 'Friday, January 8, 2027 at 11:00 AM', provider: 'Dr. Priya Patel', specialty: 'Primary Care', location: 'Downtown Medical Center', timing: 'Morning' },
  { slotId: 'CALL-PCP-2', dateTime: 'Monday, January 11, 2027 at 3:30 PM', provider: 'Dr. David Morales', specialty: 'Primary Care', location: 'Northgate Clinic', timing: 'Afternoon' },
  { slotId: 'CALL-DERM-1', dateTime: 'Tuesday, January 12, 2027 at 10:15 AM', provider: 'Dr. Marcus Chen', specialty: 'Dermatology', location: 'Westside Specialty Clinic', timing: 'Morning' }
];

const AgentCallSimulationPanel: React.FC<AgentCallSimulationPanelProps> = ({
  selectedQueue,
  activeWorkflow,
  isSarahSelected,
  callerPhone,
  canIntervene,
  threadMessages,
  replyText,
  onReplyTextChange,
  escalateTeamName,
  onEscalateTeamNameChange,
  onSendResponse,
  onAddTranscriptTurn,
  onPickUpInteraction,
  onEscalateTeam,
  onClose,
  onUpdateVerificationAndCase,
  onRunApiCall,
  onBookSlotOnBehalf,
  onTriggerPatientAction
}) => {
  const { state } = usePlatform();
  const isChatMode = selectedQueue.channel === 'Web Chat' || selectedQueue.channel === 'Patient Portal';
  const [stage, setStage] = useState<'incoming' | 'connected'>('incoming');
  const [callTab, setCallTab] = useState<'records' | 'verify_case' | 'api' | 'book' | 'actions'>('records');
  const [actionSentFeedback, setActionSentFeedback] = useState<string | null>(null);
  const [liveTurnInput, setLiveTurnInput] = useState('');
  const [escalateReasonInput, setEscalateReasonInput] = useState('Specialist team follow-up required.');
  const [callSeconds, setCallSeconds] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isOnHold, setIsOnHold] = useState(false);

  const [dobInput, setDobInput] = useState(isSarahSelected ? state.patient.dob : '08/19/1976');
  const [phoneInput, setPhoneInput] = useState(callerPhone);
  const [locationInput, setLocationInput] = useState(
    isSarahSelected ? state.patient.preferredLocation : selectedQueue.clinicSite
  );
  const [verifyMethod, setVerifyMethod] = useState(
    isSarahSelected
      ? state.authSession.verificationMethod
      : isChatMode
      ? 'Portal SSO + DOB Match'
      : 'Voice KBA (DOB + ZIP + Last 4)'
  );
  const [markVerified, setMarkVerified] = useState(
    isSarahSelected ? state.authSession.authenticated : true
  );
  const [caseCategory, setCaseCategory] = useState<WorkflowCategory>(selectedQueue.requestCategory);
  const [casePriority, setCasePriority] = useState<Priority>(selectedQueue.priority);
  const [caseReason, setCaseReason] = useState(
    selectedQueue.escalationContext?.reason ?? activeWorkflow?.reasonForEscalation ?? selectedQueue.summary
  );
  const [caseNextAction, setCaseNextAction] = useState(
    selectedQueue.escalationContext?.recommendedNextAction ?? activeWorkflow?.recommendedNextAction ?? ''
  );
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const [bookDept, setBookDept] = useState<string>('Cardiology');
  const [bookDoctor, setBookDoctor] = useState<string>('All');
  const [bookDate, setBookDate] = useState<string>('');
  const [bookTiming, setBookTiming] = useState<string>('All');
  const [bookedConfirmNote, setBookedConfirmNote] = useState<string | null>(null);
  const [activeLookupView, setActiveLookupView] = useState<
    'CHART' | 'PHARMACY' | 'BILLING' | 'ELIGIBILITY_PA' | 'SLOTS'
  >('CHART');

  useEffect(() => {
    const t = setInterval(() => {
      if (stage === 'connected' && !isOnHold) setCallSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(t);
  }, [stage, isOnHold]);

  const mins = String(Math.floor(callSeconds / 60)).padStart(2, '0');
  const secs = String(callSeconds % 60).padStart(2, '0');

  const deptDoctorsMap: Record<string, string[]> = {
    Cardiology: ['Dr. Emily Carter', 'Dr. Alan Brooks'],
    'Primary Care': ['Dr. Priya Patel', 'Dr. David Morales'],
    Dermatology: ['Dr. Marcus Chen']
  };
  const availableDoctorsForDept = deptDoctorsMap[bookDept] ?? ['Dr. Emily Carter'];

  const buildSlotsForCallBooking = () => {
    if (!bookDate) {
      return CALL_SLOTS_CATALOG.filter(
        (s) =>
          s.specialty === bookDept &&
          (bookDoctor === 'All' || s.provider === bookDoctor) &&
          (bookTiming === 'All' || s.timing === bookTiming)
      );
    }

    const [y, m, d] = bookDate.split('-').map((n) => parseInt(n, 10));
    const dt = new Date(y, m - 1, d);
    const dow = dt.getDay();
    if (dow === 0 || dow === 6) {
      return [];
    }
    const formattedDate = dt.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
    const chosenProvider = bookDoctor === 'All' ? availableDoctorsForDept[0] : bookDoctor;
    const clinicLoc =
      chosenProvider === 'Dr. Alan Brooks' || chosenProvider === 'Dr. Marcus Chen'
        ? 'Westside Specialty Clinic'
        : chosenProvider === 'Dr. David Morales'
        ? 'Northgate Clinic'
        : 'Downtown Medical Center';

    const dateBasedSlots = [
      {
        slotId: `CALL-${bookDate}-0930`,
        dateTime: `${formattedDate} at 9:30 AM`,
        provider: chosenProvider,
        specialty: bookDept,
        location: clinicLoc,
        timing: 'Morning'
      },
      {
        slotId: `CALL-${bookDate}-1415`,
        dateTime: `${formattedDate} at 2:15 PM`,
        provider: chosenProvider,
        specialty: bookDept,
        location: clinicLoc,
        timing: 'Afternoon'
      },
      {
        slotId: `CALL-${bookDate}-1715`,
        dateTime: `${formattedDate} at 5:15 PM`,
        provider: chosenProvider,
        specialty: bookDept,
        location: clinicLoc,
        timing: 'Evening'
      }
    ];
    return dateBasedSlots.filter((s) => bookTiming === 'All' || s.timing === bookTiming);
  };

  const matchingSlots = buildSlotsForCallBooking();

  const teamByCategory: Record<string, string> = {
    Billing: 'Billing Specialist Team',
    Pharmacy: 'Pharmacy Coordination Team',
    'Prior Authorization': 'Prior Authorization Team',
    Eligibility: 'Eligibility & Benefits Team',
    Referrals: 'Referral Coordination Team',
    'Clinical Escalation': 'Cardiology Triage Team',
    'Identity Verification': 'Registration & Identity Team',
    Scheduling: 'Cardiology Scheduling Team',
    'General Access': 'Patient Access Resolution Team'
  };
  const ujjwalDisplayAgent = selectedQueue.assignedAgent.includes('Ujjwal')
    ? selectedQueue.assignedAgent
    : `${teamByCategory[selectedQueue.requestCategory] ?? 'Patient Access Resolution Team'} — Ujjwal`;

  const voiceTranscriptEntries =
    selectedQueue.voiceWarmTransfer?.voiceTranscript && selectedQueue.voiceWarmTransfer.voiceTranscript.length > 0
      ? selectedQueue.voiceWarmTransfer.voiceTranscript
      : threadMessages.slice(-6).map((m) => ({
          sender: m.sender === 'patient' ? ('patient' as const) : ('ai' as const),
          senderName:
            m.sender === 'patient'
              ? `${selectedQueue.patientName} (Voice)`
              : m.sender === 'staff'
              ? m.senderName
              : 'Voicebot / Access AI',
          timestamp: m.timestamp,
          text: m.text
        }));

  const samplePatientSimulatedUtterance = () => {
    if (selectedQueue.requestCategory === 'Billing') {
      return 'Yes, can you text me a copy of that itemized statement or confirm the duplicate fee adjustment?';
    }
    if (selectedQueue.requestCategory === 'Prior Authorization') {
      return 'I have the ordering doctor referral PDF right here — can you send me the secure link so I can upload it now?';
    }
    return 'A morning appointment this week works best for me — could you book that and text me confirmation?';
  };

  // STAGE 1: INCOMING CALL / CHAT RINGING PICKUP SCREEN
  if (stage === 'incoming') {
    const latestPreview =
      voiceTranscriptEntries[voiceTranscriptEntries.length - 1]?.text ??
      selectedQueue.escalationContext?.reason ??
      selectedQueue.summary;

    return (
      <div
        className={`rounded-2xl border-2 bg-white shadow-md overflow-hidden ${
          isChatMode ? 'border-[#0052CC]/70' : 'border-emerald-500/80'
        }`}
      >
        <div
          className={`px-5 py-4 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
            isChatMode
              ? 'bg-gradient-to-r from-[#0B1E40] via-[#122C63] to-[#0052CC]'
              : 'bg-gradient-to-r from-[#0B1E40] via-[#0F3554] to-[#065F46]'
          }`}
        >
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 ${
                isChatMode
                  ? 'bg-blue-400/20 border-cyan-300 animate-pulse'
                  : 'bg-emerald-400/25 border-emerald-300 animate-bounce'
              }`}
            >
              {isChatMode ? (
                <MessageSquare className="h-6 w-6 text-cyan-200" />
              ) : (
                <PhoneCall className="h-6 w-6 text-emerald-300" />
              )}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                    isChatMode ? 'bg-cyan-400 text-slate-950' : 'bg-emerald-400 text-slate-950 animate-pulse'
                  }`}
                >
                  {isChatMode ? 'Incoming Web Chat Escalation' : 'Incoming Voice Call — Ringing'}
                </span>
                <span className="rounded-full bg-white/15 border border-white/25 px-2.5 py-0.5 text-[10px] font-bold text-white">
                  Channel: {isChatMode ? 'Web Chat Escalation' : 'Voice Call'}
                </span>
                <span className="rounded-full bg-amber-400/20 border border-amber-300/40 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                  Wait: {selectedQueue.waitTime}
                </span>
                <span className="rounded-full bg-white/15 border border-white/25 px-2.5 py-0.5 text-[10px] font-bold text-cyan-200">
                  Accepting: {ujjwalDisplayAgent}
                </span>
              </div>
              <div className="text-base font-bold">
                {selectedQueue.patientName}{' '}
                <span className="text-xs font-normal text-cyan-100">
                  • {selectedQueue.patientId} • {isChatMode ? selectedQueue.clinicSite : `Calling from ${phoneInput}`}
                </span>
              </div>
              <div className="text-xs text-slate-200">
                {selectedQueue.requestCategory} • {selectedQueue.ehrSource} •{' '}
                {isChatMode ? 'Web Chatbot Warm Handoff Ready' : 'Voicebot Warm Handoff Ready'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onPickUpInteraction();
                setCallSeconds(0);
                setStage('connected');
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-white shadow-md transition cursor-pointer ${
                isChatMode
                  ? 'bg-[#00A8B5] hover:bg-[#008F9B]'
                  : 'bg-emerald-500 hover:bg-emerald-600'
              }`}
            >
              {isChatMode ? <MessageSquare className="h-4 w-4" /> : <PhoneCall className="h-4 w-4" />}
              {isChatMode
                ? `Accept & Pick Up Chat Escalation (${ujjwalDisplayAgent})`
                : `Answer & Pick Up Voice Call (${ujjwalDisplayAgent})`}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 px-3.5 py-2.5 text-xs font-semibold text-white cursor-pointer"
            >
              Minimize
            </button>
          </div>
        </div>

        <div className="bg-slate-50 px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs border-t border-slate-200">
          <div className="text-slate-700 min-w-0 flex-1">
            <strong className="text-[#0B1E40]">Pre-Pickup Context:</strong> {latestPreview}
          </div>
          <div className="text-[11px] font-semibold text-teal-800 shrink-0">
            ✔ Full Patient Chart &amp; Session History Loaded
          </div>
        </div>
      </div>
    );
  }

  // STAGE 2: CONNECTED LIVE VOICE CALL OR LIVE WEB CHAT INTERFACE
  return (
    <div
      className={`rounded-2xl border-2 bg-white shadow-md overflow-hidden ${
        isChatMode ? 'border-[#0052CC]/60' : 'border-emerald-500/60'
      }`}
    >
      {/* Live Header: Clearly Distinguishes Voice Call vs Web Chat */}
      <div
        className={`text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 ${
          isChatMode
            ? 'bg-gradient-to-r from-[#0B1E40] via-[#122C63] to-[#0052CC]'
            : 'bg-gradient-to-r from-[#0B1E40] via-[#102954] to-[#0B4A53]'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-full border ${
              isChatMode
                ? 'bg-cyan-400/20 border-cyan-300'
                : 'bg-emerald-500/20 border-emerald-400'
            }`}
          >
            {isChatMode ? (
              <MessageSquare className="h-4.5 w-4.5 text-cyan-200" />
            ) : (
              <PhoneCall className="h-4.5 w-4.5 text-emerald-300 animate-pulse" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span
                className={`rounded px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                  isChatMode ? 'bg-cyan-400 text-slate-950' : 'bg-emerald-400 text-slate-950'
                }`}
              >
                {isChatMode ? selectedQueue.channel : 'Voice Call'}
              </span>
              <span>
                {isChatMode
                  ? `Live Web Chat Connected — ${selectedQueue.patientName}`
                  : `Live Voice Call Connected — ${selectedQueue.patientName}`}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-mono text-white ${
                  isChatMode ? 'bg-[#00A8B5]' : 'bg-emerald-600'
                }`}
              >
                {isOnHold && !isChatMode ? 'ON HOLD' : `${mins}:${secs}`}
              </span>
            </div>
            <div className="text-[11px] text-cyan-100 mt-0.5 flex flex-wrap items-center gap-1.5">
              <span className="rounded bg-white/15 px-1.5 py-0.5 font-bold text-white">
                {ujjwalDisplayAgent}
              </span>
              <span>•</span>
              <span>
                {isChatMode
                  ? `Channel: ${selectedQueue.channel} • Verified Portal Session • ${selectedQueue.ehrSource}`
                  : `Channel: Voice Call • Caller ANI: ${phoneInput} • Route: ${
                      selectedQueue.channel === 'SMS' ? 'SMS → Voice Escalation' : 'Inbound Voice Queue'
                    } • ${selectedQueue.ehrSource}`}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isChatMode && (
            <>
              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold border cursor-pointer ${
                  isMuted ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                }`}
              >
                {isMuted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                {isMuted ? 'Muted' : 'Mute'}
              </button>
              <button
                type="button"
                onClick={() => setIsOnHold((h) => !h)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold border cursor-pointer ${
                  isOnHold ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                }`}
              >
                <PauseCircle className="h-3.5 w-3.5" />
                {isOnHold ? 'Resume' : 'Hold'}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setStage('incoming')}
            className="inline-flex items-center gap-1 rounded-lg border border-white/25 bg-white/10 hover:bg-white/20 px-2.5 py-1.5 text-[11px] font-semibold text-white cursor-pointer"
          >
            {isChatMode ? 'Replay Incoming Chat' : 'Replay Incoming Ring'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-lg bg-red-600 hover:bg-red-700 px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer"
          >
            {isChatMode ? <MessageSquare className="h-3.5 w-3.5" /> : <PhoneOff className="h-3.5 w-3.5" />}
            {isChatMode ? 'Close Chat Console' : 'End Call Console'}
          </button>
        </div>
      </div>

      {/* Real-Time Live Escalation Message Exchange (Identical Structured UI for Voice Agent Transfer & Web Chat Escalation) */}
      <div className="border-b border-slate-200 bg-slate-50/80 px-4 py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0B1E40]">
            <span
              className={`h-2 w-2 rounded-full animate-ping ${
                isChatMode ? 'bg-[#0052CC]' : 'bg-emerald-500'
              }`}
            />
            {isChatMode
              ? 'Live Web Chat Escalation Exchange (AI Bot → Agent)'
              : 'Real-Time Voice Call Transcript (Voicebot → Agent)'}
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                isChatMode ? 'bg-blue-100 text-[#0052CC]' : 'bg-emerald-100 text-emerald-900'
              }`}
            >
              {isChatMode ? `${selectedQueue.channel} Escalation` : 'Voice Call Escalation'}
            </span>
            <button
              type="button"
              onClick={() =>
                onAddTranscriptTurn(
                  'patient',
                  samplePatientSimulatedUtterance(),
                  isChatMode ? 'chat' : 'voice'
                )
              }
              className="rounded-lg border border-slate-300 bg-white hover:bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-800 cursor-pointer"
            >
              {isChatMode ? '+ Simulate Patient Chat' : '+ Simulate Patient Speaking'}
            </button>
          </div>
        </div>

        {/* Unified Structured Turn-by-Turn Message Screen (Matches Voicebot Screen for Both Voice & Web Chat Escalation) */}
        <div
          className={`max-h-52 overflow-y-auto rounded-xl border bg-white p-3 space-y-2 ${
            isChatMode ? 'border-blue-200' : 'border-emerald-200'
          }`}
        >
          {(isChatMode
            ? threadMessages.map((m) => ({
                sender: m.sender,
                senderName: m.senderName,
                timestamp: m.timestamp,
                text: m.text
              }))
            : voiceTranscriptEntries
          ).map((turn, idx) => {
            if (turn.sender === 'system') {
              return (
                <div
                  key={idx}
                  className="my-1.5 rounded-lg bg-amber-50 border border-amber-300 px-3 py-1.5 text-[10px] font-bold text-amber-950 text-center"
                >
                  ⚡ {turn.text} • Agent Takes Over Conversation
                </div>
              );
            }
            const isPatientTurn = turn.sender === 'patient';
            const isAgentTurn = turn.sender === 'staff';
            const roleLabel = isAgentTurn ? 'Agent:' : isPatientTurn ? 'Patient:' : isChatMode ? 'AI Bot:' : 'Voicebot:';

            return (
              <div
                key={idx}
                className={`rounded-lg px-2.5 py-2 text-xs border ${
                  isAgentTurn
                    ? 'bg-blue-50/70 border-[#0052CC]/30 text-slate-900'
                    : isPatientTurn
                    ? 'bg-emerald-50/50 border-emerald-200 text-slate-900'
                    : 'bg-indigo-50/40 border-indigo-200 text-slate-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-slate-600 mb-0.5">
                  <span className="flex items-center gap-1.5">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold uppercase ${
                        isAgentTurn
                          ? 'bg-[#0052CC] text-white'
                          : isPatientTurn
                          ? 'bg-emerald-700 text-white'
                          : 'bg-[#5B47FB] text-white'
                      }`}
                    >
                      {roleLabel}
                    </span>
                    <span className="text-[#0B1E40]">{turn.senderName}</span>
                  </span>
                  <span>
                    {isChatMode ? 'Web Chat Stream' : 'Voice Stream'} • {turn.timestamp}
                  </span>
                </div>
                <p className="text-[11px] leading-snug">
                  <strong
                    className={
                      isAgentTurn
                        ? 'text-[#0052CC]'
                        : isPatientTurn
                        ? 'text-emerald-800'
                        : 'text-[#5B47FB]'
                    }
                  >
                    {roleLabel}
                  </strong>{' '}
                  {turn.text}
                </p>
              </div>
            );
          })}
        </div>

        {/* Live Interactive Input Right in Transcript / Chat Exchange Panel */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!liveTurnInput.trim()) return;
            onAddTranscriptTurn('agent', liveTurnInput, isChatMode ? 'chat' : 'voice');
            setLiveTurnInput('');
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={liveTurnInput}
            onChange={(e) => setLiveTurnInput(e.target.value)}
            placeholder={
              isChatMode
                ? `Reply as ${ujjwalDisplayAgent} to ${selectedQueue.patientName} in live Web Chat escalation...`
                : `Speak / log response as ${ujjwalDisplayAgent} in call transcript...`
            }
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-[#0052CC] focus:outline-none"
          />
          <button
            type="submit"
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer ${
              isChatMode ? 'bg-[#0052CC] hover:bg-[#0041A3]' : 'bg-emerald-700 hover:bg-emerald-800'
            }`}
          >
            {isChatMode ? <Send className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
            {isChatMode ? 'Send Chat (Add to Exchange)' : 'Speak (Add to Transcript)'}
          </button>
        </form>

        {/* Direct Department Escalation Bar (Available Identically in Both Web Chat & Voice Call) */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11px]">
          <span className="font-bold text-amber-950 flex items-center gap-1.5">
            <PhoneForwarded className="h-3.5 w-3.5 text-amber-700" />
            {isChatMode
              ? 'Escalate Web Chat to Another Department:'
              : 'Escalate Voice Call to Another Department:'}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <select
              value={escalateTeamName}
              onChange={(e) => onEscalateTeamNameChange(e.target.value)}
              aria-label="Escalate conversation to department"
              className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800"
            >
              <option>Billing Specialist Team</option>
              <option>Cardiology Triage RN</option>
              <option>Prior Authorization Desk</option>
              <option>Cardiology Scheduling Team</option>
              <option>Pharmacy Coordination Team</option>
              <option>Registration &amp; Identity Team</option>
            </select>
            <button
              type="button"
              onClick={() => {
                const reasonMsg = isChatMode
                  ? `Web Chat escalated from ${ujjwalDisplayAgent} to ${escalateTeamName} — Ujjwal`
                  : `Voice Call escalated from ${ujjwalDisplayAgent} to ${escalateTeamName} — Ujjwal`;
                onEscalateTeam(escalateTeamName, reasonMsg);
                setActionSentFeedback(
                  `${isChatMode ? 'Chat' : 'Call'} escalated to ${escalateTeamName} — Ujjwal ✔`
                );
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-600 hover:bg-amber-700 px-3 py-1 text-[11px] font-bold text-white cursor-pointer"
            >
              <PhoneForwarded className="h-3 w-3" />
              {isChatMode ? 'Escalate Chat to Department' : 'Escalate Call to Department'}
            </button>
          </div>
        </div>
      </div>

      {/* Workbench Sub-Tabs */}
      <div className="border-b border-slate-200 bg-slate-50 px-4 py-2 flex flex-wrap gap-1.5">
        {(
          [
            { id: 'records', label: '1. Medical Records & EHR', icon: FileText },
            { id: 'verify_case', label: '2. Update Verification & Case', icon: ShieldCheck },
            { id: 'api', label: '3. Live Record Lookup', icon: ClipboardCheck },
            { id: 'book', label: '4. Book Slot for Patient', icon: Calendar },
            { id: 'actions', label: '5. Trigger Action', icon: Sparkles }
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = callTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setCallTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                active ? 'bg-[#0052CC] text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Call Workbench Content */}
      <div className="p-4 text-xs">
        {/* TAB 1: MEDICAL RECORDS & EHR SUMMARY */}
        {callTab === 'records' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
              <div className="font-bold text-[#0B1E40] uppercase text-[10px] tracking-wider">
                Clinical Chart &amp; Allergies (EHR-A)
              </div>
              <div className="space-y-1 text-[11px] text-slate-800">
                <div><strong>Allergies:</strong> Penicillin (Mild rash)</div>
                <div><strong>Conditions:</strong> Essential Hypertension (I10), Hyperlipidemia (E78.5), Palpitations (R00.2)</div>
                <div><strong>PCP / Specialist:</strong> {isSarahSelected ? state.patient.existingProvider : 'Dr. Marcus Chen'}</div>
                <div><strong>Insurance:</strong> {state.eligibility.payer} ({state.eligibility.status})</div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
              <div className="font-bold text-[#0B1E40] uppercase text-[10px] tracking-wider">
                Active Medications, Labs &amp; Prior Auth
              </div>
              <div className="space-y-1 text-[11px] text-slate-800">
                <div><strong>Medication:</strong> {state.refill.medication} — {state.refill.status} ({state.refill.pharmacy})</div>
                <div><strong>Recent Lab (EHR-B):</strong> Lipid Panel (Dec 14) — Total Chol 178, LDL 96</div>
                <div><strong>Imaging Order:</strong> {state.priorAuth.procedure} ({state.priorAuth.id}) — {state.priorAuth.status}</div>
                <div><strong>Referral ({state.referral.id}):</strong> {state.referral.status} ({state.referral.receivingDepartment})</div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
              <div className="font-bold text-[#0B1E40] uppercase text-[10px] tracking-wider">
                Appointments &amp; Billing on File
              </div>
              <div className="space-y-1 text-[11px] text-slate-800">
                {state.appointments.length === 0 ? (
                  <div className="text-slate-500">No upcoming appointments booked.</div>
                ) : (
                  state.appointments.slice(0, 2).map((a) => (
                    <div key={a.id} className="rounded bg-white border border-slate-200 px-2 py-1">
                      <span className="font-semibold">{a.provider}</span> ({a.status}) — {a.dateTime}
                    </div>
                  ))
                )}
                <div className="pt-1">
                  <strong>Latest Statement:</strong> ${state.billing.patientResponsibility} balance ({state.billing.status})
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: UPDATE VERIFICATION & CASE DETAILS */}
        {callTab === 'verify_case' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onUpdateVerificationAndCase(selectedQueue.id, {
                dob: dobInput,
                phone: phoneInput,
                preferredLocation: locationInput,
                verificationMethod: verifyMethod,
                markVerified,
                category: caseCategory,
                priority: casePriority,
                reason: caseReason,
                recommendedNextAction: caseNextAction
              });
              setSaveFeedback('Verification & case details saved across Patient Profile, Agent View & Audit Log.');
            }}
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
              <div className="font-bold text-[#0B1E40] text-xs">Patient Identity &amp; Verification Details</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">DOB</label>
                  <input
                    type="text"
                    value={dobInput}
                    onChange={(e) => setDobInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">Verified Phone</label>
                  <input
                    type="text"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">Verification Method</label>
                  <select
                    value={verifyMethod}
                    onChange={(e) => setVerifyMethod(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option>Voice KBA (DOB + ZIP + Last 4)</option>
                    <option>SMS + EHR-A Match (PT10245)</option>
                    <option>Government Photo ID Verified</option>
                    <option>Step-Up 2FA Completed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">Preferred Clinic</label>
                  <select
                    value={locationInput}
                    onChange={(e) => setLocationInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option>Downtown Medical Center</option>
                    <option>Westside Specialty Clinic</option>
                    <option>Northgate Clinic</option>
                  </select>
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-teal-900 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={markVerified}
                  onChange={(e) => setMarkVerified(e.target.checked)}
                />
                Identity Verified &amp; Session Unlocked for EHR Read/Write
              </label>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
              <div className="font-bold text-[#0B1E40] text-xs">Update Case &amp; Routing Details</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">Workflow Category</label>
                  <select
                    value={caseCategory}
                    onChange={(e) => setCaseCategory(e.target.value as WorkflowCategory)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {(['Scheduling', 'Pharmacy', 'Billing', 'Prior Authorization', 'Referrals', 'Identity Verification', 'Clinical Escalation', 'General Access'] as const).map(
                      (c) => (
                        <option key={c} value={c}>{c}</option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">Priority</label>
                  <select
                    value={casePriority}
                    onChange={(e) => setCasePriority(e.target.value as Priority)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">Case Reason / Call Summary</label>
                <input
                  type="text"
                  value={caseReason}
                  onChange={(e) => setCaseReason(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">Recommended Next Action</label>
                <input
                  type="text"
                  value={caseNextAction}
                  onChange={(e) => setCaseNextAction(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-2">
              {saveFeedback ? (
                <span className="text-teal-800 font-semibold">{saveFeedback}</span>
              ) : (
                <span className="text-slate-500">Updates sync live to EHR Audit Log &amp; Permission Gateway.</span>
              )}
              <button
                type="submit"
                className="rounded-lg bg-[#0052CC] hover:bg-[#0041A3] px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Save Verification &amp; Case Update
              </button>
            </div>
          </form>
        )}

        {/* TAB 3: LIVE RECORD LOOKUP (Plain Administrative UI — Backend Calls Mapped Cleanly) */}
        {callTab === 'api' && (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] text-slate-600">
                Select any system below to pull live verified patient records automatically in the background:
              </div>
              <span className="rounded-full bg-teal-50 border border-teal-200 px-2.5 py-0.5 text-[10px] font-bold text-teal-800">
                Live EHR &amp; Payer Sync Active
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  { key: 'CHART', label: 'Clinical Chart & Labs' },
                  { key: 'PHARMACY', label: 'Pharmacy Refill Status' },
                  { key: 'BILLING', label: 'Billing & Statement' },
                  { key: 'ELIGIBILITY_PA', label: 'Insurance & Prior Auth' },
                  { key: 'SLOTS', label: 'Clinic Availability' }
                ] as const
              ).map((lookupBtn) => {
                const isActiveLookup = activeLookupView === lookupBtn.key;
                return (
                  <button
                    key={lookupBtn.key}
                    type="button"
                    onClick={() => {
                      setActiveLookupView(lookupBtn.key);
                      onRunApiCall(selectedQueue.id, lookupBtn.key, bookDept);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
                      isActiveLookup
                        ? 'bg-[#0052CC] text-white border-[#0052CC] shadow-xs'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {lookupBtn.label}
                  </button>
                );
              })}
            </div>

            {/* Clean Mapped Administrative View (Zero Raw Technical JSON) */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              {activeLookupView === 'CHART' && (
                <>
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="font-bold text-[#0B1E40] text-sm">Clinical Chart &amp; Recent Labs — {selectedQueue.patientName}</span>
                    <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-[10px] font-bold text-teal-900">
                      Synced from {selectedQueue.ehrSource}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg bg-white border border-slate-200 p-3 space-y-1.5">
                      <div className="text-[10px] font-bold uppercase text-slate-500">Allergies &amp; Active Conditions</div>
                      <div><strong>Allergies:</strong> Penicillin (Mild rash)</div>
                      <div><strong>Active Conditions:</strong> Essential Hypertension (I10), Hyperlipidemia (E78.5), Palpitations (R00.2)</div>
                    </div>
                    <div className="rounded-lg bg-white border border-slate-200 p-3 space-y-1.5">
                      <div className="text-[10px] font-bold uppercase text-slate-500">Recent Labs &amp; Encounter</div>
                      <div><strong>Lipid Panel (Dec 14, 2026):</strong> Total Cholesterol 178 mg/dL, LDL 96 mg/dL (Normal)</div>
                      <div><strong>Last Visit:</strong> Dec 12, 2026 • Cardiology Eval (Dr. Emily Carter)</div>
                    </div>
                  </div>
                </>
              )}

              {activeLookupView === 'PHARMACY' && (
                <>
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="font-bold text-[#0B1E40] text-sm">Prescription Refill Status</span>
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                      {state.refill.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="rounded-lg bg-white border border-slate-200 p-3">
                      <div className="text-[10px] font-bold uppercase text-slate-500">Medication</div>
                      <div className="font-bold text-[#0B1E40] mt-0.5">{state.refill.medication} ({state.refill.id})</div>
                    </div>
                    <div className="rounded-lg bg-white border border-slate-200 p-3">
                      <div className="text-[10px] font-bold uppercase text-slate-500">Dispensing Pharmacy</div>
                      <div className="font-semibold text-slate-900 mt-0.5">{state.refill.pharmacy}</div>
                    </div>
                    <div className="rounded-lg bg-white border border-slate-200 p-3">
                      <div className="text-[10px] font-bold uppercase text-slate-500">Last Updated</div>
                      <div className="font-semibold text-slate-900 mt-0.5">{state.refill.lastUpdated}</div>
                    </div>
                  </div>
                </>
              )}

              {activeLookupView === 'BILLING' && (
                <>
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="font-bold text-[#0B1E40] text-sm">Patient Billing &amp; Statement Breakdown</span>
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                      Status: {state.billing.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="rounded-lg bg-white border border-slate-200 p-3">
                      <div className="text-[10px] font-bold uppercase text-slate-500">Visit Date</div>
                      <div className="font-semibold text-slate-900 mt-0.5">{state.billing.visitDate}</div>
                    </div>
                    <div className="rounded-lg bg-white border border-slate-200 p-3">
                      <div className="text-[10px] font-bold uppercase text-slate-500">Total Billed</div>
                      <div className="font-bold text-slate-900 mt-0.5">${state.billing.totalCharge}</div>
                    </div>
                    <div className="rounded-lg bg-white border border-slate-200 p-3">
                      <div className="text-[10px] font-bold uppercase text-slate-500">Insurance Adjustment</div>
                      <div className="font-bold text-teal-700 mt-0.5">-${state.billing.insuranceAdjustment}</div>
                    </div>
                    <div className="rounded-lg bg-white border border-blue-200 p-3">
                      <div className="text-[10px] font-bold uppercase text-[#0052CC]">Patient Balance</div>
                      <div className="font-bold text-[#0B1E40] mt-0.5">${state.billing.patientResponsibility}</div>
                    </div>
                  </div>
                </>
              )}

              {activeLookupView === 'ELIGIBILITY_PA' && (
                <>
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="font-bold text-[#0B1E40] text-sm">Insurance Eligibility &amp; Prior Authorization</span>
                    <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-[10px] font-bold text-teal-900">
                      Coverage: {state.eligibility.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg bg-white border border-slate-200 p-3 space-y-1">
                      <div className="text-[10px] font-bold uppercase text-slate-500">Active Plan Details</div>
                      <div><strong>Health Plan:</strong> {state.eligibility.payer}</div>
                      <div><strong>Member ID:</strong> {state.eligibility.memberId}</div>
                      <div><strong>Coverage Period:</strong> {state.eligibility.coveragePeriod}</div>
                    </div>
                    <div className="rounded-lg bg-white border border-slate-200 p-3 space-y-1">
                      <div className="text-[10px] font-bold uppercase text-slate-500">Prior Authorization ({state.priorAuth.id})</div>
                      <div><strong>Procedure:</strong> {state.priorAuth.procedure}</div>
                      <div><strong>Current Status:</strong> {state.priorAuth.status}</div>
                      <div><strong>Action Needed:</strong> {state.priorAuth.missingItem}</div>
                    </div>
                  </div>
                </>
              )}

              {activeLookupView === 'SLOTS' && (
                <>
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="font-bold text-[#0B1E40] text-sm">Live Clinic Availability ({bookDept})</span>
                    <button
                      type="button"
                      onClick={() => setCallTab('book')}
                      className="text-xs font-bold text-[#0052CC] hover:underline cursor-pointer"
                    >
                      Open Booking Tab →
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {CALL_SLOTS_CATALOG.filter((s) => s.specialty === bookDept).map((slot) => (
                      <div key={slot.slotId} className="rounded-lg bg-white border border-slate-200 p-3">
                        <div className="font-bold text-[#0B1E40]">{slot.dateTime}</div>
                        <div className="text-[11px] text-slate-700">
                          {slot.provider} • {slot.location} ({slot.timing})
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: BOOK SLOT ON PATIENT'S BEHALF */}
        {callTab === 'book' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">Department</label>
                <select
                  value={bookDept}
                  onChange={(e) => {
                    setBookDept(e.target.value);
                    setBookDoctor('All');
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  <option>Cardiology</option>
                  <option>Primary Care</option>
                  <option>Dermatology</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">Doctor</label>
                <select
                  value={bookDoctor}
                  onChange={(e) => setBookDoctor(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="All">Any Doctor in {bookDept}</option>
                  {availableDoctorsForDept.map((doc) => (
                    <option key={doc} value={doc}>
                      {doc}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">Preferred Date</label>
                <div className="flex gap-1.5">
                  <input
                    type="date"
                    value={bookDate}
                    min="2027-01-01"
                    max="2027-03-31"
                    onChange={(e) => setBookDate(e.target.value)}
                    aria-label="Preferred appointment date"
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  {bookDate && (
                    <button
                      type="button"
                      onClick={() => setBookDate('')}
                      className="rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">Preferred Timing</label>
                <select
                  value={bookTiming}
                  onChange={(e) => setBookTiming(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="All">All Openings</option>
                  <option value="Morning">Morning</option>
                  <option value="Afternoon">Afternoon</option>
                  <option value="Evening">Evening</option>
                </select>
              </div>
            </div>

            {bookedConfirmNote && (
              <div className="rounded-lg bg-teal-50 border border-teal-200 px-3 py-2 text-xs font-semibold text-teal-900">
                {bookedConfirmNote}
              </div>
            )}

            {matchingSlots.length === 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                Clinics are closed on weekends (no openings on {bookDate}). Please pick a weekday date or clear the date filter to view earliest openings.
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {matchingSlots.map((slot) => (
                <div
                  key={slot.slotId}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="font-bold text-[#0B1E40]">{slot.dateTime}</div>
                    <div className="text-[11px] text-slate-700">
                      {slot.provider} • {slot.specialty} ({slot.timing})
                    </div>
                    <div className="text-[10px] text-slate-500">{slot.location}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onBookSlotOnBehalf(selectedQueue.id, slot);
                      setBookedConfirmNote(
                        `Booked & verifying in EHR: ${slot.provider} (${slot.dateTime}). Synced to Patient Ledger & Timeline.`
                      );
                    }}
                    className="shrink-0 rounded-lg bg-[#00A8B5] hover:bg-[#008F9B] px-3 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    Book &amp; Verify Slot
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: TRIGGER ACTION (Send SMS to Caller / Chat Reply, Guided Actions & Team Escalation) */}
        {callTab === 'actions' && (
          <div className="space-y-4">
            {actionSentFeedback && (
              <div className="rounded-lg bg-teal-50 border border-teal-200 px-3 py-2 text-xs font-semibold text-teal-900">
                {actionSentFeedback}
              </div>
            )}

            {/* Send SMS Directly to Caller's Number (Voice Queue) OR Live Chat Reply (Web Chat Queue) */}
            <div
              className={`rounded-xl border p-3.5 space-y-2.5 ${
                isChatMode ? 'border-blue-200 bg-blue-50/60' : 'border-indigo-200 bg-indigo-50/70'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span
                    className={`font-bold flex items-center gap-1.5 ${
                      isChatMode ? 'text-[#0B1E40]' : 'text-indigo-950'
                    }`}
                  >
                    {isChatMode ? (
                      <MessageSquare className="h-3.5 w-3.5 text-[#0052CC]" />
                    ) : (
                      <PhoneCall className="h-3.5 w-3.5 text-indigo-700" />
                    )}
                    {isChatMode
                      ? `Web Chat Queue — Send Live Chat Reply`
                      : `Voice Queue — Send SMS to Caller (${callerPhone})`}
                  </span>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    {isChatMode
                      ? `Messages sent here post directly to ${selectedQueue.patientName}’s live ${selectedQueue.channel} thread.`
                      : `Anything typed here is sent via SMS directly to the number the patient is calling from (${callerPhone}).`}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white ${
                    isChatMode ? 'bg-[#0052CC]' : 'bg-indigo-700'
                  }`}
                >
                  {isChatMode ? `${selectedQueue.channel} Queue` : `Voice Queue → SMS ${callerPhone}`}
                </span>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!replyText.trim()) return;
                  onSendResponse(replyText.trim());
                  onReplyTextChange('');
                  setActionSentFeedback(
                    isChatMode
                      ? `Sent live chat message to ${selectedQueue.patientName} ✔`
                      : `Delivered SMS text to ${selectedQueue.patientName} at ${callerPhone} ✔`
                  );
                }}
                className="flex flex-wrap gap-2"
              >
                <input
                  type="text"
                  disabled={!canIntervene}
                  value={replyText}
                  onChange={(e) => onReplyTextChange(e.target.value)}
                  placeholder={
                    !canIntervene
                      ? 'AI-managed session — take ownership to message patient'
                      : isChatMode
                      ? `Type live chat reply to ${selectedQueue.patientName}...`
                      : `Type SMS message to send to caller at ${callerPhone}...`
                  }
                  className="flex-1 min-w-[220px] rounded-lg border border-indigo-300 bg-white px-3 py-2 text-xs focus:border-[#0052CC] focus:outline-none disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                />
                <button
                  type="submit"
                  disabled={!canIntervene}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${
                    isChatMode ? 'bg-[#0052CC] hover:bg-[#0041A3]' : 'bg-indigo-700 hover:bg-indigo-800'
                  }`}
                >
                  <Send className="h-3.5 w-3.5" />
                  {isChatMode ? 'Send Chat Reply' : `Send SMS to ${callerPhone}`}
                </button>
              </form>
            </div>

            {/* Trigger Guided Patient Actions (No Booking Duplicate — Booking is Tab 4) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  onTriggerPatientAction(selectedQueue.id, 'SHARE_DOC_LINK');
                  setActionSentFeedback('Issued Encrypted Secure Upload Link to patient thread ✔');
                }}
                className="text-left rounded-xl border border-cyan-200 bg-cyan-50/50 hover:border-[#00A8B5] hover:bg-cyan-50 p-3.5 space-y-1.5 transition cursor-pointer"
              >
                <div className="text-xs font-bold text-[#007A85] flex items-center gap-1.5">
                  <FileUp className="h-4 w-4" />
                  Share Secure Doc Upload Link
                </div>
                <p className="text-[11px] text-slate-700 leading-snug">
                  Reuses verified session (no re-verify) and sends an encrypted upload link for ID, insurance card, or PA docs.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  onTriggerPatientAction(selectedQueue.id, 'ASSIST_OTHER_ITEMS');
                  setActionSentFeedback('Queued Rx Refill, Billing & PA Assistance packet to patient ✔');
                }}
                className="text-left rounded-xl border border-indigo-200 bg-indigo-50/50 hover:border-[#5B47FB] hover:bg-indigo-50 p-3.5 space-y-1.5 transition cursor-pointer"
              >
                <div className="text-xs font-bold text-[#5B47FB] flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4" />
                  Assist With Rx / Billing / PA
                </div>
                <p className="text-[11px] text-slate-700 leading-snug">
                  Pushes status and quick actions for Atorvastatin refill, $120 statement, and Cardiac imaging PA.
                </p>
              </button>
            </div>

            {/* Escalate / Transfer Case to Another Team */}
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 space-y-2">
              <div className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                <PhoneForwarded className="h-4 w-4 text-amber-700" />
                Escalate / Transfer to Another Specialist Team
              </div>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
                <select
                  value={escalateTeamName}
                  onChange={(e) => onEscalateTeamNameChange(e.target.value)}
                  aria-label="Target escalation team"
                  className="md:col-span-4 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  <option>Billing Specialist Team</option>
                  <option>Cardiology Triage RN</option>
                  <option>Prior Authorization Desk</option>
                  <option>Registration &amp; Identity Team</option>
                </select>
                <input
                  type="text"
                  value={escalateReasonInput}
                  onChange={(e) => setEscalateReasonInput(e.target.value)}
                  placeholder="Reason / handoff note for receiving team..."
                  className="md:col-span-6 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    onEscalateTeam(escalateTeamName, escalateReasonInput || `Escalated to ${escalateTeamName}`);
                    setActionSentFeedback(`Escalated case with full context to ${escalateTeamName} ✔`);
                  }}
                  className="md:col-span-2 rounded-lg bg-amber-600 hover:bg-amber-700 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                >
                  Escalate Team
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
