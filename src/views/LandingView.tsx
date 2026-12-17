import React from 'react';
import {
  ArrowRight,
  BarChart3,
  Bot,
  Building2,
  CheckCircle2,
  Cpu,
  Database,
  FileCheck2,
  Headset,
  Lock,
  MessageSquare,
  PhoneCall,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserCheck
} from 'lucide-react';
import type { AppSection } from '../types/platform';
import { usePlatform } from '../store/PlatformContext';

export const LandingView: React.FC<{ onSelectSection: (sec: AppSection) => void }> = ({
  onSelectSection
}) => {
  const { state, initiateCall, simulateMultiDayReturn } = usePlatform();

  const handleInitiateCallFromFlow = () => {
    initiateCall();
    onSelectSection('patient');
  };

  const handleSimulateMultiDay = () => {
    simulateMultiDayReturn();
    onSelectSection('patient');
  };

  const flowNodes = [
    {
      step: '01',
      title: 'Ingress / Initiate Call',
      sub: 'SMS, Web, Voice Call, or EHR Event',
      icon: PhoneCall,
      tone: 'bg-blue-50 border-blue-200 text-[#0B1E40]'
    },
    {
      step: '02',
      title: '7-Day Cross-Channel Memory',
      sub: 'Stitches SMS → IVR → Chatbot via PT10245',
      icon: Database,
      tone: 'bg-indigo-50 border-indigo-200 text-indigo-950'
    },
    {
      step: '03',
      title: 'Policy & Autonomy Gate',
      sub: 'Auto / Approval / Human Only',
      icon: Lock,
      tone: 'bg-amber-50 border-amber-200 text-amber-950'
    },
    {
      step: '04',
      title: 'Authorized Execution',
      sub: 'Idempotent API Write',
      icon: Bot,
      tone: 'bg-sky-50 border-sky-200 text-sky-950'
    },
    {
      step: '05',
      title: 'Backend Readback',
      sub: 'Independent GET Check',
      icon: ShieldCheck,
      tone: 'bg-cyan-50 border-cyan-300 text-cyan-950'
    },
    {
      step: '06',
      title: 'Ledger or Handoff',
      sub: 'Verified Receipt / Staff Desk',
      icon: FileCheck2,
      tone: 'bg-teal-50 border-teal-300 text-teal-950'
    }
  ];

  const entryCards: Array<{
    id: AppSection;
    title: string;
    subtitle: string;
    cta: string;
    icon: React.ComponentType<{ className?: string }>;
    ring: string;
  }> = [
    {
      id: 'patient',
      title: '1. Patient Experience',
      subtitle: 'Sarah Mitchell’s SMS, Web & Voice Call journey, Resolution Ledger & Verification Receipt.',
      cta: 'Launch Patient View',
      icon: Smartphone,
      ring: 'border-cyan-200 hover:border-[#0052CC]'
    },
    {
      id: 'staff',
      title: '2. Staff Operations',
      subtitle: 'Agent View for Voice & Web Chat escalations, multi-EHR lookup, booking & sampling audit.',
      cta: 'Open Staff Desk',
      icon: Headset,
      ring: 'border-blue-200 hover:border-[#0052CC]'
    },
    {
      id: 'manager',
      title: '3. Manager & Gates',
      subtitle: '4 headline metrics (baseline vs. current), multi-EHR diagnostics & granular performance filters.',
      cta: 'Open Manager View',
      icon: BarChart3,
      ring: 'border-indigo-200 hover:border-[#5B47FB]'
    },
    {
      id: 'architecture',
      title: '4. Architecture & Moats',
      subtitle: '8-layer architecture, 7 workflow agent prompts, moats & 4-endpoint console.',
      cta: 'Inspect Architecture',
      icon: Cpu,
      ring: 'border-slate-300 hover:border-[#0B1E40]'
    }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-7 space-y-6">
      {/* Innovaccer Analytics Midnight Navy + Cobalt + Cyan Hero */}
      <section className="rounded-3xl bg-gradient-to-br from-[#0B1E40] via-[#132B5E] to-[#0052CC] text-white p-7 md:p-9 shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-3 py-1 text-xs font-medium text-[#7DD3FC]">
              <Sparkles className="h-3.5 w-3.5" />
              Innovaccer Analytics Theme • AI-Native Patient Access Resolution
            </div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight leading-tight">
              One conversation. Multiple workflows.{' '}
              <span className="text-[#38BDF8]">Verified resolution.</span>
            </h1>
            <p className="text-sm text-slate-200">
              Built for regional post-M&amp;A health systems (~12 clinics, 3 EHRs, 1 CCaaS desk) to resolve scheduling, pharmacy, billing, eligibility, and referrals in one continuous thread.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onSelectSection('patient')}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#00A8B5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#008F9B] transition shadow-sm cursor-pointer"
              >
                <MessageSquare className="h-4 w-4" />
                Start Messaging Journey
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleInitiateCallFromFlow}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-white text-[#0B1E40] px-4 py-2.5 text-sm font-bold hover:bg-slate-100 transition shadow-sm cursor-pointer"
              >
                <PhoneCall className="h-4 w-4 text-[#0052CC]" />
                Initiate Voice Call
              </button>
              <button
                type="button"
                onClick={() => onSelectSection('staff')}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-white/10 border border-white/25 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition cursor-pointer"
              >
                Open Staff Desk
              </button>
            </div>
          </div>

          {/* Compact Value & Before/After Visual */}
          <div className="lg:w-[420px] space-y-2.5 shrink-0">
            <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-xs">
              <span className="font-bold text-[#38BDF8] uppercase tracking-wider">Access Head: </span>
              <span className="text-slate-100">3.1 → 1.14 contacts/need • 78.5% slot recovery</span>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-xs">
              <span className="font-bold text-cyan-300 uppercase tracking-wider">CIO: </span>
              <span className="text-slate-100">3 EHRs unified in 90 days • Zero direct LLM DB writes</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-red-950/50 border border-red-400/30 p-3">
                <div className="text-[10px] font-bold uppercase text-red-300">Before</div>
                <div className="font-bold text-white mt-0.5">3 calls · 3 holds · 3 repeats</div>
              </div>
              <div className="rounded-xl bg-[#00A8B5]/25 border border-[#00A8B5]/60 p-3">
                <div className="text-[10px] font-bold uppercase text-cyan-200">After</div>
                <div className="font-bold text-white mt-0.5">1 thread · Verified done</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Visual End-to-End Orchestration & Verification Flow Diagram */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#0B1E40]">
              How Verified Resolution Works (End-to-End Flow)
            </h2>
            <p className="text-xs text-slate-600">
              Initiate via SMS, Web Chat, or Voice Call — every action passes policy gates and backend verification before confirming.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-[#0B1E40]">{state.patient.name} ({state.patient.patientId})</span>
            <span className="text-slate-300">•</span>
            <span className="font-semibold text-[#008F9B]">{state.resolutionLedger.length} Ledger Verified</span>
            <button
              type="button"
              onClick={handleInitiateCallFromFlow}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0052CC] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0041A3] transition cursor-pointer"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              Initiate Call
            </button>
            <button
              type="button"
              onClick={handleSimulateMultiDay}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#5B47FB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4936E0] transition cursor-pointer"
            >
              Simulate Day +6 Return (SMS → IVR → Chatbot)
            </button>
          </div>
        </div>

        {/* Visual Flow Pipeline */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5 items-stretch">
          {flowNodes.map((node, idx) => {
            const Icon = node.icon;
            return (
              <div key={node.step} className="relative flex items-stretch">
                <div className={`w-full rounded-xl border p-3.5 flex flex-col justify-between ${node.tone}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono font-bold opacity-75">{node.step}</span>
                    <Icon className="h-4 w-4 shrink-0" />
                  </div>
                  <div>
                    <div className="text-xs font-bold leading-snug">{node.title}</div>
                    <div className="text-[11px] opacity-80 mt-0.5 leading-tight">{node.sub}</div>
                  </div>
                </div>
                {idx < flowNodes.length - 1 && (
                  <div className="hidden lg:flex items-center -mr-2 pl-0.5 z-10 text-slate-400">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Compact Cross-Channel 7-Day Memory & Target Segment Strip */}
        <div className="pt-3 border-t border-slate-100 space-y-2.5">
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="font-bold text-[#0B1E40]">
              Returning Patient (5–7 Days Later) &amp; Cross-Channel Memory:
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="rounded-md bg-white border border-indigo-200 px-2 py-0.5 font-semibold text-[#0B1E40]">
                Day 0: SMS (Slot + Rx)
              </span>
              <span className="text-slate-400">→</span>
              <span className="rounded-md bg-white border border-indigo-200 px-2 py-0.5 font-semibold text-[#0B1E40]">
                Day 5: IVR / Voice (PA + $120 Bill)
              </span>
              <span className="text-slate-400">→</span>
              <span className="rounded-md bg-[#5B47FB] px-2 py-0.5 font-semibold text-white">
                Day 7: Web Chatbot (“Welcome back, Sarah”)
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 font-semibold text-slate-800">
                <Building2 className="h-3.5 w-3.5 text-[#0052CC]" />
                Beachhead: ~12 Clinics · 3 Post-M&amp;A EHRs · 1 CCaaS Desk
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-cyan-50 px-2.5 py-1 font-medium text-[#0B1E40]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#00A8B5]" />
                Skip single-clinic &amp; mega-academic centers first
              </span>
            </div>
            <span className="inline-flex items-center gap-1 font-medium text-slate-700">
              <UserCheck className="h-3.5 w-3.5 text-[#5B47FB]" />
              Human Conductors + Backend-Verified Resolution KPI
            </span>
          </div>
        </div>
      </section>

      {/* Clean 4-Card Entry Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {entryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.id}
              className={`rounded-2xl border-2 bg-white p-5 shadow-xs transition flex flex-col justify-between ${card.ring}`}
            >
              <div className="space-y-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#0052CC]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-[#0B1E40]">{card.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{card.subtitle}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onSelectSection(card.id)}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0052CC] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0041A3] transition cursor-pointer"
                >
                  {card.cta}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};
