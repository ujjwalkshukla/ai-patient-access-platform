import React, { useMemo, useState } from 'react';
import { Filter, Gauge, RotateCcw, TrendingUp } from 'lucide-react';
import { usePlatform } from '../store/PlatformContext';
import { TARGET_SEGMENT_PROFILE } from '../data/mockData';

const BASE_WORKFLOW_DATA = [
  { name: 'Scheduling', eligible: 640, verified: 562, avgSec: 94, escalations: 48, failures: 6 },
  { name: 'Pharmacy', eligible: 410, verified: 358, avgSec: 68, escalations: 39, failures: 4 },
  { name: 'Billing', eligible: 295, verified: 204, avgSec: 162, escalations: 78, failures: 5 },
  { name: 'Eligibility', eligible: 245, verified: 229, avgSec: 52, escalations: 12, failures: 2 },
  { name: 'Prior Authorization', eligible: 188, verified: 138, avgSec: 190, escalations: 42, failures: 4 },
  { name: 'Referrals', eligible: 172, verified: 151, avgSec: 84, escalations: 16, failures: 2 }
];

const EHR_BREAKDOWN = [
  {
    ehr: 'EHR-A (Epic Downtown)',
    clinics: 5,
    vrrNum: 86.4,
    baselineNum: 41.0,
    writeVerifyNum: 99.4,
    clinicSites: ['Downtown Medical Center', 'Harborview Outpatient']
  },
  {
    ehr: 'EHR-B (Cerner Westside)',
    clinics: 4,
    vrrNum: 83.1,
    baselineNum: 36.8,
    writeVerifyNum: 98.9,
    clinicSites: ['Westside Specialty Clinic', 'Oakwood Ortho & Spine']
  },
  {
    ehr: 'EHR-C (athenaNorth)',
    clinics: 3,
    vrrNum: 81.2,
    baselineNum: 35.2,
    writeVerifyNum: 98.6,
    clinicSites: ['Northgate Cardiology', 'Riverview Primary Care']
  }
];

const CLINIC_OPTIONS = [
  { label: 'Downtown Medical Center (EHR-A)', value: 'Downtown Medical Center', ehr: 'EHR-A (Epic Downtown)', weight: 0.28 },
  { label: 'Harborview Outpatient (EHR-A)', value: 'Harborview Outpatient', ehr: 'EHR-A (Epic Downtown)', weight: 0.16 },
  { label: 'Westside Specialty Clinic (EHR-B)', value: 'Westside Specialty Clinic', ehr: 'EHR-B (Cerner Westside)', weight: 0.22 },
  { label: 'Oakwood Ortho & Spine (EHR-B)', value: 'Oakwood Ortho & Spine', ehr: 'EHR-B (Cerner Westside)', weight: 0.12 },
  { label: 'Northgate Cardiology (EHR-C)', value: 'Northgate Cardiology', ehr: 'EHR-C (athenaNorth)', weight: 0.13 },
  { label: 'Riverview Primary Care (EHR-C)', value: 'Riverview Primary Care', ehr: 'EHR-C (athenaNorth)', weight: 0.09 }
];

