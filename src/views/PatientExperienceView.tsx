import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileCheck2,
  FileUp,
  Globe,
  Grid,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  PhoneCall,
  PhoneForwarded,
  PhoneOff,
  Pill,
  Receipt,
  Send,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  User,
  UserCheck,
  Volume2,
  X
} from 'lucide-react';
import { usePlatform } from '../store/PlatformContext';
import type { PatientProfile, SecureDocLinkRequest, SecureDocumentType } from '../types/platform';
import { POLICY_ENGINE_BEHAVIORS } from '../data/mockData';
import { AutonomyBadge, WorkflowStateBadge } from '../components/StatusBadge';
import { BackendExecutionPanel } from '../components/WorkflowStateTimeline';

type PatientTab = 'conversations' | 'appointments' | 'requests' | 'profile';

export const PatientExperienceView: React.FC<{ onNavigate?: (tab: 'staff' | 'manager' | 'architecture') => void }> = ({
  onNavigate
}) => {
  const {
    state,
    setActiveChannel,
    initiateCall,
    answerIncomingEscalationCall,
    declineIncomingEscalationCall,
    endCall,
    connectVoiceSpecialist,
    connectWebChatSpecialist,
    requestCallback,
    simulateMultiDayReturn,
    simulateExistingPatientSession,
    simulateConcurrentSmsAndVoice,
    simulateUnverifiedAni,
    simulateNewPatient,
    simulateIdentityConflict,
    openSecureDocModal,
    closeSecureDocModal,
    requestVerifiedPatientDocuments,
    submitSecureDocAndProfile,
    triggerStepUpVerification,
    triggerPatientOption,
    sendPatientFreeText,
    triggerEdgeScenario,
    triggerAsyncCallbackReceipt,
    triggerVoiceFallback,
    cancelAppointment
  } = usePlatform();

  const [activeTab, setActiveTab] = useState<PatientTab>('conversations');
  const [inputText, setInputText] = useState('');
  const [webEscalateDept, setWebEscalateDept] = useState('Billing Specialist Team');
  const [showInspector, setShowInspector] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<'active' | 'previous' | 'ledger'>('active');
  const [quickActionTab, setQuickActionTab] = useState<'existing_patient' | 'identity_new' | 'system_triggers'>(
    'existing_patient'
  );
  const [expandedEpisodeId, setExpandedEpisodeId] = useState<string | null>('EP-2');
  const [callSeconds, setCallSeconds] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);

  const isVoiceMode = state.activeChannel === 'Voice';

  useEffect(() => {
    if (!isVoiceMode) return;
    const timer = setInterval(() => {
      setCallSeconds((s) => s + 1);
    }, 1000);
    return () => {
      clearInterval(timer);
      setCallSeconds(0);
    };
  }, [isVoiceMode]);

  const formatCallTime = (secs: number) => {
    const mins = Math.floor(secs / 60)
      .toString()
      .padStart(2, '0');
    const rem = (secs % 60).toString().padStart(2, '0');
    return `${mins}:${rem}`;
  };

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const prevMsgCountRef = useRef<number>(state.messages.length);

  // Scroll ONLY the internal chat container when a new message arrives — never scroll the outer page or on typing
  useEffect(() => {
    if (state.messages.length > prevMsgCountRef.current && chatScrollRef.current) {
      chatScrollRef.current.scrollTo({
        top: chatScrollRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
    prevMsgCountRef.current = state.messages.length;
  }, [state.messages.length]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    sendPatientFreeText(inputText);
    setInputText('');
  };

  const primaryAppt = state.appointments.find((a) => a.isPrimary) ?? state.appointments[0];
  const sarahWorkflows = state.workflows.filter((w) => w.patientId === state.patient.patientId);
  const latestWorkflow = sarahWorkflows[0];
  const isSmsMode = state.activeChannel === 'SMS';
  const effectiveTab: PatientTab = isSmsMode ? 'conversations' : activeTab;
  const latestAiSpoken = [...state.messages].reverse().find((m) => m.sender === 'ai' || m.sender === 'staff');
  const latestPatientSpoken = [...state.messages].reverse().find((m) => m.sender === 'patient');
  const latestMessageWithOptions = [...state.messages]
    .reverse()
    .find((m) => m.sender === 'ai' && m.options && m.options.length > 0);

  const journeyPrompts = [
    {
      label: 'Journey 1B: Book Appointment (Asks Dept & Doctor)',
      text: 'I want to book an appointment.'
    },
    {
      label: 'Journey 1C: Cancel Existing Appointment',
      text: 'Cancel my existing Cardiology appointment.'
    },
    {
      label: 'Journey 2: Check Rx Refill',
      text: 'Can you also check whether my prescription refill has been processed?'
    },
    {
      label: 'Journey 3: Billing ($120)',
      text: 'Why was I charged $120 for my last visit?'
    },
    {
      label: 'Journey 4: Insurance & Prior Auth (Inline Card)',
      text: 'Is my insurance active, and has my procedure been approved?'
    },
    {
      label: 'Journey 5: Referral Status (Inline Card)',
      text: 'Has my referral been received by the specialist?'
    },
    {
      label: 'Journey 6: Request Human',
      text: 'I want to speak to a person.'
    },
    {
      label: 'Request a Callback (15 min)',
      text: 'Please arrange a callback within 15 minutes.'
    }
  ];

  const liveEdgeScenarios = [
    {
      id: 'SLOT_UNAVAILABLE' as const,
      title: '1. Slot Unavailable (409)',
      desc: 'Concurrent booking conflict -> safe fallback search across EHR-A & EHR-B'
    },
    {
      id: 'URGENT_SYMPTOMS' as const,
      title: '2. Urgent Symptoms (911 Stop)',
      desc: 'Immediate emergency protocol stop on severe chest pain'
    },
    {
      id: 'CLINICAL_QUESTION' as const,
      title: '3. Clinical Question Guardrail',
      desc: 'Blocks medication advice -> routes to Cardiology Triage RN'
    },
    {
      id: 'BILLING_DISPUTE' as const,
      title: '4. Billing Dispute Handoff',
      desc: 'Creates staff task without altering charges autonomously'
    }
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 py-5">
      {/* Top context strip */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0B1E40] text-white">
            <Smartphone className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-sm font-bold text-[#0B1E40]">Patient Experience — Sarah Mitchell</h1>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0052CC] border border-blue-200">
                {state.patient.patientId} • {state.patient.ehrInstance}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              One continuous journey across SMS, Web Chat &amp; Voice Call • Active state:{' '}
              <span className="font-semibold text-[#0B1E40]">{latestWorkflow?.state ?? 'Awaiting Patient Input'}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab('conversations');
              initiateCall();
            }}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-[#00A8B5] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#008F9B] transition cursor-pointer shadow-xs"
          >
            <PhoneCall className="h-3.5 w-3.5" />
            Initiate Call
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('conversations');
              requestCallback('Request a callback within 15 minutes');
            }}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#0052CC] hover:bg-blue-100 transition cursor-pointer"
          >
            <PhoneForwarded className="h-3.5 w-3.5" />
            Request Callback
          </button>
          <button
            type="button"
            onClick={() => setShowInspector((v) => !v)}
            className="min-h-[40px] rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition cursor-pointer"
          >
            {showInspector ? 'Hide Provocations & Ledger Panel' : 'Show Provocations & Ledger Panel'}
          </button>
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('staff')}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-[#0052CC] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0041A3] transition cursor-pointer"
            >
              Inspect in Staff Queue
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Mobile-first Messaging & Voice Shell */}
        <div className={`${showInspector ? 'lg:col-span-5' : 'lg:col-span-12'} flex justify-center`}>
          <div className="w-full max-w-[430px] rounded-[2rem] border-[6px] border-[#0B1E40] bg-white shadow-xl overflow-hidden flex flex-col h-[760px]">
            {/* Mobile Header */}
            <div className="bg-gradient-to-r from-[#0B1E40] to-[#132B5E] text-white px-4 pt-3 pb-3 shrink-0">
              <div className="flex items-center justify-between text-[11px] text-slate-200 mb-2">
                <span className="font-semibold">CareBridge Health Access</span>
                {state.authSession.authenticated ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-medium text-cyan-200">
                    <ShieldCheck className="h-3 w-3" />
                    Verified Once • Reused ({state.authSession.reusedCount}x)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/25 border border-amber-300/40 px-2.5 py-0.5 text-[10px] font-semibold text-amber-100">
                    <ShieldAlert className="h-3 w-3" />
                    {state.scenarioFlags.newPatientMode ? 'New Patient Onboarding' : 'Verification Required'}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-sm leading-tight">CareBridge Access Assistant</div>
                  <div className="text-[11px] text-slate-200">
                    Continuous Thread • {state.activeChannel}
                  </div>
                </div>

                {/* SMS / Web / Initiate Call Switcher */}
                <div className="inline-flex rounded-lg bg-slate-950/60 p-0.5 border border-white/20">
                  <button
                    type="button"
                    onClick={() => setActiveChannel('SMS')}
                    className={`min-h-[34px] flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition cursor-pointer ${
                      state.activeChannel === 'SMS'
                        ? 'bg-[#0052CC] text-white shadow-xs'
                        : 'text-slate-200 hover:text-white'
                    }`}
                  >
                    <Smartphone className="h-3 w-3" />
                    SMS
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveChannel('Web Chat')}
                    className={`min-h-[34px] flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition cursor-pointer ${
                      state.activeChannel === 'Web Chat'
                        ? 'bg-[#0052CC] text-white shadow-xs'
                        : 'text-slate-200 hover:text-white'
                    }`}
                  >
                    <Globe className="h-3 w-3" />
                    Web
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('conversations');
                      initiateCall();
                    }}
                    className={`min-h-[34px] flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition cursor-pointer ${
                      state.activeChannel === 'Voice'
                        ? 'bg-[#00A8B5] text-white shadow-xs'
                        : 'text-cyan-200 hover:text-white'
                    }`}
                  >
                    <PhoneCall className="h-3 w-3" />
                    Call
                  </button>
                </div>
              </div>
            </div>

            {/* CALL TAB: DEDICATED NATIVE PHONE CALL UI (Not a messaging interface) */}
            {isVoiceMode ? (
              state.scenarioFlags.incomingCallRinging ? (
                /* INCOMING RINGING ESCALATION CALL SCREEN */
                <div className="flex-1 flex flex-col justify-between bg-gradient-to-b from-[#081630] via-[#0F2744] to-[#08152E] text-white p-6">
                  <div className="text-center pt-6 space-y-3">
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3 py-1 text-[11px] font-bold text-emerald-200 animate-pulse">
                      <PhoneCall className="h-3.5 w-3.5" />
                      Incoming Specialist Call
                    </div>
                    <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[#00A8B5]/20 border-2 border-[#38BDF8] shadow-lg animate-pulse mt-4">
                      <PhoneCall className="h-10 w-10 text-[#38BDF8]" />
                    </div>
                    <div className="pt-2">
                      <div className="text-lg font-bold">
                        {state.scenarioFlags.incomingCallRinging.agentName}
                      </div>
                      <div className="text-sm font-mono text-cyan-300 mt-1">
                        {state.scenarioFlags.incomingCallRinging.fromNumber}
                      </div>
                      <div className="text-xs text-slate-300 mt-1">
                        CareBridge Health • {state.scenarioFlags.incomingCallRinging.department}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white/10 border border-white/15 p-4 text-xs text-slate-100 space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                      Context Automatically Shared
                    </div>
                    <p className="leading-relaxed">
                      Full SMS thread, verified identity (<strong>{state.patient.patientId}</strong>), and active request details are already on screen. Zero repetition required.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pb-3">
                    <button
                      type="button"
                      onClick={declineIncomingEscalationCall}
                      className="min-h-[52px] inline-flex items-center justify-center gap-2 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold shadow-md transition cursor-pointer"
                    >
                      <PhoneOff className="h-4 w-4" />
                      Decline
                    </button>
                    <button
                      type="button"
                      onClick={answerIncomingEscalationCall}
                      className="min-h-[52px] inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold shadow-md transition cursor-pointer"
                    >
                      <PhoneCall className="h-4 w-4" />
                      Answer Call
                    </button>
                  </div>
                </div>
              ) : (
              <div className="flex-1 flex flex-col justify-between bg-gradient-to-b from-[#0B1E40] via-[#102652] to-[#08152E] text-white p-5">
                {/* Caller Identity & Live Timer */}
                <div className="text-center space-y-2 pt-2">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#00A8B5]/20 border-2 border-[#00A8B5] relative">
                    <PhoneCall className="h-7 w-7 text-cyan-300" />
                    <span className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full bg-emerald-400 border-2 border-[#0B1E40]" />
                  </div>
                  <div className="text-base font-bold">CareBridge Access Voice AI</div>
                  <div className="text-xs text-cyan-200 font-mono">
                    {formatCallTime(callSeconds)} •{' '}
                    {state.scenarioFlags.aniUnverified
                      ? 'Caller ANI Unverified • PHI Locked'
                      : state.scenarioFlags.newPatientMode
                      ? 'New Patient Intake (PT-NEW-4091)'
                      : 'Caller ANI Verified (PT10245)'}
                  </div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[10px] text-slate-200">
                    {state.scenarioFlags.dualChannelSmsAndVoice
                      ? 'Dual-Active: Voice Call + SMS Thread Synced'
                      : 'Context Linked: SMS & Web Chat History Preserved'}
                  </div>
                </div>

                {/* Live Voice Audio Wave + Captions */}
                <div className="space-y-2.5 my-2">
                  <div className="flex items-center justify-center gap-1 h-5">
                    {[40, 75, 100, 60, 90, 50, 80, 65, 95, 45].map((h, i) => (
                      <span
                        key={i}
                        style={{ height: `${Math.max(25, (h + ((callSeconds * 17 + i * 23) % 40)) % 100)}%` }}
                        className="w-1 rounded-full bg-[#38BDF8] transition-all duration-300"
                      />
                    ))}
                  </div>

                  <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5 text-xs space-y-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                      {latestAiSpoken?.sender === 'staff' ? `${latestAiSpoken.senderName} Speaking` : 'Voice AI Speaking'}
                    </div>
                    <p className="text-slate-100 leading-relaxed">
                      “{latestAiSpoken?.text ?? 'How can I help you on this call today?'}”
                    </p>
                    {latestPatientSpoken && (
                      <div className="pt-1.5 border-t border-white/10 text-[11px] text-slate-300">
                        <strong className="text-white">Last spoken:</strong> “{latestPatientSpoken.text}”
                      </div>
                    )}
                  </div>

                  {/* Voice Spoken Intent Simulation Chips + Unverified ANI Voice Challenge */}
                  <div className="space-y-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300 text-center">
                      {state.scenarioFlags.aniUnverified
                        ? 'Voice Identity Verification Required'
                        : 'Speak a Voice Command (Simulated)'}
                    </div>

                    {state.scenarioFlags.aniUnverified ? (
                      <div className="space-y-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            triggerPatientOption('VERIFY_ANI_DOB_ZIP', 'DOB is March 14, 1984 and ZIP is 10001')
                          }
                          className="w-full min-h-[40px] rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 px-3 py-2 text-xs font-bold transition cursor-pointer"
                        >
                          “Verify DOB (03/14/1984) &amp; ZIP”
                        </button>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              triggerPatientOption('START_NEW_PATIENT_INTAKE', 'I am a new patient')
                            }
                            className="rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 px-2.5 py-2 text-[11px] font-semibold text-white cursor-pointer"
                          >
                            “I am a new patient”
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              triggerPatientOption('ESCALATE_REGISTRATION', 'Connect to Registration Desk')
                            }
                            className="rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 px-2.5 py-2 text-[11px] font-semibold text-white cursor-pointer"
                          >
                            “Registration Desk”
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 gap-1.5">
                          {[
                            { label: '“Check my Rx refill”', text: 'Can you check my Atorvastatin refill?' },
                            { label: '“Why $120 bill?”', text: 'Why was I charged $120 for my last visit?' },
                            { label: '“Book appointment”', text: 'I want to book an appointment.' },
                            { label: '“Cancel appointment”', text: 'Cancel my existing Cardiology appointment.' },
                            { label: '“Check insurance & PA”', text: 'Is my insurance active, and has my procedure been approved?' }
                          ].map((vp) => (
                            <button
                              key={vp.label}
                              type="button"
                              onClick={() => sendPatientFreeText(vp.text)}
                              className="rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 px-2.5 py-2 text-[11px] font-medium text-white transition cursor-pointer text-left"
                            >
                              {vp.label}
                            </button>
                          ))}
                        </div>

                        <div className="grid grid-cols-1 gap-1.5">
                          <button
                            type="button"
                            onClick={() => connectVoiceSpecialist('Connect me with a specialist.')}
                            className="w-full min-h-[40px] rounded-xl bg-[#00A8B5] hover:bg-[#008F9B] border border-cyan-300/60 px-3 py-2 text-xs font-bold text-white transition cursor-pointer flex items-center justify-between gap-2 shadow-sm"
                          >
                            <span>“Connect me with a specialist”</span>
                            <span className="rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-semibold">
                              Routes to: {latestWorkflow?.category ?? 'Scheduling'} →
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => requestCallback('Please arrange a callback within 15 minutes.')}
                            className="w-full min-h-[38px] rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 px-3 py-1.5 text-xs font-semibold text-white transition cursor-pointer flex items-center justify-between gap-2"
                          >
                            <span>“Request a callback”</span>
                            <span className="text-[10px] text-cyan-200">Within 15 min • Context attached</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Native Phone Keypad / Mute / Speaker / Transfer / End Call Controls */}
                <div className="space-y-3 pb-1">
                  <div className="grid grid-cols-4 gap-2 text-center">
                    <button
                      type="button"
                      onClick={() => setIsMuted((m) => !m)}
                      className={`flex flex-col items-center justify-center rounded-xl py-2.5 text-[10px] font-semibold border transition cursor-pointer ${
                        isMuted ? 'bg-white text-[#0B1E40] border-white' : 'bg-white/10 text-white border-white/15'
                      }`}
                    >
                      {isMuted ? <MicOff className="h-4 w-4 mb-1" /> : <Mic className="h-4 w-4 mb-1" />}
                      {isMuted ? 'Muted' : 'Mute'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveChannel('Web Chat')}
                      className="flex flex-col items-center justify-center rounded-xl py-2.5 text-[10px] font-semibold bg-white/10 text-white border border-white/15 hover:bg-white/20 cursor-pointer"
                    >
                      <Grid className="h-4 w-4 mb-1" />
                      Web View
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsSpeakerOn((s) => !s)}
                      className={`flex flex-col items-center justify-center rounded-xl py-2.5 text-[10px] font-semibold border transition cursor-pointer ${
                        isSpeakerOn ? 'bg-white/25 text-white border-cyan-300' : 'bg-white/10 text-white border-white/15'
                      }`}
                    >
                      <Volume2 className="h-4 w-4 mb-1" />
                      Speaker
                    </button>
                    <button
                      type="button"
                      onClick={() => connectVoiceSpecialist('Connect me with a specialist.')}
                      className="flex flex-col items-center justify-center rounded-xl py-2.5 text-[10px] font-semibold bg-[#0052CC] text-white border border-blue-400 hover:bg-blue-700 cursor-pointer"
                    >
                      <PhoneForwarded className="h-4 w-4 mb-1" />
                      Specialist
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={endCall}
                    className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold shadow-md transition cursor-pointer"
                  >
                    <PhoneOff className="h-4.5 w-4.5" />
                    End Voice Call
                  </button>
                </div>
              </div>
              )
            ) : (
            <>
            {/* Tab Content (Scroll isolated inside chatScrollRef) */}
            <div ref={chatScrollRef} className={`flex-1 overflow-y-auto ${isSmsMode ? 'bg-white' : 'bg-[#F4F6FA]'}`}>
              {effectiveTab === 'conversations' && (
                <div className="p-3.5 space-y-3">
                  {/* Compact 1-line Active Case Waitlist Pill (Web Chat) or Native SMS Header Notice */}
                  {isSmsMode ? (
                    <div className="text-center text-[10px] text-slate-500 pb-1 border-b border-slate-100">
                      Text Message • CareBridge Health (+1 800-555-0199) • Reply 1–3 or type naturally
                    </div>
                  ) : (
                    <div className="rounded-lg border border-blue-200 bg-blue-50/90 px-3 py-2 text-[11px] text-slate-800 flex items-center justify-between gap-2">
                      <span className="truncate">
                        <strong className="text-[#0B1E40]">Active Waitlist #{state.waitlistStatus.position}:</strong>{' '}
                        2 morning slots held for urgent cases • SMS alert active
                      </span>
                      <button
                        type="button"
                        onClick={() => setInspectorTab('previous')}
                        className="shrink-0 font-bold text-[#0052CC] hover:underline cursor-pointer"
                      >
                        History ({state.episodeHistory.length})
                      </button>
                    </div>
                  )}

                  {/* Active Case Messages */}
                  {state.messages.map((msg) => {
                    if (msg.sender === 'system') {
                      if (isSmsMode) {
                        return (
                          <div key={msg.id} className="text-center text-[10px] text-slate-400 px-4 py-0.5">
                            {msg.timestamp} — {msg.senderName}
                          </div>
                        );
                      }
                      return (
                        <div key={msg.id} className="flex justify-center">
                          <div className="rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-[11px] text-slate-800 text-center max-w-[94%]">
                            <div className="flex items-center justify-center gap-1.5 mb-0.5">
                              <span className="font-semibold text-slate-900">{msg.senderName}</span>
                              {msg.autonomy && <AutonomyBadge level={msg.autonomy} compact />}
                            </div>
                            <span>{msg.text}</span>
                          </div>
                        </div>
                      );
                    }

                    const isPatient = msg.sender === 'patient';
                    const smsVisibleOptions = msg.options ? msg.options.slice(0, 4) : [];
                    const hasRichCardInMsg = Boolean(
                      msg.appointmentCardId ||
                        msg.billingCardId ||
                        msg.eligibilityCard ||
                        msg.referralCardId ||
                        msg.pharmacyCardId ||
                        msg.verificationReceipt ||
                        msg.episodeHistoryCard
                    );

                    return (
                      <div key={msg.id} className={`flex flex-col ${isPatient ? 'items-end' : 'items-start'}`}>
                        <div className="flex items-center gap-1.5 mb-1 px-1">
                          <span className="text-[10px] font-medium text-slate-500">
                            {isSmsMode ? `${msg.timestamp}` : `${msg.senderName} • ${msg.channel} • ${msg.timestamp}`}
                          </span>
                          {!isSmsMode && msg.autonomy && !isPatient && (
                            <AutonomyBadge level={msg.autonomy} compact />
                          )}
                        </div>

                        {msg.emergencyBanner ? (
                          <div className="w-full rounded-xl border-2 border-red-600 bg-red-50 p-3.5 text-red-950 shadow-sm">
                            <div className="flex items-center gap-2 font-bold text-red-800 text-xs uppercase tracking-wide mb-1.5">
                              <ShieldAlert className="h-4 w-4 shrink-0" />
                              Emergency Safety Protocol — Call 911
                            </div>
                            <p className="text-xs leading-relaxed font-medium">{msg.text}</p>
                            <div className="mt-3">
                              <a
                                href="#emergency-911"
                                onClick={(e) => {
                                  e.preventDefault();
                                  alert('Simulated action: Dialing 911 Emergency Services.');
                                }}
                                className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
                              >
                                <PhoneCall className="h-4 w-4" />
                                Call 911 Immediately
                              </a>
                            </div>
                          </div>
                        ) : isSmsMode ? (
                          /* NATIVE PHONE SMS BUBBLE: plain text + numbered options (max 3), no rich HTML cards */
                          <div
                            className={`max-w-[84%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-snug ${
                              isPatient
                                ? 'bg-[#007AFF] text-white rounded-br-sm'
                                : msg.sender === 'staff'
                                ? 'bg-amber-100 text-slate-900 rounded-bl-sm'
                                : 'bg-[#E9E9EB] text-slate-900 rounded-bl-sm'
                            }`}
                          >
                            <p>{msg.text}</p>

                            {msg.secureDocLink && (
                              <div className="mt-2 rounded-xl bg-white/95 border border-blue-300 p-2.5 text-[11px] text-slate-900 space-y-1.5">
                                <div className="flex items-center gap-1.5 font-bold text-[#0052CC]">
                                  <Lock className="h-3.5 w-3.5 shrink-0" />
                                  {msg.secureDocLink.completed
                                    ? 'Secure Link Completed ✔'
                                    : 'Encrypted Secure Upload Link'}
                                </div>
                                <div className="font-mono text-[10px] text-slate-600 break-all">
                                  {msg.secureDocLink.url}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => openSecureDocModal(msg.secureDocLink!)}
                                  className="w-full min-h-[36px] rounded-lg bg-[#0052CC] hover:bg-[#0041A3] text-white font-semibold px-2.5 py-1.5 text-[11px] transition cursor-pointer"
                                >
                                  {msg.secureDocLink.completed
                                    ? 'View Submitted Receipt / Upload Another'
                                    : msg.secureDocLink.mode === 'new_patient_registration'
                                    ? 'Open Secure Onboarding Link →'
                                    : 'Open Secure Upload Link →'}
                                </button>
                              </div>
                            )}

                            {smsVisibleOptions.length > 0 && (
                              <div className="mt-2 pt-2 border-t border-slate-300/70 space-y-0.5 text-[12px]">
                                <div className="font-semibold text-slate-700">Reply with a number:</div>
                                {smsVisibleOptions.map((opt, idx) => (
                                  <div key={opt.id} className="text-slate-900">
                                    <strong>{idx + 1})</strong> {opt.label}
                                  </div>
                                ))}
                                {msg.options && msg.options.length > 4 && (
                                  <div className="text-[11px] text-slate-600 pt-0.5">
                                    + more slots in Web Chat
                                  </div>
                                )}
                              </div>
                            )}

                            {hasRichCardInMsg && (
                              <button
                                type="button"
                                onClick={() => setActiveChannel('Web Chat')}
                                className="mt-2 block text-[11px] font-semibold text-[#0052CC] underline cursor-pointer"
                              >
                                Open Web Chat to view card &amp; receipt →
                              </button>
                            )}
                          </div>
                        ) : (
                          /* WEB CHAT / VOICE RICH BUBBLE */
                          <div
                            className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed shadow-xs ${
                              isPatient
                                ? 'bg-[#0B1E40] text-white rounded-br-sm'
                                : msg.sender === 'staff'
                                ? 'bg-amber-50 border border-amber-300 text-slate-900 rounded-bl-sm'
                                : 'bg-white border border-slate-200 text-slate-900 rounded-bl-sm'
                            }`}
                          >
                            <p>{msg.text}</p>

                            {/* Encrypted Secure Document / Onboarding Link Card */}
                            {msg.secureDocLink && (
                              <div className="mt-3 rounded-xl border-2 border-[#0052CC]/30 bg-blue-50/70 p-3 text-xs text-slate-900 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-[#0B1E40] flex items-center gap-1.5">
                                    <Lock className="h-3.5 w-3.5 text-[#0052CC]" />
                                    {msg.secureDocLink.workflowTitle}
                                  </span>
                                  {msg.secureDocLink.reusedIdentity && (
                                    <span className="rounded-full bg-teal-100 border border-teal-300 px-2 py-0.5 text-[10px] font-bold text-teal-900 shrink-0">
                                      Session Reused ✔
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-700 leading-snug">
                                  {msg.secureDocLink.instructions}
                                </p>
                                <div className="text-[10px] text-slate-600 space-y-0.5">
                                  <div>
                                    <strong>Accepted Types:</strong> {msg.secureDocLink.requiredDocTypes.join(', ')}
                                  </div>
                                  <div>
                                    <strong>Formats:</strong> {msg.secureDocLink.allowedFormats} •{' '}
                                    <strong>Required:</strong> {msg.secureDocLink.mandatoryFieldLabel}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => openSecureDocModal(msg.secureDocLink!)}
                                  className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0041A3] text-white font-semibold px-3 py-2 text-xs transition cursor-pointer"
                                >
                                  <FileUp className="h-3.5 w-3.5" />
                                  {msg.secureDocLink.completed
                                    ? 'Submitted & Validated ✔ (Upload Another)'
                                    : msg.secureDocLink.mode === 'new_patient_registration'
                                    ? 'Open Secure Onboarding & Upload Link'
                                    : 'Open Secure Upload Link'}
                                </button>
                              </div>
                            )}

                            {/* Cross-Channel Prior Conversation Recognition Card (5-7 Days Later) */}
                            {msg.episodeHistoryCard && (
                              <div className="mt-3 rounded-xl border-2 border-[#5B47FB]/40 bg-indigo-50/70 p-3 text-xs text-slate-900 space-y-2">
                                <div className="flex items-center justify-between gap-2 border-b border-indigo-200 pb-1.5">
                                  <span className="font-bold text-[#0B1E40]">
                                    Prior Conversations Recognized (PT10245)
                                  </span>
                                  <span className="rounded-full bg-[#5B47FB] px-2 py-0.5 text-[10px] font-bold text-white">
                                    7-Day Memory
                                  </span>
                                </div>
                                <div className="space-y-1.5">
                                  {state.episodeHistory.map((ep) => (
                                    <div key={ep.id} className="rounded-lg bg-white border border-indigo-200 p-2">
                                      <div className="flex items-center justify-between gap-1">
                                        <span className="font-bold text-[#0B1E40]">
                                          {ep.dayLabel} • {ep.channel}
                                        </span>
                                        <span
                                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                            ep.status === 'Verified Resolved'
                                              ? 'bg-cyan-100 text-[#007A85]'
                                              : ep.status === 'Active Now'
                                              ? 'bg-indigo-100 text-[#5B47FB]'
                                              : 'bg-amber-100 text-amber-900'
                                          }`}
                                        >
                                          {ep.status}
                                        </span>
                                      </div>
                                      <div className="font-medium text-slate-800 mt-0.5">{ep.topic}</div>
                                      <div className="text-[11px] text-slate-600">{ep.outcome}</div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Verification Receipt Card */}
                            {msg.verificationReceipt && (
                              <div className="mt-3 rounded-xl border-2 border-[#00A8B5] bg-cyan-50/70 p-3 text-xs text-slate-900 space-y-1.5">
                                <div className="flex items-center justify-between gap-2 border-b border-cyan-200 pb-1.5">
                                  <span className="font-bold text-[#0B1E40] flex items-center gap-1.5">
                                    <Receipt className="h-4 w-4 text-[#00A8B5]" />
                                    {msg.verificationReceipt.title}
                                  </span>
                                  <span className="rounded-full bg-[#00A8B5] px-2 py-0.5 text-[10px] font-bold text-white">
                                    DONE
                                  </span>
                                </div>
                                <div>
                                  <span className="font-semibold text-slate-700">What was done:</span>{' '}
                                  {msg.verificationReceipt.whatWasDone}
                                </div>
                                <div>
                                  <span className="font-semibold text-slate-700">Confirmed by:</span>{' '}
                                  <span className="font-semibold text-[#008F9B]">{msg.verificationReceipt.confirmedBy}</span>
                                </div>
                                <div className="text-[11px] text-slate-600">
                                  Timestamp: {msg.verificationReceipt.timestamp} • ID: {msg.verificationReceipt.id}
                                </div>
                              </div>
                            )}

                            {/* Appointment Card */}
                            {msg.appointmentCardId && primaryAppt && (
                              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-slate-900">
                                <div className="flex items-center justify-between gap-2 mb-2">
                                  <span className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
                                    Appointment Record ({primaryAppt.ehrSource})
                                  </span>
                                  <span
                                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                      primaryAppt.status === 'Confirmed'
                                        ? 'bg-cyan-100 text-[#007A85]'
                                        : primaryAppt.status === 'Pending'
                                        ? 'bg-amber-100 text-amber-900'
                                        : 'bg-slate-200 text-slate-800'
                                    }`}
                                  >
                                    {primaryAppt.status}
                                  </span>
                                </div>
                                <div className="space-y-1 text-xs">
                                  <div className="font-semibold text-slate-900">{primaryAppt.provider}</div>
                                  <div className="text-slate-700">{primaryAppt.specialty}</div>
                                  <div className="font-semibold text-slate-900">{primaryAppt.dateTime}</div>
                                  <div className="text-slate-700">{primaryAppt.location}</div>
                                  <div className="text-[11px] text-[#008F9B] font-semibold pt-0.5">
                                    {primaryAppt.verificationSource}
                                  </div>
                                </div>
                                {primaryAppt.status !== 'Cancelled' && (
                                  <div className="mt-2.5 flex gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        triggerPatientOption('SHOW_OTHER_SLOTS', 'Reschedule appointment')
                                      }
                                      className="min-h-[44px] flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
                                    >
                                      Reschedule
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => cancelAppointment(primaryAppt.id)}
                                      className="min-h-[44px] flex-1 rounded-lg border border-red-300 bg-white px-2.5 py-2 text-xs font-semibold text-red-800 hover:bg-red-50 cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Pharmacy Card */}
                            {msg.pharmacyCardId && (
                              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
                                <div className="flex items-center justify-between">
                                  <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                                    <Pill className="h-3.5 w-3.5 text-[#0052CC]" />
                                    {state.refill.medication}
                                  </span>
                                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                                    {state.refill.status}
                                  </span>
                                </div>
                                <div className="text-slate-700">Pharmacy: {state.refill.pharmacy}</div>
                                <div className="text-slate-600">Last updated: {state.refill.lastUpdated}</div>
                              </div>
                            )}

                            {/* Billing Breakdown Card */}
                            {msg.billingCardId && (
                              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-1.5">
                                <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                                  <span className="font-semibold text-slate-900">Statement Breakdown</span>
                                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                                    {state.billing.status}
                                  </span>
                                </div>
                                <div className="flex justify-between text-slate-700">
                                  <span>Visit Date</span>
                                  <span className="font-medium text-slate-900">{state.billing.visitDate}</span>
                                </div>
                                <div className="flex justify-between text-slate-700">
                                  <span>Total Charge</span>
                                  <span>${state.billing.totalCharge.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-[#008F9B] font-medium">
                                  <span>Insurance Adjustment</span>
                                  <span>-${state.billing.insuranceAdjustment.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-1">
                                  <span>Patient Responsibility</span>
                                  <span>${state.billing.patientResponsibility.toFixed(2)}</span>
                                </div>
                              </div>
                            )}

                            {/* Inline Journey 4: Eligibility & Prior Auth Status Card */}
                            {msg.eligibilityCard && (
                              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-2">
                                <div>
                                  <div className="flex items-center justify-between">
                                    <span className="font-semibold text-slate-900">{state.eligibility.payer}</span>
                                    <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-[10px] font-bold text-[#007A85]">
                                      {state.eligibility.status}
                                    </span>
                                  </div>
                                  <div className="text-slate-600 text-[11px]">
                                    {state.eligibility.coveragePeriod} • Verified {state.eligibility.lastVerified}
                                  </div>
                                </div>
                                <div className="border-t border-slate-200 pt-2">
                                  <div className="flex items-center justify-between">
                                    <span className="font-semibold text-slate-900">
                                      Prior Auth: {state.priorAuth.procedure}
                                    </span>
                                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                                      {state.priorAuth.status}
                                    </span>
                                  </div>
                                  <div className="text-slate-700 mt-1">
                                    <span className="font-semibold">Missing:</span> {state.priorAuth.missingItem}
                                  </div>
                                  <div className="text-slate-700">
                                    <span className="font-semibold">Next:</span> {state.priorAuth.nextAction}
                                  </div>
                                </div>
                              </div>
                            )}

                            {/* Inline Journey 5: Referral Status Card */}
                            {msg.referralCardId && (
                              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="font-semibold text-slate-900">
                                    Referral: {state.referral.receivingDepartment}
                                  </span>
                                  <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-[#0052CC]">
                                    {state.referral.status}
                                  </span>
                                </div>
                                <div className="text-slate-700">
                                  From: {state.referral.referringProvider} • Review: {state.referral.reviewStatus}
                                </div>
                                <div className="grid grid-cols-4 gap-1 pt-1">
                                  {['Sent', 'Received', 'Review', 'Scheduled'].map((step, idx) => (
                                    <div key={step} className="text-center">
                                      <div
                                        className={`h-1.5 rounded-full mb-1 ${
                                          idx <= 1 ? 'bg-[#00A8B5]' : idx === 2 ? 'bg-amber-500' : 'bg-slate-200'
                                        }`}
                                      />
                                      <span className="text-[10px] text-slate-700 font-medium">{step}</span>
                                    </div>
                                  ))}
                                </div>
                                <div className="text-[11px] text-slate-700">
                                  Next step: {state.referral.expectedNextAction}
                                </div>
                              </div>
                            )}

                            {/* Human Handoff Card */}
                            {msg.handoffCardId && (
                              <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs space-y-1 text-amber-950">
                                <div className="font-bold flex items-center gap-1.5">
                                  <UserCheck className="h-3.5 w-3.5 text-amber-800" />
                                  Context Packet Sent to Staff Queue
                                </div>
                                <p className="text-[11px] text-amber-900">
                                  Included: Verified ID ({state.patient.patientId}), Resolution Ledger, EHR-A responses, and recommended next action.
                                </p>
                              </div>
                            )}

                            {msg.backendSteps && (
                              <div className="mt-3">
                                <BackendExecutionPanel steps={msg.backendSteps} compact />
                              </div>
                            )}
                          </div>
                        )}

                        {/* Rich Interactive Buttons shown ONLY in Web Chat / Voice (SMS uses numbered replies) */}
                        {!isSmsMode && msg.options && msg.options.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-2 max-w-[94%]">
                            {msg.options.map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => triggerPatientOption(opt.actionType, opt.label, opt.payload)}
                                className={`min-h-[44px] rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer shadow-xs ${
                                  opt.variant === 'primary'
                                    ? 'bg-[#0052CC] text-white hover:bg-[#0041A3]'
                                    : 'bg-white border border-slate-300 text-slate-900 hover:bg-slate-100'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {effectiveTab === 'appointments' && (
                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#0B1E40]">Your Appointments</h2>
                    <span className="text-[11px] font-medium text-slate-600">Cross-EHR Synced</span>
                  </div>
                  {state.appointments.map((appt) => (
                    <div key={appt.id} className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-slate-900">{appt.provider}</div>
                          <div className="text-xs text-slate-600">
                            {appt.specialty} • {appt.ehrSource}
                          </div>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            appt.status === 'Confirmed'
                              ? 'bg-cyan-100 text-[#007A85]'
                              : appt.status === 'Pending'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-slate-200 text-slate-800'
                          }`}
                        >
                          {appt.status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-900 font-semibold">{appt.dateTime}</div>
                      <div className="text-xs text-slate-700">{appt.location}</div>
                      {appt.verificationSource && (
                        <div className="text-[11px] text-[#008F9B] font-semibold flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {appt.verificationSource}
                        </div>
                      )}
                      {appt.isPrimary && appt.status !== 'Cancelled' && (
                        <div className="pt-1 flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab('conversations');
                              triggerPatientOption('SHOW_OTHER_SLOTS', 'Show me other appointment options');
                            }}
                            className="min-h-[44px] flex-1 rounded-lg border border-slate-300 bg-slate-50 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
                          >
                            Reschedule
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab('conversations');
                              setInspectorTab('active');
                              cancelAppointment(appt.id);
                            }}
                            className="min-h-[44px] flex-1 rounded-lg border border-red-300 bg-red-50 py-2 text-xs font-semibold text-red-800 hover:bg-red-100 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {effectiveTab === 'requests' && (
                <div className="p-4 space-y-3">
                  <div className="rounded-xl border-2 border-[#00A8B5] bg-cyan-50/60 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#0B1E40] uppercase tracking-wide">
                        Resolution Ledger (Verified Items)
                      </span>
                      <span className="text-[11px] font-bold text-[#008F9B]">
                        {state.resolutionLedger.length} verified
                      </span>
                    </div>
                    {state.resolutionLedger.map((item) => (
                      <div key={item.id} className="rounded-lg bg-white border border-cyan-200 p-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#0B1E40]">✔ {item.category}</span>
                          <AutonomyBadge level={item.autonomy} compact />
                        </div>
                        <div className="text-slate-800 mt-0.5">{item.summary}</div>
                        <div className="text-[10px] text-slate-600 mt-0.5">
                          Confirmed by {item.verifiedBy} • {item.timestamp}
                        </div>
                      </div>
                    ))}
                  </div>

                  <h2 className="text-sm font-bold text-[#0B1E40] pt-1">
                    Cross-Channel Memory (5–7 Day History)
                  </h2>
                  {state.episodeHistory.map((ep) => (
                    <div key={ep.id} className="rounded-xl border border-indigo-200 bg-white p-3 text-xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#0B1E40]">
                          {ep.dayLabel} • {ep.channel}
                        </span>
                        <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-[#5B47FB]">
                          {ep.status}
                        </span>
                      </div>
                      <div className="font-semibold text-slate-800">{ep.topic}</div>
                      <div className="text-[11px] text-slate-600">{ep.outcome}</div>
                      <div className="space-y-1 pt-1.5 border-t border-slate-100">
                        {ep.transcript.map((line, i) => (
                          <div key={i} className="text-[11px] text-slate-700">
                            <strong className="text-[#0B1E40]">{line.senderName}:</strong> {line.text}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}

                  <h2 className="text-sm font-bold text-[#0B1E40] pt-1">Active Workflows</h2>
                  {sarahWorkflows.map((wf) => (
                    <div key={wf.id} className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">{wf.category}</span>
                        <div className="flex items-center gap-1.5">
                          <AutonomyBadge level={wf.autonomy} compact />
                          <WorkflowStateBadge state={wf.state} compact />
                        </div>
                      </div>
                      <p className="text-xs text-slate-700">{wf.aiSummary}</p>
                      <div className="text-[11px] text-slate-600">
                        {wf.ehrSource} • {wf.channel} • Updated: {wf.updatedAt}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {effectiveTab === 'profile' && (
                <div className="p-4 space-y-3">
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                    <strong>Synthetic data, simulated integrations:</strong> All patient, clinical, billing, and payer details below are fictional.
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <div>
                        <div className="text-sm font-bold text-slate-900">{state.patient.name}</div>
                        <div className="text-slate-600">Patient ID: {state.patient.patientId}</div>
                      </div>
                      <span className="rounded-full bg-cyan-100 px-2.5 py-0.5 text-[11px] font-bold text-[#007A85]">
                        Verified
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-y-2 text-slate-700">
                      <span>Date of Birth</span>
                      <span className="font-semibold text-slate-900">{state.patient.dob}</span>
                      <span>Primary EHR</span>
                      <span className="font-semibold text-slate-900">{state.patient.ehrInstance}</span>
                      <span>Existing Provider</span>
                      <span className="font-semibold text-slate-900">{state.patient.existingProvider}</span>
                      <span>Preferred Location</span>
                      <span className="font-semibold text-slate-900">{state.patient.preferredLocation}</span>
                      <span>Preferred Channel</span>
                      <span className="font-semibold text-slate-900">{state.patient.preferredChannel}</span>
                      <span>Preferred Timing</span>
                      <span className="font-semibold text-slate-900">{state.patient.preferredTiming}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Web Chat Department Escalation Bar (Mirrors Voice Specialist Escalation) */}
            {effectiveTab === 'conversations' && !isSmsMode && (
              <div className="border-t border-indigo-200 bg-indigo-50/70 px-2.5 py-1.5 flex items-center gap-1.5 shrink-0">
                <select
                  value={webEscalateDept}
                  onChange={(e) => setWebEscalateDept(e.target.value)}
                  aria-label="Select department to escalate Web Chat"
                  className="flex-1 min-w-0 rounded-lg border border-indigo-300 bg-white px-2 py-1 text-[10px] font-semibold text-slate-800"
                >
                  <option value="Billing Specialist Team">Billing Department</option>
                  <option value="Cardiology Scheduling Team">Scheduling Department</option>
                  <option value="Prior Authorization Team">Prior Auth Department</option>
                  <option value="Pharmacy Coordination Team">Pharmacy Department</option>
                  <option value="Cardiology Triage Team">Cardiology Triage RN</option>
                  <option value="Registration & Identity Team">Registration &amp; Identity</option>
                </select>
                <button
                  type="button"
                  onClick={() =>
                    connectWebChatSpecialist(
                      `Escalate this Web Chat to ${webEscalateDept}.`,
                      webEscalateDept
                    )
                  }
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-[#0052CC] hover:bg-[#0041A3] px-2.5 py-1.5 text-[10px] font-bold text-white cursor-pointer"
                >
                  <PhoneForwarded className="h-3 w-3" />
                  Escalate Dept
                </button>
              </div>
            )}

            {/* Native SMS Keyboard Smart-Reply Bar (1, 2, 3) when in SMS mode */}
            {effectiveTab === 'conversations' && isSmsMode && latestMessageWithOptions?.options && (
              <div className="border-t border-slate-200 bg-slate-100 px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto shrink-0">
                <span className="text-[10px] font-semibold text-slate-500 shrink-0 mr-1">
                  SMS Reply:
                </span>
                {latestMessageWithOptions.options.slice(0, 3).map((opt, idx) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => sendPatientFreeText(String(idx + 1))}
                    className="rounded-full border border-slate-300 bg-white px-3 py-1 text-[11px] font-semibold text-[#007AFF] hover:bg-blue-50 transition cursor-pointer shrink-0"
                  >
                    {idx + 1}
                  </button>
                ))}
                {latestMessageWithOptions.options.length > 3 && (
                  <button
                    type="button"
                    onClick={() => setActiveChannel('Web Chat')}
                    className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-[#0052CC] hover:bg-blue-100 cursor-pointer shrink-0"
                  >
                    All options on Web →
                  </button>
                )}
              </div>
            )}

            {/* Message Input + Quick Initiate Call Button */}
            {effectiveTab === 'conversations' && (
              <form onSubmit={handleSend} className="border-t border-slate-200 bg-white p-2.5 flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={initiateCall}
                  title="Initiate Voice Call"
                  aria-label="Initiate Voice Call"
                  className="flex h-[44px] w-[44px] items-center justify-center rounded-xl border border-cyan-300 bg-cyan-50 text-[#008F9B] hover:bg-cyan-100 transition cursor-pointer shrink-0"
                >
                  <PhoneCall className="h-4 w-4" />
                </button>
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={isSmsMode ? 'Text Message (reply 1, 2, 3 or type)...' : `Message via ${state.activeChannel}...`}
                  aria-label="Message input"
                  className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-500 focus:border-[#0052CC] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Send message"
                  className="flex h-[44px] w-[44px] items-center justify-center rounded-xl bg-[#0052CC] text-white hover:bg-[#0041A3] transition cursor-pointer shrink-0"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            )}

            {/* Portal Bottom Navigation — ONLY shown in Web Chat (never on native SMS or Voice Call) */}
            {!isSmsMode && (
              <nav className="grid grid-cols-4 border-t border-slate-200 bg-white shrink-0">
                {(
                  [
                    { id: 'conversations', label: 'Conversations', icon: MessageSquare },
                    { id: 'appointments', label: 'Appointments', icon: Calendar },
                    { id: 'requests', label: 'Ledger & Tasks', icon: ClipboardList },
                    { id: 'profile', label: 'Profile', icon: User }
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = effectiveTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`min-h-[48px] flex flex-col items-center justify-center py-2 text-[10px] font-semibold transition cursor-pointer ${
                        active ? 'text-[#0052CC] bg-blue-50' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="h-4 w-4 mb-0.5" />
                      {item.label}
                    </button>
                  );
                })}
              </nav>
            )}
            </>
            )}
          </div>
        </div>

        {/* Right Side: Clean Tabbed Side Panel (Active Case | Previous Cases | Resolution Ledger) */}
        {showInspector && (
          <div className="lg:col-span-7 space-y-4">
            {/* Side Panel Navigation Tabs */}
            <div className="rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setInspectorTab('active')}
                className={`flex-1 min-h-[40px] rounded-lg px-3 py-2 text-xs font-bold transition cursor-pointer ${
                  inspectorTab === 'active'
                    ? 'bg-[#0052CC] text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                Active Case &amp; Triggers
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab('previous')}
                className={`flex-1 min-h-[40px] rounded-lg px-3 py-2 text-xs font-bold transition cursor-pointer ${
                  inspectorTab === 'previous'
                    ? 'bg-[#5B47FB] text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                Previous Cases ({state.episodeHistory.length})
              </button>
              <button
                type="button"
                onClick={() => setInspectorTab('ledger')}
                className={`flex-1 min-h-[40px] rounded-lg px-3 py-2 text-xs font-bold transition cursor-pointer ${
                  inspectorTab === 'ledger'
                    ? 'bg-[#00A8B5] text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                Resolution Ledger ({state.resolutionLedger.length})
              </button>
            </div>

            {/* SIDE TAB 2: PREVIOUS CASES (5-7 Days • SMS -> IVR/Voice -> Chatbot) */}
            {inspectorTab === 'previous' && (
              <div className="rounded-2xl border border-indigo-200 bg-white p-4 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-[#0B1E40]">
                      Previous Cases (5–7 Days • SMS → IVR/Voice → Chatbot)
                    </h2>
                    <p className="text-[11px] text-slate-600">
                      Kept cleanly on the side so your active conversation stays focused. Click any past case to read its transcript.
                    </p>
                  </div>
                  <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-xs font-bold text-[#5B47FB]">
                    {state.episodeHistory.length} Episodes
                  </span>
                </div>

                <div className="space-y-2.5">
                  {state.episodeHistory.map((ep) => {
                    const isOpen = expandedEpisodeId === ep.id;
                    return (
                      <div key={ep.id} className="rounded-xl border border-indigo-200 bg-indigo-50/30 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setExpandedEpisodeId(isOpen ? null : ep.id)}
                          className="w-full px-3.5 py-3 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-indigo-50/70 transition cursor-pointer"
                        >
                          <div className="text-xs">
                            <span className="font-bold text-[#0B1E40]">
                              #{state.episodeHistory.indexOf(ep) + 1} • {ep.dayLabel} ({ep.dateLabel}) • {ep.channel}
                            </span>
                            <div className="font-medium text-slate-800 mt-0.5">{ep.topic}</div>
                            <div className="text-[11px] text-slate-600 mt-0.5">{ep.aiSummary}</div>
                          </div>
                          <span className="rounded bg-white border border-indigo-200 px-2.5 py-1 text-[10px] font-bold text-[#5B47FB]">
                            {isOpen ? 'Hide Transcript ▲' : 'View Transcript ▼'}
                          </span>
                        </button>

                        {isOpen && (
                          <div className="border-t border-indigo-100 bg-white p-3.5 space-y-2 text-xs">
                            <div className="text-[11px] text-slate-600">
                              <strong>Context Carried:</strong> {ep.contextCarried}
                            </div>
                            <div className="space-y-1.5">
                              {ep.transcript.map((line, idx) => (
                                <div
                                  key={idx}
                                  className={`rounded-lg px-3 py-2 text-[11px] border ${
                                    line.sender === 'patient'
                                      ? 'bg-blue-50/60 border-blue-200 text-slate-900'
                                      : line.sender === 'system'
                                      ? 'bg-slate-100 border-slate-200 text-slate-700'
                                      : 'bg-cyan-50/60 border-cyan-200 text-slate-900'
                                  }`}
                                >
                                  <div className="flex items-center justify-between text-[10px] font-bold text-slate-600 mb-0.5">
                                    <span>{line.senderName}</span>
                                    <span>{line.timestamp}</span>
                                  </div>
                                  <p>{line.text}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SIDE TAB 3: RESOLUTION LEDGER & WAITLIST TRANSPARENCY */}
            {inspectorTab === 'ledger' && (
              <div className="space-y-4">
                <div className="rounded-2xl border-2 border-[#00A8B5] bg-white p-4 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#00A8B5] text-white">
                        <FileCheck2 className="h-4 w-4" />
                      </div>
                      <div>
                        <h2 className="text-sm font-bold text-[#0B1E40]">
                          Resolution Ledger — Independently Verified Outcomes
                        </h2>
                        <p className="text-[11px] text-slate-600">
                          Nothing appears here until the underlying EHR, pharmacy, or billing system confirms state.
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-cyan-100 border border-cyan-300 px-2.5 py-0.5 text-xs font-bold text-[#007A85]">
                      {state.resolutionLedger.length} Verified
                    </span>
                  </div>

                  <div className="space-y-2">
                    {state.resolutionLedger.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-200 bg-cyan-50/50 px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-start gap-2.5">
                          <CheckCircle2 className="h-4 w-4 text-[#00A8B5] shrink-0 mt-0.5" />
                          <div>
                            <div className="font-bold text-slate-900">
                              {item.category}: <span className="font-medium">{item.summary}</span>
                            </div>
                            <div className="text-[11px] text-slate-600 mt-0.5">
                              Confirmed by <strong>{item.verifiedBy}</strong> • {item.timestamp}
                            </div>
                          </div>
                        </div>
                        <AutonomyBadge level={item.autonomy} compact />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-blue-200 bg-blue-50/80 p-4 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#0B1E40] flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-[#0052CC]" />
                      Access That Explains Itself (Waitlist Status)
                    </span>
                    <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-[#0052CC]">
                      #{state.waitlistStatus.position} in line
                    </span>
                  </div>
                  <p className="text-slate-800">
                    You’re <strong>3rd</strong> for the next {state.waitlistStatus.specialty} opening. {state.waitlistStatus.reasonForWait} {state.waitlistStatus.whatIsBeingDone} {state.waitlistStatus.notificationPlan}
                  </p>
                </div>
              </div>
            )}

            {/* SIDE TAB 1: ACTIVE CASE & TRIGGERS */}
            {inspectorTab === 'active' && (
              <div className="space-y-4">
                <BackendExecutionPanel
                  steps={state.activeExecutionSteps}
                  title="Active Case — Live Backend Execution & Autonomy Gates"
                />

                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#0052CC]" />
                    <h2 className="text-sm font-bold text-[#0B1E40]">
                      Quick Actions &amp; Omnichannel Triggers
                    </h2>
                  </div>

                  {/* Quick Actions Sub-Tabs */}
                  <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => setQuickActionTab('existing_patient')}
                      className={`flex-1 min-h-[36px] rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                        quickActionTab === 'existing_patient'
                          ? 'bg-[#0052CC] text-white shadow-xs'
                          : 'text-slate-700 hover:bg-white'
                      }`}
                    >
                      Patient (Existing) Initiated
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickActionTab('identity_new')}
                      className={`flex-1 min-h-[36px] rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                        quickActionTab === 'identity_new'
                          ? 'bg-[#5B47FB] text-white shadow-xs'
                          : 'text-slate-700 hover:bg-white'
                      }`}
                    >
                      New Patient &amp; Identity
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickActionTab('system_triggers')}
                      className={`flex-1 min-h-[36px] rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                        quickActionTab === 'system_triggers'
                          ? 'bg-[#0B1E40] text-white shadow-xs'
                          : 'text-slate-700 hover:bg-white'
                      }`}
                    >
                      Proactive &amp; Fallbacks
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {quickActionTab === 'existing_patient' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('conversations');
                            simulateExistingPatientSession();
                          }}
                          className="min-h-[44px] text-left rounded-xl border border-[#0052CC]/40 bg-blue-50/70 p-3 hover:border-[#0052CC] transition cursor-pointer sm:col-span-2"
                        >
                          <div className="text-xs font-bold text-[#0052CC] flex items-center gap-1.5">
                            <UserCheck className="h-4 w-4" />
                            Existing Patient: Start New Inbound Session
                          </div>
                          <p className="text-[11px] text-slate-700 mt-0.5">
                            Verified once (Sarah PT10245) → initiates fresh session reusing history &amp; preferences cleanly.
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('conversations');
                            initiateCall();
                          }}
                          className="min-h-[44px] text-left rounded-xl border border-blue-200 bg-blue-50/50 p-3 hover:border-[#0052CC] transition cursor-pointer"
                        >
                          <div className="text-xs font-bold text-[#0052CC] flex items-center gap-1.5">
                            <PhoneCall className="h-4 w-4" />
                            Initiate Live Voice Call
                          </div>
                          <p className="text-[11px] text-slate-700 mt-0.5">
                            Switch into Voice AI with full SMS &amp; Web Chat context.
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('conversations');
                            simulateMultiDayReturn();
                          }}
                          className="min-h-[44px] text-left rounded-xl border border-[#5B47FB]/40 bg-indigo-50/60 p-3 hover:border-[#5B47FB] transition cursor-pointer"
                        >
                          <div className="text-xs font-bold text-[#4338CA] flex items-center gap-1.5">
                            <Clock className="h-4 w-4" />
                            Simulate Day +6 Return
                          </div>
                          <p className="text-[11px] text-slate-700 mt-0.5">
                            SMS → IVR/Voice → Web Chatbot continuation.
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('conversations');
                            requestVerifiedPatientDocuments('Prior Authorization');
                          }}
                          className="min-h-[44px] text-left rounded-xl border border-cyan-200 bg-cyan-50/70 p-3 hover:border-[#00A8B5] transition cursor-pointer"
                        >
                          <div className="text-xs font-bold text-[#0B1E40] flex items-center gap-1.5">
                            <FileUp className="h-4 w-4 text-[#007A85]" />
                            Verified Patient: Secure Doc Link
                          </div>
                          <p className="text-[11px] text-slate-700 mt-0.5">
                            Reuses PT10245 session (no re-verify) → sends encrypted upload link.
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('conversations');
                            triggerAsyncCallbackReceipt();
                          }}
                          className="min-h-[44px] text-left rounded-xl border border-cyan-200 bg-cyan-50/50 p-3 hover:border-[#00A8B5] transition cursor-pointer"
                        >
                          <div className="text-xs font-bold text-[#007A85] flex items-center gap-1.5">
                            <Receipt className="h-4 w-4" />
                            Journey 7: Verification Receipt
                          </div>
                          <p className="text-[11px] text-slate-700 mt-0.5">
                            Async EHR-B → EHR-A lab sync returns “Done”.
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('conversations');
                            simulateConcurrentSmsAndVoice();
                          }}
                          className="min-h-[44px] text-left rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 hover:border-emerald-500 transition cursor-pointer sm:col-span-2"
                        >
                          <div className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                            <PhoneCall className="h-4 w-4" />
                            Simulate Concurrent SMS + Voice (Dual-Active in Operations)
                          </div>
                          <p className="text-[11px] text-slate-700 mt-0.5">
                            Patient messages on SMS while on a live Voice call; Operations sees Dual-Active (SMS + Voice) &amp; Episode History updates live.
                          </p>
                        </button>
                      </>
                    )}

                    {quickActionTab === 'identity_new' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('conversations');
                            simulateNewPatient();
                          }}
                          className="min-h-[44px] text-left rounded-xl border border-sky-200 bg-sky-50/60 p-3 hover:border-sky-500 transition cursor-pointer"
                        >
                          <div className="text-xs font-bold text-[#0B1E40] flex items-center gap-1.5">
                            <User className="h-4 w-4 text-sky-700" />
                            New Patient (Fresh Session + Link)
                          </div>
                          <p className="text-[11px] text-slate-700 mt-0.5">
                            Clears thread → 0 EHR matches → Secure Onboarding &amp; booking intake.
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('conversations');
                            simulateUnverifiedAni('SMS');
                          }}
                          className="min-h-[44px] text-left rounded-xl border border-amber-200 bg-amber-50/50 p-3 hover:border-amber-500 transition cursor-pointer"
                        >
                          <div className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                            <ShieldAlert className="h-4 w-4 text-amber-700" />
                            Unverified ANI on SMS
                          </div>
                          <p className="text-[11px] text-slate-700 mt-0.5">
                            Unknown sender → 403 PHI Lock → DOB+ZIP challenge (1/2/3).
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('conversations');
                            simulateUnverifiedAni('Voice');
                          }}
                          className="min-h-[44px] text-left rounded-xl border border-amber-200 bg-amber-50/50 p-3 hover:border-amber-500 transition cursor-pointer"
                        >
                          <div className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                            <PhoneCall className="h-4 w-4 text-amber-700" />
                            Unverified ANI on Voice
                          </div>
                          <p className="text-[11px] text-slate-700 mt-0.5">
                            Unrecognized Caller ID → Voice 2FA challenge or Registration desk.
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('conversations');
                            simulateIdentityConflict();
                          }}
                          className="min-h-[44px] text-left rounded-xl border border-red-200 bg-red-50/40 p-3 hover:border-red-400 transition cursor-pointer"
                        >
                          <div className="text-xs font-bold text-red-900 flex items-center gap-1.5">
                            <AlertTriangle className="h-4 w-4 text-red-700" />
                            Multi-EHR Identity Conflict
                          </div>
                          <p className="text-[11px] text-slate-700 mt-0.5">
                            2 conflicting profiles across EHR-A &amp; EHR-B → Write Lock.
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('conversations');
                            triggerStepUpVerification('Session timeout / high-risk change policy');
                          }}
                          className="min-h-[44px] text-left rounded-xl border border-slate-200 bg-slate-50 p-3 hover:border-slate-400 transition cursor-pointer sm:col-span-2"
                        >
                          <div className="text-xs font-bold text-[#0B1E40] flex items-center gap-1.5">
                            <Lock className="h-4 w-4 text-slate-700" />
                            Session Expiry / Step-Up Verification Policy
                          </div>
                          <p className="text-[11px] text-slate-700 mt-0.5">
                            Fresh verification ONLY on expiry, new session, or risk policy.
                          </p>
                        </button>
                      </>
                    )}

                    {quickActionTab === 'system_triggers' && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('conversations');
                          triggerVoiceFallback();
                        }}
                        className="min-h-[44px] text-left rounded-xl border border-slate-200 bg-slate-50 p-3 hover:border-[#0B1E40] transition cursor-pointer sm:col-span-2"
                      >
                        <div className="text-xs font-bold text-[#0B1E40] flex items-center gap-1.5">
                          <PhoneForwarded className="h-4 w-4" />
                          2h SMS Silence → Voice AI CCaaS Warm Transfer
                        </div>
                        <p className="text-[11px] text-slate-700 mt-0.5">
                          System places outbound Voice AI call after 2h SMS non-response &amp; warm-transfers full context to Staff Desk.
                        </p>
                      </button>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <h2 className="text-sm font-bold text-[#0B1E40] mb-2.5">
                    Continue Active Case (Click to Send)
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {journeyPrompts.map((jp) => (
                      <button
                        key={jp.label}
                        type="button"
                        onClick={() => {
                          setActiveTab('conversations');
                          sendPatientFreeText(jp.text);
                        }}
                        className="min-h-[44px] text-left rounded-lg border border-slate-200 bg-slate-50 p-2.5 hover:border-[#0052CC] hover:bg-blue-50/40 transition cursor-pointer"
                      >
                        <div className="text-xs font-semibold text-[#0B1E40]">{jp.label}</div>
                        <div className="text-[11px] text-slate-600 line-clamp-1 mt-0.5">“{jp.text}”</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-700" />
                    <h2 className="text-sm font-bold text-[#0B1E40]">
                      4 Live Safety &amp; Recovery Edge Cases
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {liveEdgeScenarios.map((sc) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => {
                          setActiveTab('conversations');
                          triggerEdgeScenario(sc.id);
                        }}
                        className="min-h-[44px] text-left rounded-lg border border-slate-200 bg-white p-2.5 hover:border-amber-500 hover:bg-amber-50/50 transition cursor-pointer"
                      >
                        <div className="text-xs font-bold text-slate-900">{sc.title}</div>
                        <div className="text-[11px] text-slate-600 mt-0.5">{sc.desc}</div>
                      </button>
                    ))}
                  </div>

                  <div className="border-t border-slate-200 pt-3">
                    <div className="text-xs font-bold text-slate-800 mb-2">
                      Policy-Engine Behaviors (Enforced by Gateway)
                    </div>
                    <div className="space-y-1.5">
                      {POLICY_ENGINE_BEHAVIORS.map((pb) => (
                        <div
                          key={pb.scenario}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-[11px]"
                        >
                          <div>
                            <span className="font-bold text-slate-900">{pb.scenario}:</span>{' '}
                            <span className="text-slate-700">{pb.rule}</span>
                          </div>
                          <AutonomyBadge level={pb.autonomy} compact />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Secure Document & Profile Onboarding Modal (keyed so state initializes per link without effect) */}
      {state.activeSecureDocModal && (
        <SecureDocumentPortalModal
          key={state.activeSecureDocModal.tokenId}
          request={state.activeSecureDocModal}
          patient={state.patient}
          onClose={closeSecureDocModal}
          onSubmit={submitSecureDocAndProfile}
        />
      )}
    </div>
  );
};

interface SecureDocumentPortalModalProps {
  request: SecureDocLinkRequest;
  patient: PatientProfile;
  onClose: () => void;
  onSubmit: (payload: {
    mode: 'verified_patient' | 'new_patient_registration';
    docType: SecureDocumentType;
    fileName: string;
    mandatoryFieldLabel: string;
    mandatoryFieldValue: string;
    fullName?: string;
    dob?: string;
    email?: string;
    consentAccepted: boolean;
  }) => void;
}

const SecureDocumentPortalModal: React.FC<SecureDocumentPortalModalProps> = ({
  request,
  patient,
  onClose,
  onSubmit
}) => {
  const [docType, setDocType] = useState<SecureDocumentType>(request.requiredDocTypes[0] ?? 'Medical Report');
  const [docFileName, setDocFileName] = useState(
    request.mode === 'new_patient_registration'
      ? 'bluecross-insurance-front-back.png'
      : 'cardiology-echo-report-dec2026.pdf'
  );
  const [docMandatoryValue, setDocMandatoryValue] = useState(
    request.mode === 'new_patient_registration'
      ? 'BlueCross PPO • Member #BC-882910'
      : 'Dr. Emily Carter / PA-44109'
  );
  const [npFullName, setNpFullName] = useState('Alex Rivera');
  const [npDob, setNpDob] = useState('06/22/1989');
  const [npEmail, setNpEmail] = useState('alex.rivera@example.com');
  const [docConsentAccepted, setDocConsentAccepted] = useState(true);
  const [docValidationError, setDocValidationError] = useState<string | null>(null);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-[#0B1E40] to-[#0052CC] px-5 py-4 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Lock className="h-5 w-5 text-cyan-300 shrink-0" />
            <div>
              <h2 className="text-sm font-bold">{request.workflowTitle}</h2>
              <p className="text-[11px] text-cyan-100 font-mono">{request.url}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white cursor-pointer"
            aria-label="Close secure portal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const ext = docFileName.trim().split('.').pop()?.toLowerCase() ?? '';
            if (!['pdf', 'jpg', 'jpeg', 'png'].includes(ext)) {
              setDocValidationError('Unsupported file format. Please upload PDF, JPG, or PNG (max 10 MB).');
              return;
            }
            if (!docMandatoryValue.trim()) {
              setDocValidationError(`Please provide: ${request.mandatoryFieldLabel}.`);
              return;
            }
            if (request.mode === 'new_patient_registration' && (!npFullName.trim() || !npDob.trim())) {
              setDocValidationError('Please enter your Full Name and Date of Birth to complete your profile.');
              return;
            }
            if (!docConsentAccepted) {
              setDocValidationError('Please confirm authorization & encryption consent.');
              return;
            }
            onSubmit({
              mode: request.mode,
              docType,
              fileName: docFileName.trim(),
              mandatoryFieldLabel: request.mandatoryFieldLabel,
              mandatoryFieldValue: docMandatoryValue.trim(),
              fullName: npFullName,
              dob: npDob,
              email: npEmail,
              consentAccepted: docConsentAccepted
            });
          }}
          className="p-5 space-y-4 text-xs"
        >
          {request.mode === 'verified_patient' ? (
            <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3 space-y-1 text-teal-950">
              <div className="font-bold flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-teal-700" />
                  Verified Identity Reused (No Re-Verification Needed)
                </span>
                <span className="rounded-full bg-teal-700 px-2 py-0.5 text-[10px] font-bold text-white">
                  {patient.patientId}
                </span>
              </div>
              <p className="text-[11px] text-teal-900">
                Reusing profile: <strong>{patient.name}</strong> • DOB {patient.dob} • {patient.phone}. Only missing document &amp; workflow fields are requested below.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 space-y-2.5 text-slate-900">
              <div className="font-bold flex items-center justify-between gap-2">
                <span>New Patient Profile Registration</span>
                <span className="rounded-full bg-sky-700 px-2 py-0.5 text-[10px] font-bold text-white">
                  Phone Reused: {patient.phone}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    value={npFullName}
                    onChange={(e) => setNpFullName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">Date of Birth *</label>
                  <input
                    type="text"
                    value={npDob}
                    onChange={(e) => setNpDob(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={npEmail}
                    onChange={(e) => setNpEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-800 mb-1">
                Document Type (Required by Workflow Policy)
              </label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value as SecureDocumentType)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900"
              >
                {(['Medical Report', 'Insurance Card', 'Referral Letter', 'Prescription', 'Consent Form', 'Government ID'] as const).map(
                  (t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  )
                )}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-800 mb-1">
                Simulated Encrypted File ({request.allowedFormats}) *
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={docFileName}
                  onChange={(e) => {
                    setDocFileName(e.target.value);
                    setDocValidationError(null);
                  }}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
                  placeholder="document.pdf / card.png"
                />
                <button
                  type="button"
                  onClick={() => {
                    setDocFileName('invalid-notes.txt');
                    setDocValidationError(null);
                  }}
                  className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  title="Test format rejection"
                >
                  Test .txt
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-800 mb-1">
                {request.mandatoryFieldLabel} *
              </label>
              <input
                type="text"
                value={docMandatoryValue}
                onChange={(e) => {
                  setDocMandatoryValue(e.target.value);
                  setDocValidationError(null);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              />
            </div>

            <label className="flex items-start gap-2 rounded-lg bg-slate-50 border border-slate-200 p-2.5 text-[11px] text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={docConsentAccepted}
                onChange={(e) => setDocConsentAccepted(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                Transmit over AES-256 encrypted portal link (not unencrypted SMS) and automatically resume my healthcare workflow upon completeness check.
              </span>
            </label>

            {docValidationError && (
              <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-900">
                {docValidationError}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-[#0052CC] hover:bg-[#0041A3] px-4 py-2 text-xs font-bold text-white shadow-xs cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4" />
              Validate, Encrypt &amp; Continue Workflow
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