export const ManagerDashboardView: React.FC = () => {
  const { state } = usePlatform();

  // Granular Operational Filters
  const [dateRange, setDateRange] = useState<string>('30d');
  const [ehrFilter, setEhrFilter] = useState<string>('All');
  const [clinicFilter, setClinicFilter] = useState<string>('All');
  const [workflowFilter, setWorkflowFilter] = useState<string>('All');
  const [channelFilter, setChannelFilter] = useState<string>('All');
  const [autonomyFilter, setAutonomyFilter] = useState<string>('All');
  const [priorityFilter, setPriorityFilter] = useState<string>('All');

  const dateScale =
    dateRange === 'today' ? 0.06 : dateRange === '7d' ? 0.28 : dateRange === 'qtd' ? 2.6 : 1;

  const clinicMeta = CLINIC_OPTIONS.find((c) => c.value === clinicFilter);
  const ehrScale =
    clinicMeta
      ? clinicMeta.weight
      : ehrFilter === 'All'
      ? 1
      : ehrFilter.includes('EHR-A')
      ? 0.44
      : ehrFilter.includes('EHR-B')
      ? 0.34
      : 0.22;

  const channelScale =
    channelFilter === 'All'
      ? 1
      : channelFilter === 'SMS'
      ? 0.52
      : channelFilter === 'Web Chat'
      ? 0.25
      : channelFilter === 'Patient Portal'
      ? 0.11
      : 0.12;

  const autonomyScale =
    autonomyFilter === 'All'
      ? 1
      : autonomyFilter === 'Auto'
      ? 0.62
      : autonomyFilter === 'Needs approval'
      ? 0.24
      : 0.14;

  const priorityScale =
    priorityFilter === 'All'
      ? 1
      : priorityFilter === 'Normal'
      ? 0.78
      : priorityFilter === 'High'
      ? 0.16
      : 0.06;

  const combinedFactor = dateScale * ehrScale * channelScale * autonomyScale * priorityScale;

  const handleClinicChange = (val: string) => {
    setClinicFilter(val);
    const matched = CLINIC_OPTIONS.find((c) => c.value === val);
    if (matched) {
      setEhrFilter(matched.ehr);
    }
  };

  const handleEhrChange = (val: string) => {
    setEhrFilter(val);
    if (clinicFilter !== 'All') {
      const matched = CLINIC_OPTIONS.find((c) => c.value === clinicFilter);
      if (matched && val !== 'All' && matched.ehr !== val) {
        setClinicFilter('All');
      }
    }
  };

  const clearAllFilters = () => {
    setDateRange('30d');
    setEhrFilter('All');
    setClinicFilter('All');
    setWorkflowFilter('All');
    setChannelFilter('All');
    setAutonomyFilter('All');
    setPriorityFilter('All');
  };

  const activeFilters: Array<{ label: string; clear: () => void }> = [
    ...(dateRange !== '30d'
      ? [
          {
            label: `Window: ${dateRange === 'today' ? 'Today' : dateRange === '7d' ? 'Last 7 Days' : 'Quarter to Date'}`,
            clear: () => setDateRange('30d')
          }
        ]
      : []),
    ...(ehrFilter !== 'All' ? [{ label: `EHR: ${ehrFilter}`, clear: () => handleEhrChange('All') }] : []),
    ...(clinicFilter !== 'All' ? [{ label: `Clinic: ${clinicFilter}`, clear: () => setClinicFilter('All') }] : []),
    ...(workflowFilter !== 'All' ? [{ label: `Domain: ${workflowFilter}`, clear: () => setWorkflowFilter('All') }] : []),
    ...(channelFilter !== 'All' ? [{ label: `Channel: ${channelFilter}`, clear: () => setChannelFilter('All') }] : []),
    ...(autonomyFilter !== 'All' ? [{ label: `Mode: ${autonomyFilter}`, clear: () => setAutonomyFilter('All') }] : []),
    ...(priorityFilter !== 'All' ? [{ label: `Priority: ${priorityFilter}`, clear: () => setPriorityFilter('All') }] : [])
  ];

  const computedWorkflows = useMemo(() => {
    const filteredDomains =
      workflowFilter === 'All'
        ? BASE_WORKFLOW_DATA
        : BASE_WORKFLOW_DATA.filter((row) => row.name === workflowFilter);

    return filteredDomains.map((row) => {
      const liveMatching = state.workflows.filter((lw) => {
        if (lw.category !== row.name) return false;
        if (ehrFilter !== 'All' && lw.ehrSource !== ehrFilter) return false;
        if (clinicFilter !== 'All' && !lw.clinicSite.includes(clinicFilter)) return false;
        if (channelFilter !== 'All' && lw.channel !== channelFilter) return false;
        if (autonomyFilter !== 'All' && lw.autonomy !== autonomyFilter) return false;
        if (priorityFilter !== 'All' && lw.priority !== priorityFilter) return false;
        return true;
      });

      const liveVerified = liveMatching.filter((lw) => lw.verifiedResolution).length;
      const liveEscalated = liveMatching.filter((lw) => lw.state === 'Human Escalation').length;
      const liveFailed = liveMatching.filter((lw) => lw.state === 'Failed').length;

      const eligible = Math.max(1, Math.round(row.eligible * combinedFactor) + liveMatching.length);

      let verifiedRatioBoost = 0;
      if (autonomyFilter === 'Auto') verifiedRatioBoost = 0.06;
      else if (autonomyFilter === 'Human only') verifiedRatioBoost = -0.18;
      if (channelFilter === 'Web Chat' || channelFilter === 'Patient Portal') verifiedRatioBoost += 0.025;

      const baseVerified = Math.round(
        row.verified * combinedFactor * (1 + verifiedRatioBoost)
      );
      const verified = Math.max(0, Math.min(eligible, baseVerified + liveVerified));

      const baseEscalations =
        autonomyFilter === 'Auto'
          ? 0
          : Math.round(
              row.escalations * combinedFactor * (autonomyFilter === 'Human only' ? 2.4 : 1)
            );
      const escalations = baseEscalations + liveEscalated;
      const failures = Math.round(row.failures * combinedFactor) + liveFailed;
      const vrr = eligible > 0 ? Math.round((verified / eligible) * 1000) / 10 : 0;

      const avgSecAdj =
        priorityFilter === 'Urgent'
          ? Math.max(32, Math.round(row.avgSec * 0.72))
          : channelFilter === 'Voice'
          ? Math.round(row.avgSec * 1.18)
          : row.avgSec;

      return { ...row, eligible, verified, escalations, failures, vrr, avgSec: avgSecAdj };
    });
  }, [
    state.workflows,
    workflowFilter,
    ehrFilter,
    clinicFilter,
    channelFilter,
    autonomyFilter,
    priorityFilter,
    combinedFactor
  ]);

  const totals = useMemo(() => {
    const eligible = computedWorkflows.reduce((s, w) => s + w.eligible, 0);
    const verified = computedWorkflows.reduce((s, w) => s + w.verified, 0);
    const escalations = computedWorkflows.reduce((s, w) => s + w.escalations, 0);
    const failures = computedWorkflows.reduce((s, w) => s + w.failures, 0);
    const vrr = eligible > 0 ? Math.round((verified / eligible) * 1000) / 10 : 0;
    const escRate = eligible > 0 ? Math.round((escalations / eligible) * 1000) / 10 : 0;
    const failRate = eligible > 0 ? Math.round((failures / eligible) * 1000) / 10 : 0;
    return { eligible, verified, escalations, failures, vrr, escRate, failRate };
  }, [computedWorkflows]);

  const visibleEhrBreakdown = useMemo(() => {
    const channelVrrAdj =
      channelFilter === 'Web Chat' || channelFilter === 'Patient Portal'
        ? 1.8
        : channelFilter === 'Voice'
        ? -2.4
        : 0;
    const autonomyVrrAdj =
      autonomyFilter === 'Auto' ? 5.2 : autonomyFilter === 'Human only' ? -14.0 : 0;

    return EHR_BREAKDOWN.filter(
      (item) =>
        (ehrFilter === 'All' || item.ehr === ehrFilter) &&
        (clinicFilter === 'All' || item.clinicSites.includes(clinicFilter))
    ).map((item) => {
      const adjustedVrr = Math.max(
        40,
        Math.min(99.2, Math.round((item.vrrNum + channelVrrAdj + autonomyVrrAdj) * 10) / 10)
      );
      return {
        ...item,
        vrr: `${adjustedVrr}%`,
        baseline: `${item.baselineNum.toFixed(1)}%`,
        writeVerify: `${item.writeVerifyNum.toFixed(1)}%`,
        clinicsVisible: clinicFilter !== 'All' ? 1 : item.clinics
      };
    });
  }, [ehrFilter, clinicFilter, channelFilter, autonomyFilter]);

  const contactsPerNeed =
    channelFilter === 'Web Chat' ? '1.08' : channelFilter === 'Voice' ? '1.26' : '1.14';
  const slotRecovery =
    ehrFilter.includes('EHR-B') ? '74.2%' : ehrFilter.includes('EHR-C') ? '71.8%' : '78.5%';
  const escalationTime =
    priorityFilter === 'Urgent' ? '0m 52s' : priorityFilter === 'High' ? '1m 18s' : '1m 48s';

  const headlineMetrics = [
    {
      title: '1. Verified Resolution Rate',
      current: `${totals.vrr}%`,
      baseline: '38.4% baseline',
      delta: `+${(totals.vrr - 38.4).toFixed(1)} pts`,
      formula: `${totals.verified.toLocaleString()} backend-verified & reopen-free ÷ ${totals.eligible.toLocaleString()} eligible`,
      accent: 'border-cyan-400 bg-gradient-to-br from-[#0B1E40] via-[#132B5E] to-[#0052CC] text-white',
      isHero: true
    },
    {
      title: '2. Contacts per Resolved Need',
      current: contactsPerNeed,
      baseline: '3.10 baseline',
      delta: '-63% fewer contacts',
      formula: 'Single persistent thread across SMS, Web & Voice',
      accent: 'border-slate-200 bg-white text-slate-900',
      isHero: false
    },
    {
      title: '3. Slot Recovery Rate',
      current: slotRecovery,
      baseline: '24.0% baseline',
      delta: '+54.5 pts recovered',
      formula: 'Cancelled clinic slots refilled via proactive outreach',
      accent: 'border-slate-200 bg-white text-slate-900',
      isHero: false
    },
    {
      title: '4. Safe Escalation Recall & Time to Human',
      current: `100% / ${escalationTime}`,
      baseline: '81.0% / 14m 20s baseline',
      delta: '+19 pts recall • faster handoff',
      formula: `${totals.escalations.toLocaleString()} escalations (${totals.escRate}%) • Clinical & billing triggers routed`,
      accent: 'border-slate-200 bg-white text-slate-900',
      isHero: false
    }
  ];

  const availableClinicOptions =
    ehrFilter === 'All' ? CLINIC_OPTIONS : CLINIC_OPTIONS.filter((c) => c.ehr === ehrFilter);

  return (
    <div className="max-w-[1440px] mx-auto px-4 py-5 space-y-5">
      {/* Focused Manager Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-[#0B1E40] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#38BDF8]">
              Manager &amp; Executive View
            </span>
            <span className="text-[11px] font-medium text-slate-600">
              {TARGET_SEGMENT_PROFILE.headline}
            </span>
          </div>
          <h1 className="text-lg font-bold text-slate-900 mt-1">
            Verified Resolution Performance &amp; Operational Analytics
          </h1>
        </div>
        <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 max-w-xl">
          <strong className="text-[#0B1E40]">Verified Resolution Definition:</strong> Requests executed via authorized APIs,{' '}
          <strong>independently verified by backend readback</strong> (EHR/Rx/Billing), with{' '}
          <strong>zero unresolved exceptions or same-task reopens</strong>.
        </div>
      </div>

      {/* ENHANCED GRANULAR FILTER BAR */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-[#0B1E40]">
            <Filter className="h-4 w-4 text-[#0052CC]" />
            Granular Performance Filters
            {activeFilters.length > 0 && (
              <span className="rounded-full bg-[#0052CC] px-2 py-0.5 text-[10px] font-bold text-white">
                {activeFilters.length} active
              </span>
            )}
          </div>
          {activeFilters.length > 0 && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Reset All Filters
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-2.5">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Date Window
            </label>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              aria-label="Filter by date range"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900"
            >
              <option value="today">Today (Live Shift)</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="qtd">Quarter to Date</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              EHR Instance
            </label>
            <select
              value={ehrFilter}
              onChange={(e) => handleEhrChange(e.target.value)}
              aria-label="Filter by EHR instance"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900"
            >
              <option value="All">All 3 EHRs (12 Clinics)</option>
              <option value="EHR-A (Epic Downtown)">EHR-A (Epic Downtown)</option>
              <option value="EHR-B (Cerner Westside)">EHR-B (Cerner Westside)</option>
              <option value="EHR-C (athenaNorth)">EHR-C (athenaNorth)</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Clinic Site
            </label>
            <select
              value={clinicFilter}
              onChange={(e) => handleClinicChange(e.target.value)}
              aria-label="Filter by clinic site"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900"
            >
              <option value="All">All Clinic Sites</option>
              {availableClinicOptions.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Workflow Domain
            </label>
            <select
              value={workflowFilter}
              onChange={(e) => setWorkflowFilter(e.target.value)}
              aria-label="Filter by workflow domain"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900"
            >
              <option value="All">All 6 Workflows</option>
              {BASE_WORKFLOW_DATA.map((wf) => (
                <option key={wf.name} value={wf.name}>
                  {wf.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Channel
            </label>
            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              aria-label="Filter by channel"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900"
            >
              <option value="All">All Channels</option>
              <option value="SMS">SMS</option>
              <option value="Web Chat">Web Chat</option>
              <option value="Patient Portal">Patient Portal</option>
              <option value="Voice">Voice Fallback</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Resolution Mode
            </label>
            <select
              value={autonomyFilter}
              onChange={(e) => setAutonomyFilter(e.target.value)}
              aria-label="Filter by autonomy mode"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900"
            >
              <option value="All">All Resolution Modes</option>
              <option value="Auto">Autonomous (Auto)</option>
              <option value="Needs approval">Patient Approved</option>
              <option value="Human only">Human Escalated</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Priority Tier
            </label>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              aria-label="Filter by priority tier"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900"
            >
              <option value="All">All Priorities</option>
              <option value="Normal">Normal</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </select>
          </div>
        </div>

        {activeFilters.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mr-1">
              Active Slice:
            </span>
            {activeFilters.map((af) => (
              <button
                key={af.label}
                type="button"
                onClick={af.clear}
                className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[11px] font-semibold text-[#0052CC] hover:bg-blue-100 cursor-pointer"
              >
                {af.label} ×
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 4 HEADLINE METRICS WITH BASELINE VS CURRENT */}
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2.5">
          4 Headline Executive Metrics (Baseline vs. Current)
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {headlineMetrics.map((m) => (
            <div key={m.title} className={`rounded-2xl border p-5 shadow-xs flex flex-col justify-between ${m.accent}`}>
              <div>
                <div className={`text-xs font-semibold ${m.isHero ? 'text-teal-300' : 'text-slate-600'}`}>
                  {m.title}
                </div>
                <div className="mt-2.5 text-3xl font-bold tracking-tight">{m.current}</div>
                <div className="mt-1.5 flex items-center gap-2 text-xs">
                  <span
                    className={`rounded px-2 py-0.5 font-medium ${
                      m.isHero ? 'bg-white/15 text-slate-200' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {m.baseline}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-bold ${
                      m.isHero ? 'text-teal-300' : 'text-teal-700'
                    }`}
                  >
                    <TrendingUp className="h-3.5 w-3.5" />
                    {m.delta}
                  </span>
                </div>
              </div>
              <div
                className={`mt-3 pt-2.5 border-t text-[11px] ${
                  m.isHero ? 'border-white/15 text-slate-200' : 'border-slate-100 text-slate-600'
                }`}
              >
                {m.formula}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECONDARY DIAGNOSTICS */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Gauge className="h-4 w-4 text-slate-600" />
              Secondary Diagnostics (Workflow, Multi-EHR &amp; AI Quality)
            </h2>
            <p className="text-xs text-slate-600">
              Supporting diagnostics dynamically scoped to your active filter slice (Failure rate: {totals.failRate}%).
            </p>
          </div>
          <span className="rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-[11px] font-semibold text-slate-700">
            Showing {totals.eligible.toLocaleString()} Eligible Requests • {visibleEhrBreakdown.length} EHR Source(s)
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {[
            { label: 'Same-Task Reopen Rate', current: '2.1%', baseline: '16.4% baseline' },
            { label: 'Patient Effort / CSAT', current: '4.8 / 5.0', baseline: '3.6 / 5.0 baseline' },
            { label: '7-Day Cross-Channel Stitch Rate', current: '99.2%', baseline: '14.0% baseline' },
            { label: 'Booking Correctness (Readback)', current: '99.7%', baseline: '94.1% baseline' }
          ].map((d) => (
            <div key={d.label} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-slate-600 font-medium">{d.label}</div>
              <div className="text-xl font-bold text-slate-900 mt-1">{d.current}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{d.baseline}</div>
            </div>
          ))}
        </div>

        {/* Multi-EHR Footprint Breakdown (Responds to EHR & Clinic Filters) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {visibleEhrBreakdown.map((item) => (
            <div key={item.ehr} className="rounded-xl border border-slate-200 p-3.5 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#0F2744]">{item.ehr}</span>
                <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                  {item.clinicsVisible} clinic{item.clinicsVisible === 1 ? '' : 's'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Verified Resolution</span>
                <span className="font-bold text-teal-700">
                  {item.vrr} <span className="font-normal text-slate-500">(vs {item.baseline})</span>
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Write-Back Verification</span>
                <span className="font-semibold text-slate-900">{item.writeVerify}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Domain Breakdown (Responds to All Filters) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {computedWorkflows.map((wf) => (
            <div key={wf.name} className="rounded-xl border border-slate-200 p-3.5 bg-slate-50/60 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">{wf.name}</span>
                <span className="font-bold text-teal-700">{wf.vrr}% VRR</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                <div className="h-full bg-[#00A8B5] rounded-full" style={{ width: `${wf.vrr}%` }} />
              </div>
              <div className="flex justify-between text-[11px] text-slate-600">
                <span>Verified: {wf.verified}/{wf.eligible}</span>
                <span>Avg: {wf.avgSec}s</span>
                <span>Esc: {wf.escalations} • Fail: {wf.failures}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
