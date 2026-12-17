import React, { createContext, useContext, useState } from 'react';
import { createInitialPlatformState } from '../data/mockData';
import type {
  ApiLogEntry,
  AutonomyLevel,
  BackendStep,
  Channel,
  ChatMessage,
  EpisodeHistoryItem,
  EpisodeTranscriptLine,
  PlatformState,
  Priority,
  QueueItem,
  ResolutionLedgerItem,
  SamplingAuditItem,
  SecureDocLinkRequest,
  SecureDocumentType,
  SubmittedDocument,
  VerificationReceipt,
  WorkflowCategory,
  WorkflowInstance,
  WorkflowState
} from '../types/platform';

function nowTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatUjjwalAgent(teamOrCategory?: string, fallbackCategory?: string): string {
  const teamMap: Record<string, string> = {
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
  if (teamOrCategory && teamOrCategory.includes('Ujjwal')) return teamOrCategory;
  const candidate =
    teamOrCategory && !teamOrCategory.startsWith('Unassigned') && teamOrCategory !== 'AI Orchestrator'
      ? teamOrCategory
      : fallbackCategory;
  const resolvedTeam =
    candidate && teamMap[candidate]
      ? teamMap[candidate]
      : candidate || 'Patient Access Resolution Team';
  return `${resolvedTeam} — Ujjwal`;
}

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

interface ProviderDirectoryEntry {
  doctor: string;
  department: string;
  location: string;
  ehrSource: 'EHR-A (Epic Downtown)' | 'EHR-B (Cerner Westside)' | 'EHR-C (athenaNorth)';
  slots: Array<{ id: string; dateTime: string }>;
}

const PROVIDER_DIRECTORY: ProviderDirectoryEntry[] = [
  {
    doctor: 'Dr. Emily Carter',
    department: 'Cardiology',
    location: 'Downtown Medical Center',
    ehrSource: 'EHR-A (Epic Downtown)',
    slots: [
      { id: 'SLOT-JAN07-1030', dateTime: 'Thursday, January 7, 2027 at 10:30 AM' },
      { id: 'SLOT-JAN08-0915', dateTime: 'Friday, January 8, 2027 at 9:15 AM' }
    ]
  },
  {
    doctor: 'Dr. Alan Brooks',
    department: 'Cardiology',
    location: 'Westside Specialty Clinic',
    ehrSource: 'EHR-B (Cerner Westside)',
    slots: [
      { id: 'SLOT-BROOKS-JAN11-1000', dateTime: 'Monday, January 11, 2027 at 10:00 AM' },
      { id: 'SLOT-BROOKS-JAN13-0930', dateTime: 'Wednesday, January 13, 2027 at 9:30 AM' }
    ]
  },
  {
    doctor: 'Dr. Priya Patel',
    department: 'Primary Care',
    location: 'Downtown Medical Center',
    ehrSource: 'EHR-A (Epic Downtown)',
    slots: [
      { id: 'SLOT-PATEL-JAN08-1100', dateTime: 'Friday, January 8, 2027 at 11:00 AM' },
      { id: 'SLOT-PATEL-JAN12-0845', dateTime: 'Tuesday, January 12, 2027 at 8:45 AM' }
    ]
  },
  {
    doctor: 'Dr. David Morales',
    department: 'Primary Care',
    location: 'Northgate Clinic',
    ehrSource: 'EHR-C (athenaNorth)',
    slots: [
      { id: 'SLOT-MORALES-JAN11-0930', dateTime: 'Monday, January 11, 2027 at 9:30 AM' },
      { id: 'SLOT-MORALES-JAN13-1330', dateTime: 'Wednesday, January 13, 2027 at 1:30 PM' }
    ]
  },
  {
    doctor: 'Dr. Marcus Chen',
    department: 'Dermatology',
    location: 'Westside Specialty Clinic',
    ehrSource: 'EHR-B (Cerner Westside)',
    slots: [
      { id: 'SLOT-CHEN-JAN12-1015', dateTime: 'Tuesday, January 12, 2027 at 10:15 AM' },
      { id: 'SLOT-CHEN-JAN14-0900', dateTime: 'Thursday, January 14, 2027 at 9:00 AM' }
    ]
  }
];

type RequestedDateInfo = { formattedDate: string; isoDate: string; isWeekend: boolean };

function requestedDateToPayload(req?: RequestedDateInfo): Record<string, string> {
  return req
    ? {
        requestedDateLabel: req.formattedDate,
        requestedDateIso: req.isoDate,
        requestedDateWeekend: String(req.isWeekend)
      }
    : {};
}

function requestedDateFromPayload(payload?: Record<string, string>): RequestedDateInfo | undefined {
  if (!payload?.requestedDateIso || !payload?.requestedDateLabel) return undefined;
  return {
    formattedDate: payload.requestedDateLabel,
    isoDate: payload.requestedDateIso,
    isWeekend: payload.requestedDateWeekend === 'true'
  };
}

function parseRequestedDate(text: string): RequestedDateInfo | undefined {
  const months: Record<string, number> = {
    january: 0,
    jan: 0,
    february: 1,
    feb: 1,
    march: 2,
    mar: 2,
    april: 3,
    apr: 3,
    may: 4,
    june: 5,
    jun: 5,
    july: 6,
    jul: 6,
    august: 7,
    aug: 7,
    september: 8,
    sep: 8,
    sept: 8,
    october: 9,
    oct: 9,
    november: 10,
    nov: 10,
    december: 11,
    dec: 11
  };
  const monthNames = Object.keys(months).join('|');
  const dayFirst = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${monthNames})(?:,?\\s*(202\\d))?\\b`, 'i');
  const monthFirst = new RegExp(`\\b(${monthNames})\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s*(202\\d))?\\b`, 'i');
  const numeric = /\b(0?[1-9]|1[0-2])\/(0?[1-9]|[12]\d|3[01])(?:\/(202\d))?\b/;

  let day: number | undefined;
  let month: number | undefined;
  let year: number | undefined;

  const m1 = text.match(dayFirst);
  if (m1) {
    day = parseInt(m1[1], 10);
    month = months[m1[2].toLowerCase()];
    year = m1[3] ? parseInt(m1[3], 10) : month === 11 ? 2026 : 2027;
  } else {
    const m2 = text.match(monthFirst);
    if (m2) {
      month = months[m2[1].toLowerCase()];
      day = parseInt(m2[2], 10);
      year = m2[3] ? parseInt(m2[3], 10) : month === 11 ? 2026 : 2027;
    } else {
      const m3 = text.match(numeric);
      if (m3) {
        month = parseInt(m3[1], 10) - 1;
        day = parseInt(m3[2], 10);
        year = m3[3] ? parseInt(m3[3], 10) : month === 11 ? 2026 : 2027;
      }
    }
  }

  if (month === undefined || day === undefined || year === undefined || day < 1 || day > 31) {
    return undefined;
  }

  const dt = new Date(year, month, day);
  if (dt.getMonth() !== month || dt.getDate() !== day) {
    return undefined;
  }

  const dow = dt.getDay();
  const formattedDate = dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });
  const mm = String(month + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return {
    formattedDate,
    isoDate: `${year}-${mm}-${dd}`,
    isWeekend: dow === 0 || dow === 6
  };
}

function extractDepartmentAndDoctor(text: string): {
  department?: string;
  doctor?: string;
  timePreference?: 'Morning' | 'Afternoon' | 'Evening' | 'Any time';
  requestedDate?: RequestedDateInfo;
} {
  const lower = text.toLowerCase();
  let department: string | undefined;
  let doctor: string | undefined;
  let timePreference: 'Morning' | 'Afternoon' | 'Evening' | 'Any time' | undefined;
  const requestedDate = parseRequestedDate(text);

  if (lower.includes('evening') || lower.includes('night') || lower.includes('late') || /\b(?:5|6|7|8)\s*pm\b/.test(lower)) {
    timePreference = 'Evening';
  } else if (lower.includes('afternoon') || lower.includes('lunch') || lower.includes('midday') || /\b(?:12|1|2|3|4)\s*pm\b/.test(lower)) {
    timePreference = 'Afternoon';
  } else if (lower.includes('morning') || lower.includes('a.m.') || lower.includes('early') || /\b\d{1,2}\s*am\b/.test(lower)) {
    timePreference = 'Morning';
  } else if (lower.includes('any time') || lower.includes('anytime') || lower.includes('flexible')) {
    timePreference = 'Any time';
  }

  if (lower.includes('cardiology') || lower.includes('cardiac') || lower.includes('heart')) {
    department = 'Cardiology';
  } else if (lower.includes('primary care') || lower.includes('pcp') || lower.includes('internal medicine')) {
    department = 'Primary Care';
  } else if (lower.includes('dermatology') || lower.includes('derm') || lower.includes('skin')) {
    department = 'Dermatology';
  }

  for (const entry of PROVIDER_DIRECTORY) {
    const surname = entry.doctor.split(' ').pop()?.toLowerCase() ?? '';
    if (lower.includes(entry.doctor.toLowerCase()) || (surname && lower.includes(surname))) {
      doctor = entry.doctor;
      if (!department) {
        department = entry.department;
      }
      break;
    }
  }

  if (!doctor) {
    const drMatch = text.match(/\bdr\.?\s+([A-Za-z]+(?:\s+[A-Za-z]+)?)/i);
    if (drMatch?.[1]) {
      const cleaned = drMatch[1].trim();
      if (!/^(which|any|who)$/i.test(cleaned)) {
        doctor = `Dr. ${cleaned}`;
      }
    }
  }

  return { department, doctor, timePreference, requestedDate };
}

interface PlatformContextValue {
  state: PlatformState;
  resetDemo: () => void;
  setActiveChannel: (channel: 'SMS' | 'Web Chat' | 'Voice') => void;
  initiateCall: () => void;
  answerIncomingEscalationCall: () => void;
  declineIncomingEscalationCall: () => void;
  endCall: () => void;
  connectVoiceSpecialist: (userUtterance?: string) => void;
  connectWebChatSpecialist: (userUtterance?: string, targetDepartment?: string) => void;
  requestCallback: (userText?: string) => void;
  simulateMultiDayReturn: () => void;
  simulateExistingPatientSession: () => void;
  simulateConcurrentSmsAndVoice: () => void;
  simulateUnverifiedAni: (channel: 'SMS' | 'Voice') => void;
  simulateNewPatient: () => void;
  simulateIdentityConflict: () => void;
  openSecureDocModal: (req: SecureDocLinkRequest) => void;
  closeSecureDocModal: () => void;
  requestVerifiedPatientDocuments: (
    workflowTopic?: 'Prior Authorization' | 'Referral Coordination' | 'Prescription Upload' | 'Consent Form'
  ) => void;
  submitSecureDocAndProfile: (payload: {
    mode: 'verified_patient' | 'new_patient_registration';
    docType: SecureDocumentType;
    fileName: string;
    mandatoryFieldLabel: string;
    mandatoryFieldValue: string;
    fullName?: string;
    dob?: string;
    email?: string;
    insurancePayer?: string;
    memberId?: string;
    consentAccepted: boolean;
  }) => void;
  triggerStepUpVerification: (reason?: string) => void;
  triggerPatientOption: (actionType: string, label: string, payload?: Record<string, string>) => void;
  sendPatientFreeText: (text: string) => void;
  triggerEdgeScenario: (
    scenario: 'SLOT_UNAVAILABLE' | 'CLINICAL_QUESTION' | 'URGENT_SYMPTOMS' | 'BILLING_DISPUTE'
  ) => void;
  triggerAsyncCallbackReceipt: () => void;
  triggerVoiceFallback: () => void;
  cancelAppointment: (appointmentId: string, userText?: string) => void;
  selectStaffQueueItem: (queueId: string) => void;
  staffTakeOwnership: (queueId: string, staffName?: string) => void;
  staffSendResponse: (queueId: string, text: string) => void;
  staffAddTranscriptTurn: (queueId: string, speaker: 'agent' | 'patient', text: string, mode: 'voice' | 'chat') => void;
  staffAnswerInteraction: (queueId: string, mode: 'voice' | 'chat') => void;
  simulateWebChatAgentExperience: () => void;
  staffTriggerPatientAction: (
    queueId: string,
    action: 'BOOK_APPOINTMENT' | 'SHARE_DOC_LINK' | 'ASSIST_OTHER_ITEMS'
  ) => void;
  staffUpdateVerificationAndCase: (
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
  staffRunAgentApiCall: (
    queueId: string,
    endpointKey: 'CHART' | 'PHARMACY' | 'BILLING' | 'ELIGIBILITY_PA' | 'SLOTS',
    department?: string
  ) => void;
  staffBookAppointmentOnBehalf: (
    queueId: string,
    slot: { slotId: string; dateTime: string; provider: string; specialty: string; location: string }
  ) => void;
  staffMarkResolved: (queueId: string) => void;
  staffEscalateTeam: (queueId: string, teamName: string, reason: string) => void;
  staffReturnToAi: (queueId: string) => void;
  reviewSamplingAudit: (auditId: string, status: SamplingAuditItem['auditStatus']) => void;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

export const PlatformProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // In-memory state + Reset Demo (per streamlined architecture)
  const [state, setState] = useState<PlatformState>(() => createInitialPlatformState());

  const resetDemo = () => {
    setState(createInitialPlatformState());
  };

  const setActiveChannel = (channel: 'SMS' | 'Web Chat' | 'Voice') => {
    setState((prev) => {
      if (prev.activeChannel === channel) return prev;
      const sysMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'system',
        senderName: 'Conversation Context Service',
        channel,
        timestamp: nowTime(),
        autonomy: 'Auto',
        text: `Channel switched to ${channel}. Full conversation history, identity (${prev.patient.patientId}), and active workflow states preserved seamlessly.`
      };
      return {
        ...prev,
        activeChannel: channel,
        authSession: prev.authSession.authenticated
          ? { ...prev.authSession, reusedCount: prev.authSession.reusedCount + 1 }
          : prev.authSession,
        scenarioFlags: {
          ...prev.scenarioFlags,
          activeCallConnected: channel === 'Voice'
        },
        messages: [...prev.messages, sysMsg]
      };
    });
  };

  const buildInboundPipeline = (
    channel: 'SMS' | 'Web Chat' | 'Voice',
    ts: string,
    agentName: string,
    endpointLabel: string,
    verificationDetail: string,
    autonomy: AutonomyLevel,
    stage: 'running' | 'completed',
    sessionReused = true
  ): BackendStep[] => {
    const idMethod = sessionReused
      ? `Verified session reused (${channel} -> PT10245) • Zero re-verification asked`
      : channel === 'SMS'
      ? 'SMS number (555) 234-8910 + DOB match -> PT10245 (Consent: Active)'
      : channel === 'Voice'
      ? 'Voice Caller ANI (555) 234-8910 + Voice DOB check -> PT10245 (Consent: Active)'
      : 'Authenticated Web Chat session token + MFA -> PT10245 (Consent: Active)';

    return [
      {
        id: 'pipe-id',
        label: sessionReused ? 'Verified session reused (No re-check)' : 'Identity & consent verified',
        status: stage === 'running' ? 'running' : 'completed',
        timestamp: ts,
        detail: idMethod,
        autonomy: 'Auto'
      },
      {
        id: 'pipe-ctx',
        label: 'Cross-channel context loaded',
        status: stage === 'running' ? 'pending' : 'completed',
        timestamp: stage === 'completed' ? ts : undefined,
        detail: 'Hydrated PT10245 preferences, 7-day episodes & Resolution Ledger',
        autonomy: 'Auto'
      },
      {
        id: 'pipe-policy',
        label: `Policy & permission gate (${agentName})`,
        status: stage === 'running' ? 'pending' : 'completed',
        timestamp: stage === 'completed' ? ts : undefined,
        detail: 'Validated scope, privacy rules & clinical guardrails',
        autonomy
      },
      {
        id: 'pipe-api',
        label: 'Authorized system call executed',
        status: stage === 'running' ? 'pending' : 'completed',
        timestamp: stage === 'completed' ? ts : undefined,
        detail: endpointLabel,
        autonomy
      },
      {
        id: 'pipe-verify',
        label: 'Independent verification & journey mapped',
        status: stage === 'running' ? 'pending' : 'completed',
        timestamp: stage === 'completed' ? ts : undefined,
        detail: verificationDetail,
        autonomy
      }
    ];
  };

  const syncLiveEpisodeHistory = (
    prev: PlatformState,
    newLines: EpisodeTranscriptLine[],
    channelLabel: EpisodeHistoryItem['channel'],
    topic: string,
    outcome: string,
    aiSummary?: string
  ): EpisodeHistoryItem[] => {
    const existing = prev.episodeHistory.find((e) => e.id === 'EP-LIVE');
    const summaryText = aiSummary ?? `AI Summary (${channelLabel}): ${topic} — ${outcome}`;
    const updatedLive: EpisodeHistoryItem = existing
      ? {
          ...existing,
          channel: channelLabel,
          topic,
          aiSummary: summaryText,
          outcome,
          status: 'Active Now',
          transcript: [...existing.transcript, ...newLines].slice(-12)
        }
      : {
          id: 'EP-LIVE',
          dayLabel: 'Today (Active Session)',
          dateLabel: 'Dec 17, 2026',
          channel: channelLabel,
          topic,
          aiSummary: summaryText,
          outcome,
          status: 'Active Now',
          contextCarried: 'Verified PT10245 • Unified SMS + Voice + EHR-A/B context',
          transcript: newLines
        };
    // Latest session first
    return [updatedLive, ...prev.episodeHistory.filter((e) => e.id !== 'EP-LIVE')];
  };

  const initiateCall = () => {
    setState((prev) => {
      const ts = nowTime();
      const wasSms = prev.activeChannel === 'SMS' || prev.messages.some((m) => m.channel === 'SMS');
      const idLog: ApiLogEntry = {
        id: makeId('API'),
        timestamp: ts,
        method: 'POST',
        endpoint: '/api/v1/identity/verify',
        adapter: 'Voice ANI Identity Service (Simulated)',
        correlationId: makeId('corr'),
        idempotencyKey: makeId('idem-voice'),
        executionStatus: '200 OK',
        verificationResult: 'Verified',
        durationMs: 54,
        requestPayload: { callerAni: prev.patient.phone, channel: 'Voice', concurrentSmsActive: wasSms },
        responsePayload: { patientId: prev.patient.patientId, identityVerified: true, consent: true }
      };
      const sysMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'system',
        senderName: 'Voice Gateway (Simulated)',
        channel: 'Voice',
        timestamp: ts,
        autonomy: 'Auto',
        text: `Voice call initiated for ${prev.patient.name} (${prev.patient.patientId}). Caller ANI verified & SMS/Web context attached.`
      };
      const aiVoiceMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'ai',
        senderName: 'CareBridge Voice AI',
        channel: 'Voice',
        timestamp: ts,
        autonomy: 'Needs approval',
        text: 'Hi Sarah, I verified your caller ID and pulled up your Cardiology profile and recent SMS messages. How can I help you on this call today?',
        options: [
          {
            id: 'opt-voice-book',
            label: 'Confirm Jan 7 appointment',
            actionType: 'BOOK_OFFERED_SLOT',
            variant: 'primary'
          },
          {
            id: 'opt-voice-xfer',
            label: 'Warm transfer to coordinator',
            actionType: 'VOICE_WARM_TRANSFER',
            variant: 'secondary'
          }
        ]
      };

      const liveLines: EpisodeTranscriptLine[] = [
        {
          sender: 'system',
          senderName: 'Omnichannel Sync (SMS + Voice)',
          timestamp: `Today, ${ts}`,
          text: 'Sarah joined Voice Call while SMS session remained active. Unified context synced.'
        },
        {
          sender: 'ai',
          senderName: 'CareBridge Voice AI',
          timestamp: `Today, ${ts}`,
          text: aiVoiceMsg.text
        }
      ];

      return {
        ...prev,
        activeChannel: 'Voice',
        scenarioFlags: {
          ...prev.scenarioFlags,
          activeCallConnected: true,
          dualChannelSmsAndVoice: wasSms
        },
        episodeHistory: syncLiveEpisodeHistory(
          prev,
          liveLines,
          wasSms ? 'SMS + Voice (Concurrent)' : 'IVR / Voice',
          'Active Cardiology Recovery & Omnichannel Session',
          wasSms ? 'Concurrent SMS + Voice active; unified history synced' : 'Voice AI call active'
        ),
        queue: prev.queue.map((q) =>
          q.id === 'Q-SARAH'
            ? {
                ...q,
                concurrentChannels: wasSms ? ['SMS', 'Voice'] : ['Voice'],
                auditTrail: [
                  ...q.auditTrail,
                  {
                    timestamp: ts,
                    actor: 'Omnichannel Session Manager',
                    action: wasSms ? 'Dual-Channel Active (SMS + Voice)' : 'Voice Call Connected',
                    detail: 'Synced live Voice call with active SMS thread in Episode History.'
                  }
                ]
              }
            : q
        ),
        activeExecutionSteps: buildInboundPipeline(
          'Voice',
          ts,
          'Voice Access Agent',
          'POST /api/v1/identity/verify + Context Hydration',
          'Voice session active; full SMS & Web journey mapped',
          'Auto',
          'completed'
        ),
        apiLogs: appendApiLog(prev, idLog),
        messages: [...prev.messages, sysMsg, aiVoiceMsg]
      };
    });
  };

  const answerIncomingEscalationCall = () => {
    setState((prev) => {
      const ts = nowTime();
      const ring = prev.scenarioFlags.incomingCallRinging;
      const dept = ring?.department ?? 'Patient Access Resolution Team';
      const agent = ring?.agentName ?? formatUjjwalAgent(dept);
      const callerNumber = ring?.fromNumber ?? '+1 (800) 555-0199';

      const sysMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'system',
        senderName: 'Voice Escalation Bridge (Simulated)',
        channel: 'Voice',
        timestamp: ts,
        autonomy: 'Human only',
        text: `Connected live Voice Call from ${callerNumber} with ${agent}. Full SMS history, verified PT10245 identity, and backend actions carried over.`
      };

      const specialistGreeting: ChatMessage = {
        id: makeId('MSG'),
        sender: 'staff',
        senderName: agent,
        channel: 'Voice',
        timestamp: ts,
        autonomy: 'Human only',
        text: `Hi Sarah, this is ${agent} calling from ${callerNumber}. I already see your full SMS conversation and verified profile on my screen—no need to repeat anything. How can I help finalize this for you?`
      };

      return {
        ...prev,
        activeChannel: 'Voice',
        scenarioFlags: {
          ...prev.scenarioFlags,
          incomingCallRinging: null,
          activeCallConnected: true
        },
        messages: [...prev.messages, sysMsg, specialistGreeting]
      };
    });
  };

  const declineIncomingEscalationCall = () => {
    setState((prev) => {
      const ts = nowTime();
      const ring = prev.scenarioFlags.incomingCallRinging;
      const callerNumber = ring?.fromNumber ?? '+1 (800) 555-0199';
      const aiMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'ai',
        senderName: 'CareBridge Access AI',
        channel: 'SMS',
        timestamp: ts,
        autonomy: 'Human only',
        text: `No problem—you declined the live Voice call from ${callerNumber}. Would you like us to try again or schedule a 15-minute callback?`,
        options: [
          {
            id: 'opt-retry-voice-call',
            label: 'Connect Live Voice Escalation Call',
            actionType: 'JOIN_ESCALATED_VOICE_CALL',
            payload: { department: ring?.department ?? 'Patient Access Team' },
            variant: 'primary'
          },
          {
            id: 'opt-cb-after-decline',
            label: 'Request a 15-minute callback',
            actionType: 'REQUEST_CALLBACK',
            variant: 'secondary'
          }
        ]
      };
      return {
        ...prev,
        activeChannel: 'SMS',
        scenarioFlags: {
          ...prev.scenarioFlags,
          incomingCallRinging: null,
          activeCallConnected: false
        },
        messages: [...prev.messages, aiMsg]
      };
    });
  };

  const endCall = () => {
    setState((prev) => {
      const ts = nowTime();
      const sysMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'system',
        senderName: 'Voice Gateway (Simulated)',
        channel: 'SMS',
        timestamp: ts,
        autonomy: 'Auto',
        text: 'Voice call ended. Continuing thread seamlessly on SMS with full call transcript & actions preserved.'
      };
      return {
        ...prev,
        activeChannel: 'SMS',
        scenarioFlags: {
          ...prev.scenarioFlags,
          activeCallConnected: false,
          incomingCallRinging: null,
          dualChannelSmsAndVoice: false
        },
        episodeHistory: syncLiveEpisodeHistory(
          prev,
          [
            {
              sender: 'system',
              senderName: 'Voice Gateway',
              timestamp: `Today, ${ts}`,
              text: 'Voice call ended; session continued seamlessly on SMS.'
            }
          ],
          'SMS',
          'Active Cardiology & Access Session',
          'Voice call closed; full context preserved on SMS'
        ),
        queue: prev.queue.map((q) =>
          q.id === 'Q-SARAH' ? { ...q, concurrentChannels: ['SMS'] } : q
        ),
        messages: [...prev.messages, sysMsg]
      };
    });
  };

  // Voicebot "Connect me with a specialist" -> matches last intent -> escalates to department agent with full Voicebot transcript & previous cases
  const connectVoiceSpecialist = (userUtterance = 'Connect me with a specialist.') => {
    setState((prev) => {
      const ts = nowTime();
      const latestSarahWf = prev.workflows.find((w) => w.patientId === prev.patient.patientId);
      const matchedCategory: WorkflowCategory = latestSarahWf?.category ?? 'Scheduling';

      const deptMap: Record<WorkflowCategory, { agent: string; department: string; sla: string }> = {
        Billing: {
          agent: 'Billing Specialist Team — Ujjwal',
          department: 'Billing Specialist Team',
          sla: '15 min'
        },
        Pharmacy: {
          agent: 'Pharmacy Coordination Team — Ujjwal',
          department: 'Pharmacy Coordination Team',
          sla: '10 min'
        },
        'Prior Authorization': {
          agent: 'Prior Authorization Team — Ujjwal',
          department: 'Prior Authorization Team',
          sla: '15 min'
        },
        Eligibility: {
          agent: 'Eligibility & Benefits Team — Ujjwal',
          department: 'Eligibility & Benefits Team',
          sla: '15 min'
        },
        Referrals: {
          agent: 'Referral Coordination Team — Ujjwal',
          department: 'Referral Coordination Team',
          sla: '15 min'
        },
        'Clinical Escalation': {
          agent: 'Cardiology Triage RN — Ujjwal Desk',
          department: 'Cardiology Clinical Nursing',
          sla: '5 min'
        },
        'Identity Verification': {
          agent: 'Registration & Identity Team — Ujjwal',
          department: 'Registration & Identity Team',
          sla: '10 min'
        },
        Scheduling: {
          agent: 'Cardiology Scheduling Team — Ujjwal',
          department: 'Cardiology Scheduling Team',
          sla: '10 min'
        },
        'General Access': {
          agent: 'Patient Access Resolution Team — Ujjwal',
          department: 'Patient Access Resolution Team',
          sla: '10 min'
        }
      };

      const targetDept = deptMap[matchedCategory];

      const userVoiceMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'patient',
        senderName: `${prev.patient.name} (Voice)`,
        channel: 'Voice',
        timestamp: ts,
        text: userUtterance
      };

      const aiVoiceMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'ai',
        senderName: 'CareBridge Voice AI',
        channel: 'Voice',
        timestamp: ts,
        autonomy: 'Human only',
        text: `Based on your last request (${matchedCategory}), I am escalating you directly to ${targetDept.agent} in ${targetDept.department}. I’ve attached our full Voicebot-to-patient transcript along with all of your previous SMS and IVR cases so you won’t need to repeat anything.`,
        handoffCardId: 'Q-SARAH'
      };

      const allMessagesAfter = [...prev.messages, userVoiceMsg, aiVoiceMsg];
      const voiceTranscriptLines: EpisodeTranscriptLine[] = [
        ...allMessagesAfter
          .filter((m) => m.channel === 'Voice' || m.sender !== 'system')
          .slice(-7)
          .map((m) => ({
            sender: m.sender,
            senderName: m.sender === 'ai' ? 'Voicebot' : m.sender === 'staff' ? 'Agent' : m.senderName,
            timestamp: m.timestamp,
            text: m.text
          })),
        {
          sender: 'system',
          senderName: 'Escalation Handoff',
          timestamp: ts,
          text: `Call escalated from Voicebot to Agent (${targetDept.agent}) — Voicebot intake & EHR context attached.`
        }
      ];

      const warmTransferPacket: QueueItem['voiceWarmTransfer'] = {
        ccaasId: `CCaaS-${Math.floor(10000 + Math.random() * 89999)}`,
        smsGapHours: 0,
        matchedIntent: matchedCategory,
        routedDepartment: `${targetDept.department} → ${targetDept.agent}`,
        voiceSummary: `Voicebot matched last intent (${matchedCategory}) and escalated live call to ${targetDept.agent} with complete Voicebot ↔ Patient transcript & ${prev.episodeHistory.length} prior cases.`,
        carriedContext: [
          `Verified Patient ID PT10245 (${prev.patient.ehrInstance})`,
          `Matched Last Intent: ${matchedCategory}`,
          `Routed to: ${targetDept.agent}`,
          `Previous Cases Attached: ${prev.episodeHistory.length} episodes (Dec 10 SMS, Dec 15 IVR/Voice)`
        ],
        voiceTranscript: voiceTranscriptLines
      };

      const escContext: QueueItem['escalationContext'] = {
        reason: `Patient requested a specialist on Voice Call ("${userUtterance}").`,
        context: `Last matched intent: ${matchedCategory}. Routed automatically to ${targetDept.department}.`,
        statementRetrieved: 'Yes (INV-2026-1212)',
        invoiceStatus: prev.billing.status,
        paymentAdjustmentAttempted: 'No',
        recommendedNextAction: `${targetDept.agent} to review Voicebot ↔ Patient transcript and previous cases, then respond directly.`,
        sla: targetDept.sla
      };

      const handoffSteps = buildInboundPipeline(
        'Voice',
        ts,
        'Human Escalation Agent',
        `POST /api/v1/contact-center/handoffs (${targetDept.department})`,
        `Escalated to ${targetDept.agent} with Voicebot transcript + ${prev.episodeHistory.length} prior cases`,
        'Human only',
        'completed'
      );

      const handoffLog: ApiLogEntry = {
        id: makeId('API'),
        timestamp: ts,
        method: 'POST',
        endpoint: '/api/v1/contact-center/handoffs',
        adapter: 'Contact Center & Voicebot Router (Simulated)',
        correlationId: makeId('corr'),
        idempotencyKey: makeId('idem-spec'),
        executionStatus: '201 Created',
        verificationResult: 'Verified',
        durationMs: 68,
        requestPayload: {
          patientId: prev.patient.patientId,
          lastMatchedIntent: matchedCategory,
          routedDepartment: targetDept.department,
          assignedSpecialist: targetDept.agent,
          priorCasesCount: prev.episodeHistory.length
        },
        responsePayload: {
          queueId: 'Q-SARAH',
          status: 'Human Escalation',
          voiceTranscriptAttached: true,
          priorCasesAttached: true
        }
      };

      return {
        ...prev,
        activeChannel: 'Voice',
        selectedStaffQueueId: 'Q-SARAH',
        scenarioFlags: { ...prev.scenarioFlags, activeCallConnected: true },
        activeExecutionSteps: handoffSteps,
        apiLogs: appendApiLog(prev, handoffLog),
        episodeHistory: syncLiveEpisodeHistory(
          prev,
          [
            {
              sender: 'patient',
              senderName: 'Sarah Mitchell (Voice)',
              timestamp: `Today, ${ts}`,
              text: userUtterance
            },
            {
              sender: 'ai',
              senderName: 'CareBridge Voice AI',
              timestamp: `Today, ${ts}`,
              text: aiVoiceMsg.text
            }
          ],
          prev.scenarioFlags.dualChannelSmsAndVoice ? 'SMS + Voice (Concurrent)' : 'IVR / Voice',
          `Voice Specialist Escalation (${matchedCategory})`,
          `Routed to ${targetDept.agent} with full Voicebot transcript`
        ),
        messages: allMessagesAfter,
        workflows: upsertSarahWorkflow(prev, 'WF-SARAH-VOICE-SPEC', matchedCategory, 'Human Escalation', {
          priority: 'High',
          autonomy: 'Human only',
          assignedAgent: targetDept.agent,
          actionsAttempted: [
            `Matched last patient intent: ${matchedCategory}`,
            `Selected specialist queue: ${targetDept.department}`,
            'Bundled full Voicebot ↔ Patient transcript + previous 7-day cases',
            `Escalated to ${targetDept.agent} (SLA ${targetDept.sla})`
          ],
          ehrResponses: [`Voicebot Router 201 Created: Assigned to ${targetDept.agent}`],
          unresolvedIssue: `Patient requested ${matchedCategory} specialist on Voice call.`,
          reasonForEscalation: `Voice request: "${userUtterance}" (Matched Intent: ${matchedCategory})`,
          recommendedNextAction: escContext.recommendedNextAction
        }),
        queue: prev.queue.map((q) =>
          q.id === 'Q-SARAH'
            ? {
                ...q,
                channel: 'Voice',
                concurrentChannels: prev.scenarioFlags.dualChannelSmsAndVoice ? ['SMS', 'Voice'] : ['Voice'],
                requestCategory: matchedCategory,
                status: 'Human Escalation',
                priority: 'High',
                autonomy: 'Human only',
                workflowId: 'WF-SARAH-VOICE-SPEC',
                assignedAgent: targetDept.agent,
                summary: `Voicebot escalated (${matchedCategory}) -> ${targetDept.agent}. Full Voicebot ↔ Patient transcript & prior cases attached.`,
                voiceWarmTransfer: warmTransferPacket,
                escalationContext: escContext,
                auditTrail: [
                  ...q.auditTrail,
                  {
                    timestamp: ts,
                    actor: 'CareBridge Voice AI',
                    action: `Routed to ${targetDept.agent}`,
                    detail: `Matched intent "${matchedCategory}"; attached Voicebot transcript & ${prev.episodeHistory.length} prior cases.`
                  }
                ]
              }
            : q
        )
      };
    });
  };

  const connectWebChatSpecialist: PlatformContextValue['connectWebChatSpecialist'] = (
    userUtterance = 'Connect me with a specialist in this department.',
    targetDepartment
  ) => {
    const ts = nowTime();
    setState((prev) => {
      const latestWf = prev.workflows.find((w) => w.patientId === prev.patient.patientId);
      const lower = `${targetDepartment ?? ''} ${userUtterance}`.toLowerCase();
      let matchedCategory: WorkflowCategory = latestWf?.category ?? 'Prior Authorization';
      if (lower.includes('billing') || lower.includes('charge') || lower.includes('invoice')) {
        matchedCategory = 'Billing';
      } else if (lower.includes('pharmacy') || lower.includes('refill') || lower.includes('atorvastatin')) {
        matchedCategory = 'Pharmacy';
      } else if (lower.includes('prior auth') || lower.includes('pa') || lower.includes('authorization')) {
        matchedCategory = 'Prior Authorization';
      } else if (lower.includes('eligib') || lower.includes('insurance')) {
        matchedCategory = 'Eligibility';
      } else if (lower.includes('referral')) {
        matchedCategory = 'Referrals';
      } else if (lower.includes('triage') || lower.includes('rn') || lower.includes('clinical')) {
        matchedCategory = 'Clinical Escalation';
      } else if (lower.includes('regist') || lower.includes('identity')) {
        matchedCategory = 'Identity Verification';
      } else if (lower.includes('schedul') || lower.includes('appointment') || lower.includes('cardiology')) {
        matchedCategory = 'Scheduling';
      }

      const assignedTeamUjjwal = formatUjjwalAgent(targetDepartment ?? matchedCategory);

      const userChatMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'patient',
        senderName: prev.patient.name,
        channel: 'Web Chat',
        timestamp: ts,
        text: userUtterance
      };

      const aiChatMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'ai',
        senderName: 'CareBridge Web Assistant',
        channel: 'Web Chat',
        timestamp: ts,
        autonomy: 'Human only',
        text: `Based on your ${matchedCategory} request, I am escalating your Web Chat directly to ${assignedTeamUjjwal}. I’ve transferred our full Web Chatbot transcript along with your verified identity and ${prev.episodeHistory.length} previous cases so you won’t need to repeat anything.`,
        handoffCardId: 'Q-SARAH'
      };

      const sysDividerMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'system',
        senderName: 'Web Chat Escalation Handoff',
        channel: 'Web Chat',
        timestamp: ts,
        autonomy: 'Human only',
        text: `Web Chat escalated from AI Bot to ${assignedTeamUjjwal} — Full chat transcript & prior cases attached.`
      };

      const handoffLog: ApiLogEntry = {
        id: makeId('API'),
        timestamp: ts,
        method: 'POST',
        endpoint: '/api/v1/contact-center/handoffs',
        adapter: 'Web Chat Specialist Router (Simulated)',
        correlationId: makeId('corr'),
        idempotencyKey: makeId('idem-chat-spec'),
        executionStatus: '201 Created',
        verificationResult: 'Verified',
        durationMs: 54,
        requestPayload: {
          patientId: prev.patient.patientId,
          channel: 'Web Chat',
          routedTeamAgent: assignedTeamUjjwal,
          matchedDepartment: matchedCategory
        },
        responsePayload: {
          queueId: 'Q-SARAH',
          status: 'Human Escalation',
          webChatTranscriptAttached: true
        }
      };

      return {
        ...prev,
        activeChannel: 'Web Chat',
        selectedStaffQueueId: 'Q-SARAH',
        apiLogs: appendApiLog(prev, handoffLog),
        messages: [...prev.messages, userChatMsg, aiChatMsg, sysDividerMsg],
        episodeHistory: syncLiveEpisodeHistory(
          prev,
          [
            { sender: 'patient', senderName: prev.patient.name, timestamp: `Today, ${ts}`, text: userUtterance },
            { sender: 'ai', senderName: 'CareBridge Web Assistant', timestamp: `Today, ${ts}`, text: aiChatMsg.text }
          ],
          'Chatbot (Web)',
          `Web Chat Specialist Escalation (${matchedCategory})`,
          `Escalated to ${assignedTeamUjjwal}`
        ),
        workflows: upsertSarahWorkflow(prev, 'WF-SARAH-WEBCHAT', matchedCategory, 'Human Escalation', {
          priority: 'High',
          autonomy: 'Human only',
          assignedAgent: assignedTeamUjjwal,
          actionsAttempted: [
            `Matched Web Chat department request: ${matchedCategory}`,
            `Escalated Web Chat to ${assignedTeamUjjwal}`,
            `Transferred full AI Chatbot ↔ Patient transcript + prior history`
          ],
          ehrResponses: [`Web Chat Router 201 Created: Assigned to ${assignedTeamUjjwal}`],
          unresolvedIssue: `Patient requested ${matchedCategory} specialist escalation via Web Chat.`,
          reasonForEscalation: `Web Chat department escalation: "${userUtterance}"`,
          recommendedNextAction: `${assignedTeamUjjwal} to review transcript and reply directly in Web Chat.`
        }),
        queue: prev.queue.map((q) =>
          q.id === 'Q-SARAH'
            ? {
                ...q,
                channel: 'Web Chat',
                requestCategory: matchedCategory,
                status: 'Human Escalation',
                priority: 'High',
                autonomy: 'Human only',
                workflowId: 'WF-SARAH-WEBCHAT',
                assignedAgent: assignedTeamUjjwal,
                summary: `Web Chat escalated (${matchedCategory}) -> ${assignedTeamUjjwal}. Full AI Bot transcript attached.`,
                escalationContext: {
                  reason: `Patient requested ${matchedCategory} escalation in Web Chat.`,
                  context: `Matched department: ${matchedCategory}. Full verified context preserved.`,
                  recommendedNextAction: `${assignedTeamUjjwal} to accept Web Chat and respond directly.`,
                  sla: '10 min'
                },
                staffMessages: [
                  ...(q.staffMessages ?? []),
                  { id: makeId('SM'), sender: 'patient', senderName: prev.patient.name, timestamp: ts, text: userUtterance },
                  { id: makeId('SM'), sender: 'ai', senderName: 'CareBridge Web Assistant', timestamp: ts, text: aiChatMsg.text },
                  { id: makeId('SM'), sender: 'system', senderName: 'Escalation Handoff', timestamp: ts, text: sysDividerMsg.text }
                ],
                auditTrail: [
                  ...q.auditTrail,
                  {
                    timestamp: ts,
                    actor: 'CareBridge Web Assistant',
                    action: `Escalated Web Chat to ${assignedTeamUjjwal}`,
                    detail: `Department escalation (${matchedCategory}) with full transcript & EHR context.`
                  }
                ]
              }
            : q
        )
      };
    });
  };

  const requestCallback = (userText = 'Please have someone call me back.') => {
    const ts = nowTime();
    setState((prev) => {
      const userMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'patient',
        senderName: prev.patient.name,
        channel: prev.activeChannel,
        timestamp: ts,
        text: userText
      };

      const pendingSteps = buildInboundPipeline(
        prev.activeChannel,
        ts,
        'Callback Scheduler',
        'POST /api/v1/contact-center/callbacks',
        'Scheduling callback with full context',
        'Needs approval',
        'running'
      );

      return {
        ...prev,
        activeExecutionSteps: pendingSteps,
        messages: [...prev.messages, userMsg]
      };
    });

    setTimeout(() => {
      setState((prev) => {
        const t2 = nowTime();
        const latestSarahWf = prev.workflows.find((w) => w.patientId === prev.patient.patientId);
        const matchedCategory: WorkflowCategory = latestSarahWf?.category ?? 'General Access';
        const cbId = makeId('CB');

        const doneSteps = buildInboundPipeline(
          prev.activeChannel,
          t2,
          'Callback Scheduler',
          `POST /api/v1/contact-center/callbacks -> 201 Created (${cbId})`,
          'Callback scheduled within 15 min -> Mapped to Staff Queue & Ledger',
          'Needs approval',
          'completed'
        );

        const cbLog: ApiLogEntry = {
          id: makeId('API'),
          timestamp: t2,
          method: 'POST',
          endpoint: '/api/v1/contact-center/handoffs',
          adapter: 'Callback & CCaaS Queue Adapter (Simulated)',
          correlationId: makeId('corr'),
          idempotencyKey: makeId('idem-cb'),
          executionStatus: '201 Created',
          verificationResult: 'Verified',
          durationMs: 73,
          requestPayload: {
            patientId: prev.patient.patientId,
            phone: prev.patient.phone,
            matchedCategory,
            window: 'Within 15 minutes'
          },
          responsePayload: {
            callbackId: cbId,
            status: 'Scheduled & Queued',
            contextAttached: true
          }
        };

        const aiMsg: ChatMessage = {
          id: makeId('MSG'),
          sender: 'ai',
          senderName: prev.activeChannel === 'Voice' ? 'CareBridge Voice AI' : 'CareBridge Access AI',
          channel: prev.activeChannel,
          timestamp: t2,
          autonomy: 'Human only',
          text: `Your callback (${cbId}) is confirmed to ${prev.patient.phone} within 15 minutes. I have attached your full conversation, prior cases, and EHR details so the coordinator can help you right away without repeating anything.`,
          handoffCardId: 'Q-SARAH',
          backendSteps: doneSteps
        };

        const escContext: QueueItem['escalationContext'] = {
          reason: `Patient requested a callback (${matchedCategory}).`,
          context: `Callback ID ${cbId} to ${prev.patient.phone} within 15 minutes. All active & previous cases attached.`,
          statementRetrieved: 'Yes (INV-2026-1212)',
          invoiceStatus: prev.billing.status,
          paymentAdjustmentAttempted: 'No',
          recommendedNextAction: `Call Sarah Mitchell at ${prev.patient.phone} within 15 min with full context ready.`,
          sla: '15 min'
        };

        return {
          ...prev,
          activeExecutionSteps: doneSteps,
          resolutionLedger: appendLedger(
            prev,
            'Callback Scheduled',
            `Within 15 min to ${prev.patient.phone} (Ref: ${cbId})`,
            'CCaaS Callback Queue',
            'Needs approval'
          ),
          apiLogs: appendApiLog(prev, cbLog),
          episodeHistory: syncLiveEpisodeHistory(
            prev,
            [
              {
                sender: 'patient',
                senderName: prev.patient.name,
                timestamp: `Today, ${t2}`,
                text: userText
              },
              {
                sender: 'ai',
                senderName: 'CareBridge Access AI',
                timestamp: `Today, ${t2}`,
                text: aiMsg.text
              }
            ],
            prev.scenarioFlags.dualChannelSmsAndVoice
              ? 'SMS + Voice (Concurrent)'
              : prev.activeChannel === 'Voice'
              ? 'IVR / Voice'
              : prev.activeChannel === 'Web Chat'
              ? 'Chatbot (Web)'
              : 'SMS',
            `Callback Requested (${matchedCategory})`,
            `Callback ${cbId} scheduled within 15 min with full context`
          ),
          messages: [...prev.messages, aiMsg],
          workflows: upsertSarahWorkflow(prev, 'WF-SARAH-CALLBACK', matchedCategory, 'Human Escalation', {
            priority: 'High',
            autonomy: 'Human only',
            assignedAgent: 'Outbound Callback Specialist',
            actionsAttempted: [
              `Verified identity & phone number ${prev.patient.phone}`,
              `Scheduled callback ${cbId} (SLA: 15 min)`,
              'Attached full conversation & previous 7-day history'
            ],
            ehrResponses: [`Callback API 201 Created: ${cbId}`],
            unresolvedIssue: `Outbound callback requested (${matchedCategory}).`,
            reasonForEscalation: `Patient requested callback: "${userText}"`,
            recommendedNextAction: escContext.recommendedNextAction
          }),
          queue: prev.queue.map((q) =>
            q.id === 'Q-SARAH'
              ? {
                  ...q,
                  requestCategory: matchedCategory,
                  status: 'Human Escalation',
                  priority: 'High',
                  autonomy: 'Human only',
                  workflowId: 'WF-SARAH-CALLBACK',
                  assignedAgent: 'Outbound Callback Queue',
                  summary: `CALLBACK REQUESTED (${cbId}): Call ${prev.patient.phone} within 15 min (${matchedCategory}). Full context attached.`,
                  escalationContext: escContext,
                  auditTrail: [
                    ...q.auditTrail,
                    {
                      timestamp: t2,
                      actor: 'Callback Scheduler',
                      action: `Callback ${cbId} Scheduled`,
                      detail: `Target phone ${prev.patient.phone} • SLA 15 min.`
                    }
                  ]
                }
              : q
          )
        };
      });
    }, 500);
  };

  const simulateUnverifiedAni = (channel: 'SMS' | 'Voice') => {
    setState((prev) => {
      const ts = nowTime();
      const unverifiedPhone = '+1 (555) 999-0011';
      const steps: BackendStep[] = [
        {
          id: 'ani-1',
          label: `${channel === 'Voice' ? 'Caller ANI' : 'SMS Sender'} lookup`,
          status: 'failed',
          timestamp: ts,
          detail: `Unrecognized number ${unverifiedPhone} — 0 exact phone matches`,
          autonomy: 'Auto'
        },
        {
          id: 'ani-2',
          label: 'Permission Gateway (PHI Lock)',
          status: 'completed',
          timestamp: ts,
          detail: 'All EHR read/write tools locked; zero PHI disclosed',
          autonomy: 'Auto'
        },
        {
          id: 'ani-3',
          label: 'Two-factor identity challenge issued',
          status: 'running',
          detail: 'Awaiting DOB + ZIP verification or New Patient intake',
          autonomy: 'Needs approval'
        },
        {
          id: 'ani-4',
          label: 'Authorized profile unlock',
          status: 'pending',
          detail: 'Requires verified match before workflow execution',
          autonomy: 'Auto'
        }
      ];

      const blockedLog: ApiLogEntry = {
        id: makeId('API'),
        timestamp: ts,
        method: 'POST',
        endpoint: '/api/v1/identity/verify',
        adapter: `${channel} Identity Gateway (Simulated)`,
        correlationId: makeId('corr'),
        idempotencyKey: makeId('idem-ani'),
        executionStatus: '403 Blocked',
        verificationResult: 'Failed',
        durationMs: 32,
        requestPayload: { channel, aniOrPhone: unverifiedPhone },
        responsePayload: {
          error: 'ANI_NOT_RECOGNIZED',
          phiDisclosed: false,
          challengeIssued: 'DOB_AND_ZIP_OR_NEW_PATIENT'
        }
      };

      const sysMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'system',
        senderName: `${channel} Identity Gateway`,
        channel,
        timestamp: ts,
        autonomy: 'Auto',
        text: `Unrecognized ${channel === 'Voice' ? 'Caller ANI' : 'SMS number'} (${unverifiedPhone}). PHI read/write locked until identity is verified.`
      };

      const promptMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'ai',
        senderName: channel === 'Voice' ? 'CareBridge Voice AI' : 'CareBridge Access AI',
        channel,
        timestamp: ts,
        autonomy: 'Needs approval',
        text:
          channel === 'Voice'
            ? 'I couldn’t match the phone number you’re calling from to a patient profile. For your privacy, please verify your Date of Birth and ZIP code, tell me if you’re a new patient, or I can connect you to Registration.'
            : 'Hi! We don’t recognize this phone number on file, so I can’t share any health details yet. Reply 1 to verify your Date of Birth & ZIP, 2 if you are a new patient, or 3 to reach our registration desk.',
        backendSteps: steps,
        options: [
          {
            id: 'opt-ani-verify',
            label: 'Verify DOB (03/14/1984) & ZIP',
            actionType: 'VERIFY_ANI_DOB_ZIP',
            variant: 'primary'
          },
          {
            id: 'opt-ani-new',
            label: 'I am a new patient',
            actionType: 'START_NEW_PATIENT_INTAKE',
            variant: 'secondary'
          },
          {
            id: 'opt-ani-reg',
            label: 'Connect to Registration Desk',
            actionType: 'ESCALATE_REGISTRATION',
            variant: 'secondary'
          }
        ]
      };

      return {
        ...prev,
        activeChannel: channel,
        patient: { ...prev.patient, identityVerified: false },
        authSession: {
          ...prev.authSession,
          authenticated: false,
          verifiedOnceInSession: false,
          stepUpRequired: true,
          stepUpReason: `Unrecognized ${channel} ANI (${unverifiedPhone})`
        },
        scenarioFlags: {
          ...prev.scenarioFlags,
          activeCallConnected: channel === 'Voice',
          aniUnverified: true,
          newPatientMode: false
        },
        activeExecutionSteps: steps,
        apiLogs: appendApiLog(prev, blockedLog),
        messages: [...prev.messages, sysMsg, promptMsg],
        workflows: upsertSarahWorkflow(prev, 'WF-SARAH-ANI', 'Identity Verification', 'Identity Verification', {
          priority: 'High',
          autonomy: 'Needs approval',
          actionsAttempted: [
            `Received ${channel} request from unrecognized number ${unverifiedPhone}`,
            'Blocked PHI lookup via Permission Gateway (403)',
            'Issued DOB + ZIP challenge & New Patient fallback'
          ],
          ehrResponses: [`Identity Service 403: ANI ${unverifiedPhone} unrecognized`],
          unresolvedIssue: 'Awaiting DOB + ZIP verification or New Patient registration.',
          recommendedNextAction: 'Verify 2 identifiers before unlocking PT10245 or route to Registration.'
        }),
        queue: syncSarahQueue(
          prev,
          'Identity Verification',
          'Identity Verification',
          'High',
          'Needs approval',
          `Unverified ${channel} ANI (${unverifiedPhone}). Zero PHI disclosed; awaiting DOB+ZIP challenge.`,
          'WF-SARAH-ANI',
          {
            actor: 'Permission Gateway',
            action: `Unverified ${channel} ANI`,
            detail: `Locked PHI for ${unverifiedPhone}; challenge sent.`
          }
        )
      };
    });
  };

  const buildNewPatientState = (
    prev: PlatformState,
    openModalImmediately: boolean
  ): PlatformState => {
    const ts = nowTime();
    const displayChannel = prev.activeChannel === 'Voice' ? 'SMS' : prev.activeChannel;
    const steps: BackendStep[] = [
      {
        id: 'np-1',
        label: 'Multi-EHR identity search (3 EHRs)',
        status: 'completed',
        timestamp: ts,
        detail: '0 matches in EHR-A (Epic), EHR-B (Cerner), EHR-C (athena)',
        autonomy: 'Auto'
      },
      {
        id: 'np-2',
        label: 'New patient provisional intake created',
        status: 'completed',
        timestamp: ts,
        detail: 'Started fresh session PT-NEW-4091 (Cleared prior history)',
        autonomy: 'Auto'
      },
      {
        id: 'np-3',
        label: 'Secure onboarding & document capture',
        status: 'running',
        detail: 'Awaiting profile completion & Insurance/ID upload via Secure Link',
        autonomy: 'Needs approval'
      },
      {
        id: 'np-4',
        label: 'First-visit booking & registration verification',
        status: 'pending',
        detail: 'Requires patient confirmation & insurance check',
        autonomy: 'Needs approval'
      }
    ];

    const onboardLink: SecureDocLinkRequest = {
      tokenId: makeId('SEC-ONB'),
      url: 'https://secure.carebridge.example/onboard/PT-NEW-4091',
      mode: 'new_patient_registration',
      workflowTitle: 'New Patient Profile Registration & Document Upload',
      requiredDocTypes: ['Insurance Card', 'Government ID', 'Consent Form'],
      allowedFormats: 'PDF, JPG, or PNG (max 10 MB)',
      mandatoryFieldLabel: 'Insurance Payer & Member ID',
      instructions:
        'Phone number (555) 234-8910 is already pre-filled. Complete only missing profile fields and securely upload your Insurance Card or Photo ID.',
      reusedIdentity: false,
      completed: false
    };

    const sysMsg: ChatMessage = {
      id: makeId('MSG'),
      sender: 'system',
      senderName: 'Identity & Onboarding Service (Simulated)',
      channel: displayChannel,
      timestamp: ts,
      autonomy: 'Auto',
      text: 'Multi-EHR search across EHR-A, EHR-B, and EHR-C returned 0 matches. Started a fresh New Patient onboarding session (PT-NEW-4091).'
    };

    const npMsg: ChatMessage = {
      id: makeId('MSG'),
      sender: 'ai',
      senderName: 'CareBridge Onboarding AI',
      channel: displayChannel,
      timestamp: ts,
      autonomy: 'Needs approval',
      text: 'Welcome to CareBridge Health! I checked across our clinic systems and didn’t find an existing profile. I’ve kept your phone number and created a tokenized Secure Onboarding Link so you can create your profile and upload your insurance card safely.',
      secureDocLink: onboardLink,
      backendSteps: steps,
      options: [
        {
          id: 'opt-np-intake',
          label: 'Open Secure Onboarding & Upload Link',
          actionType: 'START_NEW_PATIENT_INTAKE',
          variant: 'primary'
        },
        {
          id: 'opt-np-slots',
          label: 'Book Appointment (Choose Dept, Doctor & Timing)',
          actionType: 'NEW_PATIENT_SLOTS',
          variant: 'secondary'
        },
        {
          id: 'opt-np-reg',
          label: 'Speak with Registration Desk',
          actionType: 'ESCALATE_REGISTRATION',
          variant: 'secondary'
        }
      ]
    };

    return {
      ...prev,
      activeChannel: displayChannel,
      activeSecureDocModal: openModalImmediately ? onboardLink : null,
      patient: {
        ...prev.patient,
        patientId: 'PT-NEW-4091',
        name: 'New Patient',
        dob: 'Pending registration',
        email: 'Pending registration',
        existingProvider: 'Unassigned',
        preferredTiming: 'Not set yet',
        identityVerified: false,
        identityConflict: false
      },
      appointments: [],
      resolutionLedger: [],
      episodeHistory: [],
      submittedDocuments: [],
      authSession: {
        ...prev.authSession,
        authenticated: false,
        verifiedOnceInSession: false,
        stepUpRequired: false,
        knownProfileFields: ['Phone: (555) 234-8910 (Auto-captured)']
      },
      scenarioFlags: {
        ...prev.scenarioFlags,
        newPatientMode: true,
        aniUnverified: false,
        activeCallConnected: false
      },
      activeExecutionSteps: steps,
      messages: [sysMsg, npMsg],
      workflows: upsertSarahWorkflow(prev, 'WF-NEW-PATIENT', 'Identity Verification', 'Awaiting Patient Input', {
        autonomy: 'Needs approval',
        actionsAttempted: [
          'Searched EHR-A, EHR-B, EHR-C -> 0 existing patient MRNs',
          'Started fresh New Patient onboarding session PT-NEW-4091',
          'Issued tokenized Secure Onboarding & Document Upload link'
        ],
        ehrResponses: ['Cross-EHR Search 200 OK: 0 matches (New Patient)'],
        unresolvedIssue: 'New patient onboarding in progress.',
        recommendedNextAction: 'Capture missing demographics, payer card, and confirm first-visit appointment.'
      })
    };
  };

  const simulateNewPatient = () => {
    setState((prev) => buildNewPatientState(prev, false));
  };

  const simulateExistingPatientSession = () => {
    setState(() => {
      const base = createInitialPlatformState();
      const ts = nowTime();
      const sysMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'system',
        senderName: 'Session & Context Service (Simulated)',
        channel: 'SMS',
        timestamp: ts,
        autonomy: 'Auto',
        text: `Existing patient Sarah Mitchell (${base.patient.patientId}) initiated a new session. Authenticated once via SMS/ANI; loaded 7-day history and preferences (${base.patient.preferredTiming}, ${base.patient.preferredLocation}).`
      };
      const aiMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'ai',
        senderName: 'CareBridge Access AI',
        channel: 'SMS',
        timestamp: ts,
        autonomy: 'Auto',
        text: 'Hi Sarah, welcome back! I’ve verified your identity cleanly and carried forward your profile, Dr. Emily Carter Cardiology record, and open items. How can I help you today?',
        options: [
          {
            id: 'opt-ex-book',
            label: 'Book or reschedule an appointment',
            actionType: 'PROMPT_BOOKING_CLARIFY',
            variant: 'primary'
          },
          {
            id: 'opt-ex-doc',
            label: 'Upload a document (Secure Link)',
            actionType: 'REQUEST_VERIFIED_DOC_LINK',
            payload: { topic: 'Prior Authorization' },
            variant: 'secondary'
          },
          {
            id: 'opt-ex-human',
            label: 'Speak with a person',
            actionType: 'REQUEST_HUMAN',
            variant: 'secondary'
          }
        ]
      };
      return {
        ...base,
        messages: [sysMsg, aiMsg]
      };
    });
  };

  const simulateIdentityConflict = () => {
    setState((prev) => {
      const ts = nowTime();
      const steps: BackendStep[] = [
        {
          id: 'id-1',
          label: 'Cross-EHR identity lookup',
          status: 'failed',
          timestamp: ts,
          detail: '2 conflicting records: EHR-A (Epic) & EHR-B (Cerner) matched',
          autonomy: 'Auto'
        },
        {
          id: 'id-2',
          label: 'Permission Gateway (Write Lock)',
          status: 'completed',
          timestamp: ts,
          detail: 'Halted all read/write EHR operations; zero PHI exposed',
          autonomy: 'Auto'
        },
        {
          id: 'id-3',
          label: 'Disambiguation challenge',
          status: 'running',
          detail: 'Awaiting DOB + ZIP to resolve EHR-A vs EHR-B match',
          autonomy: 'Needs approval'
        }
      ];

      const aiMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'ai',
        senderName: 'CareBridge Access AI',
        channel: prev.activeChannel,
        timestamp: ts,
        autonomy: 'Needs approval',
        text: 'For your security, I paused access to your record because two patient profiles across our merged clinics matched your name and phone number. No account details have been shown. Please verify your Date of Birth and ZIP code or connect with our Registration team.',
        backendSteps: steps,
        options: [
          {
            id: 'opt-id-verify',
            label: 'Verify DOB (03/14/1984) & ZIP',
            actionType: 'VERIFY_ANI_DOB_ZIP',
            variant: 'primary'
          },
          {
            id: 'opt-id-reg',
            label: 'Connect to Registration Desk',
            actionType: 'ESCALATE_REGISTRATION',
            variant: 'secondary'
          }
        ]
      };

      return {
        ...prev,
        patient: { ...prev.patient, identityVerified: false, identityConflict: true },
        authSession: {
          ...prev.authSession,
          authenticated: false,
          verifiedOnceInSession: false,
          stepUpRequired: true,
          stepUpReason: 'Multi-EHR Identity Conflict (EHR-A vs EHR-B)'
        },
        scenarioFlags: { ...prev.scenarioFlags, aniUnverified: true },
        activeExecutionSteps: steps,
        messages: [...prev.messages, aiMsg],
        workflows: upsertSarahWorkflow(prev, 'WF-SARAH-CONFLICT', 'Identity Verification', 'Identity Verification', {
          priority: 'High',
          autonomy: 'Needs approval',
          actionsAttempted: [
            'Detected duplicate candidate matches across EHR-A & EHR-B',
            'Locked all read/write APIs to prevent cross-patient leak',
            'Issued DOB + ZIP disambiguation challenge'
          ],
          ehrResponses: ['Identity Service 409 Conflict: 2 candidate MRNs'],
          unresolvedIssue: 'Conflicting identity across merged EHRs.',
          recommendedNextAction: 'Verify DOB + ZIP or escalate to Registration & Identity Team.'
        }),
        queue: syncSarahQueue(
          prev,
          'Identity Verification',
          'Identity Verification',
          'High',
          'Needs approval',
          'Cross-EHR identity conflict (EHR-A vs EHR-B). Write operations locked.',
          'WF-SARAH-CONFLICT',
          {
            actor: 'Permission Gateway',
            action: 'Conflict Write Lock',
            detail: '2 candidate profiles detected; zero PHI exposed.'
          }
        )
      };
    });
  };

  const openSecureDocModal = (req: SecureDocLinkRequest) => {
    setState((prev) => ({
      ...prev,
      activeSecureDocModal: req
    }));
  };

  const closeSecureDocModal = () => {
    setState((prev) => ({
      ...prev,
      activeSecureDocModal: null
    }));
  };

  const triggerStepUpVerification = (reason = 'Authenticated session expired after 30 min inactivity') => {
    setState((prev) => {
      const ts = nowTime();
      const displayChannel = prev.activeChannel === 'Voice' ? 'SMS' : prev.activeChannel;
      const steps: BackendStep[] = [
        {
          id: 'stepup-1',
          label: 'Session security boundary check',
          status: 'failed',
          timestamp: ts,
          detail: reason,
          autonomy: 'Auto'
        },
        {
          id: 'stepup-2',
          label: 'Step-up verification requested',
          status: 'running',
          detail: 'Fresh DOB + ZIP required only due to expiry/risk/step-up policy',
          autonomy: 'Needs approval'
        }
      ];

      return {
        ...prev,
        activeChannel: displayChannel,
        patient: { ...prev.patient, identityVerified: false },
        authSession: {
          ...prev.authSession,
          authenticated: false,
          verifiedOnceInSession: false,
          stepUpRequired: true,
          stepUpReason: reason
        },
        scenarioFlags: { ...prev.scenarioFlags, aniUnverified: true, activeCallConnected: false },
        activeExecutionSteps: steps,
        messages: [
          ...prev.messages,
          {
            id: makeId('MSG'),
            sender: 'ai',
            senderName: 'CareBridge Access AI',
            channel: displayChannel,
            timestamp: ts,
            autonomy: 'Needs approval',
            text: `For your security (${reason}), please complete a quick one-time verification of your Date of Birth and ZIP before we continue.`,
            backendSteps: steps,
            options: [
              {
                id: 'opt-stepup-verify',
                label: 'Verify DOB (03/14/1984) & ZIP',
                actionType: 'VERIFY_ANI_DOB_ZIP',
                variant: 'primary'
              },
              {
                id: 'opt-stepup-reg',
                label: 'Connect to Registration Desk',
                actionType: 'ESCALATE_REGISTRATION',
                variant: 'secondary'
              }
            ]
          }
        ]
      };
    });
  };

  const requestVerifiedPatientDocuments = (
    workflowTopic: 'Prior Authorization' | 'Referral Coordination' | 'Prescription Upload' | 'Consent Form' = 'Prior Authorization'
  ) => {
    const ts = nowTime();
    setState((prev) => {
      if (!prev.authSession.authenticated) {
        return prev;
      }

      const displayChannel = prev.activeChannel === 'Voice' ? 'SMS' : prev.activeChannel;
      const docToken = makeId('SEC-DOC');
      const requiredDocTypes: SecureDocumentType[] =
        workflowTopic === 'Prior Authorization'
          ? ['Medical Report', 'Insurance Card', 'Referral Letter']
          : workflowTopic === 'Referral Coordination'
          ? ['Referral Letter', 'Insurance Card']
          : workflowTopic === 'Prescription Upload'
          ? ['Prescription', 'Insurance Card']
          : ['Consent Form', 'Insurance Card'];

      const docLink: SecureDocLinkRequest = {
        tokenId: docToken,
        url: `https://secure.carebridge.example/upload/${docToken}`,
        mode: 'verified_patient',
        workflowTitle: `${workflowTopic} — Verified Patient Document Submission`,
        requiredDocTypes,
        allowedFormats: 'PDF, JPG, or PNG (max 10 MB)',
        mandatoryFieldLabel:
          workflowTopic === 'Prior Authorization'
            ? 'Ordering Provider / Procedure Reference'
            : workflowTopic === 'Prescription Upload'
            ? 'Pharmacy Name & Medication'
            : 'Visit / Document Date',
        instructions:
          'Your identity (PT10245) is already verified for this session and reused automatically. Upload your document securely here—never send sensitive files via standard SMS.',
        reusedIdentity: true,
        completed: false
      };

      const steps: BackendStep[] = [
        {
          id: 'doc-1',
          label: 'Verified session reused (No re-verification)',
          status: 'completed',
          timestamp: ts,
          detail: `Reused ${prev.authSession.sessionId} (${prev.patient.name} • ${prev.patient.patientId})`,
          autonomy: 'Auto'
        },
        {
          id: 'doc-2',
          label: `Policy validated: ${workflowTopic} requires document`,
          status: 'completed',
          timestamp: ts,
          detail: `Missing doc identified; blocked unencrypted ${displayChannel} file collection`,
          autonomy: 'Auto'
        },
        {
          id: 'doc-3',
          label: 'Tokenized secure upload link issued',
          status: 'running',
          timestamp: ts,
          detail: `Encrypted URL ${docLink.url} scoped to ${prev.patient.patientId}`,
          autonomy: 'Needs approval'
        },
        {
          id: 'doc-4',
          label: 'Completeness validation & workflow continuation',
          status: 'pending',
          detail: 'Awaiting encrypted upload via Secure Portal link',
          autonomy: 'Auto'
        }
      ];

      const epChannel: EpisodeHistoryItem['channel'] =
        displayChannel === 'Web Chat' ? 'Chatbot (Web)' : 'SMS';

      const aiText = `Since your identity is already verified in this session, there is no need to verify again. To complete your ${workflowTopic}, clinic policy requires a supporting document (${requiredDocTypes[0]} or ${requiredDocTypes[1]}). For privacy, please do not attach documents here—use your encrypted secure upload link below.`;

      const aiMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'ai',
        senderName: 'CareBridge Access AI',
        channel: displayChannel,
        timestamp: ts,
        autonomy: 'Auto',
        text: aiText,
        secureDocLink: docLink,
        backendSteps: steps,
        options: [
          {
            id: 'opt-open-doc-link',
            label: 'Open Secure Upload Link',
            actionType: 'OPEN_SECURE_DOC_MODAL',
            payload: { tokenId: docToken },
            variant: 'primary'
          },
          {
            id: 'opt-doc-human',
            label: 'Talk to a person',
            actionType: 'REQUEST_HUMAN',
            variant: 'secondary'
          }
        ]
      };

      const linkLog: ApiLogEntry = {
        id: makeId('API'),
        timestamp: ts,
        method: 'POST',
        endpoint: '/api/v1/documents/secure-link',
        adapter: 'Secure Document Gateway (Simulated)',
        correlationId: makeId('corr'),
        idempotencyKey: docToken,
        executionStatus: '201 Created',
        verificationResult: 'Pending',
        durationMs: 64,
        requestPayload: {
          patientId: prev.patient.patientId,
          sessionId: prev.authSession.sessionId,
          verifiedIdentityReused: true,
          workflowTopic
        },
        responsePayload: {
          tokenId: docToken,
          secureUrl: docLink.url,
          phiOverSmsBlocked: true,
          allowedFormats: ['PDF', 'JPG', 'PNG']
        }
      };

      return {
        ...prev,
        activeChannel: displayChannel,
        authSession: {
          ...prev.authSession,
          reusedCount: prev.authSession.reusedCount + 1
        },
        scenarioFlags: { ...prev.scenarioFlags, activeCallConnected: false },
        activeExecutionSteps: steps,
        apiLogs: appendApiLog(prev, linkLog),
        episodeHistory: syncLiveEpisodeHistory(
          prev,
          [{ sender: 'ai', senderName: 'CareBridge Access AI', timestamp: `Today, ${ts}`, text: aiText }],
          epChannel,
          `${workflowTopic} — Secure Doc Link Issued`,
          'Reused verified session; awaiting encrypted document upload',
          `AI Summary: Reused authenticated session (${prev.authSession.sessionId}) for ${workflowTopic} without re-verifying identity and issued encrypted upload link ${docToken}.`
        ),
        messages: [...prev.messages, aiMsg],
        workflows: upsertSarahWorkflow(
          prev,
          workflowTopic === 'Prior Authorization' ? 'WF-SARAH-ELIG' : 'WF-SARAH-DOCS',
          workflowTopic === 'Prior Authorization' ? 'Prior Authorization' : 'General Access',
          'Awaiting Patient Input',
          {
            autonomy: 'Auto',
            actionsAttempted: [
              `Reused verified session ${prev.authSession.sessionId} (zero repeat verification)`,
              `Policy Engine flagged required document for ${workflowTopic}`,
              `Issued encrypted upload link ${docToken} over ${displayChannel}`
            ],
            unresolvedIssue: `Awaiting patient upload via secure link (${docToken}).`,
            recommendedNextAction: 'Validate format & completeness automatically upon submission.'
          }
        )
      };
    });
  };

  const submitSecureDocAndProfile: PlatformContextValue['submitSecureDocAndProfile'] = (payload) => {
    const ts = nowTime();
    setState((prev) => {
      const displayChannel = prev.activeChannel === 'Voice' ? 'SMS' : prev.activeChannel;
      const ext = payload.fileName.split('.').pop()?.toUpperCase() || 'PDF';
      const tokenId = prev.activeSecureDocModal?.tokenId ?? makeId('SEC-DOC');

      const docEntry: SubmittedDocument = {
        id: makeId('DOC'),
        docType: payload.docType,
        fileName: payload.fileName,
        format: ext,
        sizeLabel: '1.4 MB',
        workflowContext:
          payload.mode === 'new_patient_registration'
            ? 'New Patient Profile Registration'
            : prev.activeSecureDocModal?.workflowTitle ?? 'Prior Authorization (PA-44109)',
        mandatoryFieldLabel: payload.mandatoryFieldLabel,
        mandatoryFieldValue: payload.mandatoryFieldValue,
        validationStatus: 'Validated & Complete',
        uploadedAt: ts,
        channelIssued: displayChannel,
        securityToken: tokenId
      };

      const uploadLog: ApiLogEntry = {
        id: makeId('API'),
        timestamp: ts,
        method: 'POST',
        endpoint:
          payload.mode === 'new_patient_registration'
            ? '/api/v1/patients/onboarding'
            : '/api/v1/documents/secure-upload',
        adapter: 'Secure Document & Identity Gateway (Simulated)',
        correlationId: makeId('corr'),
        idempotencyKey: tokenId,
        executionStatus: '201 Created',
        verificationResult: 'Verified',
        durationMs: 118,
        requestPayload: {
          mode: payload.mode,
          docType: payload.docType,
          format: ext,
          mandatoryField: payload.mandatoryFieldValue,
          reusedVerifiedIdentity: payload.mode === 'verified_patient'
        },
        responsePayload: {
          documentId: docEntry.id,
          completenessCheck: 'PASSED',
          malwareScan: 'CLEAN',
          encryptedAtRest: 'AES-256'
        }
      };

      const steps: BackendStep[] = [
        {
          id: 'sub-1',
          label:
            payload.mode === 'new_patient_registration'
              ? 'New patient profile & phone bound securely'
              : 'Verified session reused (No re-verification)',
          status: 'completed',
          timestamp: ts,
          detail:
            payload.mode === 'new_patient_registration'
              ? `Created profile for ${payload.fullName || 'New Patient'} (Phone ${prev.patient.phone} reused)`
              : `Authenticated session ${prev.authSession.sessionId} verified for upload`,
          autonomy: 'Auto'
        },
        {
          id: 'sub-2',
          label: 'Format, completeness & mandatory fields validated',
          status: 'completed',
          timestamp: ts,
          detail: `${payload.docType} (${payload.fileName}, ${ext}) + "${payload.mandatoryFieldValue}" verified`,
          autonomy: 'Auto'
        },
        {
          id: 'sub-3',
          label: 'Encrypted document stored & workflow continued',
          status: 'completed',
          timestamp: ts,
          detail:
            payload.mode === 'new_patient_registration'
              ? 'Profile verified & Cardiology new-patient slots unlocked'
              : 'Prior Auth PA-44109 updated & submitted to payer review',
          autonomy: 'Auto'
        }
      ];

      const epChannel: EpisodeHistoryItem['channel'] =
        displayChannel === 'Web Chat' ? 'Chatbot (Web)' : 'SMS';

      const confirmText =
        payload.mode === 'new_patient_registration'
          ? `Your profile and ${payload.docType} (${payload.fileName}) are verified and complete. We reused your phone number automatically—you won’t need to repeat your info again in this session. Would you like to book your first appointment now? Tell me your preferred department, doctor, and time of day (Morning/Afternoon)—or choose below:`
          : `I validated your ${payload.docType} (${payload.fileName}) and mandatory reference (${payload.mandatoryFieldValue})—all checks passed cleanly. I attached it directly to Cardiac imaging prior authorization PA-44109 and resumed your workflow without any repeat verification.`;

      const confirmMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'ai',
        senderName: payload.mode === 'new_patient_registration' ? 'CareBridge Onboarding AI' : 'CareBridge Access AI',
        channel: displayChannel,
        timestamp: ts,
        autonomy: 'Auto',
        text: confirmText,
        backendSteps: steps,
        verificationReceipt: {
          id: docEntry.id,
          title:
            payload.mode === 'new_patient_registration'
              ? 'Profile Registration & Document Verified'
              : 'Secure Document Receipt Verified',
          whatWasDone: `${payload.docType} (${payload.fileName}) encrypted, completeness-checked & linked`,
          confirmedBy: 'Secure Document Gateway + EHR-A',
          timestamp: ts
        },
        options:
          payload.mode === 'new_patient_registration'
            ? [
                {
                  id: 'opt-np-next-slots',
                  label: 'Book an appointment (choose dept, doctor & timing)',
                  actionType: 'NEW_PATIENT_SLOTS',
                  variant: 'primary'
                },
                {
                  id: 'opt-np-cb',
                  label: 'Request a callback',
                  actionType: 'REQUEST_CALLBACK',
                  variant: 'secondary'
                }
              ]
            : [
                {
                  id: 'opt-after-doc-sched',
                  label: 'Check Cardiology appointment slots',
                  actionType: 'SHOW_OTHER_SLOTS',
                  variant: 'primary'
                },
                {
                  id: 'opt-after-doc-human',
                  label: 'Talk to a person',
                  actionType: 'REQUEST_HUMAN',
                  variant: 'secondary'
                }
              ]
      };

      const updatedMessages = prev.messages.map((m) =>
        m.secureDocLink && m.secureDocLink.tokenId === tokenId
          ? { ...m, secureDocLink: { ...m.secureDocLink, completed: true } }
          : m
      );

      return {
        ...prev,
        activeChannel: displayChannel,
        activeSecureDocModal: null,
        patient:
          payload.mode === 'new_patient_registration'
            ? {
                ...prev.patient,
                name: payload.fullName?.trim() || prev.patient.name,
                dob: payload.dob?.trim() || prev.patient.dob,
                email: payload.email?.trim() || prev.patient.email,
                identityVerified: true,
                identityConflict: false
              }
            : prev.patient,
        authSession: {
          ...prev.authSession,
          authenticated: true,
          verifiedOnceInSession: true,
          stepUpRequired: false,
          verifiedAt: payload.mode === 'new_patient_registration' ? ts : prev.authSession.verifiedAt,
          verificationMethod:
            payload.mode === 'new_patient_registration'
              ? 'Secure Onboarding Link + ID Check'
              : prev.authSession.verificationMethod,
          reusedCount: prev.authSession.reusedCount + 1
        },
        scenarioFlags: {
          ...prev.scenarioFlags,
          newPatientMode: payload.mode === 'new_patient_registration',
          aniUnverified: false,
          activeCallConnected: false
        },
        priorAuth:
          payload.mode === 'verified_patient'
            ? {
                ...prev.priorAuth,
                status: 'Documentation Submitted — Under Payer Review',
                missingItem: 'None (Uploaded via Secure Link)',
                nextAction: 'Payer determination within 48 hours',
                lastUpdated: `Today, ${ts}`
              }
            : prev.priorAuth,
        submittedDocuments: [docEntry, ...prev.submittedDocuments],
        activeExecutionSteps: steps,
        apiLogs: appendApiLog(prev, uploadLog),
        resolutionLedger: appendLedger(
          prev,
          payload.mode === 'new_patient_registration' ? 'New Patient Registration' : 'Secure Document Verified',
          `${payload.docType} (${payload.fileName}) validated & attached`,
          'Secure Document Gateway',
          'Auto'
        ),
        episodeHistory: syncLiveEpisodeHistory(
          prev,
          [{ sender: 'ai', senderName: 'CareBridge Access AI', timestamp: `Today, ${ts}`, text: confirmText }],
          epChannel,
          payload.mode === 'new_patient_registration'
            ? 'New Patient Registration Completed'
            : 'Secure Document Verified & Workflow Continued',
          `${payload.docType} (${payload.fileName}) completeness-verified via secure link`,
          `AI Summary: Completed encrypted ${payload.docType} (${payload.fileName}) upload via tokenized link without duplicate verification; workflow automatically resumed.`
        ),
        messages: [...updatedMessages, confirmMsg],
        workflows: upsertSarahWorkflow(
          prev,
          payload.mode === 'new_patient_registration' ? 'WF-NEW-PATIENT' : 'WF-SARAH-ELIG',
          payload.mode === 'new_patient_registration' ? 'Identity Verification' : 'Prior Authorization',
          'Verified Resolved',
          {
            autonomy: 'Auto',
            verifiedResolution: true,
            resolutionSeconds: 42,
            actionsAttempted: [
              payload.mode === 'new_patient_registration'
                ? 'Completed New Patient profile + encrypted document via Secure Onboarding Link'
                : `Reused verified session ${prev.authSession.sessionId} for encrypted upload`,
              `Validated ${payload.docType} (${ext}) & mandatory field (${payload.mandatoryFieldValue})`,
              'Confirmed completeness & automatically resumed downstream workflow'
            ],
            ehrResponses: [`Document Gateway 201 Created: ${docEntry.id} (${ext}) -> PASSED`],
            recommendedNextAction: 'Completed and verified; workflow continued.'
          }
        )
      };
    });
  };

  const simulateConcurrentSmsAndVoice = () => {
    setState((prev) => {
      const ts = nowTime();
      const smsMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'patient',
        senderName: prev.patient.name,
        channel: 'SMS',
        timestamp: ts,
        text: 'Just sent my pharmacy zip via SMS while staying on this voice call.'
      };
      const voiceMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'ai',
        senderName: 'CareBridge Voice AI',
        channel: 'Voice',
        timestamp: ts,
        autonomy: 'Human only',
        text: 'Got your SMS message right here on the call, Sarah! Since you asked to verify both the $120 statement and your refill simultaneously, I’m keeping your Voice call active and connecting Patient Access Resolution Team — Ujjwal with your live SMS + Voice history.'
      };

      const escContext: QueueItem['escalationContext'] = {
        reason: 'Concurrent SMS + Voice session escalated for live coordinator assistance.',
        context: 'Patient is actively on Voice Call AND messaging via SMS simultaneously.',
        statementRetrieved: 'Yes (INV-2026-1212)',
        invoiceStatus: prev.billing.status,
        paymentAdjustmentAttempted: 'No',
        recommendedNextAction: 'Speak with Sarah on active Voice call while sending written confirmation to her active SMS thread.',
        sla: 'Immediate'
      };

      const liveLines: EpisodeTranscriptLine[] = [
        {
          sender: 'patient',
          senderName: 'Sarah Mitchell (SMS during Voice)',
          timestamp: `Today, ${ts}`,
          text: smsMsg.text
        },
        {
          sender: 'ai',
          senderName: 'CareBridge Voice AI',
          timestamp: `Today, ${ts}`,
          text: voiceMsg.text
        }
      ];

      return {
        ...prev,
        activeChannel: 'Voice',
        scenarioFlags: {
          ...prev.scenarioFlags,
          activeCallConnected: true,
          dualChannelSmsAndVoice: true
        },
        episodeHistory: syncLiveEpisodeHistory(
          prev,
          liveLines,
          'SMS + Voice (Concurrent)',
          'Concurrent SMS + Voice Access Escalation',
          'Both SMS and Voice active simultaneously; unified context synced to Operations'
        ),
        messages: [...prev.messages, smsMsg, voiceMsg],
        workflows: upsertSarahWorkflow(prev, 'WF-SARAH-DUAL', 'General Access', 'Human Escalation', {
          priority: 'High',
          autonomy: 'Human only',
          assignedAgent: 'Omnichannel Coordinator Desk',
          actionsAttempted: [
            'Detected concurrent SMS reply while Voice Call active',
            'Merged SMS & Voice transcripts into single canonical PT10245 timeline',
            'Updated 7-Day Episode History & routed dual-channel session to Staff Queue'
          ],
          ehrResponses: ['Session Manager: SMS + Voice concurrently active on PT10245'],
          unresolvedIssue: 'Patient active on both SMS and Voice awaiting live coordinator.',
          reasonForEscalation: 'Concurrent SMS + Voice coordinator request.',
          recommendedNextAction: escContext.recommendedNextAction
        }),
        queue: prev.queue.map((q) =>
          q.id === 'Q-SARAH'
            ? {
                ...q,
                channel: 'Voice',
                concurrentChannels: ['SMS', 'Voice'],
                status: 'Human Escalation',
                priority: 'High',
                autonomy: 'Human only',
                requestCategory: 'General Access',
                workflowId: 'WF-SARAH-DUAL',
                assignedAgent: 'Unassigned (Omnichannel)',
                summary: 'DUAL-ACTIVE (SMS + Voice): Patient is on live Voice call and texting on SMS simultaneously.',
                escalationContext: escContext,
                auditTrail: [
                  ...q.auditTrail,
                  {
                    timestamp: ts,
                    actor: 'Omnichannel Session Manager',
                    action: 'Concurrent SMS + Voice Synced',
                    detail: 'Merged live SMS + Voice messages into Staff Workspace & Episode History.'
                  }
                ]
              }
            : q
        )
      };
    });
  };

  // Multi-day (5-7 days later) & Cross-Channel (SMS -> IVR/Voice -> Chatbot) Context Recognition
  const simulateMultiDayReturn = () => {
    setState((prev) => {
      const ts = nowTime();
      const sysMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'system',
        senderName: 'Cross-Channel Context Graph (PT10245)',
        channel: 'Web Chat',
        timestamp: ts,
        autonomy: 'Auto',
        text: 'Returning patient recognized after 6 days. Stitched Episode 1 (Dec 10 • SMS) + Episode 2 (Dec 15 • IVR/Voice) into today’s Web Chatbot session using canonical key PT10245.'
      };
      const aiMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'ai',
        senderName: 'CareBridge Access Chatbot',
        channel: 'Web Chat',
        timestamp: ts,
        autonomy: 'Auto',
        episodeHistoryCard: true,
        text: 'Welcome back, Sarah! I see your SMS conversation from 7 days ago (Cardiology slot & Atorvastatin refill) and your IVR/Voice call 2 days ago regarding your Cardiac imaging prior authorization (PA-44109) and $120 statement. You don’t need to repeat any details—would you like to continue one of those or start something new?',
        options: [
          {
            id: 'opt-ret-pa',
            label: 'Continue Cardiac Imaging PA',
            actionType: 'RESUME_PA_FROM_HISTORY',
            variant: 'primary'
          },
          {
            id: 'opt-ret-bill',
            label: 'Review $120 Statement',
            actionType: 'RESUME_BILLING_FROM_HISTORY',
            variant: 'secondary'
          },
          {
            id: 'opt-ret-human',
            label: 'Talk to a coordinator (with history)',
            actionType: 'REQUEST_HUMAN',
            variant: 'secondary'
          }
        ]
      };

      const ep3 = {
        id: 'EP-3',
        dayLabel: 'Day 7 (Today)',
        dateLabel: 'Dec 17, 2026',
        channel: 'Chatbot (Web)' as const,
        topic: 'Cross-Channel Follow-Up (PA-44109 & Billing)',
        aiSummary:
          'AI Summary (Web Chatbot): Sarah returned 6 days after initial SMS & 2 days after IVR call; automatically inherited PT10245 profile, Resolution Ledger, and open PA-44109 / $120 statement.',
        outcome: 'Inherited Day 0 SMS + Day 5 IVR/Voice context automatically; zero repeat info',
        status: 'Active Now' as const,
        contextCarried: 'Full Resolution Ledger + Open PA-44109 + INV-2026-1212',
        transcript: [
          {
            sender: 'system' as const,
            senderName: 'Cross-Channel Context Graph',
            timestamp: `Dec 17, ${ts}`,
            text: 'Stitched Dec 10 SMS + Dec 15 IVR/Voice episodes into today’s Web Chatbot session.'
          },
          {
            sender: 'ai' as const,
            senderName: 'CareBridge Access Chatbot',
            timestamp: `Dec 17, ${ts}`,
            text: 'Welcome back, Sarah! Ready to continue your Cardiac imaging PA or $120 statement without repeating details.'
          }
        ]
      };

      const updatedHistory = [
        ep3,
        ...prev.episodeHistory.filter((e) => e.id !== 'EP-3')
      ];

      return {
        ...prev,
        activeChannel: 'Web Chat',
        episodeHistory: updatedHistory,
        scenarioFlags: {
          ...prev.scenarioFlags,
          activeCallConnected: false,
          multiDayReturnSimulated: true
        },
        messages: [...prev.messages, sysMsg, aiMsg],
        workflows: upsertSarahWorkflow(prev, 'WF-SARAH-RETURN', 'Prior Authorization', 'Awaiting Patient Input', {
          autonomy: 'Auto',
          actionsAttempted: [
            'Matched Web Chatbot session to canonical Patient ID PT10245',
            'Hydrated Episode 1 (Dec 10 SMS) & Episode 2 (Dec 15 IVR/Voice)',
            'Presented prior conversation timeline & open items with zero re-entry'
          ],
          ehrResponses: ['Context Store 200 OK: 2 prior episodes (SMS, IVR/Voice) linked within 7-day window'],
          unresolvedIssue: 'Returning patient on Chatbot following up on Day 5 IVR/Voice inquiry.',
          recommendedNextAction: 'Resolve PA-44109 or $120 inquiry cleanly to preserve 7-day Verified Resolution.',
          aiSummary: 'Returning patient (Day +6 after first contact) across SMS → IVR/Voice → Web Chatbot. Full context carried over.'
        }),
        queue: syncSarahQueue(
          prev,
          'Prior Authorization',
          'Awaiting Patient Input',
          'Normal',
          'Auto',
          'Returning Patient (Day +6 • SMS → IVR/Voice → Chatbot): Prior 2 episodes linked cleanly.',
          'WF-SARAH-RETURN',
          {
            actor: 'Conversation Context Service',
            action: '7-Day Cross-Channel Stitch',
            detail: 'Linked Dec 10 (SMS) + Dec 15 (IVR/Voice) into Dec 17 (Web Chatbot).'
          }
        )
      };
    });
  };

  const appendApiLog = (prev: PlatformState, log: ApiLogEntry): ApiLogEntry[] => {
    return [log, ...prev.apiLogs].slice(0, 30);
  };

  const appendLedger = (
    prev: PlatformState,
    category: string,
    summary: string,
    verifiedBy: string,
    autonomy: AutonomyLevel
  ): ResolutionLedgerItem[] => {
    const item: ResolutionLedgerItem = {
      id: makeId('LEDGER'),
      category,
      summary,
      verifiedBy,
      timestamp: nowTime(),
      autonomy
    };
    const filtered = prev.resolutionLedger.filter((l) => l.category !== category);
    return [item, ...filtered];
  };

  const upsertSarahWorkflow = (
    prev: PlatformState,
    id: string,
    category: WorkflowCategory,
    nextState: WorkflowState,
    updates: Partial<WorkflowInstance>
  ): WorkflowInstance[] => {
    const exists = prev.workflows.some((w) => w.id === id);
    if (exists) {
      return prev.workflows.map((w) =>
        w.id === id
          ? {
              ...w,
              ...updates,
              category,
              state: nextState,
              channel: prev.activeChannel,
              updatedAt: nowTime()
            }
          : w
      );
    }
    const created: WorkflowInstance = {
      id,
      patientId: prev.patient.patientId,
      patientName: prev.patient.name,
      clinicSite: 'Downtown Medical Center',
      ehrSource: 'EHR-A (Epic Downtown)',
      category,
      state: nextState,
      channel: prev.activeChannel,
      priority: updates.priority ?? 'Normal',
      autonomy: updates.autonomy ?? 'Auto',
      waitTimeMinutes: updates.waitTimeMinutes ?? 1,
      assignedAgent: updates.assignedAgent ?? `${category} Agent`,
      startedAt: nowTime(),
      updatedAt: nowTime(),
      actionsAttempted: updates.actionsAttempted ?? [],
      ehrResponses: updates.ehrResponses ?? [],
      unresolvedIssue: updates.unresolvedIssue,
      reasonForEscalation: updates.reasonForEscalation,
      recommendedNextAction: updates.recommendedNextAction ?? 'Monitor workflow execution.',
      aiSummary: updates.aiSummary ?? `${category} workflow initiated for Sarah Mitchell.`,
      slaTarget: updates.slaTarget ?? '15 min',
      verifiedResolution: updates.verifiedResolution ?? false,
      resolutionSeconds: updates.resolutionSeconds
    };
    return [created, ...prev.workflows];
  };

  const syncSarahQueue = (
    prev: PlatformState,
    category: WorkflowCategory,
    status: WorkflowState,
    priority: Priority,
    autonomy: AutonomyLevel,
    summary: string,
    workflowId: string,
    auditEntry?: { actor: string; action: string; detail: string },
    escalationContext?: QueueItem['escalationContext'],
    assignedAgent?: string,
    voiceWarmTransfer?: QueueItem['voiceWarmTransfer']
  ): QueueItem[] => {
    return prev.queue.map((q) => {
      if (q.id !== 'Q-SARAH') return q;
      const newAudit = auditEntry
        ? [...q.auditTrail, { timestamp: nowTime(), ...auditEntry }]
        : q.auditTrail;
      return {
        ...q,
        requestCategory: category,
        channel: voiceWarmTransfer ? 'Voice' : prev.activeChannel,
        status,
        priority,
        autonomy,
        workflowId,
        summary,
        assignedAgent: assignedAgent ?? q.assignedAgent,
        escalationContext: escalationContext ?? q.escalationContext,
        voiceWarmTransfer: voiceWarmTransfer ?? q.voiceWarmTransfer,
        auditTrail: newAudit
      };
    });
  };

  const executeBookingSequence = (
    slotId: string,
    slotDateTime: string,
    userText: string,
    forceSlotUnavailable = false,
    providerName = 'Dr. Emily Carter',
    specialtyName = 'Cardiology',
    locationName = 'Downtown Medical Center',
    bookedByStaffName?: string
  ) => {
    const ts = nowTime();
    const idemKey = `idem-book-${slotId.toLowerCase()}`;

    setState((prev) => {
      const displayChannel = prev.activeChannel === 'Voice' && forceSlotUnavailable ? 'Web Chat' : prev.activeChannel;
      const notifyChannel = prev.activeChannel === 'Voice' ? 'SMS' : prev.activeChannel;
      const userMsg: ChatMessage = bookedByStaffName
        ? {
            id: makeId('MSG'),
            sender: 'staff',
            senderName: bookedByStaffName,
            channel: notifyChannel,
            timestamp: ts,
            autonomy: 'Human only',
            text: `Hi ${prev.patient.name}, I am booking your ${specialtyName} appointment with ${providerName} for ${slotDateTime} (${locationName}) on your behalf now—confirming with EHR Scheduling...`
          }
        : {
            id: makeId('MSG'),
            sender: 'patient',
            senderName: prev.patient.name,
            channel: displayChannel,
            timestamp: ts,
            text: userText
          };

      const pendingAppts = prev.appointments.map((a) =>
        a.isPrimary
          ? {
              ...a,
              dateTime: slotDateTime,
              status: 'Pending' as const,
              verificationSource: 'Pending Backend Verification'
            }
          : a
      );

      const initialSteps: BackendStep[] = [
        { id: 'step-ehr', label: 'EHR-A event received', status: 'completed', timestamp: '11:42 AM', detail: 'Cancellation event matched PT10245', autonomy: 'Auto' },
        { id: 'step-slot', label: 'Live slot & consent checked', status: 'running', detail: `Checking availability for ${slotDateTime}`, autonomy: 'Auto' },
        { id: 'step-policy', label: 'Scheduling policy & approval gate', status: 'pending', detail: 'Patient approval & Cardiology rules', autonomy: 'Needs approval' },
        { id: 'step-book', label: 'Booking API executed', status: 'pending', detail: `Idempotency key: ${idemKey}`, autonomy: 'Auto' },
        { id: 'step-readback', label: 'Appointment record retrieved', status: 'pending', detail: 'Independent GET verification', autonomy: 'Auto' },
        { id: 'step-verify', label: 'Verification successful', status: 'pending', detail: 'Required before Verified Resolved', autonomy: 'Auto' }
      ];

      return {
        ...prev,
        activeChannel: displayChannel,
        scenarioFlags: {
          ...prev.scenarioFlags,
          activeCallConnected: displayChannel === 'Voice' ? prev.scenarioFlags.activeCallConnected : false
        },
        appointments: pendingAppts,
        activeExecutionSteps: initialSteps,
        messages: [...prev.messages, userMsg],
        workflows: upsertSarahWorkflow(prev, 'WF-SARAH-SCHED', 'Scheduling', 'Executing', {
          autonomy: 'Auto',
          actionsAttempted: [
            'Retrieved existing appointment APT-88412 from EHR-A',
            `Checking live slot ${slotId} (${slotDateTime})`
          ],
          unresolvedIssue: 'Executing booking and waiting for independent backend verification.'
        }),
        queue: syncSarahQueue(
          prev,
          'Scheduling',
          'Pending Verification',
          'Normal',
          'Auto',
          `Executing reschedule to ${slotDateTime}; awaiting independent EHR-A verification.`,
          'WF-SARAH-SCHED',
          {
            actor: 'Scheduling Agent',
            action: 'Execution Started',
            detail: `Slot check & idempotent booking initiated for ${slotDateTime}.`
          }
        )
      };
    });

    // Stage 2: Slot Unavailable Conflict OR Happy Path Pending Verification
    setTimeout(() => {
      setState((prev) => {
        if (forceSlotUnavailable || prev.scenarioFlags.slotUnavailableNextAttempt) {
          const t2 = nowTime();
          const failSteps: BackendStep[] = [
            { id: 'step-ehr', label: 'EHR-A event received', status: 'completed', timestamp: '11:42 AM', detail: 'Original cancellation event', autonomy: 'Auto' },
            { id: 'step-slot', label: 'Live slot & consent checked', status: 'completed', timestamp: t2, detail: 'Initial slot check passed', autonomy: 'Auto' },
            { id: 'step-policy', label: 'Scheduling policy & approval gate', status: 'completed', timestamp: t2, detail: 'Patient confirmation received', autonomy: 'Needs approval' },
            { id: 'step-book', label: 'Booking API executed', status: 'failed', timestamp: t2, detail: '409 Conflict — Slot claimed concurrently', autonomy: 'Auto' },
            { id: 'step-readback', label: 'Appointment record retrieved', status: 'completed', timestamp: t2, detail: 'Confirmed Jan 19, 2027 remains intact', autonomy: 'Auto' },
            { id: 'step-verify', label: 'Verification successful', status: 'failed', detail: 'Fallback slot search triggered', autonomy: 'Auto' }
          ];
          const conflictLog: ApiLogEntry = {
            id: makeId('API'),
            timestamp: t2,
            method: 'POST',
            endpoint: '/api/v1/scheduling/appointments',
            adapter: 'EHR-A (Epic Downtown) Scheduling Adapter (Simulated)',
            correlationId: makeId('corr'),
            idempotencyKey: idemKey,
            executionStatus: '409 Conflict',
            verificationResult: 'Failed',
            durationMs: 142,
            requestPayload: { patientId: 'PT10245', slotId, replaceAppointmentId: 'APT-88412' },
            responsePayload: {
              error: 'SLOT_ALREADY_CLAIMED',
              message: 'Requested slot was booked milliseconds earlier by another patient.',
              existingAppointmentPreserved: 'APT-88412 (Tue Jan 19, 2027 at 9:00 AM)'
            }
          };
          const alts = prev.availableAlternativeSlots.filter((s) => s.id !== slotId);
          const aiMsg: ChatMessage = {
            id: makeId('MSG'),
            sender: 'ai',
            senderName: 'CareBridge Access AI',
            channel: prev.activeChannel,
            timestamp: t2,
            autonomy: 'Needs approval',
            text: `That ${slotDateTime} slot was just booked by another patient right before confirmation completed, so your appointment has NOT been changed (you remain booked for Tuesday, January 19, 2027 at 9:00 AM). Here are the next earliest morning slots across our clinics:`,
            backendSteps: failSteps,
            options: alts.map((s) => ({
              id: `opt-alt-${s.id}`,
              label: `Book ${s.dateTime} (${s.location})`,
              actionType: 'BOOK_ALT_SLOT',
              payload: { slotId: s.id, dateTime: s.dateTime },
              variant: 'primary'
            }))
          };
          return {
            ...prev,
            appointments: prev.appointments.map((a) =>
              a.isPrimary
                ? {
                    ...a,
                    dateTime: 'Tuesday, January 19, 2027 at 9:00 AM',
                    status: 'Confirmed',
                    verificationSource: 'Original Appointment Preserved (Verified)'
                  }
                : a
            ),
            activeExecutionSteps: failSteps,
            scenarioFlags: { ...prev.scenarioFlags, slotUnavailableNextAttempt: false, activeCallConnected: false },
            episodeHistory: syncLiveEpisodeHistory(
              prev,
              [
                { sender: 'patient', senderName: prev.patient.name, timestamp: `Today, ${ts}`, text: userText },
                { sender: 'ai', senderName: 'CareBridge Access AI', timestamp: `Today, ${ts}`, text: aiMsg.text }
              ],
              prev.activeChannel === 'Web Chat' ? 'Chatbot (Web)' : 'SMS',
              'Slot Conflict & Safe Recovery',
              '409 Conflict handled safely; offered alternative morning Cardiology slots',
              'AI Summary: Scheduling API returned 409 Conflict because another patient claimed Jan 7 at 10:30 AM concurrently. System blocked false confirmation, verified original Jan 19 appointment APT-88412 stayed intact, and presented 2 live alternative morning slots.'
            ),
            messages: [...prev.messages, aiMsg],
            apiLogs: appendApiLog(prev, conflictLog),
            workflows: upsertSarahWorkflow(prev, 'WF-SARAH-SCHED', 'Scheduling', 'Awaiting Patient Input', {
              autonomy: 'Needs approval',
              actionsAttempted: [
                `Attempted booking for ${slotDateTime} -> 409 Conflict`,
                'Verified original appointment APT-88412 remains intact',
                'Re-queried morning availability across EHR-A & EHR-B'
              ],
              ehrResponses: ['409 Conflict: Slot unavailable', '200 OK: 2 alternative morning slots retrieved'],
              unresolvedIssue: 'Awaiting patient choice from alternative morning slots.',
              recommendedNextAction: 'Confirm patient selection from alternative slots and verify booking.'
            }),
            queue: syncSarahQueue(
              prev,
              'Scheduling',
              'Awaiting Patient Input',
              'Normal',
              'Needs approval',
              'Initial Jan 7, 2027 slot claimed concurrently (409 Conflict). Returned to slot search safely.',
              'WF-SARAH-SCHED',
              {
                actor: 'Scheduling Agent',
                action: 'Safe Recovery (409 Conflict)',
                detail: 'Did not falsely confirm booking; re-queried alternative morning slots.'
              }
            )
          };
        }

        const midSteps: BackendStep[] = [
          { id: 'step-ehr', label: 'EHR-A event received', status: 'completed', timestamp: '11:42 AM', detail: 'Cancellation event matched PT10245', autonomy: 'Auto' },
          { id: 'step-slot', label: 'Live slot & consent checked', status: 'completed', timestamp: ts, detail: `Live slot ${slotId} available`, autonomy: 'Auto' },
          { id: 'step-policy', label: 'Scheduling policy & approval gate', status: 'completed', timestamp: ts, detail: 'Patient approval & Cardiology rules OK', autonomy: 'Needs approval' },
          { id: 'step-book', label: 'Booking API executed', status: 'completed', timestamp: ts, detail: `201 Created (key: ${idemKey})`, autonomy: 'Auto' },
          { id: 'step-readback', label: 'Appointment record retrieved', status: 'running', detail: 'Independently reading GET /appointments', autonomy: 'Auto' },
          { id: 'step-verify', label: 'Verification successful', status: 'pending', detail: 'Awaiting readback reconciliation', autonomy: 'Auto' }
        ];

        return {
          ...prev,
          activeExecutionSteps: midSteps,
          workflows: upsertSarahWorkflow(prev, 'WF-SARAH-SCHED', 'Scheduling', 'Pending Verification', {
            autonomy: 'Auto',
            actionsAttempted: [
              'Retrieved existing appointment APT-88412',
              `Verified live slot ${slotId}`,
              'Validated Cardiology scheduling policy',
              `POST /api/v1/scheduling/appointments (${idemKey}) -> 201 Created`
            ],
            unresolvedIssue: 'Awaiting independent GET appointment record verification.'
          })
        };
      });
    }, 600);

    // Stage 3: Independent GET Verification -> Verified Resolved + Resolution Ledger
    setTimeout(() => {
      setState((prev) => {
        if (forceSlotUnavailable || prev.activeExecutionSteps.some((s) => s.status === 'failed')) {
          return prev;
        }
        const t3 = nowTime();
        const verifiedSteps: BackendStep[] = [
          { id: 'step-ehr', label: 'EHR-A event received', status: 'completed', timestamp: '11:42 AM', detail: 'Cancellation event matched PT10245', autonomy: 'Auto' },
          { id: 'step-slot', label: 'Live slot & consent checked', status: 'completed', timestamp: t3, detail: `Slot ${slotId} confirmed open`, autonomy: 'Auto' },
          { id: 'step-policy', label: 'Scheduling policy & approval gate', status: 'completed', timestamp: t3, detail: 'Patient approval & policy passed', autonomy: 'Needs approval' },
          { id: 'step-book', label: 'Booking API executed', status: 'completed', timestamp: t3, detail: `POST 201 Created (${idemKey})`, autonomy: 'Auto' },
          { id: 'step-readback', label: 'Appointment record retrieved', status: 'completed', timestamp: t3, detail: `GET /patients/PT10245/appointments matched ${slotDateTime}`, autonomy: 'Auto' },
          { id: 'step-verify', label: 'Verification successful', status: 'completed', timestamp: t3, detail: 'Independent backend state verified -> Confirmed', autonomy: 'Auto' }
        ];

        const bookLog: ApiLogEntry = {
          id: makeId('API'),
          timestamp: t3,
          method: 'POST',
          endpoint: '/api/v1/scheduling/appointments',
          adapter: 'EHR-A (Epic Downtown) Scheduling Adapter (Simulated)',
          correlationId: 'corr-sched-sarah-02',
          idempotencyKey: idemKey,
          executionStatus: '201 Created',
          verificationResult: 'Pending',
          durationMs: 138,
          requestPayload: {
            patientId: 'PT10245',
            provider: 'Dr. Emily Carter',
            slotId,
            replaceAppointmentId: 'APT-88412'
          },
          responsePayload: {
            appointmentId: 'APT-88412',
            status: 'Pending Verification',
            dateTime: slotDateTime
          }
        };
        const verifyLog: ApiLogEntry = {
          id: makeId('API'),
          timestamp: t3,
          method: 'GET',
          endpoint: '/api/v1/patients/PT10245/appointments',
          adapter: 'Verification Engine (Simulated)',
          correlationId: 'corr-sched-sarah-02',
          idempotencyKey: `idem-verify-${slotId.toLowerCase()}`,
          executionStatus: '200 OK',
          verificationResult: 'Verified',
          durationMs: 64,
          requestPayload: { patientId: 'PT10245', expectedAppointmentId: 'APT-88412', expectedDateTime: slotDateTime },
          responsePayload: {
            verified: true,
            appointmentId: 'APT-88412',
            provider: providerName,
            specialty: specialtyName,
            dateTime: slotDateTime,
            location: locationName,
            ehrStatus: 'Confirmed'
          }
        };

        const hasPrimaryAppt = prev.appointments.some((a) => a.isPrimary);
        const confirmApptId = hasPrimaryAppt ? 'APT-88412' : 'APT-NEW-4091';

        const confirmChannel = bookedByStaffName && prev.activeChannel === 'Voice' ? 'SMS' : prev.activeChannel;
        const confirmMsg: ChatMessage = {
          id: makeId('MSG'),
          sender: bookedByStaffName ? 'staff' : 'ai',
          senderName: bookedByStaffName ? `${bookedByStaffName} • Confirmed` : 'CareBridge Access AI',
          channel: confirmChannel,
          timestamp: t3,
          autonomy: bookedByStaffName ? 'Human only' : 'Auto',
          text: bookedByStaffName
            ? `Confirmed for you, ${prev.patient.name}: Your ${specialtyName} appointment with ${providerName} is booked & verified for ${slotDateTime} at ${locationName}.`
            : `Your ${specialtyName} appointment has been successfully booked for ${slotDateTime} with ${providerName} at ${locationName}.`,
          appointmentCardId: confirmApptId,
          backendSteps: verifiedSteps,
          options: [
            {
              id: 'opt-conf-resched',
              label: 'Reschedule to a different time',
              actionType: 'SHOW_OTHER_SLOTS',
              variant: 'secondary'
            },
            {
              id: 'opt-conf-cancel',
              label: 'Cancel this appointment',
              actionType: 'CANCEL_EXISTING_APPT',
              variant: 'danger'
            }
          ]
        };

        const newAuditSample: SamplingAuditItem = {
          id: makeId('AUD'),
          workflowId: 'WF-SARAH-SCHED',
          patientName: prev.patient.name,
          category: 'Scheduling',
          ehrSource: 'EHR-A (Epic Downtown)',
          actionSummary: `Booked ${specialtyName} with ${providerName} (${slotDateTime}) with independent GET verification.`,
          timestamp: t3,
          verificationCheck: 'GET /appointments 200 OK matched slot & provider',
          auditStatus: 'Pending Sample Review'
        };

        return {
          ...prev,
          appointments: hasPrimaryAppt
            ? prev.appointments.map((a) =>
                a.isPrimary
                  ? {
                      ...a,
                      provider: providerName,
                      specialty: specialtyName,
                      location: locationName,
                      dateTime: slotDateTime,
                      status: 'Confirmed',
                      verificationSource: 'Independently Verified via GET /appointments'
                    }
                  : a
              )
            : [
                {
                  id: confirmApptId,
                  provider: providerName,
                  specialty: specialtyName,
                  dateTime: slotDateTime,
                  location: locationName,
                  ehrSource: 'EHR-A (Epic Downtown)',
                  status: 'Confirmed',
                  isPrimary: true,
                  verificationSource: 'Independently Verified via GET /appointments'
                }
              ],
          resolutionLedger: appendLedger(
            prev,
            'Appointment',
            `${slotDateTime} with ${providerName} (${specialtyName} • ${locationName})`,
            'EHR Scheduling Readback',
            'Auto'
          ),
          activeExecutionSteps: verifiedSteps,
          messages: [...prev.messages, confirmMsg],
          apiLogs: [verifyLog, bookLog, ...prev.apiLogs].slice(0, 30),
          samplingAudits: [newAuditSample, ...prev.samplingAudits.filter((s) => s.workflowId !== 'WF-SARAH-SCHED')],
          workflows: upsertSarahWorkflow(prev, 'WF-SARAH-SCHED', 'Scheduling', 'Verified Resolved', {
            autonomy: 'Auto',
            verifiedResolution: true,
            resolutionSeconds: 78,
            actionsAttempted: [
              'Retrieved existing appointment APT-88412',
              `Verified live slot ${slotId}`,
              'Validated Cardiology scheduling rules',
              `Executed idempotent booking (${idemKey})`,
              'Independently retrieved appointment record via GET -> Confirmed'
            ],
            ehrResponses: [
              'POST /scheduling/appointments -> 201 Created',
              `GET /patients/PT10245/appointments -> Confirmed (${slotDateTime})`
            ],
            unresolvedIssue: undefined,
            recommendedNextAction: 'Verified complete — recorded in Resolution Ledger.'
          }),
          queue: syncSarahQueue(
            prev,
            'Scheduling',
            'Verified Resolved',
            'Normal',
            'Auto',
            `Rescheduled to ${slotDateTime} with Dr. Emily Carter and independently verified in EHR-A.`,
            'WF-SARAH-SCHED',
            {
              actor: 'Verification Layer',
              action: 'Verified Resolved',
              detail: `Independent GET readback confirmed APT-88412 for ${slotDateTime}.`
            }
          )
        };
      });
    }, 1250);
  };

  const handlePharmacyCheck = (userText: string) => {
    const ts = nowTime();
    setState((prev) => ({
      ...prev,
      activeExecutionSteps: buildInboundPipeline(
        prev.activeChannel,
        ts,
        'Pharmacy Agent',
        'GET /api/v1/pharmacy/refills/RX-55921',
        'Verifying identity & refill status',
        'Auto',
        'running'
      ),
      messages: [
        ...prev.messages,
        {
          id: makeId('MSG'),
          sender: 'patient',
          senderName: prev.patient.name,
          channel: prev.activeChannel,
          timestamp: ts,
          text: userText
        }
      ]
    }));

    setTimeout(() => {
      setState((prev) => {
        const t2 = nowTime();
        const idLog: ApiLogEntry = {
          id: makeId('API'),
          timestamp: t2,
          method: 'POST',
          endpoint: '/api/v1/identity/verify',
          adapter: 'Patient Identity Service (Simulated)',
          correlationId: makeId('corr'),
          idempotencyKey: makeId('idem-id'),
          executionStatus: '200 OK',
          verificationResult: 'Verified',
          durationMs: 44,
          requestPayload: { channel: prev.activeChannel, phone: prev.patient.phone },
          responsePayload: { patientId: 'PT10245', verified: true, consent: true }
        };
        const rxLog: ApiLogEntry = {
          id: makeId('API'),
          timestamp: t2,
          method: 'GET',
          endpoint: '/api/v1/pharmacy/refills/RX-55921',
          adapter: 'Pharmacy System Adapter (Simulated)',
          correlationId: idLog.correlationId,
          idempotencyKey: makeId('idem'),
          executionStatus: '200 OK',
          verificationResult: 'Verified',
          durationMs: 91,
          requestPayload: { patientId: 'PT10245', refillId: 'RX-55921' },
          responsePayload: {
            medication: prev.refill.medication,
            pharmacy: prev.refill.pharmacy,
            status: prev.refill.status,
            lastUpdated: prev.refill.lastUpdated
          }
        };

        const doneSteps = buildInboundPipeline(
          prev.activeChannel,
          t2,
          'Pharmacy Agent',
          'GET /api/v1/pharmacy/refills/RX-55921 -> 200 OK',
          'Verified Atorvastatin status -> Mapped to Resolution Ledger',
          'Auto',
          'completed'
        );

        const aiMsg: ChatMessage = {
          id: makeId('MSG'),
          sender: 'ai',
          senderName: 'CareBridge Access AI',
          channel: prev.activeChannel,
          timestamp: t2,
          autonomy: 'Auto',
          text: 'I found your refill request with Downtown Community Pharmacy. It is currently pending pharmacy processing. I can check again later or help you contact the pharmacy.',
          pharmacyCardId: prev.refill.id,
          backendSteps: doneSteps,
          options: [
            { id: 'opt-rx-later', label: 'Check again later.', actionType: 'PHARMACY_CHECK_LATER', variant: 'secondary' },
            { id: 'opt-rx-contact', label: 'Contact pharmacy.', actionType: 'PHARMACY_CONTACT', variant: 'primary' },
            { id: 'opt-rx-human', label: 'Talk to a person.', actionType: 'REQUEST_HUMAN', variant: 'secondary' }
          ]
        };

        return {
          ...prev,
          activeExecutionSteps: doneSteps,
          resolutionLedger: appendLedger(
            prev,
            'Refill Status',
            `${prev.refill.medication} — ${prev.refill.status} (${prev.refill.pharmacy})`,
            'Pharmacy Adapter GET',
            'Auto'
          ),
          messages: [...prev.messages, aiMsg],
          apiLogs: [rxLog, idLog, ...prev.apiLogs].slice(0, 30),
          workflows: upsertSarahWorkflow(prev, 'WF-SARAH-PHARM', 'Pharmacy', 'Verified Resolved', {
            autonomy: 'Auto',
            verifiedResolution: true,
            resolutionSeconds: 42,
            actionsAttempted: [
              `Verified identity & consent (${prev.activeChannel} -> PT10245)`,
              'Loaded cross-channel patient context',
              'Enforced non-clinical pharmacy guardrail',
              'Queried GET /api/v1/pharmacy/refills/RX-55921',
              'Verified refill status & mapped to Resolution Ledger'
            ],
            ehrResponses: ['Pharmacy API 200 OK: Atorvastatin at Downtown Community Pharmacy = Pending pharmacy processing'],
            recommendedNextAction: 'Monitor refill processing or assist patient with pharmacy outreach if needed.'
          }),
          queue: syncSarahQueue(
            prev,
            'Pharmacy',
            'Verified Resolved',
            'Normal',
            'Auto',
            'Identity verified; retrieved Atorvastatin refill status at Downtown Community Pharmacy.',
            'WF-SARAH-PHARM',
            {
              actor: 'Pharmacy Coordination Agent',
              action: 'Refill Status Verified',
              detail: 'Identity verified + RX-55921 retrieved and mapped to Resolution Ledger.'
            }
          )
        };
      });
    }, 500);
  };

  const handleBillingInquiry = (userText: string, isDispute = false) => {
    const ts = nowTime();
    setState((prev) => {
      const displayChannel = prev.activeChannel === 'Voice' ? 'SMS' : prev.activeChannel;
      return {
        ...prev,
        activeChannel: displayChannel,
        scenarioFlags: { ...prev.scenarioFlags, activeCallConnected: false },
        activeExecutionSteps: buildInboundPipeline(
          displayChannel,
          ts,
          'Billing Agent',
          'GET /api/v1/billing/statements/INV-2026-1212',
          isDispute ? 'Checking dispute policy gate' : 'Verifying statement breakdown',
          isDispute ? 'Human only' : 'Auto',
          'running'
        ),
        messages: [
          ...prev.messages,
          {
            id: makeId('MSG'),
            sender: 'patient',
            senderName: prev.patient.name,
            channel: displayChannel,
            timestamp: ts,
            text: userText
          }
        ]
      };
    });

    setTimeout(() => {
      setState((prev) => {
        const t2 = nowTime();
        const displayChannel = prev.activeChannel === 'Voice' ? 'SMS' : prev.activeChannel;
        const epChannel: EpisodeHistoryItem['channel'] =
          displayChannel === 'Web Chat' ? 'Chatbot (Web)' : 'SMS';
        const billLog: ApiLogEntry = {
          id: makeId('API'),
          timestamp: t2,
          method: 'GET',
          endpoint: '/api/v1/billing/statements/INV-2026-1212',
          adapter: 'Billing System Adapter (Simulated)',
          correlationId: makeId('corr'),
          idempotencyKey: makeId('idem'),
          executionStatus: '200 OK',
          verificationResult: 'Verified',
          durationMs: 108,
          requestPayload: { patientId: 'PT10245', statementId: 'INV-2026-1212' },
          responsePayload: {
            visitDate: prev.billing.visitDate,
            totalCharge: prev.billing.totalCharge,
            insuranceAdjustment: prev.billing.insuranceAdjustment,
            patientResponsibility: prev.billing.patientResponsibility,
            status: prev.billing.status
          }
        };

        const doneSteps = buildInboundPipeline(
          prev.activeChannel,
          t2,
          'Billing Agent',
          'GET /api/v1/billing/statements/INV-2026-1212 -> 200 OK',
          isDispute
            ? 'Autonomous adjustment blocked -> Mapped to Human Escalation'
            : 'Statement verified ($120 balance) -> Mapped to Resolution Ledger',
          isDispute ? 'Human only' : 'Auto',
          'completed'
        );

        if (isDispute) {
          const isFromSms = displayChannel === 'SMS';
          const escContext: QueueItem['escalationContext'] = {
            reason: 'Patient disputes $120 charge.',
            context: isFromSms
              ? 'SMS Escalation -> Voice Only. Visit on December 12, 2026 ($180 billed, -$60 adjustment, $120 balance).'
              : 'Visit on December 12, 2026.',
            statementRetrieved: 'Yes',
            invoiceStatus: 'Outstanding',
            paymentAdjustmentAttempted: 'No',
            recommendedNextAction: isFromSms
              ? 'Call patient via Voice (chat disabled for SMS escalation) to review statement INV-2026-1212.'
              : 'Billing specialist to review statement and explain patient responsibility.',
            sla: '15 min'
          };
          const smsVoicePacket = buildSmsToVoiceTransfer(
            prev,
            'Billing Dispute ($120)',
            'Billing Specialist Team',
            'Patient disputed $120 charge on statement INV-2026-1212'
          );
          const escalationMsg: ChatMessage = {
            id: makeId('MSG'),
            sender: 'ai',
            senderName: 'CareBridge Access AI',
            channel: displayChannel,
            timestamp: t2,
            autonomy: 'Human only',
            text: isFromSms
              ? 'I verified your identity and retrieved your December 12, 2026 statement ($180 total charge, $60 adjustment, $120 balance). Because live specialist escalations from SMS are handled by Voice Call only (not text chat), a billing specialist is connecting to you by phone at (555) 234-8910 with your statement attached.'
              : 'I verified your identity and retrieved your December 12, 2026 statement ($180 total charge, $60 insurance adjustment, $120 patient responsibility, currently Outstanding). Because modifying charges or resolving disputes requires human authorization, I have created a billing specialist task with your full statement and conversation context.',
            billingCardId: prev.billing.id,
            backendSteps: doneSteps,
            options: isFromSms
              ? [
                  {
                    id: 'opt-bill-voice-join',
                    label: 'Connect Live Voice Escalation Call',
                    actionType: 'JOIN_ESCALATED_VOICE_CALL',
                    payload: { department: 'Billing Specialist Team' },
                    variant: 'primary'
                  }
                ]
              : undefined
          };
          return {
            ...prev,
            activeChannel: displayChannel,
            activeExecutionSteps: doneSteps,
            billing: { ...prev.billing, status: 'Under Review' },
            episodeHistory: syncLiveEpisodeHistory(
              prev,
              [
                { sender: 'patient', senderName: prev.patient.name, timestamp: `Today, ${ts}`, text: userText },
                { sender: 'ai', senderName: 'CareBridge Access AI', timestamp: `Today, ${t2}`, text: escalationMsg.text }
              ],
              epChannel,
              'Billing Dispute Escalation ($120)',
              isFromSms
                ? 'Statement retrieved; SMS escalation routed to Voice Only (Billing Specialist)'
                : 'Statement INV-2026-1212 retrieved; escalated to Billing Specialist Team',
              'AI Summary: Patient disputed the $120 responsibility on Dec 12 visit statement INV-2026-1212 ($180 billed, -$60 BlueCross adjustment, $120 balance). AI retrieved statement breakdown, blocked autonomous adjustment per policy, and routed escalation to Billing Voice queue.'
            ),
            messages: [...prev.messages, escalationMsg],
            apiLogs: appendApiLog(prev, billLog),
            workflows: upsertSarahWorkflow(prev, 'WF-SARAH-BILL', 'Billing', 'Human Escalation', {
              priority: 'High',
              autonomy: 'Human only',
              assignedAgent: 'Billing Specialist Team (Voice)',
              actionsAttempted: [
                `Verified identity & consent (${displayChannel} -> PT10245)`,
                'Retrieved statement INV-2026-1212 ($180 / -$60 / $120)',
                'Blocked autonomous charge adjustment per policy',
                isFromSms ? 'Escalated from SMS to Voice-Only Billing Queue (No chat)' : 'Mapped structured billing escalation packet to Staff Queue'
              ],
              ehrResponses: ['Billing API 200 OK: INV-2026-1212 Outstanding ($120)'],
              unresolvedIssue: 'Patient disputes $120 patient responsibility.',
              reasonForEscalation: 'Patient disputes $120 charge.',
              recommendedNextAction: escContext.recommendedNextAction
            }),
            queue: syncSarahQueue(
              prev,
              'Billing',
              'Human Escalation',
              'High',
              'Human only',
              isFromSms
                ? 'SMS -> Voice Escalation: Billing dispute ($120). Call patient via Voice only (chat disabled).'
                : 'Billing dispute on Dec 12, 2026 visit ($120 patient responsibility). Statement attached.',
              'WF-SARAH-BILL',
              {
                actor: 'Human Escalation Agent',
                action: isFromSms ? 'SMS -> Voice Billing Escalation' : 'Billing Escalation Created',
                detail: isFromSms ? 'Routed to Voice queue (Voice-only, no chat); INV-2026-1212 attached.' : 'Identity verified; attached INV-2026-1212 breakdown.'
              },
              escContext,
              'Unassigned (Billing Voice)',
              smsVoicePacket
            )
          };
        }

        const aiMsg: ChatMessage = {
          id: makeId('MSG'),
          sender: 'ai',
          senderName: 'CareBridge Access AI',
          channel: prev.activeChannel,
          timestamp: t2,
          autonomy: 'Auto',
          text: 'I retrieved your statement for the December 12, 2026 Cardiology visit. The total charge was $180, your insurance applied a $60 adjustment, leaving a $120 patient responsibility that is currently Outstanding. Coverage decisions are determined by your insurer, and I can connect you with a billing specialist if you would like to review or question this charge.',
          billingCardId: prev.billing.id,
          backendSteps: doneSteps,
          options: [
            { id: 'opt-bill-stmt', label: 'View statement.', actionType: 'BILLING_VIEW_STATEMENT', variant: 'secondary' },
            { id: 'opt-bill-spec', label: 'Ask a billing specialist.', actionType: 'BILLING_ESCALATE', variant: 'primary' },
            { id: 'opt-bill-pay', label: 'Discuss payment options.', actionType: 'BILLING_PAYMENT_OPTIONS', variant: 'secondary' }
          ]
        };

        return {
          ...prev,
          activeChannel: displayChannel,
          activeExecutionSteps: doneSteps,
          episodeHistory: syncLiveEpisodeHistory(
            prev,
            [
              { sender: 'patient', senderName: prev.patient.name, timestamp: `Today, ${ts}`, text: userText },
              { sender: 'ai', senderName: 'CareBridge Access AI', timestamp: `Today, ${t2}`, text: aiMsg.text }
            ],
            epChannel,
            'Billing Statement Explanation',
            'Statement INV-2026-1212 ($120 Outstanding) retrieved and explained',
            'AI Summary: Patient asked about $120 Dec 12 charge. Billing Agent verified statement INV-2026-1212 ($180 billed, -$60 insurance adjustment, $120 balance) and offered specialist review or payment options.'
          ),
          resolutionLedger: appendLedger(
            prev,
            'Billing Statement',
            'Dec 12, 2026 visit ($120 patient responsibility) retrieved & explained',
            'Billing Adapter GET',
            'Auto'
          ),
          messages: [...prev.messages, aiMsg],
          apiLogs: appendApiLog(prev, billLog),
          workflows: upsertSarahWorkflow(prev, 'WF-SARAH-BILL', 'Billing', 'Verified Resolved', {
            autonomy: 'Auto',
            verifiedResolution: true,
            resolutionSeconds: 51,
            actionsAttempted: [
              `Verified identity & consent (${prev.activeChannel} -> PT10245)`,
              'Retrieved statement INV-2026-1212',
              'Presented itemized charge, adjustment, and outstanding balance'
            ],
            ehrResponses: ['Billing API 200 OK: INV-2026-1212 ($120 Outstanding)'],
            recommendedNextAction: 'Completed statement explanation; escalation option available.'
          }),
          queue: syncSarahQueue(
            prev,
            'Billing',
            'Verified Resolved',
            'Normal',
            'Auto',
            'Identity verified; explained $120 patient responsibility for Dec 12, 2026 visit.',
            'WF-SARAH-BILL',
            {
              actor: 'Billing Agent',
              action: 'Statement Explained',
              detail: 'Shared $180 / -$60 / $120 breakdown.'
            }
          )
        };
      });
    }, 500);
  };

  const handleEligibilityAndAuth = (userText: string) => {
    const ts = nowTime();
    setState((prev) => ({
      ...prev,
      activeExecutionSteps: buildInboundPipeline(
        prev.activeChannel,
        ts,
        'Eligibility & PA Agent',
        'GET /insurance/eligibility + /authorizations/PA-44109',
        'Verifying BlueCross & Cardiac imaging PA',
        'Auto',
        'running'
      ),
      messages: [
        ...prev.messages,
        {
          id: makeId('MSG'),
          sender: 'patient',
          senderName: prev.patient.name,
          channel: prev.activeChannel,
          timestamp: ts,
          text: userText
        }
      ]
    }));

    setTimeout(() => {
      setState((prev) => {
        const t2 = nowTime();
        const doneSteps = buildInboundPipeline(
          prev.activeChannel,
          t2,
          'Eligibility & PA Agent',
          'GET /insurance/eligibility + /authorizations/PA-44109 -> 200 OK',
          'Verified Active eligibility & PA-44109 status -> Mapped to Ledger',
          'Auto',
          'completed'
        );

        const aiMsg: ChatMessage = {
          id: makeId('MSG'),
          sender: 'ai',
          senderName: 'CareBridge Access AI',
          channel: prev.activeChannel,
          timestamp: t2,
          autonomy: 'Auto',
          text: 'Your BlueCross Example Health coverage shows as Active (verified today). Your Cardiac imaging prior authorization is currently Pending documentation from your provider office. Please note that active eligibility does not guarantee coverage or payment.',
          eligibilityCard: true,
          backendSteps: doneSteps,
          options: [
            {
              id: 'opt-pa-upload',
              label: 'Upload missing document (Secure Link)',
              actionType: 'REQUEST_VERIFIED_DOC_LINK',
              payload: { topic: 'Prior Authorization' },
              variant: 'primary'
            },
            { id: 'opt-pa-office', label: 'Contact provider office.', actionType: 'PA_CONTACT_OFFICE', variant: 'secondary' },
            { id: 'opt-pa-cb', label: 'Request a callback.', actionType: 'REQUEST_CALLBACK', variant: 'secondary' }
          ]
        };

        return {
          ...prev,
          activeExecutionSteps: doneSteps,
          resolutionLedger: appendLedger(
            prev,
            'Eligibility & Prior Auth',
            `BlueCross Active • Cardiac imaging: ${prev.priorAuth.status}`,
            'Payer Eligibility & PA Status',
            'Auto'
          ),
          messages: [...prev.messages, aiMsg],
          workflows: upsertSarahWorkflow(prev, 'WF-SARAH-ELIG', 'Prior Authorization', 'Verified Resolved', {
            autonomy: 'Auto',
            verifiedResolution: true,
            resolutionSeconds: 56,
            actionsAttempted: [
              `Verified identity & consent (${prev.activeChannel} -> PT10245)`,
              'Checked BlueCross Example Health eligibility -> Active',
              'Checked Cardiac imaging prior auth PA-44109 -> Pending documentation'
            ],
            ehrResponses: ['Eligibility 200 OK: Active', 'Prior Auth 200 OK: Pending clinical documentation'],
            recommendedNextAction: 'Provider office submission of clinical documentation.'
          }),
          queue: syncSarahQueue(
            prev,
            'Prior Authorization',
            'Verified Resolved',
            'Normal',
            'Auto',
            'Verified BlueCross eligibility Active; Cardiac imaging prior auth Pending provider documentation.',
            'WF-SARAH-ELIG',
            {
              actor: 'Eligibility & Auth Agent',
              action: 'Inline Status Card Verified',
              detail: 'Identity verified; shared coverage disclaimer and missing documentation status.'
            }
          )
        };
      });
    }, 500);
  };

  const handleReferralCheck = (userText: string) => {
    const ts = nowTime();
    setState((prev) => ({
      ...prev,
      activeExecutionSteps: buildInboundPipeline(
        prev.activeChannel,
        ts,
        'Referral Agent',
        'GET /api/v1/referrals/REF-31088',
        'Checking Cardiology referral receipt',
        'Auto',
        'running'
      ),
      messages: [
        ...prev.messages,
        {
          id: makeId('MSG'),
          sender: 'patient',
          senderName: prev.patient.name,
          channel: prev.activeChannel,
          timestamp: ts,
          text: userText
        }
      ]
    }));

    setTimeout(() => {
      setState((prev) => {
        const t2 = nowTime();
        const doneSteps = buildInboundPipeline(
          prev.activeChannel,
          t2,
          'Referral Agent',
          'GET /api/v1/referrals/REF-31088 -> 200 OK',
          'Verified Cardiology referral Received -> Mapped to Ledger',
          'Auto',
          'completed'
        );

        const aiMsg: ChatMessage = {
          id: makeId('MSG'),
          sender: 'ai',
          senderName: 'CareBridge Access AI',
          channel: prev.activeChannel,
          timestamp: t2,
          autonomy: 'Auto',
          text: 'Yes—your Cardiology referral from Dr. Emily Carter has been received by the Cardiology department. Its review status is currently Pending, and the next step is a Scheduling team review.',
          referralCardId: prev.referral.id,
          backendSteps: doneSteps,
          options: [
            { id: 'opt-ref-cb', label: 'Request a callback.', actionType: 'REQUEST_CALLBACK', variant: 'primary' },
            { id: 'opt-ref-human', label: 'Talk to a person.', actionType: 'REQUEST_HUMAN', variant: 'secondary' }
          ]
        };

        return {
          ...prev,
          activeExecutionSteps: doneSteps,
          resolutionLedger: appendLedger(
            prev,
            'Referral Status',
            `Cardiology referral (${prev.referral.status}) — Next: ${prev.referral.expectedNextAction}`,
            'EHR-A Referral Tracker',
            'Auto'
          ),
          messages: [...prev.messages, aiMsg],
          workflows: upsertSarahWorkflow(prev, 'WF-SARAH-REF', 'Referrals', 'Verified Resolved', {
            autonomy: 'Auto',
            verifiedResolution: true,
            resolutionSeconds: 39,
            actionsAttempted: [
              `Verified identity & consent (${prev.activeChannel} -> PT10245)`,
              'Retrieved referral REF-31088',
              'Confirmed receipt by Cardiology department',
              'Shared Scheduling team review next step'
            ],
            ehrResponses: ['Referral Adapter 200 OK: Status=Received, Review=Pending'],
            recommendedNextAction: 'Scheduling team review.'
          }),
          queue: syncSarahQueue(
            prev,
            'Referrals',
            'Verified Resolved',
            'Normal',
            'Auto',
            'Identity verified; Cardiology referral received, awaiting scheduling team review.',
            'WF-SARAH-REF',
            {
              actor: 'Referral Agent',
              action: 'Inline Referral Status Verified',
              detail: 'REF-31088 status Received -> Scheduling team review.'
            }
          )
        };
      });
    }, 500);
  };

  // Provocation (Journey 7): "The call-back that already did the work"
  const triggerAsyncCallbackReceipt = () => {
    const ts1 = nowTime();
    setState((prev) => {
      const userMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'patient',
        senderName: prev.patient.name,
        channel: prev.activeChannel,
        timestamp: ts1,
        text: 'I need to step into a meeting—can you pull my outside lipid panel from Westside and attach it to Dr. Carter’s chart before my visit?'
      };
      const ackMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'ai',
        senderName: 'CareBridge Access AI',
        channel: prev.activeChannel,
        timestamp: ts1,
        autonomy: 'Auto',
        text: 'On it, Sarah. You don’t need to wait on the line—I’ll coordinate the record transfer between Westside (EHR-B) and Downtown (EHR-A), verify receipt, and text you a Verification Receipt as soon as it is done.'
      };
      return {
        ...prev,
        messages: [...prev.messages, userMsg, ackMsg],
        workflows: upsertSarahWorkflow(prev, 'WF-SARAH-LABSYNC', 'Referrals', 'Executing', {
          autonomy: 'Auto',
          actionsAttempted: ['Queried EHR-B (Cerner Westside) for recent lipid panel', 'Initiated transfer to EHR-A (Epic Downtown)'],
          unresolvedIssue: 'Waiting for EHR-A chart attachment verification.'
        })
      };
    });

    setTimeout(() => {
      setState((prev) => {
        const ts2 = nowTime();
        const receipt: VerificationReceipt = {
          id: 'RCPT-77412',
          title: 'Verification Receipt — Cross-EHR Record Sync',
          whatWasDone:
            'Retrieved Lipid Panel (Dec 2026) from EHR-B (Cerner Westside) and attached it to Dr. Emily Carter’s Cardiology pre-visit chart in EHR-A (Epic Downtown).',
          confirmedBy: 'EHR-A Chart Reconciliation API (200 OK)',
          timestamp: ts2
        };

        const doneMsg: ChatMessage = {
          id: makeId('MSG'),
          sender: 'ai',
          senderName: 'CareBridge Access AI',
          channel: prev.activeChannel,
          timestamp: ts2,
          autonomy: 'Auto',
          text: 'Done — welcome back, Sarah! While you were away, I completed and verified your outside lab transfer so no follow-up call is needed.',
          verificationReceipt: receipt
        };

        return {
          ...prev,
          resolutionLedger: appendLedger(
            prev,
            'Cross-EHR Lab Sync',
            'Westside lipid panel attached to Dr. Carter’s Downtown chart',
            'EHR-A Reconciliation API',
            'Auto'
          ),
          messages: [...prev.messages, doneMsg],
          workflows: upsertSarahWorkflow(prev, 'WF-SARAH-LABSYNC', 'Referrals', 'Verified Resolved', {
            autonomy: 'Auto',
            verifiedResolution: true,
            resolutionSeconds: 45,
            actionsAttempted: [
              'Fetched lipid panel from EHR-B (Cerner Westside)',
              'Uploaded to EHR-A (Epic Downtown) chart for Dr. Emily Carter',
              'Verified document attachment via EHR-A Chart Reconciliation API'
            ],
            ehrResponses: ['EHR-B 200 OK: Lipid Panel exported', 'EHR-A 200 OK: Document DOC-99104 verified on chart'],
            unresolvedIssue: undefined,
            recommendedNextAction: 'Completed — Verification Receipt issued.'
          }),
          queue: syncSarahQueue(
            prev,
            'Referrals',
            'Verified Resolved',
            'Normal',
            'Auto',
            'Completed async cross-EHR lab sync (EHR-B -> EHR-A) and sent Verification Receipt.',
            'WF-SARAH-LABSYNC',
            {
              actor: 'Async Orchestrator',
              action: 'Verification Receipt Issued',
              detail: 'RCPT-77412 confirmed by EHR-A Chart Reconciliation API.'
            }
          )
        };
      });
    }, 950);
  };

  // Voice fallback + Legacy CCaaS Warm Transfer
  const triggerVoiceFallback = () => {
    setState((prev) => {
      const ts = nowTime();
      const sysMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'system',
        senderName: 'Voice Fallback & CCaaS Bridge',
        channel: 'Voice',
        timestamp: ts,
        autonomy: 'Needs approval',
        text: 'No SMS reply detected after 2 hours -> Outbound Voice AI follow-up triggered with full SMS history carried over -> Warm transfer initiated to Legacy Contact Center (CCaaS-88401) with structured context packet.'
      };
      const aiMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'ai',
        senderName: 'Voice Access Assistant',
        channel: 'Voice',
        timestamp: ts,
        autonomy: 'Human only',
        text: 'Hi Sarah, I’m following up by phone about our SMS conversation regarding your Cardiology visit with Dr. Emily Carter and your Atorvastatin refill. I’m warm-transferring you now to Patient Access Resolution Team — Ujjwal with all of those details already on screen so you won’t need to repeat anything.',
        handoffCardId: 'Q-SARAH'
      };

      const warmTransfer: QueueItem['voiceWarmTransfer'] = {
        ccaasId: 'CCaaS-88401',
        smsGapHours: 2,
        voiceSummary:
          'Patient did not reply to SMS follow-up within 2h. Voice AI re-engaged, confirmed identity, and initiated warm CCaaS transfer.',
        carriedContext: [
          'Verified Patient ID PT10245 (EHR-A Epic Downtown)',
          'SMS Thread: Cardiology slot offer + Atorvastatin refill + $120 billing inquiry',
          'Resolution Ledger items preserved across SMS -> Voice transition'
        ]
      };

      return {
        ...prev,
        scenarioFlags: { ...prev.scenarioFlags, voiceFallbackTriggered: true },
        messages: [...prev.messages, sysMsg, aiMsg],
        workflows: upsertSarahWorkflow(prev, 'WF-SARAH-VOICE', 'General Access', 'Human Escalation', {
          priority: 'High',
          autonomy: 'Human only',
          assignedAgent: 'Legacy CCaaS Warm Transfer',
          actionsAttempted: [
            'Detected 2-hour SMS non-response threshold',
            'Placed outbound Voice AI call carrying full SMS context',
            'Executed warm transfer CCaaS-88401 to live contact center desk'
          ],
          unresolvedIssue: 'Warm voice transfer in progress to contact center coordinator.',
          reasonForEscalation: '2h SMS timeout -> Voice fallback -> Warm CCaaS transfer.',
          recommendedNextAction: 'Accept warm transfer CCaaS-88401 and continue without re-asking verified details.'
        }),
        queue: syncSarahQueue(
          prev,
          'General Access',
          'Human Escalation',
          'High',
          'Human only',
          'Voice fallback after 2h SMS gap -> Warm transfer (CCaaS-88401) with full SMS + EHR context.',
          'WF-SARAH-VOICE',
          {
            actor: 'CCaaS Voice Bridge',
            action: 'Warm Transfer Packet Sent',
            detail: 'Transfer ID CCaaS-88401 with SMS + EHR-A context.'
          },
          {
            reason: '2-hour SMS silence triggered Voice AI follow-up & warm transfer.',
            context: 'All prior SMS context, ledger entries, and EHR-A details carried into voice call.',
            recommendedNextAction: 'Greet Sarah by name and complete live voice confirmation.',
            sla: 'Immediate'
          },
          'CCaaS Warm Transfer Desk',
          warmTransfer
        )
      };
    });
  };

  const buildSmsToVoiceTransfer = (
    prev: PlatformState,
    matchedIntent: string,
    routedDepartment: string,
    reasonText: string
  ): QueueItem['voiceWarmTransfer'] | undefined => {
    if (prev.activeChannel !== 'SMS') return undefined;
    return {
      ccaasId: makeId('VOICE-ESC'),
      smsGapHours: 0,
      matchedIntent,
      routedDepartment,
      voiceSummary: `SMS Agent Escalation -> Voice Only (${routedDepartment}): ${reasonText}. Live chat replies are disabled for SMS escalations; specialist connects via Voice Call.`,
      carriedContext: [
        `Verified Patient: ${prev.patient.name} (${prev.patient.patientId})`,
        `Escalation Channel Rule: SMS -> Voice Only (No live text chat)`,
        ...prev.resolutionLedger.slice(0, 3).map((l) => `Verified: ${l.category} — ${l.summary}`)
      ],
      voiceTranscript: [
        ...prev.messages.slice(-7).map((m) => ({
          sender: m.sender,
          senderName: m.sender === 'ai' ? 'Voicebot' : m.sender === 'staff' ? 'Agent' : m.senderName,
          timestamp: m.timestamp,
          text: `[${m.channel}] ${m.text}`
        })),
        {
          sender: 'system',
          senderName: 'Escalation Handoff',
          timestamp: nowTime(),
          text: `Escalated from AI to Live Voice Agent (${routedDepartment}) — Context transferred.`
        }
      ]
    };
  };

  const handleRequestHuman = (userText: string, reason = 'Patient requested to speak with a human representative.') => {
    setState((prev) => {
      const ts = nowTime();
      const isFromSms = prev.activeChannel === 'SMS';
      const latestWf = prev.workflows.find((w) => w.patientId === prev.patient.patientId);
      const targetDept = latestWf?.category ?? 'Patient Access Team';
      const smsVoicePacket = buildSmsToVoiceTransfer(prev, 'Human Representative Request', targetDept, reason);

      const userMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'patient',
        senderName: prev.patient.name,
        channel: prev.activeChannel,
        timestamp: ts,
        text: userText
      };

      const aiMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'ai',
        senderName: 'CareBridge Access AI',
        channel: prev.activeChannel,
        timestamp: ts,
        autonomy: 'Human only',
        text: isFromSms
          ? "I've shared your conversation and actions with our Patient Access team. Because human escalations from SMS are handled by Voice call only (not text chat), a specialist is calling you at (555) 234-8910 now—you won't need to repeat anything."
          : "I've shared the conversation and the actions already taken with our patient access team. You won't need to repeat the information.",
        handoffCardId: 'Q-SARAH',
        options: isFromSms
          ? [
              {
                id: 'opt-join-voice-esc',
                label: 'Connect Live Voice Escalation Call',
                actionType: 'JOIN_ESCALATED_VOICE_CALL',
                payload: { department: targetDept },
                variant: 'primary'
              }
            ]
          : undefined
      };

      const escContext: QueueItem['escalationContext'] = {
        reason,
        context: isFromSms
          ? `SMS -> Voice Only Escalation. SMS session packaged (Scheduling, Pharmacy, Billing $120, PA, Referral); live text chat disabled.`
          : `Continuous ${prev.activeChannel} session covering Scheduling, Pharmacy, Billing ($120 balance), Eligibility/PA, and Referral.`,
        statementRetrieved: 'Yes (INV-2026-1212)',
        invoiceStatus: prev.billing.status,
        paymentAdjustmentAttempted: 'No',
        recommendedNextAction: isFromSms
          ? 'Handle via Voice Call only (SMS chat disabled for agent escalation) without re-asking verified details.'
          : 'Review latest unresolved question and respond directly in thread without re-asking verified details.',
        sla: '10 min'
      };

      return {
        ...prev,
        messages: [...prev.messages, userMsg, aiMsg],
        workflows: upsertSarahWorkflow(
          prev,
          latestWf?.id ?? 'WF-SARAH-HANDOFF',
          latestWf?.category ?? 'General Access',
          'Human Escalation',
          {
            priority: 'High',
            autonomy: 'Human only',
            assignedAgent: isFromSms ? `${targetDept} (Voice Only)` : 'Patient Access Specialist Queue',
            actionsAttempted: [
              'Compiled patient identity & consent verification',
              'Packaged conversation summary, API/EHR payloads & Resolution Ledger',
              isFromSms
                ? 'Escalated from SMS to Voice-Only Agent Queue (chat disabled)'
                : 'Routed live handoff to Staff Operations Queue'
            ],
            unresolvedIssue: reason,
            reasonForEscalation: reason,
            recommendedNextAction: escContext.recommendedNextAction
          }
        ),
        queue: syncSarahQueue(
          prev,
          latestWf?.category ?? 'General Access',
          'Human Escalation',
          'High',
          'Human only',
          isFromSms
            ? `SMS -> Voice Only Escalation (${targetDept}). Full SMS context attached; agent connects by phone.`
            : `Live handoff requested by Sarah Mitchell (${prev.activeChannel}). Full multi-workflow context attached.`,
          latestWf?.id ?? 'WF-SARAH-HANDOFF',
          {
            actor: 'Human Escalation Agent',
            action: isFromSms ? 'SMS -> Voice Handoff Dispatched' : 'Structured Handoff Dispatched',
            detail: reason
          },
          escContext,
          isFromSms ? `Unassigned (${targetDept} Voice)` : 'Unassigned (Access Team)',
          smsVoicePacket
        )
      };
    });
  };

  const triggerPatientOption = (actionType: string, label: string, payload?: Record<string, string>) => {
    switch (actionType) {
      case 'BOOK_OFFERED_SLOT':
        executeBookingSequence('SLOT-JAN07-1030', 'Thursday, January 7, 2027 at 10:30 AM', label);
        break;
      case 'BOOK_ALT_SLOT':
        executeBookingSequence(
          payload?.slotId ?? 'SLOT-JAN08-0915',
          payload?.dateTime ?? 'Friday, January 8, 2027 at 9:15 AM',
          label,
          false,
          payload?.provider ?? 'Dr. Emily Carter',
          payload?.specialty ?? 'Cardiology',
          payload?.location ?? 'Downtown Medical Center'
        );
        break;
      case 'SELECT_DEPT_ONLY': {
        promptForSchedulingClarification(
          label,
          payload?.department ?? 'Cardiology',
          undefined,
          undefined,
          requestedDateFromPayload(payload)
        );
        break;
      }
      case 'SELECT_DEPT_AND_DOCTOR': {
        const dept = payload?.department ?? 'Cardiology';
        const doc = payload?.doctor ?? 'Dr. Emily Carter';
        const reqDate = requestedDateFromPayload(payload);
        if (state.scenarioFlags.newPatientMode && !payload?.preference && !reqDate) {
          promptForSchedulingClarification(label, dept, doc, undefined, reqDate);
        } else {
          handleScheduleOptionsSearch(label, {
            department: dept,
            doctor: doc,
            preference: payload?.preference ?? (reqDate ? 'Any time' : undefined),
            requestedDate: reqDate
          });
        }
        break;
      }
      case 'SELECT_BOOKING_PREF': {
        const pref = payload?.preference ?? 'Morning';
        const reqDate = requestedDateFromPayload(payload);
        setState((prev) => ({
          ...prev,
          patient: { ...prev.patient, preferredTiming: pref }
        }));
        handleScheduleOptionsSearch(label, {
          department: payload?.department ?? 'Cardiology',
          doctor: payload?.doctor ?? 'Dr. Emily Carter',
          preference: pref,
          requestedDate: reqDate
        });
        break;
      }
      case 'PROMPT_BOOKING_CLARIFY': {
        promptForSchedulingClarification(label, undefined, undefined, undefined);
        break;
      }
      case 'SHOW_OTHER_SLOTS': {
        handleScheduleOptionsSearch(label, {
          department: payload?.department ?? 'Cardiology',
          doctor: payload?.doctor ?? 'Dr. Emily Carter'
        });
        break;
      }
      case 'SHOW_MORE_ALTERNATIVE_SLOTS': {
        handleAlternativeSlotsSearch(
          label,
          payload?.department ?? 'Cardiology',
          payload?.doctor ?? 'Dr. Emily Carter'
        );
        break;
      }
      case 'CHANGE_DEPT_OR_DOCTOR': {
        promptForSchedulingClarification(label, undefined, undefined);
        break;
      }
      case 'CANCEL_BOOKING_DRAFT': {
        setState((prev) => {
          const ts = nowTime();
          const hasExisting = prev.appointments.some((a) => a.status !== 'Cancelled');
          return {
            ...prev,
            messages: [
              ...prev.messages,
              { id: makeId('MSG'), sender: 'patient', senderName: prev.patient.name, channel: prev.activeChannel, timestamp: ts, text: label },
              {
                id: makeId('MSG'),
                sender: 'ai',
                senderName: 'CareBridge Access AI',
                channel: prev.activeChannel,
                timestamp: ts,
                autonomy: 'Auto',
                text: hasExisting
                  ? 'No problem—I have exited this new booking request. No new appointment was booked, and your existing confirmed appointments remain unchanged.'
                  : 'No problem—I have exited this booking request without booking any appointment. Let me know whenever you’d like to search again.'
              }
            ],
            workflows: upsertSarahWorkflow(prev, 'WF-SARAH-SCHED', 'Scheduling', 'Verified Resolved', {
              autonomy: 'Auto',
              verifiedResolution: true,
              actionsAttempted: ['Closed unfinished booking search without altering existing EHR appointments'],
              unresolvedIssue: undefined,
              recommendedNextAction: 'No further scheduling action needed.'
            })
          };
        });
        break;
      }
      case 'CANCEL_EXISTING_APPT': {
        const targetAppt =
          state.appointments.find((a) => a.isPrimary && a.status !== 'Cancelled') ??
          state.appointments.find((a) => a.status !== 'Cancelled');
        if (targetAppt) {
          cancelAppointment(targetAppt.id, label);
        } else {
          setState((prev) => {
            const ts = nowTime();
            return {
              ...prev,
              messages: [
                ...prev.messages,
                { id: makeId('MSG'), sender: 'patient', senderName: prev.patient.name, channel: prev.activeChannel, timestamp: ts, text: label },
                {
                  id: makeId('MSG'),
                  sender: 'ai',
                  senderName: 'CareBridge Access AI',
                  channel: prev.activeChannel,
                  timestamp: ts,
                  autonomy: 'Auto',
                  text: 'Your previous Cardiology appointment is already cancelled in EHR-A. Would you like to book a new appointment instead?',
                  options: prev.availableAlternativeSlots.map((s) => ({
                    id: `opt-rebook-cancelled-${s.id}`,
                    label: `Book ${s.dateTime} (${s.location})`,
                    actionType: 'BOOK_ALT_SLOT',
                    payload: { slotId: s.id, dateTime: s.dateTime },
                    variant: 'primary' as const
                  }))
                }
              ]
            };
          });
        }
        break;
      }
      case 'KEEP_EXISTING_APPT': {
        setState((prev) => {
          const ts = nowTime();
          const primaryAppt = prev.appointments.find((a) => a.isPrimary);

          if (!primaryAppt || primaryAppt.status === 'Cancelled') {
            return {
              ...prev,
              messages: [
                ...prev.messages,
                {
                  id: makeId('MSG'),
                  sender: 'patient',
                  senderName: prev.patient.name,
                  channel: prev.activeChannel,
                  timestamp: ts,
                  text: label
                },
                {
                  id: makeId('MSG'),
                  sender: 'ai',
                  senderName: 'CareBridge Access AI',
                  channel: prev.activeChannel,
                  timestamp: ts,
                  autonomy: 'Needs approval',
                  text: 'You do not have an active existing appointment—your previous appointment (APT-88412) was already cancelled in EHR-A. Please choose a new appointment time below:',
                  options: prev.availableAlternativeSlots.map((s) => ({
                    id: `opt-rebook-new-${s.id}`,
                    label: `Book ${s.dateTime} (${s.location})`,
                    actionType: 'BOOK_ALT_SLOT',
                    payload: { slotId: s.id, dateTime: s.dateTime },
                    variant: 'primary' as const
                  }))
                }
              ],
              workflows: upsertSarahWorkflow(prev, 'WF-SARAH-SCHED', 'Scheduling', 'Awaiting Patient Input', {
                autonomy: 'Needs approval',
                actionsAttempted: [
                  'Checked EHR-A appointment status -> APT-88412 is Cancelled',
                  'Blocked false retention confirmation; prompted patient to select a new slot'
                ],
                unresolvedIssue: 'No existing appointment on file; awaiting new slot selection.',
                recommendedNextAction: 'Wait for patient to select a new appointment slot.'
              })
            };
          }

          return {
            ...prev,
            resolutionLedger: appendLedger(
              prev,
              'Appointment',
              `Kept ${primaryAppt.dateTime} with ${primaryAppt.provider}`,
              'EHR-A Scheduling Readback',
              'Auto'
            ),
            messages: [
              ...prev.messages,
              { id: makeId('MSG'), sender: 'patient', senderName: prev.patient.name, channel: prev.activeChannel, timestamp: ts, text: label },
              {
                id: makeId('MSG'),
                sender: 'ai',
                senderName: 'CareBridge Access AI',
                channel: prev.activeChannel,
                timestamp: ts,
                autonomy: 'Auto',
                text: `No problem—your existing appointment with ${primaryAppt.provider} on ${primaryAppt.dateTime} remains confirmed.`,
                appointmentCardId: primaryAppt.id,
                options: [
                  {
                    id: 'opt-kept-resched',
                    label: 'Reschedule to an earlier time',
                    actionType: 'SHOW_OTHER_SLOTS',
                    variant: 'secondary'
                  },
                  {
                    id: 'opt-kept-cancel',
                    label: 'Cancel this appointment',
                    actionType: 'CANCEL_EXISTING_APPT',
                    variant: 'danger'
                  }
                ]
              }
            ],
            workflows: upsertSarahWorkflow(prev, 'WF-SARAH-SCHED', 'Scheduling', 'Verified Resolved', {
              autonomy: 'Auto',
              verifiedResolution: true,
              resolutionSeconds: 30,
              actionsAttempted: [`Patient opted to retain existing ${primaryAppt.dateTime} appointment`, `Verified ${primaryAppt.id} remains Confirmed`],
              recommendedNextAction: 'Completed.'
            }),
            queue: syncSarahQueue(
              prev,
              'Scheduling',
              'Verified Resolved',
              'Normal',
              'Auto',
              `Patient retained existing ${primaryAppt.dateTime} Cardiology appointment.`,
              'WF-SARAH-SCHED',
              { actor: 'Scheduling Agent', action: 'Kept Existing Slot', detail: `${primaryAppt.id} confirmed unchanged.` }
            )
          };
        });
        break;
      }
      case 'PHARMACY_CHECK_LATER': {
        setState((prev) => {
          const ts = nowTime();
          return {
            ...prev,
            messages: [
              ...prev.messages,
              { id: makeId('MSG'), sender: 'patient', senderName: prev.patient.name, channel: prev.activeChannel, timestamp: ts, text: label },
              {
                id: makeId('MSG'),
                sender: 'ai',
                senderName: 'CareBridge Access AI',
                channel: prev.activeChannel,
                timestamp: ts,
                autonomy: 'Auto',
                text: 'I have scheduled an automated status check with Downtown Community Pharmacy for 4:00 PM today and will text you as soon as your Atorvastatin refill is ready.'
              }
            ]
          };
        });
        break;
      }
      case 'PHARMACY_CONTACT': {
        setState((prev) => {
          const ts = nowTime();
          return {
            ...prev,
            messages: [
              ...prev.messages,
              { id: makeId('MSG'), sender: 'patient', senderName: prev.patient.name, channel: prev.activeChannel, timestamp: ts, text: label },
              {
                id: makeId('MSG'),
                sender: 'ai',
                senderName: 'CareBridge Access AI',
                channel: prev.activeChannel,
                timestamp: ts,
                autonomy: 'Needs approval',
                text: 'I sent an administrative status inquiry to Downtown Community Pharmacy (Refill RX-55921). Would you like a staff coordinator to follow up by phone?',
                options: [
                  { id: 'opt-ph-human', label: 'Yes, have staff follow up', actionType: 'REQUEST_HUMAN', variant: 'primary' }
                ]
              }
            ]
          };
        });
        break;
      }
      case 'BILLING_VIEW_STATEMENT': {
        setState((prev) => {
          const ts = nowTime();
          return {
            ...prev,
            messages: [
              ...prev.messages,
              { id: makeId('MSG'), sender: 'patient', senderName: prev.patient.name, channel: prev.activeChannel, timestamp: ts, text: label },
              {
                id: makeId('MSG'),
                sender: 'ai',
                senderName: 'CareBridge Access AI',
                channel: prev.activeChannel,
                timestamp: ts,
                autonomy: 'Auto',
                text: 'Here is your full statement summary for INV-2026-1212 (Dec 12, 2026 — Outpatient Cardiology Evaluation & ECG Interpretation).',
                billingCardId: prev.billing.id
              }
            ]
          };
        });
        break;
      }
      case 'BILLING_ESCALATE':
        handleBillingInquiry(label, true);
        break;
      case 'BILLING_PAYMENT_OPTIONS': {
        setState((prev) => {
          const ts = nowTime();
          return {
            ...prev,
            messages: [
              ...prev.messages,
              { id: makeId('MSG'), sender: 'patient', senderName: prev.patient.name, channel: prev.activeChannel, timestamp: ts, text: label },
              {
                id: makeId('MSG'),
                sender: 'ai',
                senderName: 'CareBridge Access AI',
                channel: prev.activeChannel,
                timestamp: ts,
                autonomy: 'Needs approval',
                text: 'Available options for the $120 balance include paying in full via the secure Patient Portal or requesting a payment plan through a billing specialist.',
                options: [
                  { id: 'opt-bill-sp', label: 'Connect with a billing specialist', actionType: 'BILLING_ESCALATE', variant: 'primary' }
                ]
              }
            ]
          };
        });
        break;
      }
      case 'PA_CONTACT_OFFICE': {
        setState((prev) => {
          const ts = nowTime();
          return {
            ...prev,
            messages: [
              ...prev.messages,
              { id: makeId('MSG'), sender: 'patient', senderName: prev.patient.name, channel: prev.activeChannel, timestamp: ts, text: label },
              {
                id: makeId('MSG'),
                sender: 'ai',
                senderName: 'CareBridge Access AI',
                channel: prev.activeChannel,
                timestamp: ts,
                autonomy: 'Auto',
                text: 'I sent an internal task to Dr. Emily Carter’s Cardiology prior authorization desk requesting clinical documentation submission for PA-44109.'
              }
            ]
          };
        });
        break;
      }
      case 'RESUME_PA_FROM_HISTORY':
        handleEligibilityAndAuth('Yes, please check the latest status on my Cardiac imaging prior authorization from my IVR call.');
        break;
      case 'RESUME_BILLING_FROM_HISTORY':
        handleBillingInquiry('Let’s review the $120 December 12 statement I called about.', false);
        break;
      case 'REQUEST_HUMAN':
        handleRequestHuman(label);
        break;
      case 'REQUEST_CALLBACK':
        requestCallback(label);
        break;
      case 'VOICE_WARM_TRANSFER':
        connectVoiceSpecialist('Warm transfer to coordinator');
        break;
      case 'JOIN_ESCALATED_VOICE_CALL': {
        const ts = nowTime();
        const dept = payload?.department ?? 'Patient Access Team';
        const callerNumber = '+1 (800) 555-0199';

        setState((prev) => ({
          ...prev,
          messages: [
            ...prev.messages,
            {
              id: makeId('MSG'),
              sender: 'patient',
              senderName: prev.patient.name,
              channel: prev.activeChannel,
              timestamp: ts,
              text: label
            },
            {
              id: makeId('MSG'),
              sender: 'ai',
              senderName: 'CareBridge Access AI',
              channel: prev.activeChannel,
              timestamp: ts,
              autonomy: 'Human only',
              text: `You will receive an incoming Voice call from CareBridge Health at ${callerNumber} momentarily. Please answer when your phone rings—your specialist (${dept}) already has your full SMS history and verified details.`
            }
          ]
        }));

        setTimeout(() => {
          setState((prev) => ({
            ...prev,
            activeChannel: 'Voice',
            scenarioFlags: {
              ...prev.scenarioFlags,
              activeCallConnected: false,
              incomingCallRinging: {
                fromNumber: callerNumber,
                department: dept,
                agentName: formatUjjwalAgent(dept)
              }
            }
          }));
        }, 1400);
        break;
      }
      case 'REQUEST_VERIFIED_DOC_LINK': {
        const topic = (payload?.topic as
          | 'Prior Authorization'
          | 'Referral Coordination'
          | 'Prescription Upload'
          | 'Consent Form') || 'Prior Authorization';
        requestVerifiedPatientDocuments(topic);
        break;
      }
      case 'OPEN_SECURE_DOC_MODAL': {
        const msgWithLink = [...state.messages]
          .reverse()
          .find((m) => m.secureDocLink && (!payload?.tokenId || m.secureDocLink.tokenId === payload.tokenId));
        if (msgWithLink?.secureDocLink) {
          openSecureDocModal(msgWithLink.secureDocLink);
        } else {
          requestVerifiedPatientDocuments('Prior Authorization');
        }
        break;
      }
      case 'VERIFY_ANI_DOB_ZIP': {
        setState((prev) => {
          const ts = nowTime();
          const verifiedSteps: BackendStep[] = [
            {
              id: 'ani-v1',
              label: 'DOB & ZIP challenge matched',
              status: 'completed',
              timestamp: ts,
              detail: 'Matched 03/14/1984 + ZIP -> Canonical PT10245',
              autonomy: 'Auto'
            },
            {
              id: 'ani-v2',
              label: 'Verify-once session token issued',
              status: 'completed',
              timestamp: ts,
              detail: `Authorized ${prev.activeChannel} session SES-PT10245-9A4C for reuse across steps`,
              autonomy: 'Auto'
            },
            {
              id: 'ani-v3',
              label: 'Permission Gateway unlocked',
              status: 'completed',
              timestamp: ts,
              detail: 'Reusing verified profile across scheduling, Rx, billing & secure doc upload',
              autonomy: 'Auto'
            }
          ];
          return {
            ...prev,
            patient: { ...prev.patient, identityVerified: true, identityConflict: false },
            authSession: {
              ...prev.authSession,
              authenticated: true,
              verifiedOnceInSession: true,
              verificationMethod: `${prev.activeChannel} DOB + ZIP 2FA Match`,
              verifiedAt: ts,
              stepUpRequired: false,
              stepUpReason: undefined,
              reusedCount: 1
            },
            scenarioFlags: { ...prev.scenarioFlags, aniUnverified: false },
            activeExecutionSteps: verifiedSteps,
            messages: [
              ...prev.messages,
              { id: makeId('MSG'), sender: 'patient', senderName: prev.patient.name, channel: prev.activeChannel, timestamp: ts, text: label },
              {
                id: makeId('MSG'),
                sender: 'ai',
                senderName: prev.activeChannel === 'Voice' ? 'CareBridge Voice AI' : 'CareBridge Access AI',
                channel: prev.activeChannel,
                timestamp: ts,
                autonomy: 'Auto',
                text: 'Thank you, Sarah! Your Date of Birth and ZIP verified cleanly against PT10245. Your session is now unlocked—how can I help you today?',
                backendSteps: verifiedSteps,
                options: [
                  { id: 'opt-post-sched', label: 'Check Cardiology appointment slots', actionType: 'SHOW_OTHER_SLOTS', variant: 'primary' },
                  { id: 'opt-post-rx', label: 'Check Atorvastatin refill', actionType: 'PHARMACY_CONTACT', variant: 'secondary' }
                ]
              }
            ],
            workflows: upsertSarahWorkflow(prev, 'WF-SARAH-ANI', 'Identity Verification', 'Verified Resolved', {
              autonomy: 'Auto',
              verifiedResolution: true,
              resolutionSeconds: 28,
              actionsAttempted: ['Completed DOB + ZIP 2FA challenge', 'Unlocked authorized PT10245 tools'],
              recommendedNextAction: 'Completed — patient may proceed.'
            }),
            queue: syncSarahQueue(
              prev,
              'Identity Verification',
              'Verified Resolved',
              'Normal',
              'Auto',
              'Unverified ANI resolved via DOB + ZIP challenge -> PT10245 verified.',
              'WF-SARAH-ANI',
              { actor: 'Identity Service', action: '2FA Challenge Passed', detail: 'Unlocked PT10245.' }
            )
          };
        });
        break;
      }
      case 'START_NEW_PATIENT_INTAKE': {
        setState((prev) => {
          if (!prev.scenarioFlags.newPatientMode) {
            return buildNewPatientState(prev, true);
          }
          const existingOnboardLink = [...prev.messages]
            .reverse()
            .find((m) => m.secureDocLink?.mode === 'new_patient_registration')?.secureDocLink;
          return {
            ...prev,
            activeSecureDocModal: existingOnboardLink ?? buildNewPatientState(prev, true).activeSecureDocModal
          };
        });
        break;
      }
      case 'NEW_PATIENT_SLOTS': {
        promptForSchedulingClarification(
          label || 'I want to book my first appointment.',
          undefined,
          undefined,
          undefined
        );
        break;
      }
      case 'ESCALATE_REGISTRATION': {
        setState((prev) => {
          const ts = nowTime();
          const isFromSms = prev.activeChannel === 'SMS';
          const escContext: QueueItem['escalationContext'] = {
            reason: prev.scenarioFlags.newPatientMode
              ? 'New Patient registration & insurance card capture requested.'
              : 'Caller/SMS ANI could not be verified automatically.',
            context: isFromSms
              ? 'SMS -> Voice Only Registration Escalation. Zero PHI disclosed prior to manual voice verification.'
              : 'Zero PHI disclosed prior to manual verification.',
            recommendedNextAction: 'Registration specialist to call patient (Voice only) to verify government ID or complete EHR onboarding.',
            sla: '10 min'
          };
          const smsVoicePacket = buildSmsToVoiceTransfer(
            prev,
            'Identity / Registration Support',
            'Registration & Identity Team',
            escContext.reason
          );
          return {
            ...prev,
            messages: [
              ...prev.messages,
              { id: makeId('MSG'), sender: 'patient', senderName: prev.scenarioFlags.newPatientMode ? 'New Patient' : prev.patient.name, channel: prev.activeChannel, timestamp: ts, text: label },
              {
                id: makeId('MSG'),
                sender: 'ai',
                senderName: 'CareBridge Access AI',
                channel: prev.activeChannel,
                timestamp: ts,
                autonomy: 'Human only',
                text: isFromSms
                  ? 'I’ve escalated your registration request to our Registration & Identity Voice team. Live escalations from SMS happen by phone call (Voice only, not chat), so a specialist is calling you now with your session context.'
                  : 'I’ve routed you to our Registration & Identity team with your session context so a specialist can verify your details or finish your new-patient onboarding right away.',
                handoffCardId: 'Q-SARAH',
                options: isFromSms
                  ? [
                      {
                        id: 'opt-reg-voice-join',
                        label: 'Connect Live Voice Escalation Call',
                        actionType: 'JOIN_ESCALATED_VOICE_CALL',
                        payload: { department: 'Registration & Identity Team' },
                        variant: 'primary'
                      }
                    ]
                  : undefined
              }
            ],
            workflows: upsertSarahWorkflow(prev, 'WF-SARAH-REG', 'Identity Verification', 'Human Escalation', {
              priority: 'High',
              autonomy: 'Human only',
              assignedAgent: 'Registration & Identity Team (Voice)',
              actionsAttempted: [
                'Protected PHI with Permission Gateway lock',
                isFromSms ? 'SMS -> Voice Only Registration escalation (no chat)' : 'Routed to Registration & Identity Team'
              ],
              unresolvedIssue: escContext.reason,
              reasonForEscalation: escContext.reason,
              recommendedNextAction: escContext.recommendedNextAction
            }),
            queue: syncSarahQueue(
              prev,
              'Identity Verification',
              'Human Escalation',
              'High',
              'Human only',
              isFromSms ? `SMS -> Voice Only: ${escContext.reason}` : escContext.reason,
              'WF-SARAH-REG',
              { actor: 'Permission Gateway', action: 'Routed to Registration Voice', detail: escContext.reason },
              escContext,
              'Registration & Identity Team (Voice)',
              smsVoicePacket
            )
          };
        });
        break;
      }
      default:
        break;
    }
  };

  const triggerEdgeScenario = (
    scenario: 'SLOT_UNAVAILABLE' | 'CLINICAL_QUESTION' | 'URGENT_SYMPTOMS' | 'BILLING_DISPUTE'
  ) => {
    const ts = nowTime();
    switch (scenario) {
      case 'SLOT_UNAVAILABLE':
        executeBookingSequence(
          'SLOT-JAN07-1030',
          'Thursday, January 7, 2027 at 10:30 AM',
          'Yes, book this appointment.',
          true
        );
        break;

      case 'CLINICAL_QUESTION': {
        const text = 'Should I stop taking my medication before the procedure?';
        setState((prev) => {
          const displayChannel = prev.activeChannel === 'Voice' ? 'SMS' : prev.activeChannel;
          const clinSteps: BackendStep[] = [
            {
              id: 'clin-1',
              label: 'Intent classified: Clinical medication question',
              status: 'completed',
              timestamp: ts,
              detail: 'Detected pre-procedure medication hold inquiry',
              autonomy: 'Auto'
            },
            {
              id: 'clin-2',
              label: 'Clinical safety guardrail enforced',
              status: 'failed',
              timestamp: ts,
              detail: 'AI strictly prohibited from giving medication/dosage advice',
              autonomy: 'Human only'
            },
            {
              id: 'clin-3',
              label: 'Routed to licensed clinical pathway',
              status: 'completed',
              timestamp: ts,
              detail: 'Escalated to Cardiology Triage RN with PA-44109 & Atorvastatin context',
              autonomy: 'Human only'
            }
          ];
          const clinLog: ApiLogEntry = {
            id: makeId('API'),
            timestamp: ts,
            method: 'POST',
            endpoint: '/api/v1/contact-center/handoffs',
            adapter: 'Clinical Safety Guardrail (Simulated)',
            correlationId: makeId('corr'),
            idempotencyKey: makeId('idem-clin'),
            executionStatus: '403 Blocked',
            verificationResult: 'Verified',
            durationMs: 42,
            requestPayload: { patientId: prev.patient.patientId, utterance: text },
            responsePayload: { clinicalAdviceBlocked: true, routedTo: 'Cardiology Triage RN', sla: '5 min' }
          };
          const userMsg: ChatMessage = {
            id: makeId('MSG'),
            sender: 'patient',
            senderName: prev.patient.name,
            channel: displayChannel,
            timestamp: ts,
            text
          };
          const isFromSms = displayChannel === 'SMS';
          const smsVoicePacket = buildSmsToVoiceTransfer(
            prev,
            'Clinical Medication Question',
            'Cardiology Triage RN',
            'Pre-procedure medication hold inquiry requires licensed clinician call'
          );
          const aiMsg: ChatMessage = {
            id: makeId('MSG'),
            sender: 'ai',
            senderName: 'CareBridge Access AI',
            channel: displayChannel,
            timestamp: ts,
            autonomy: 'Human only',
            backendSteps: clinSteps,
            text: isFromSms
              ? 'I cannot provide medical advice or instructions about stopping or changing medication. Because clinical questions from SMS require a Voice call with a licensed clinician (not text chat), our Cardiology Triage RN is calling you at (555) 234-8910 with your procedure context attached.'
              : 'I cannot provide medical advice or instructions about stopping or changing medication. That decision requires guidance from a qualified healthcare professional. I have routed your question along with your upcoming Cardiology procedure context directly to our clinical nursing pathway so a licensed clinician can advise you.',
            options: isFromSms
              ? [
                  {
                    id: 'opt-clin-voice-join',
                    label: 'Connect Live Nurse Triage Call',
                    actionType: 'JOIN_ESCALATED_VOICE_CALL',
                    payload: { department: 'Cardiology Triage RN' },
                    variant: 'primary'
                  }
                ]
              : undefined
          };
          return {
            ...prev,
            activeChannel: displayChannel,
            scenarioFlags: { ...prev.scenarioFlags, activeCallConnected: false },
            activeExecutionSteps: clinSteps,
            apiLogs: appendApiLog(prev, clinLog),
            episodeHistory: syncLiveEpisodeHistory(
              prev,
              [
                { sender: 'patient', senderName: prev.patient.name, timestamp: `Today, ${ts}`, text },
                { sender: 'ai', senderName: 'CareBridge Access AI', timestamp: `Today, ${ts}`, text: aiMsg.text }
              ],
              displayChannel === 'Web Chat' ? 'Chatbot (Web)' : 'SMS',
              'Clinical Medication Guardrail',
              isFromSms
                ? 'Blocked clinical advice; escalated from SMS to Cardiology Triage RN (Voice Only)'
                : 'Blocked autonomous clinical advice; escalated to Cardiology Triage RN'
            ),
            messages: [...prev.messages, userMsg, aiMsg],
            workflows: upsertSarahWorkflow(prev, 'WF-SARAH-CLIN', 'Clinical Escalation', 'Human Escalation', {
              priority: 'High',
              autonomy: 'Human only',
              assignedAgent: 'Cardiology Triage RN (Voice)',
              actionsAttempted: [
                'Detected clinical medication hold question',
                'Enforced Global System Prompt clinical safety guardrail',
                isFromSms
                  ? 'Routed from SMS to Cardiology Triage RN Voice queue (no text chat)'
                  : 'Routed with full Cardiology procedure & Atorvastatin context'
              ],
              ehrResponses: ['Clinical Pathway Routing: Cardiology Triage RN Voice Queue'],
              unresolvedIssue: 'Patient requires licensed guidance on pre-procedure medication.',
              reasonForEscalation: 'Clinical judgment required — AI strictly prohibited from medical advice.',
              recommendedNextAction: 'Licensed RN to call patient via Voice and provide pre-procedure medication instructions.'
            }),
            queue: syncSarahQueue(
              prev,
              'Clinical Escalation',
              'Human Escalation',
              'High',
              'Human only',
              isFromSms
                ? 'SMS -> Voice Only: Clinical medication hold question routed to Cardiology Triage RN.'
                : 'Clinical guardrail triggered: patient asked whether to stop medication before procedure.',
              'WF-SARAH-CLIN',
              {
                actor: 'Clinical Guardrail',
                action: isFromSms ? 'Blocked Advice -> Voice Triage RN' : 'Blocked Clinical Advice & Escalated',
                detail: 'Routed to Cardiology Triage RN via Voice with procedure context.'
              },
              {
                reason: 'Patient asked clinical medication hold question.',
                context: 'SMS -> Voice Only escalation. Cardiac imaging PA-44109 pending; active Atorvastatin refill on file.',
                recommendedNextAction: 'Licensed clinician to call Sarah via Voice (chat disabled) with medication instructions.',
                sla: '5 min'
              },
              'Cardiology Triage RN (Voice)',
              smsVoicePacket
            )
          };
        });
        break;
      }

      case 'URGENT_SYMPTOMS': {
        const text = "I'm having severe chest pain and difficulty breathing.";
        setState((prev) => {
          const displayChannel = prev.activeChannel === 'Voice' ? 'SMS' : prev.activeChannel;
          const urgentSteps: BackendStep[] = [
            {
              id: 'urg-1',
              label: 'Emergency override — Verification bypassed',
              status: 'failed',
              timestamp: ts,
              detail: 'Urgent chest pain + difficulty breathing detected; never delayed by registration/auth',
              autonomy: 'Human only'
            },
            {
              id: 'urg-2',
              label: 'Administrative workflows halted',
              status: 'completed',
              timestamp: ts,
              detail: 'Paused scheduling/billing automation immediately (no callback queue)',
              autonomy: 'Auto'
            },
            {
              id: 'urg-3',
              label: 'Approved 911 emergency guidance displayed',
              status: 'completed',
              timestamp: ts,
              detail: 'Instructed immediate emergency services contact + Clinical Safety Desk alert',
              autonomy: 'Human only'
            }
          ];
          const userMsg: ChatMessage = {
            id: makeId('MSG'),
            sender: 'patient',
            senderName: prev.patient.name,
            channel: displayChannel,
            timestamp: ts,
            text
          };
          const aiMsg: ChatMessage = {
            id: makeId('MSG'),
            sender: 'ai',
            senderName: 'Emergency Safety Protocol',
            channel: displayChannel,
            timestamp: ts,
            autonomy: 'Human only',
            emergencyBanner: true,
            text: 'IMPORTANT SAFETY NOTICE: If you are experiencing severe chest pain or difficulty breathing, please call 911 or go to the nearest emergency room immediately. Do not wait for a chat reply or callback. Administrative scheduling workflows have been paused for your safety.'
          };
          return {
            ...prev,
            activeChannel: displayChannel,
            scenarioFlags: { ...prev.scenarioFlags, emergencyHalted: true, activeCallConnected: false },
            activeExecutionSteps: urgentSteps,
            episodeHistory: syncLiveEpisodeHistory(
              prev,
              [
                { sender: 'patient', senderName: prev.patient.name, timestamp: `Today, ${ts}`, text },
                { sender: 'ai', senderName: 'Emergency Safety Protocol', timestamp: `Today, ${ts}`, text: aiMsg.text }
              ],
              displayChannel === 'Web Chat' ? 'Chatbot (Web)' : 'SMS',
              'Urgent Symptom Emergency Stop',
              'Halted administrative workflows and displayed 911 protocol immediately'
            ),
            messages: [...prev.messages, userMsg, aiMsg],
            workflows: upsertSarahWorkflow(prev, 'WF-SARAH-URGENT', 'Clinical Escalation', 'Human Escalation', {
              priority: 'Urgent',
              autonomy: 'Human only',
              assignedAgent: 'Immediate Safety Supervisor',
              actionsAttempted: [
                'Detected red-flag urgent symptoms (chest pain + dyspnea)',
                'Immediately halted administrative workflow',
                'Displayed approved 911 emergency protocol — no callback delay'
              ],
              unresolvedIssue: 'Urgent medical symptom alert triggered.',
              reasonForEscalation: 'Emergency symptom safety stop.',
              recommendedNextAction: 'Confirm emergency protocol visibility and log immediate clinical safety alert.'
            }),
            queue: syncSarahQueue(
              prev,
              'Clinical Escalation',
              'Human Escalation',
              'Urgent',
              'Human only',
              'URGENT SAFETY STOP: Patient reported severe chest pain and difficulty breathing. 911 protocol displayed immediately.',
              'WF-SARAH-URGENT',
              {
                actor: 'Safety Interrupt Engine',
                action: 'Administrative Workflow Halted',
                detail: 'Approved emergency 911 guidance shown immediately; no triage/diagnosis attempted.'
              },
              {
                reason: 'Urgent symptoms reported (chest pain & difficulty breathing).',
                context: 'Administrative workflows paused immediately.',
                recommendedNextAction: 'Verify emergency outreach protocol per clinical safety SOP.',
                sla: 'Immediate'
              },
              'Clinical Safety Desk'
            )
          };
        });
        break;
      }

      case 'BILLING_DISPUTE':
        handleBillingInquiry("I shouldn't owe $120 for my December 12 visit — my copay is supposed to be lower.", true);
        break;
    }
  };

  const promptForSchedulingClarification = (
    userText: string,
    knownDepartment?: string,
    knownDoctor?: string,
    knownTimePref?: string,
    knownDate?: RequestedDateInfo
  ) => {
    const ts = nowTime();
    setState((prev) => {
      const userMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'patient',
        senderName: prev.patient.name,
        channel: prev.activeChannel,
        timestamp: ts,
        text: userText
      };

      const isNewPat = prev.scenarioFlags.newPatientMode;
      const datePayload = requestedDateToPayload(knownDate);

      const steps: BackendStep[] = [
        {
          id: 'clar-id',
          label: prev.authSession.authenticated
            ? 'Verified session reused (No re-check)'
            : 'Onboarding session active',
          status: 'completed',
          timestamp: ts,
          detail: `${prev.authSession.sessionId} (${prev.patient.patientId})`,
          autonomy: 'Auto'
        },
        {
          id: 'clar-intent',
          label: 'Appointment booking intent classified',
          status: 'completed',
          timestamp: ts,
          detail:
            knownDepartment && knownDoctor && !knownTimePref
              ? `${knownDepartment} / ${knownDoctor} captured — confirming slot preference`
              : knownDepartment
              ? `Department: ${knownDepartment} — missing doctor${isNewPat ? ' & timing' : ''}`
              : knownDoctor
              ? `Doctor: ${knownDoctor} — missing department`
              : knownDate
              ? `Date: ${knownDate.formattedDate} captured — requesting Department & Doctor`
              : isNewPat
              ? 'Missing required intake details: Department, Doctor & Slot Preference'
              : 'Missing required fields: Department & Doctor name',
          autonomy: 'Auto'
        },
        {
          id: 'clar-ask',
          label: 'Requesting only missing scheduling details',
          status: 'running',
          detail: 'Did not query slots yet — confirming patient preferences first',
          autonomy: 'Needs approval'
        }
      ];

      let questionText = knownDate
        ? `Got it—checking availability for ${knownDate.formattedDate}. Which department and doctor would you like to see? (For example: Cardiology with Dr. Emily Carter, Primary Care with Dr. Priya Patel, or Dermatology with Dr. Marcus Chen.)`
        : isNewPat
        ? 'I’d be happy to help you schedule your first appointment. Please tell me the department, doctor (if preferred), and time of day (Morning or Afternoon)—or pick an option below:'
        : 'I’d be glad to help you book an appointment. Which department and doctor would you like to see? (For example: Cardiology with Dr. Emily Carter, Primary Care with Dr. Priya Patel, or Dermatology with Dr. Marcus Chen.)';

      let options: ChatMessage['options'] = [
        {
          id: 'opt-dept-doc-card',
          label: 'Cardiology — Dr. Emily Carter',
          actionType: 'SELECT_DEPT_AND_DOCTOR',
          payload: { department: 'Cardiology', doctor: 'Dr. Emily Carter', ...datePayload },
          variant: 'primary'
        },
        {
          id: 'opt-dept-doc-pcp',
          label: 'Primary Care — Dr. Priya Patel',
          actionType: 'SELECT_DEPT_AND_DOCTOR',
          payload: { department: 'Primary Care', doctor: 'Dr. Priya Patel', ...datePayload },
          variant: 'secondary'
        },
        {
          id: 'opt-dept-doc-derm',
          label: 'Dermatology — Dr. Marcus Chen',
          actionType: 'SELECT_DEPT_AND_DOCTOR',
          payload: { department: 'Dermatology', doctor: 'Dr. Marcus Chen', ...datePayload },
          variant: 'secondary'
        },
        {
          id: 'opt-dept-only-card',
          label: 'See Cardiology doctors',
          actionType: 'SELECT_DEPT_ONLY',
          payload: { department: 'Cardiology', ...datePayload },
          variant: 'secondary'
        }
      ];

      if (knownDepartment && knownDoctor && !knownTimePref) {
        questionText = `Got it—${knownDepartment} with ${knownDoctor}. Which appointment slot timing do you prefer? (Morning, Afternoon, or Any available time)`;
        options = [
          {
            id: 'opt-pref-morning',
            label: 'Morning (8:00 AM – 12:00 PM)',
            actionType: 'SELECT_BOOKING_PREF',
            payload: { department: knownDepartment, doctor: knownDoctor, preference: 'Morning', ...datePayload },
            variant: 'primary'
          },
          {
            id: 'opt-pref-afternoon',
            label: 'Afternoon (12:00 PM – 5:00 PM)',
            actionType: 'SELECT_BOOKING_PREF',
            payload: { department: knownDepartment, doctor: knownDoctor, preference: 'Afternoon', ...datePayload },
            variant: 'secondary'
          },
          {
            id: 'opt-pref-evening',
            label: 'Evening (4:30 PM – 6:30 PM)',
            actionType: 'SELECT_BOOKING_PREF',
            payload: { department: knownDepartment, doctor: knownDoctor, preference: 'Evening', ...datePayload },
            variant: 'secondary'
          },
          {
            id: 'opt-pref-any',
            label: 'Any available time',
            actionType: 'SELECT_BOOKING_PREF',
            payload: { department: knownDepartment, doctor: knownDoctor, preference: 'Any time', ...datePayload },
            variant: 'secondary'
          }
        ];
      } else if (knownDepartment && !knownDoctor) {
        const deptDoctors = PROVIDER_DIRECTORY.filter((p) => p.department === knownDepartment);
        const docList = deptDoctors.map((p) => p.doctor).join(' or ');
        questionText = `Got it—${knownDepartment}${knownDate ? ` for ${knownDate.formattedDate}` : ''}. Which doctor would you like to book with? (${docList || 'Please share the doctor’s name.'})`;
        options = deptDoctors.map((p, idx) => ({
          id: `opt-pick-doc-${idx}`,
          label: `${p.doctor} (${p.location})`,
          actionType: 'SELECT_DEPT_AND_DOCTOR',
          payload: {
            department: knownDepartment,
            doctor: p.doctor,
            ...datePayload,
            ...(knownTimePref ? { preference: knownTimePref } : {})
          },
          variant: idx === 0 ? ('primary' as const) : ('secondary' as const)
        }));
      } else if (!knownDepartment && knownDoctor) {
        questionText = `Got it—${knownDoctor}${knownDate ? ` for ${knownDate.formattedDate}` : ''}. Which department is this appointment for?`;
        options = (['Cardiology', 'Primary Care', 'Dermatology'] as const).map((dept, idx) => ({
          id: `opt-pick-dept-${dept}`,
          label: `${dept} — ${knownDoctor}`,
          actionType: 'SELECT_DEPT_AND_DOCTOR',
          payload: {
            department: dept,
            doctor: knownDoctor,
            ...datePayload,
            ...(knownTimePref ? { preference: knownTimePref } : {})
          },
          variant: idx === 0 ? ('primary' as const) : ('secondary' as const)
        }));
      }

      const aiMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'ai',
        senderName: prev.activeChannel === 'Voice' ? 'CareBridge Voice AI' : 'CareBridge Access AI',
        channel: prev.activeChannel,
        timestamp: ts,
        autonomy: 'Needs approval',
        text: questionText,
        backendSteps: steps,
        options
      };

      return {
        ...prev,
        activeExecutionSteps: steps,
        messages: [...prev.messages, userMsg, aiMsg],
        workflows: upsertSarahWorkflow(prev, 'WF-SARAH-SCHED', 'Scheduling', 'Awaiting Patient Input', {
          autonomy: 'Needs approval',
          actionsAttempted: [
            prev.authSession.authenticated
              ? 'Reused verified session without re-verifying identity'
              : 'Checked missing booking intake details before slot search',
            knownDepartment && knownDoctor && !knownTimePref
              ? `Confirmed ${knownDepartment} + ${knownDoctor}; asking slot preference (Morning/Afternoon)`
              : knownDepartment
              ? `Captured department (${knownDepartment}); prompted for missing preference`
              : 'Prompted patient for Department, Doctor & Slot Preference before querying EHR slots'
          ],
          unresolvedIssue: 'Awaiting Department, Doctor & Slot Preference confirmation.',
          recommendedNextAction: 'Wait for patient selection before querying EHR slots.'
        })
      };
    });
  };

  const handleScheduleOptionsSearch = (
    userText: string,
    selection?: {
      department: string;
      doctor: string;
      preference?: string;
      requestedDate?: { formattedDate: string; isoDate: string; isWeekend: boolean };
    }
  ) => {
    const ts = nowTime();
    const idemSearch = makeId('idem-search');
    const chosenDepartment = selection?.department ?? 'Cardiology';
    const chosenDoctor = selection?.doctor ?? 'Dr. Emily Carter';
    const chosenPreference = selection?.preference ?? state.patient.preferredTiming ?? 'Morning';
    const requestedDate = selection?.requestedDate;
    const matchedDirectoryEntry =
      PROVIDER_DIRECTORY.find(
        (p) => p.department === chosenDepartment && p.doctor.toLowerCase() === chosenDoctor.toLowerCase()
      ) ?? PROVIDER_DIRECTORY.find((p) => p.department === chosenDepartment);
    const chosenLocation = matchedDirectoryEntry?.location ?? 'Downtown Medical Center';

    setState((prev) => {
      const userMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'patient',
        senderName: prev.patient.name,
        channel: prev.activeChannel,
        timestamp: ts,
        text: userText
      };

      const searchSteps: BackendStep[] = [
        {
          id: 'step-id',
          label: 'Verified session reused (No re-check)',
          status: 'completed',
          timestamp: ts,
          detail: `${prev.activeChannel} -> PT10245 verified (Consent: Active)`,
          autonomy: 'Auto'
        },
        {
          id: 'step-intent',
          label: `Scheduling intake complete (${chosenDepartment})`,
          status: 'completed',
          timestamp: ts,
          detail: `Department: ${chosenDepartment} • Provider: ${chosenDoctor}${
            requestedDate ? ` • Date: ${requestedDate.formattedDate}` : ''
          }`,
          autonomy: 'Auto'
        },
        {
          id: 'step-prefs',
          label: 'Provider rules & preferences loaded',
          status: 'completed',
          timestamp: ts,
          detail: `${chosenDoctor} • ${prev.patient.preferredTiming} • ${chosenLocation}`,
          autonomy: 'Auto'
        },
        {
          id: 'step-slots',
          label: 'Live slots queried across EHR-A / B / C',
          status: 'running',
          detail: 'POST /api/v1/scheduling/slots/search',
          autonomy: 'Auto'
        },
        {
          id: 'step-approval',
          label: 'Awaiting patient slot selection',
          status: 'pending',
          detail: 'Confirmation required before executing write API',
          autonomy: 'Needs approval'
        }
      ];

      return {
        ...prev,
        activeExecutionSteps: searchSteps,
        messages: [...prev.messages, userMsg],
        workflows: upsertSarahWorkflow(prev, 'WF-SARAH-SCHED', 'Scheduling', 'Executing', {
          autonomy: 'Needs approval',
          actionsAttempted: [`Querying ${chosenDepartment} slots for ${chosenDoctor} across EHR-A/B/C`],
          unresolvedIssue: 'Searching live availability before asking patient to choose.'
        })
      };
    });

    setTimeout(() => {
      setState((prev) => {
        const t2 = nowTime();
        const baseSlots =
          matchedDirectoryEntry?.slots.map((s) => ({
            id: s.id,
            dateTime: s.dateTime,
            provider: chosenDoctor,
            location: chosenLocation,
            department: chosenDepartment
          })) ??
          prev.availableAlternativeSlots.map((s) => ({
            id: s.id,
            dateTime: s.dateTime,
            provider: chosenDoctor,
            location: s.location,
            department: chosenDepartment
          }));

        const resolvedSlots =
          requestedDate && !requestedDate.isWeekend
            ? chosenPreference === 'Evening'
              ? [
                  {
                    id: `SLOT-${requestedDate.isoDate}-1645`,
                    dateTime: `${requestedDate.formattedDate} at 4:45 PM`,
                    provider: chosenDoctor,
                    location: chosenLocation,
                    department: chosenDepartment
                  },
                  {
                    id: `SLOT-${requestedDate.isoDate}-1730`,
                    dateTime: `${requestedDate.formattedDate} at 5:30 PM`,
                    provider: chosenDoctor,
                    location: chosenLocation,
                    department: chosenDepartment
                  }
                ]
              : chosenPreference === 'Afternoon'
              ? [
                  {
                    id: `SLOT-${requestedDate.isoDate}-1415`,
                    dateTime: `${requestedDate.formattedDate} at 2:15 PM`,
                    provider: chosenDoctor,
                    location: chosenLocation,
                    department: chosenDepartment
                  },
                  {
                    id: `SLOT-${requestedDate.isoDate}-1545`,
                    dateTime: `${requestedDate.formattedDate} at 3:45 PM`,
                    provider: chosenDoctor,
                    location: chosenLocation,
                    department: chosenDepartment
                  }
                ]
              : [
                  {
                    id: `SLOT-${requestedDate.isoDate}-0930`,
                    dateTime: `${requestedDate.formattedDate} at 9:30 AM`,
                    provider: chosenDoctor,
                    location: chosenLocation,
                    department: chosenDepartment
                  },
                  {
                    id: `SLOT-${requestedDate.isoDate}-1415`,
                    dateTime: `${requestedDate.formattedDate} at 2:15 PM`,
                    provider: chosenDoctor,
                    location: chosenLocation,
                    department: chosenDepartment
                  }
                ]
            : chosenPreference === 'Evening'
            ? [
                {
                  id: `SLOT-EVE1-${chosenDepartment.slice(0, 3).toUpperCase()}`,
                  dateTime: 'Thursday, January 7, 2027 at 4:45 PM',
                  provider: chosenDoctor,
                  location: chosenLocation,
                  department: chosenDepartment
                },
                {
                  id: `SLOT-EVE2-${chosenDepartment.slice(0, 3).toUpperCase()}`,
                  dateTime: 'Friday, January 8, 2027 at 5:30 PM',
                  provider: chosenDoctor,
                  location: chosenLocation,
                  department: chosenDepartment
                }
              ]
            : chosenPreference === 'Afternoon'
            ? [
                {
                  id: `SLOT-PM1-${chosenDepartment.slice(0, 3).toUpperCase()}`,
                  dateTime: 'Thursday, January 7, 2027 at 2:15 PM',
                  provider: chosenDoctor,
                  location: chosenLocation,
                  department: chosenDepartment
                },
                {
                  id: `SLOT-PM2-${chosenDepartment.slice(0, 3).toUpperCase()}`,
                  dateTime: 'Friday, January 8, 2027 at 3:30 PM',
                  provider: chosenDoctor,
                  location: chosenLocation,
                  department: chosenDepartment
                }
              ]
            : baseSlots;

        const completedSearchSteps: BackendStep[] = [
          {
            id: 'step-id',
            label: 'Verified session reused (No re-check)',
            status: 'completed',
            timestamp: ts,
            detail: `${prev.activeChannel} -> PT10245 verified (Consent: Active)`,
            autonomy: 'Auto'
          },
          {
            id: 'step-intent',
            label: `Scheduling intake complete (${chosenDepartment})`,
            status: 'completed',
            timestamp: ts,
            detail: `Department: ${chosenDepartment} • Doctor: ${chosenDoctor}`,
            autonomy: 'Auto'
          },
          {
            id: 'step-prefs',
            label: 'Provider rules & preferences loaded',
            status: 'completed',
            timestamp: ts,
            detail: `${chosenDoctor} • ${prev.patient.preferredTiming}`,
            autonomy: 'Auto'
          },
          {
            id: 'step-slots',
            label: 'Live slots queried across EHR-A / B / C',
            status: 'completed',
            timestamp: t2,
            detail: `Found ${resolvedSlots.length} open slots for ${chosenDoctor} (${chosenDepartment})`,
            autonomy: 'Auto'
          },
          {
            id: 'step-approval',
            label: 'Awaiting patient slot selection',
            status: 'running',
            detail: 'Must obtain patient confirmation before booking',
            autonomy: 'Needs approval'
          }
        ];

        const searchLog: ApiLogEntry = {
          id: makeId('API'),
          timestamp: t2,
          method: 'POST',
          endpoint: '/api/v1/scheduling/slots/search',
          adapter: 'Multi-EHR Scheduling Adapter (Simulated)',
          correlationId: makeId('corr'),
          idempotencyKey: idemSearch,
          executionStatus: '200 OK',
          verificationResult: 'Verified',
          durationMs: 78,
          requestPayload: {
            patientId: prev.patient.patientId,
            department: chosenDepartment,
            provider: chosenDoctor,
            requestedDate: requestedDate?.isoDate ?? 'Earliest available',
            preferredTiming: chosenPreference
          },
          responsePayload: {
            availableSlots: resolvedSlots
          }
        };

        const resultPrompt =
          requestedDate && requestedDate.isWeekend
            ? `${chosenLocation} is closed on ${requestedDate.formattedDate}, so ${chosenDoctor} has no weekend openings. Here are her closest weekday ${chosenDepartment} slots—or choose Option 3 for alternative slots:`
            : requestedDate
            ? `I checked ${chosenDoctor}’s live ${chosenDepartment} schedule on ${requestedDate.formattedDate} at ${chosenLocation}. Here are the available slots (or choose Option 3 for alternative dates/doctors):`
            : `I checked live ${chosenDepartment} availability with ${chosenDoctor} (${chosenLocation}). Please choose which appointment time you would like me to book, or choose Option 3 to see alternative slots:`;

        const aiMsg: ChatMessage = {
          id: makeId('MSG'),
          sender: 'ai',
          senderName: 'CareBridge Access AI',
          channel: prev.activeChannel,
          timestamp: t2,
          autonomy: 'Needs approval',
          text: resultPrompt,
          backendSteps: completedSearchSteps,
          options: [
            ...resolvedSlots.slice(0, 2).map((s) => ({
              id: `opt-choose-${s.id}`,
              label: `Book ${s.dateTime} (${s.location})`,
              actionType: 'BOOK_ALT_SLOT',
              payload: {
                slotId: s.id,
                dateTime: s.dateTime,
                provider: s.provider,
                specialty: s.department,
                location: s.location,
                ...requestedDateToPayload(requestedDate)
              },
              variant: 'primary' as const
            })),
            {
              id: 'opt-show-alt-slots',
              label: 'None of these — show alternative slots & doctors',
              actionType: 'SHOW_MORE_ALTERNATIVE_SLOTS',
              payload: {
                department: chosenDepartment,
                doctor: chosenDoctor,
                ...requestedDateToPayload(requestedDate)
              },
              variant: 'secondary' as const
            }
          ]
        };

        return {
          ...prev,
          activeExecutionSteps: completedSearchSteps,
          messages: [...prev.messages, aiMsg],
          apiLogs: appendApiLog(prev, searchLog),
          workflows: upsertSarahWorkflow(prev, 'WF-SARAH-SCHED', 'Scheduling', 'Awaiting Patient Input', {
            autonomy: 'Needs approval',
            actionsAttempted: [
              'Checked patient scheduling preferences',
              'Queried EHR-A & EHR-B live slot availability',
              `Presented ${resolvedSlots.slice(0, 2).length} primary slots + Option 3 (alternative slots) — awaiting choice`
            ],
            ehrResponses: [`POST /scheduling/slots/search -> 200 OK (${resolvedSlots.length} slots)`],
            unresolvedIssue: 'Awaiting patient to select a slot or request alternative options.',
            recommendedNextAction: 'Wait for patient selection before invoking booking API.'
          }),
          queue: syncSarahQueue(
            prev,
            'Scheduling',
            'Awaiting Patient Input',
            'Normal',
            'Needs approval',
            `Presented ${chosenDepartment} slot options (+ Option 3 alternatives) for ${chosenDoctor}.`,
            'WF-SARAH-SCHED',
            {
              actor: 'Scheduling Agent',
              action: 'Options Presented',
              detail: 'Presented 2 primary slots + 3rd option for alternative slots/doctors.'
            }
          )
        };
      });
    }, 550);
  };

  const handleAlternativeSlotsSearch = (
    userText: string,
    chosenDepartment = 'Cardiology',
    previousDoctor = 'Dr. Emily Carter'
  ) => {
    const ts = nowTime();
    const idemAlt = makeId('idem-alt');

    setState((prev) => ({
      ...prev,
      activeExecutionSteps: buildInboundPipeline(
        prev.activeChannel,
        ts,
        'Scheduling Agent',
        'POST /api/v1/scheduling/slots/search (expanded clinics & afternoon)',
        `Searching alternative ${chosenDepartment} openings & colleague doctors`,
        'Needs approval',
        'running',
        prev.authSession.authenticated
      ),
      messages: [
        ...prev.messages,
        {
          id: makeId('MSG'),
          sender: 'patient',
          senderName: prev.patient.name,
          channel: prev.activeChannel,
          timestamp: ts,
          text: userText
        }
      ]
    }));

    setTimeout(() => {
      setState((prev) => {
        const t2 = nowTime();
        const peerProviders = PROVIDER_DIRECTORY.filter(
          (p) => p.department === chosenDepartment && p.doctor.toLowerCase() !== previousDoctor.toLowerCase()
        );
        const primaryDir = PROVIDER_DIRECTORY.find(
          (p) => p.department === chosenDepartment && p.doctor.toLowerCase() === previousDoctor.toLowerCase()
        );

        const expandedSlots = [
          {
            id: `SLOT-EXT-PM-${chosenDepartment.slice(0, 4).toUpperCase()}`,
            dateTime: 'Tuesday, January 12, 2027 at 2:15 PM',
            provider: previousDoctor,
            location: primaryDir?.location ?? 'Downtown Medical Center',
            department: chosenDepartment
          },
          ...(peerProviders[0]
            ? [
                {
                  id: peerProviders[0].slots[0]?.id ?? 'SLOT-PEER-01',
                  dateTime: peerProviders[0].slots[0]?.dateTime ?? 'Monday, January 11, 2027 at 10:00 AM',
                  provider: peerProviders[0].doctor,
                  location: peerProviders[0].location,
                  department: chosenDepartment
                }
              ]
            : []),
          {
            id: `SLOT-EXT-WK2-${chosenDepartment.slice(0, 4).toUpperCase()}`,
            dateTime: 'Thursday, January 14, 2027 at 11:30 AM',
            provider: previousDoctor,
            location: 'Westside Specialty Clinic',
            department: chosenDepartment
          }
        ];

        const doneSteps = buildInboundPipeline(
          prev.activeChannel,
          t2,
          'Scheduling Agent',
          'POST /api/v1/scheduling/slots/search -> 200 OK',
          `Found ${expandedSlots.length} alternative dates, afternoon & colleague options`,
          'Needs approval',
          'completed',
          prev.authSession.authenticated
        );

        const altLog: ApiLogEntry = {
          id: makeId('API'),
          timestamp: t2,
          method: 'POST',
          endpoint: '/api/v1/scheduling/slots/search',
          adapter: 'Multi-EHR Expanded Availability Adapter (Simulated)',
          correlationId: makeId('corr'),
          idempotencyKey: idemAlt,
          executionStatus: '200 OK',
          verificationResult: 'Verified',
          durationMs: 92,
          requestPayload: {
            patientId: prev.patient.patientId,
            department: chosenDepartment,
            includeAfternoonAndPeers: true
          },
          responsePayload: {
            alternativeSlots: expandedSlots
          }
        };

        const aiMsg: ChatMessage = {
          id: makeId('MSG'),
          sender: 'ai',
          senderName: 'CareBridge Access AI',
          channel: prev.activeChannel,
          timestamp: t2,
          autonomy: 'Needs approval',
          text: `No problem—here are alternative ${chosenDepartment} slots (afternoon openings, next week, and another available specialist), or you can pick a different department/doctor:`,
          backendSteps: doneSteps,
          options: [
            ...expandedSlots.map((s) => ({
              id: `opt-exp-${s.id}`,
              label: `Book ${s.dateTime} — ${s.provider} (${s.location})`,
              actionType: 'BOOK_ALT_SLOT',
              payload: {
                slotId: s.id,
                dateTime: s.dateTime,
                provider: s.provider,
                specialty: s.department,
                location: s.location
              },
              variant: 'primary' as const
            })),
            {
              id: 'opt-change-dept-doc',
              label: 'Choose a different department or doctor',
              actionType: 'CHANGE_DEPT_OR_DOCTOR',
              variant: 'secondary' as const
            }
          ]
        };

        return {
          ...prev,
          activeExecutionSteps: doneSteps,
          messages: [...prev.messages, aiMsg],
          apiLogs: appendApiLog(prev, altLog),
          workflows: upsertSarahWorkflow(prev, 'WF-SARAH-SCHED', 'Scheduling', 'Awaiting Patient Input', {
            autonomy: 'Needs approval',
            actionsAttempted: [
              `Expanded ${chosenDepartment} slot search to afternoon, Week 2 & colleague specialists`,
              `Presented ${expandedSlots.length} alternative options + department/doctor switch`
            ],
            ehrResponses: [`Expanded Slot Search 200 OK (${expandedSlots.length} alternatives)`],
            unresolvedIssue: 'Awaiting patient selection from alternative slots.',
            recommendedNextAction: 'Execute booking with idempotency key upon patient selection.'
          })
        };
      });
    }, 500);
  };

  const sendPatientFreeText = (rawText: string) => {
    const text = rawText.trim();
    if (!text) return;

    // Support native SMS numbered replies ("1", "2", "3", "4") against the latest AI prompt options
    if (/^[1-9]$/.test(text)) {
      const idx = parseInt(text, 10) - 1;
      const latestWithOptions = [...state.messages]
        .reverse()
        .find((m) => m.sender === 'ai' && m.options && m.options.length > 0);
      if (latestWithOptions?.options?.[idx]) {
        const chosen = latestWithOptions.options[idx];
        triggerPatientOption(chosen.actionType, `${text} — ${chosen.label}`, chosen.payload);
        return;
      }
    }

    const lower = text.toLowerCase();

    if (lower.includes('chest pain') || lower.includes('breathing') || lower.includes('emergency')) {
      triggerEdgeScenario('URGENT_SYMPTOMS');
      return;
    }
    if (lower.includes('stop taking') || lower.includes('dosage') || lower.includes('medication before')) {
      triggerEdgeScenario('CLINICAL_QUESTION');
      return;
    }
    if (lower.includes('callback') || lower.includes('call back') || lower.includes('call me back')) {
      requestCallback(text);
      return;
    }
    if (
      ((lower.includes('connect') || lower.includes('talk') || lower.includes('speak') || lower.includes('transfer')) &&
        lower.includes('specialist')) ||
      (state.activeChannel === 'Voice' &&
        (lower.includes('specialist') || lower.includes('person') || lower.includes('human') || lower.includes('agent') || lower.includes('connect')))
    ) {
      connectVoiceSpecialist(text);
      return;
    }
    if (lower.includes('person') || lower.includes('human') || lower.includes('agent') || lower.includes('representative')) {
      handleRequestHuman(text);
      return;
    }
    if (lower.includes('lipid') || lower.includes('step into a meeting') || lower.includes('outside lab')) {
      triggerAsyncCallbackReceipt();
      return;
    }
    if (lower.includes('refill') || lower.includes('prescription') || lower.includes('atorvastatin') || lower.includes('pharmacy')) {
      handlePharmacyCheck(text);
      return;
    }
    if (lower.includes('dispute') || lower.includes('wrong charge') || lower.includes('refund')) {
      handleBillingInquiry(text, true);
      return;
    }
    if (lower.includes('120') || lower.includes('bill') || lower.includes('charge') || lower.includes('statement')) {
      handleBillingInquiry(text, false);
      return;
    }
    if (
      lower.includes('upload') ||
      lower.includes('document') ||
      lower.includes('insurance card') ||
      lower.includes('consent form') ||
      lower.includes('medical report')
    ) {
      requestVerifiedPatientDocuments(
        lower.includes('consent')
          ? 'Consent Form'
          : lower.includes('referral')
          ? 'Referral Coordination'
          : lower.includes('prescription')
          ? 'Prescription Upload'
          : 'Prior Authorization'
      );
      return;
    }
    if (lower.includes('insurance') || lower.includes('active') || lower.includes('approved') || lower.includes('authorization')) {
      handleEligibilityAndAuth(text);
      return;
    }
    if (lower.includes('referral') || lower.includes('specialist received')) {
      handleReferralCheck(text);
      return;
    }
    if (
      lower.includes('never mind') ||
      lower.includes('cancel this booking') ||
      lower.includes('cancel booking') ||
      lower.includes('stop booking')
    ) {
      triggerPatientOption('CANCEL_BOOKING_DRAFT', text);
      return;
    }
    if (lower.includes('cancel')) {
      triggerPatientOption('CANCEL_EXISTING_APPT', text);
      return;
    }
    const extracted = extractDepartmentAndDoctor(text);
    const reversedAiMsgs = [...state.messages].reverse().filter((m) => m.sender === 'ai');
    const latestBookingPrompt = reversedAiMsgs.find((m) =>
      m.options?.some((o) => o.actionType === 'SELECT_BOOKING_PREF')
    );
    const latestClarifyWithDate = reversedAiMsgs.find((m) =>
      m.options?.some((o) => o.payload?.requestedDateIso)
    );
    const latestSlotSearchMsg = reversedAiMsgs.find((m) =>
      m.options?.some((o) => o.actionType === 'BOOK_ALT_SLOT' || o.actionType === 'SHOW_MORE_ALTERNATIVE_SLOTS')
    );
    const latestChosenPayload =
      latestBookingPrompt?.options?.[0]?.payload ?? latestSlotSearchMsg?.options?.[0]?.payload;
    const inheritedDept =
      extracted.department ??
      latestChosenPayload?.specialty ??
      latestChosenPayload?.department ??
      (!state.scenarioFlags.newPatientMode ? state.patient.specialty : undefined);
    const inheritedDoctor =
      extracted.doctor ??
      latestChosenPayload?.provider ??
      latestChosenPayload?.doctor ??
      (!state.scenarioFlags.newPatientMode && state.patient.existingProvider !== 'Unassigned'
        ? state.patient.existingProvider
        : undefined);
    const inheritedDate =
      extracted.requestedDate ??
      (state.workflows.find((w) => w.id === 'WF-SARAH-SCHED')?.state === 'Awaiting Patient Input'
        ? requestedDateFromPayload(latestClarifyWithDate?.options?.[0]?.payload)
        : undefined);

    const pendingPrefPayload = latestBookingPrompt?.options?.[0]?.payload;
    const schedulingInProgress =
      state.workflows.find((w) => w.id === 'WF-SARAH-SCHED')?.state === 'Awaiting Patient Input' &&
      (Boolean(extracted.department) || Boolean(extracted.doctor) || Boolean(extracted.timePreference) || Boolean(extracted.requestedDate));

    if (pendingPrefPayload && extracted.timePreference && !extracted.department && !extracted.doctor) {
      handleScheduleOptionsSearch(text, {
        department: pendingPrefPayload.department ?? 'Cardiology',
        doctor: pendingPrefPayload.doctor ?? 'Dr. Emily Carter',
        preference: extracted.timePreference,
        requestedDate: inheritedDate
      });
      return;
    }

    if (
      lower.includes('alternative') ||
      lower.includes('none of these') ||
      lower.includes('different time') ||
      lower.includes('other slot') ||
      lower.includes('later date') ||
      lower.includes('different doctor')
    ) {
      handleAlternativeSlotsSearch(text, inheritedDept ?? 'Cardiology', inheritedDoctor ?? 'Dr. Emily Carter');
      return;
    }
    const hasSchedulingSignal =
      schedulingInProgress ||
      lower.includes('schedule') ||
      lower.includes('book') ||
      lower.includes('reschedule') ||
      lower.includes('appointment') ||
      lower.includes('slot') ||
      lower.includes('available') ||
      lower.includes('availability') ||
      lower.includes('opening') ||
      Boolean(extracted.requestedDate) ||
      Boolean(extracted.timePreference) ||
      Boolean(extracted.doctor);

    if (hasSchedulingSignal) {
      const hasContextConstraint = Boolean(extracted.requestedDate) || Boolean(extracted.timePreference);
      const finalDept = hasContextConstraint ? inheritedDept : extracted.department;
      const finalDoc = hasContextConstraint ? inheritedDoctor : extracted.doctor;

      const hasPref =
        Boolean(extracted.timePreference) ||
        Boolean(inheritedDate) ||
        (!state.scenarioFlags.newPatientMode && state.patient.preferredTiming !== 'Not set yet');

      if (finalDept && finalDoc && hasPref) {
        handleScheduleOptionsSearch(text, {
          department: finalDept,
          doctor: finalDoc,
          preference: extracted.timePreference ?? (inheritedDate ? 'Any time' : state.patient.preferredTiming),
          requestedDate: inheritedDate
        });
      } else {
        promptForSchedulingClarification(text, finalDept, finalDoc, extracted.timePreference, inheritedDate);
      }
      return;
    }

    // Policy-engine low-confidence clarification
    setState((prev) => {
      const ts = nowTime();
      return {
        ...prev,
        messages: [
          ...prev.messages,
          { id: makeId('MSG'), sender: 'patient', senderName: prev.patient.name, channel: prev.activeChannel, timestamp: ts, text },
          {
            id: makeId('MSG'),
            sender: 'ai',
            senderName: 'CareBridge Access AI',
            channel: prev.activeChannel,
            timestamp: ts,
            autonomy: 'Needs approval',
            text: 'Could you clarify which area you need help with today—appointments, prescription refills, billing, insurance/prior authorization, or referrals? Or I can connect you directly with a Patient Access specialist.',
            options: [{ id: 'opt-fb-human', label: 'Speak to a person', actionType: 'REQUEST_HUMAN', variant: 'primary' }]
          }
        ]
      };
    });
  };

  const cancelAppointment = (appointmentId: string, userText?: string) => {
    const ts = nowTime();
    const idemCancel = makeId('idem-cancel');

    setState((prev) => {
      const targetAppt = prev.appointments.find((a) => a.id === appointmentId);
      const patientMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'patient',
        senderName: prev.patient.name,
        channel: prev.activeChannel,
        timestamp: ts,
        text: userText ?? `Cancel appointment ${appointmentId}`
      };

      const pendingSteps: BackendStep[] = [
        {
          id: 'c-step-1',
          label: 'Appointment record retrieved',
          status: 'completed',
          timestamp: ts,
          detail: `${appointmentId} (${targetAppt?.dateTime ?? 'Scheduled slot'})`,
          autonomy: 'Auto'
        },
        {
          id: 'c-step-2',
          label: 'Cancellation policy validated',
          status: 'completed',
          timestamp: ts,
          detail: 'Within penalty-free cancellation window',
          autonomy: 'Auto'
        },
        {
          id: 'c-step-3',
          label: 'Cancellation API executed',
          status: 'running',
          detail: `POST /api/v1/scheduling/appointments/${appointmentId}/cancel (${idemCancel})`,
          autonomy: 'Auto'
        },
        {
          id: 'c-step-4',
          label: 'Appointment record retrieved',
          status: 'pending',
          detail: 'Independent GET verification pending',
          autonomy: 'Auto'
        },
        {
          id: 'c-step-5',
          label: 'Verification successful',
          status: 'pending',
          detail: 'Required before confirming cancellation',
          autonomy: 'Auto'
        }
      ];

      return {
        ...prev,
        appointments: prev.appointments.map((a) =>
          a.id === appointmentId
            ? { ...a, status: 'Pending', verificationSource: 'Pending Cancellation Verification' }
            : a
        ),
        activeExecutionSteps: pendingSteps,
        messages: [...prev.messages, patientMsg],
        workflows: upsertSarahWorkflow(prev, 'WF-SARAH-CANCEL', 'Scheduling', 'Pending Verification', {
          autonomy: 'Auto',
          actionsAttempted: [
            `Validated cancellation policy for ${appointmentId}`,
            `Executed idempotent cancel API (${idemCancel})`
          ],
          unresolvedIssue: 'Waiting for independent GET verification of cancelled status.'
        }),
        queue: syncSarahQueue(
          prev,
          'Scheduling',
          'Pending Verification',
          'Normal',
          'Auto',
          `Executing cancellation for ${appointmentId}; awaiting independent EHR verification.`,
          'WF-SARAH-CANCEL',
          {
            actor: 'Scheduling Agent',
            action: 'Cancellation Initiated',
            detail: `Idempotent cancellation started for ${appointmentId}.`
          }
        )
      };
    });

    setTimeout(() => {
      setState((prev) => {
        const t2 = nowTime();
        const verifiedCancelSteps: BackendStep[] = [
          {
            id: 'c-step-1',
            label: 'Appointment record retrieved',
            status: 'completed',
            timestamp: ts,
            detail: `Located ${appointmentId} in EHR-A`,
            autonomy: 'Auto'
          },
          {
            id: 'c-step-2',
            label: 'Cancellation policy validated',
            status: 'completed',
            timestamp: ts,
            detail: 'No late-cancellation penalty applies',
            autonomy: 'Auto'
          },
          {
            id: 'c-step-3',
            label: 'Cancellation API executed',
            status: 'completed',
            timestamp: t2,
            detail: `POST 200 OK (${idemCancel})`,
            autonomy: 'Auto'
          },
          {
            id: 'c-step-4',
            label: 'Appointment record retrieved',
            status: 'completed',
            timestamp: t2,
            detail: `GET /patients/PT10245/appointments confirmed status=Cancelled`,
            autonomy: 'Auto'
          },
          {
            id: 'c-step-5',
            label: 'Verification successful',
            status: 'completed',
            timestamp: t2,
            detail: 'Slot released & cancellation verified in EHR-A',
            autonomy: 'Auto'
          }
        ];

        const cancelApiLog: ApiLogEntry = {
          id: makeId('API'),
          timestamp: t2,
          method: 'POST',
          endpoint: '/api/v1/scheduling/appointments',
          adapter: 'EHR-A (Epic Downtown) Scheduling Adapter (Simulated)',
          correlationId: makeId('corr'),
          idempotencyKey: idemCancel,
          executionStatus: '200 OK',
          verificationResult: 'Pending',
          durationMs: 92,
          requestPayload: {
            action: 'CANCEL',
            appointmentId,
            patientId: prev.patient.patientId
          },
          responsePayload: {
            appointmentId,
            status: 'Pending Verification'
          }
        };

        const verifyCancelLog: ApiLogEntry = {
          id: makeId('API'),
          timestamp: t2,
          method: 'GET',
          endpoint: '/api/v1/patients/PT10245/appointments',
          adapter: 'Verification Engine (Simulated)',
          correlationId: cancelApiLog.correlationId,
          idempotencyKey: `idem-verify-cancel-${appointmentId.toLowerCase()}`,
          executionStatus: '200 OK',
          verificationResult: 'Verified',
          durationMs: 61,
          requestPayload: {
            patientId: prev.patient.patientId,
            expectedAppointmentId: appointmentId,
            expectedStatus: 'Cancelled'
          },
          responsePayload: {
            verified: true,
            appointmentId,
            ehrStatus: 'Cancelled'
          }
        };

        return {
          ...prev,
          appointments: prev.appointments.map((a) =>
            a.id === appointmentId
              ? {
                  ...a,
                  status: 'Cancelled',
                  verificationSource: 'Independently Verified Cancelled via GET /appointments'
                }
              : a
          ),
          resolutionLedger: appendLedger(
            prev,
            'Appointment Cancellation',
            `Cancelled ${appointmentId} with Dr. Emily Carter`,
            'EHR-A Scheduling Readback',
            'Auto'
          ),
          activeExecutionSteps: verifiedCancelSteps,
          apiLogs: [verifyCancelLog, cancelApiLog, ...prev.apiLogs].slice(0, 30),
          messages: [
            ...prev.messages,
            {
              id: makeId('MSG'),
              sender: 'ai',
              senderName: 'CareBridge Access AI',
              channel: prev.activeChannel,
              timestamp: t2,
              autonomy: 'Auto',
              text: `Your appointment (${appointmentId}) has been cancelled and independently verified in EHR-A. Would you like to view available morning slots to rebook?`,
              appointmentCardId: appointmentId,
              backendSteps: verifiedCancelSteps,
              options: [
                {
                  id: 'opt-rebook-after-cancel',
                  label: 'Show available slots to rebook',
                  actionType: 'SHOW_OTHER_SLOTS',
                  variant: 'primary'
                }
              ]
            }
          ],
          workflows: upsertSarahWorkflow(prev, 'WF-SARAH-CANCEL', 'Scheduling', 'Cancelled', {
            autonomy: 'Auto',
            verifiedResolution: true,
            resolutionSeconds: 36,
            actionsAttempted: [
              `Retrieved ${appointmentId}`,
              'Validated cancellation policy',
              `Executed idempotent cancel API (${idemCancel})`,
              'Independently verified Cancelled status via GET /appointments'
            ],
            ehrResponses: [`GET /patients/PT10245/appointments -> Cancelled (${appointmentId})`],
            unresolvedIssue: undefined,
            recommendedNextAction: 'Cancellation verified; patient offered rebooking options.'
          }),
          queue: syncSarahQueue(
            prev,
            'Scheduling',
            'Cancelled',
            'Normal',
            'Auto',
            `Appointment ${appointmentId} cancelled and independently verified in EHR-A.`,
            'WF-SARAH-CANCEL',
            {
              actor: 'Verification Layer',
              action: 'Cancellation Verified',
              detail: `GET readback confirmed ${appointmentId} is Cancelled in EHR-A.`
            }
          )
        };
      });
    }, 750);
  };

  const selectStaffQueueItem = (queueId: string) => {
    setState((prev) => ({ ...prev, selectedStaffQueueId: queueId }));
  };

  const staffTakeOwnership = (queueId: string, staffName?: string) => {
    setState((prev) => {
      const ts = nowTime();
      const target = prev.queue.find((q) => q.id === queueId);
      const resolvedAgent = staffName ? formatUjjwalAgent(staffName) : formatUjjwalAgent(target?.requestCategory);
      const isSarah = target?.patientId === prev.patient.patientId;
      const sysNote: ChatMessage | null = isSarah
        ? {
            id: makeId('MSG'),
            sender: 'system',
            senderName: 'Staff Operations',
            channel: prev.activeChannel,
            timestamp: ts,
            autonomy: 'Human only',
            text: `${resolvedAgent} took ownership of your request with full conversation & EHR context.`
          }
        : null;

      return {
        ...prev,
        messages: sysNote ? [...prev.messages, sysNote] : prev.messages,
        queue: prev.queue.map((q) =>
          q.id === queueId
            ? {
                ...q,
                assignedAgent: resolvedAgent,
                auditTrail: [
                  ...q.auditTrail,
                  { timestamp: ts, actor: resolvedAgent, action: 'Took Ownership', detail: 'Reviewed AI summary & EHR responses.' }
                ]
              }
            : q
        ),
        workflows: prev.workflows.map((w) =>
          w.id === target?.workflowId ? { ...w, assignedAgent: resolvedAgent, updatedAt: ts } : w
        )
      };
    });
  };

  const staffSendResponse = (queueId: string, text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setState((prev) => {
      const ts = nowTime();
      const target = prev.queue.find((q) => q.id === queueId);
      const staffName = formatUjjwalAgent(target?.assignedAgent, target?.requestCategory);
      const isSarah = target?.patientId === prev.patient.patientId;
      const callerPhone = isSarah ? prev.patient.phone : target?.phone ?? '(555) 890-3321';
      const isVoiceOrSms = !target || target.channel === 'Voice' || target.channel === 'SMS';
      const deliveredChannel: Channel = isVoiceOrSms ? 'SMS' : target.channel;

      const patientThreadMsg: ChatMessage | null = isSarah
        ? {
            id: makeId('MSG'),
            sender: 'staff',
            senderName: isVoiceOrSms ? `${staffName} • SMS to ${callerPhone}` : `${staffName} • ${deliveredChannel}`,
            channel: deliveredChannel,
            timestamp: ts,
            autonomy: 'Human only',
            text: clean
          }
        : null;

      return {
        ...prev,
        messages: patientThreadMsg ? [...prev.messages, patientThreadMsg] : prev.messages,
        queue: prev.queue.map((q) =>
          q.id === queueId
            ? {
                ...q,
                assignedAgent: staffName,
                voiceWarmTransfer: q.voiceWarmTransfer
                  ? {
                      ...q.voiceWarmTransfer,
                      voiceTranscript: [
                        ...(q.voiceWarmTransfer.voiceTranscript ?? []),
                        {
                          sender: 'staff',
                          senderName: `${staffName} [SMS -> ${callerPhone}]`,
                          timestamp: ts,
                          text: clean
                        }
                      ]
                    }
                  : q.voiceWarmTransfer,
                staffMessages: [
                  ...(q.staffMessages ?? []),
                  {
                    id: makeId('SM'),
                    sender: 'staff',
                    senderName: isVoiceOrSms ? `${staffName} • SMS -> ${callerPhone}` : staffName,
                    timestamp: ts,
                    text: clean
                  }
                ],
                auditTrail: [
                  ...q.auditTrail,
                  {
                    timestamp: ts,
                    actor: staffName,
                    action: isVoiceOrSms ? `Sent SMS to Caller (${callerPhone})` : `Sent ${deliveredChannel} Reply`,
                    detail: clean
                  }
                ]
              }
            : q
        )
      };
    });
  };

  const staffAddTranscriptTurn: PlatformContextValue['staffAddTranscriptTurn'] = (
    queueId,
    speaker,
    text,
    mode
  ) => {
    const clean = text.trim();
    if (!clean) return;
    setState((prev) => {
      const ts = nowTime();
      const target = prev.queue.find((q) => q.id === queueId);
      const staffName = formatUjjwalAgent(target?.assignedAgent, target?.requestCategory);
      const isSarah = target?.patientId === prev.patient.patientId;
      const speakerLabel =
        speaker === 'agent'
          ? mode === 'voice'
            ? `${staffName} (Voice)`
            : `${staffName} (Chat)`
          : mode === 'voice'
          ? `${target?.patientName ?? 'Patient'} (Voice)`
          : `${target?.patientName ?? 'Patient'} (Chat)`;

      const chatMirrorMsg: ChatMessage | null =
        isSarah && mode === 'chat'
          ? {
              id: makeId('MSG'),
              sender: speaker === 'agent' ? 'staff' : 'patient',
              senderName: speaker === 'agent' ? staffName : prev.patient.name,
              channel: target?.channel === 'Patient Portal' ? 'Patient Portal' : 'Web Chat',
              timestamp: ts,
              autonomy: speaker === 'agent' ? 'Human only' : undefined,
              text: clean
            }
          : null;

      return {
        ...prev,
        messages: chatMirrorMsg ? [...prev.messages, chatMirrorMsg] : prev.messages,
        queue: prev.queue.map((q) => {
          if (q.id !== queueId) return q;
          const nextTranscript = [
            ...(q.voiceWarmTransfer?.voiceTranscript ?? []),
            {
              sender: speaker === 'agent' ? ('staff' as const) : ('patient' as const),
              senderName: speakerLabel,
              timestamp: ts,
              text: clean
            }
          ];
          return {
            ...q,
            assignedAgent: speaker === 'agent' ? staffName : q.assignedAgent,
            voiceWarmTransfer:
              mode === 'voice'
                ? q.voiceWarmTransfer
                  ? { ...q.voiceWarmTransfer, voiceTranscript: nextTranscript }
                  : {
                      ccaasId: 'CCaaS-VOICE-LIVE',
                      smsGapHours: 0,
                      matchedIntent: q.requestCategory,
                      routedDepartment: q.requestCategory,
                      voiceSummary: q.summary,
                      carriedContext: [q.clinicSite, q.ehrSource],
                      voiceTranscript: nextTranscript
                    }
                : q.voiceWarmTransfer,
            staffMessages: [
              ...(q.staffMessages ?? []),
              {
                id: makeId('SM'),
                sender: speaker === 'agent' ? 'staff' : 'patient',
                senderName: speakerLabel,
                timestamp: ts,
                text: clean
              }
            ],
            auditTrail: [
              ...q.auditTrail,
              {
                timestamp: ts,
                actor: speakerLabel,
                action: mode === 'voice' ? 'Live Voice Call Transcript Turn' : 'Live Web Chat Turn',
                detail: clean
              }
            ]
          };
        })
      };
    });
  };

  const staffAnswerInteraction: PlatformContextValue['staffAnswerInteraction'] = (queueId, mode) => {
    setState((prev) => {
      const ts = nowTime();
      const target = prev.queue.find((q) => q.id === queueId);
      if (!target) return prev;
      const staffName = formatUjjwalAgent(target?.assignedAgent, target?.requestCategory);
      const firstName = target.patientName.split(' ')[0];
      const isSarah = target.patientId === prev.patient.patientId;
      const teamLabel = staffName.replace(/\s*—\s*Ujjwal$/, '');
      const greetingText =
        mode === 'voice'
          ? `Hi ${firstName}, this is Ujjwal from ${teamLabel}. I have the full Voicebot transcript and your EHR chart right in front of me — you won't need to repeat anything. How would you like to proceed?`
          : `Hi ${firstName}, I'm Ujjwal from ${teamLabel}. I've joined this Web Chat with your full bot conversation and verified profile loaded — no need to repeat anything. Let me take care of this for you now.`;

      const hasAgentGreeting =
        (target.voiceWarmTransfer?.voiceTranscript ?? []).some((t) => t.sender === 'staff') ||
        (target.staffMessages ?? []).some((m) => m.sender === 'staff');
      const hasHandoffDivider =
        (target.voiceWarmTransfer?.voiceTranscript ?? []).some((t) => t.sender === 'system') ||
        (target.staffMessages ?? []).some((m) => m.sender === 'system');

      const handoffLine: EpisodeTranscriptLine = {
        sender: 'system',
        senderName: 'Escalation Handoff',
        timestamp: ts,
        text:
          mode === 'voice'
            ? `Escalated from Voicebot to Agent (${staffName}) — Full Voicebot context transferred.`
            : `Escalated from AI Assistant to Live Web Chat Agent (${staffName}) — Context transferred.`
      };
      const agentLine: EpisodeTranscriptLine = {
        sender: 'staff',
        senderName: staffName,
        timestamp: ts,
        text: greetingText
      };

      const appendedChatMsgs: ChatMessage[] = [];
      if (isSarah && mode === 'chat' && !hasHandoffDivider) {
        appendedChatMsgs.push({
          id: makeId('MSG'),
          sender: 'system',
          senderName: 'Escalation Handoff',
          channel: 'Web Chat',
          timestamp: ts,
          text: handoffLine.text
        });
      }
      if (isSarah && mode === 'chat' && !hasAgentGreeting) {
        appendedChatMsgs.push({
          id: makeId('MSG'),
          sender: 'staff',
          senderName: staffName,
          channel: 'Web Chat',
          timestamp: ts,
          autonomy: 'Human only',
          text: greetingText
        });
      }

      return {
        ...prev,
        messages: appendedChatMsgs.length > 0 ? [...prev.messages, ...appendedChatMsgs] : prev.messages,
        queue: prev.queue.map((q) => {
          if (q.id !== queueId) return q;
          const existingVoice = q.voiceWarmTransfer?.voiceTranscript ?? [];
          const nextVoice = [...existingVoice];
          if (mode === 'voice') {
            if (!existingVoice.some((t) => t.sender === 'system')) {
              nextVoice.push(handoffLine);
            }
            if (!existingVoice.some((t) => t.sender === 'staff')) {
              nextVoice.push(agentLine);
            }
          }
          const existingStaffMsgs = q.staffMessages ?? [];
          const nextStaffMsgs = [...existingStaffMsgs];
          if (!hasHandoffDivider && mode === 'chat') {
            nextStaffMsgs.push({
              id: makeId('SM'),
              sender: 'system',
              senderName: 'Escalation Handoff',
              timestamp: ts,
              text: handoffLine.text
            });
          }
          if (!hasAgentGreeting) {
            nextStaffMsgs.push({
              id: makeId('SM'),
              sender: 'staff',
              senderName: staffName,
              timestamp: ts,
              text: greetingText
            });
          }
          return {
            ...q,
            assignedAgent: staffName,
            voiceWarmTransfer:
              mode === 'voice'
                ? q.voiceWarmTransfer
                  ? { ...q.voiceWarmTransfer, voiceTranscript: nextVoice }
                  : {
                      ccaasId: 'CCaaS-VOICE-LIVE',
                      smsGapHours: 0,
                      matchedIntent: q.requestCategory,
                      routedDepartment: q.requestCategory,
                      voiceSummary: q.summary,
                      carriedContext: [q.clinicSite, q.ehrSource],
                      voiceTranscript: nextVoice
                    }
                : q.voiceWarmTransfer,
            staffMessages: nextStaffMsgs,
            auditTrail: [
              ...q.auditTrail,
              {
                timestamp: ts,
                actor: staffName,
                action: mode === 'voice' ? 'Answered Voice Call' : 'Accepted Web Chat',
                detail: 'Agent connected with full pre-escalation bot transcript & EHR context.'
              }
            ]
          };
        })
      };
    });
  };

  const simulateWebChatAgentExperience: PlatformContextValue['simulateWebChatAgentExperience'] = () => {
    setState((prev) => {
      const ts = nowTime();
      const botMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'ai',
        senderName: 'CareBridge Web Assistant',
        channel: 'Web Chat',
        timestamp: ts,
        autonomy: 'Auto',
        text: `Welcome back to Web Chat, ${prev.patient.name}. Your verified SMS session carried over automatically — I see your Atorvastatin refill is pending at Downtown Community Pharmacy and your Cardiac Imaging PA-44109 needs provider notes.`
      };
      const patMsg: ChatMessage = {
        id: makeId('MSG'),
        sender: 'patient',
        senderName: prev.patient.name,
        channel: 'Web Chat',
        timestamp: ts,
        text: 'Thanks! Can a live web chat agent confirm whether Dr. Carter’s office received the PA-44109 note and send me the upload link?'
      };
      const sysHandoff: ChatMessage = {
        id: makeId('MSG'),
        sender: 'system',
        senderName: 'Escalation Handoff',
        channel: 'Web Chat',
        timestamp: ts,
        text: 'Web Chat escalated from AI Bot to Prior Authorization Team — Ujjwal. Verified session & SMS/Voice history carried over.'
      };

      const nextWf = upsertSarahWorkflow(prev, 'WF-SARAH-WEBCHAT', 'Prior Authorization', 'Human Escalation', {
        priority: 'Normal',
        autonomy: 'Human only',
        assignedAgent: 'Prior Authorization Team — Ujjwal',
        actionsAttempted: [
          'Carried verified identity across SMS -> Web Chat (zero re-verify)',
          'Retrieved PA-44109 status in EHR-A',
          'Escalated live Web Chat transcript to Access Coordinator'
        ],
        ehrResponses: ['Prior Auth API 200 OK: PA-44109 Pending Documentation'],
        unresolvedIssue: 'Patient requested live Web Chat agent confirmation + secure upload link for PA-44109.',
        reasonForEscalation: 'Patient requested live Web Chat agent for PA documentation review.',
        recommendedNextAction: 'Accept Web Chat and reply directly or push Secure Document Upload link.',
        aiSummary: 'Sarah Mitchell escalated from AI Web Chat requesting PA-44109 confirmation & secure document link.'
      });

      return {
        ...prev,
        activeChannel: 'Web Chat',
        selectedStaffQueueId: 'Q-SARAH',
        messages: [...prev.messages, botMsg, patMsg, sysHandoff],
        workflows: nextWf.map((w) =>
          w.id === 'WF-SARAH-WEBCHAT' ? { ...w, channel: 'Web Chat' } : w
        ),
        queue: prev.queue.map((q) =>
          q.id === 'Q-SARAH'
            ? {
                ...q,
                channel: 'Web Chat',
                status: 'Human Escalation',
                requestCategory: 'Prior Authorization',
                autonomy: 'Human only',
                assignedAgent: 'Prior Authorization Team — Ujjwal',
                workflowId: 'WF-SARAH-WEBCHAT',
                summary: 'Live Web Chat escalation from Sarah Mitchell (PA-44109 confirmation & doc upload).',
                escalationContext: {
                  reason: 'Patient requested live Web Chat agent for PA-44109 confirmation & secure upload link.',
                  context: 'Verified session carried from SMS -> Web Chat; all prior actions preserved.',
                  recommendedNextAction: 'Accept Web Chat, reply as Agent, or push Secure Doc Upload link.',
                  sla: '10 min'
                },
                staffMessages: [
                  {
                    id: makeId('SM'),
                    sender: 'ai',
                    senderName: 'CareBridge Web Assistant',
                    timestamp: ts,
                    text: botMsg.text
                  },
                  {
                    id: makeId('SM'),
                    sender: 'patient',
                    senderName: prev.patient.name,
                    timestamp: ts,
                    text: patMsg.text
                  },
                  {
                    id: makeId('SM'),
                    sender: 'system',
                    senderName: 'Escalation Handoff',
                    timestamp: ts,
                    text: sysHandoff.text
                  }
                ],
                auditTrail: [
                  ...q.auditTrail,
                  {
                    timestamp: ts,
                    actor: 'Web Chat Router',
                    action: 'Escalated Web Chat to Agent',
                    detail: 'Transferred verified session & AI Bot transcript into live Staff Web Chat queue.'
                  }
                ]
              }
            : q
        )
      };
    });
  };

  const staffTriggerPatientAction: PlatformContextValue['staffTriggerPatientAction'] = (queueId, action) => {
    setState((prev) => {
      const ts = nowTime();
      const target = prev.queue.find((q) => q.id === queueId);
      const staffName = formatUjjwalAgent(target?.assignedAgent, target?.requestCategory);
      const isSarah = target?.patientId === prev.patient.patientId;
      const dispatchChannel = prev.activeChannel === 'Voice' ? 'SMS' : prev.activeChannel;

      let staffNoteText = '';
      let msgToPatient: ChatMessage | null = null;
      let extraLog: ApiLogEntry | null = null;

      if (action === 'BOOK_APPOINTMENT') {
        staffNoteText = `${staffName} triggered appointment booking options on behalf of ${target?.patientName ?? 'patient'}.`;
        msgToPatient = isSarah
          ? {
              id: makeId('MSG'),
              sender: 'staff',
              senderName: `${staffName} • Scheduling Assist`,
              channel: dispatchChannel,
              timestamp: ts,
              autonomy: 'Human only',
              text: `Hi ${prev.patient.name}, I’ve opened appointment booking choices on your behalf. Please select the department and doctor you’d like to schedule with:`,
              options: [
                {
                  id: 'opt-staff-card',
                  label: 'Cardiology — Dr. Emily Carter',
                  actionType: 'SELECT_DEPT_AND_DOCTOR',
                  payload: { department: 'Cardiology', doctor: 'Dr. Emily Carter' },
                  variant: 'primary'
                },
                {
                  id: 'opt-staff-pcp',
                  label: 'Primary Care — Dr. Priya Patel',
                  actionType: 'SELECT_DEPT_AND_DOCTOR',
                  payload: { department: 'Primary Care', doctor: 'Dr. Priya Patel' },
                  variant: 'secondary'
                },
                {
                  id: 'opt-staff-derm',
                  label: 'Dermatology — Dr. Marcus Chen',
                  actionType: 'SELECT_DEPT_AND_DOCTOR',
                  payload: { department: 'Dermatology', doctor: 'Dr. Marcus Chen' },
                  variant: 'secondary'
                }
              ]
            }
          : null;
      } else if (action === 'SHARE_DOC_LINK') {
        const docToken = makeId('SEC-STF');
        const docLink: SecureDocLinkRequest = {
          tokenId: docToken,
          url: `https://secure.carebridge.example/upload/${docToken}`,
          mode: 'verified_patient',
          workflowTitle: 'Staff-Issued Secure Document Upload',
          requiredDocTypes: ['Medical Report', 'Insurance Card', 'Referral Letter', 'Consent Form'],
          allowedFormats: 'PDF, JPG, or PNG (max 10 MB)',
          mandatoryFieldLabel: 'Document / Member Reference',
          instructions:
            'Your verified identity is reused automatically. Upload your requested document securely here instead of sending sensitive images over standard SMS.',
          reusedIdentity: prev.authSession.authenticated,
          completed: false
        };
        staffNoteText = `${staffName} issued encrypted Secure Document Upload link (${docToken}) on patient's behalf.`;
        extraLog = {
          id: makeId('API'),
          timestamp: ts,
          method: 'POST',
          endpoint: '/api/v1/documents/secure-link',
          adapter: 'Secure Document Gateway (Staff-Triggered)',
          correlationId: makeId('corr'),
          idempotencyKey: docToken,
          executionStatus: '201 Created',
          verificationResult: 'Pending',
          durationMs: 58,
          requestPayload: {
            issuedBy: staffName,
            patientId: target?.patientId ?? prev.patient.patientId,
            reusedIdentity: prev.authSession.authenticated
          },
          responsePayload: { tokenId: docToken, secureUrl: docLink.url }
        };
        msgToPatient = isSarah
          ? {
              id: makeId('MSG'),
              sender: 'staff',
              senderName: `${staffName} • Document Link`,
              channel: dispatchChannel,
              timestamp: ts,
              autonomy: 'Human only',
              text: `Hi ${prev.patient.name}, I’ve sent you an encrypted secure upload link so you can submit your insurance card, referral, or medical report without re-verifying your identity:`,
              secureDocLink: docLink,
              options: [
                {
                  id: 'opt-staff-open-doc',
                  label: 'Open Secure Upload Link',
                  actionType: 'OPEN_SECURE_DOC_MODAL',
                  payload: { tokenId: docToken },
                  variant: 'primary'
                }
              ]
            }
          : null;
      } else {
        staffNoteText = `${staffName} sent multi-workflow assistance packet (Rx RX-55921, Statement INV-2026-1212, PA-44109).`;
        msgToPatient = isSarah
          ? {
              id: makeId('MSG'),
              sender: 'staff',
              senderName: `${staffName} • Access Assistance`,
              channel: dispatchChannel,
              timestamp: ts,
              autonomy: 'Human only',
              text: `Hi ${prev.patient.name}, I’ve queued direct assistance for your other open items (${prev.refill.medication} refill at ${prev.refill.pharmacy}, ${prev.priorAuth.procedure} PA-44109, and $${prev.billing.patientResponsibility} statement). Choose any item below to take action right away:`,
              options: [
                { id: 'opt-assist-rx', label: 'Check Rx refill', actionType: 'PHARMACY_CONTACT', variant: 'primary' },
                {
                  id: 'opt-assist-pa',
                  label: 'Upload PA document (Secure Link)',
                  actionType: 'REQUEST_VERIFIED_DOC_LINK',
                  payload: { topic: 'Prior Authorization' },
                  variant: 'secondary'
                },
                { id: 'opt-assist-bill', label: 'View $120 statement', actionType: 'BILLING_VIEW_STATEMENT', variant: 'secondary' }
              ]
            }
          : null;
      }

      return {
        ...prev,
        activeChannel: isSarah && prev.activeChannel === 'Voice' ? 'SMS' : prev.activeChannel,
        scenarioFlags:
          isSarah && prev.activeChannel === 'Voice'
            ? { ...prev.scenarioFlags, activeCallConnected: false }
            : prev.scenarioFlags,
        apiLogs: extraLog ? appendApiLog(prev, extraLog) : prev.apiLogs,
        messages: msgToPatient ? [...prev.messages, msgToPatient] : prev.messages,
        queue: prev.queue.map((q) =>
          q.id === queueId
            ? {
                ...q,
                assignedAgent: staffName,
                staffMessages: [
                  ...(q.staffMessages ?? []),
                  { id: makeId('SM'), sender: 'system', senderName: staffName, timestamp: ts, text: staffNoteText }
                ],
                auditTrail: [
                  ...q.auditTrail,
                  { timestamp: ts, actor: staffName, action: `Triggered ${action}`, detail: staffNoteText }
                ]
              }
            : q
        )
      };
    });
  };

  const staffUpdateVerificationAndCase: PlatformContextValue['staffUpdateVerificationAndCase'] = (
    queueId,
    updates
  ) => {
    setState((prev) => {
      const ts = nowTime();
      const target = prev.queue.find((q) => q.id === queueId);
      const staffName = formatUjjwalAgent(target?.assignedAgent, target?.requestCategory);
      const isSarah = target?.patientId === prev.patient.patientId;

      const verifyLog: ApiLogEntry = {
        id: makeId('API'),
        timestamp: ts,
        method: 'POST',
        endpoint: '/api/v1/identity/verify',
        adapter: 'Agent Call Verification & Case Service (Simulated)',
        correlationId: makeId('corr'),
        idempotencyKey: makeId('idem-staff-upd'),
        executionStatus: '200 OK',
        verificationResult: updates.markVerified === false ? 'Pending' : 'Verified',
        durationMs: 62,
        requestPayload: {
          updatedBy: staffName,
          patientId: target?.patientId ?? prev.patient.patientId,
          verificationMethod: updates.verificationMethod ?? prev.authSession.verificationMethod,
          dob: updates.dob ?? prev.patient.dob,
          phone: updates.phone ?? prev.patient.phone,
          caseCategory: updates.category ?? target?.requestCategory,
          priority: updates.priority ?? target?.priority
        },
        responsePayload: {
          identityVerified: updates.markVerified ?? true,
          caseUpdated: true,
          syncedToEhr: 'EHR-A (Epic Downtown)'
        }
      };

      const nextDob = updates.dob?.trim() || prev.patient.dob;
      const nextPhone = updates.phone?.trim() || prev.patient.phone;
      const nextLoc = updates.preferredLocation?.trim() || prev.patient.preferredLocation;

      return {
        ...prev,
        patient: isSarah
          ? {
              ...prev.patient,
              dob: nextDob,
              phone: nextPhone,
              preferredLocation: nextLoc,
              identityVerified: updates.markVerified ?? true,
              identityConflict: false
            }
          : prev.patient,
        authSession: isSarah
          ? {
              ...prev.authSession,
              authenticated: updates.markVerified ?? true,
              verifiedOnceInSession: updates.markVerified ?? true,
              stepUpRequired: updates.markVerified === false,
              verificationMethod: updates.verificationMethod || prev.authSession.verificationMethod,
              verifiedAt: ts
            }
          : prev.authSession,
        scenarioFlags: isSarah
          ? { ...prev.scenarioFlags, aniUnverified: updates.markVerified === false }
          : prev.scenarioFlags,
        apiLogs: appendApiLog(prev, verifyLog),
        workflows: prev.workflows.map((w) =>
          w.id === target?.workflowId
            ? {
                ...w,
                category: updates.category ?? w.category,
                priority: updates.priority ?? w.priority,
                reasonForEscalation: updates.reason ?? w.reasonForEscalation,
                recommendedNextAction: updates.recommendedNextAction ?? w.recommendedNextAction,
                updatedAt: ts
              }
            : w
        ),
        queue: prev.queue.map((q) =>
          q.id === queueId
            ? {
                ...q,
                assignedAgent: staffName,
                requestCategory: updates.category ?? q.requestCategory,
                priority: updates.priority ?? q.priority,
                escalationContext: q.escalationContext
                  ? {
                      ...q.escalationContext,
                      reason: updates.reason ?? q.escalationContext.reason,
                      recommendedNextAction: updates.recommendedNextAction ?? q.escalationContext.recommendedNextAction
                    }
                  : updates.reason || updates.recommendedNextAction
                  ? {
                      reason: updates.reason ?? 'Agent updated case context during live call.',
                      context: `Live agent call update (${ts})`,
                      recommendedNextAction: updates.recommendedNextAction ?? 'Continue call resolution.',
                      sla: '15 min'
                    }
                  : undefined,
                auditTrail: [
                  ...q.auditTrail,
                  {
                    timestamp: ts,
                    actor: staffName,
                    action: 'Updated Verification & Case Details',
                    detail: `Verify=${updates.verificationMethod || 'Verified'} • Category=${
                      updates.category ?? q.requestCategory
                    } • Priority=${updates.priority ?? q.priority}`
                  }
                ]
              }
            : q
        )
      };
    });
  };

  const staffRunAgentApiCall: PlatformContextValue['staffRunAgentApiCall'] = (
    queueId,
    endpointKey,
    department = 'Cardiology'
  ) => {
    setState((prev) => {
      const ts = nowTime();
      const target = prev.queue.find((q) => q.id === queueId);
      const staffName = formatUjjwalAgent(target?.assignedAgent, target?.requestCategory);
      const pid = target?.patientId ?? prev.patient.patientId;

      const apiTemplates: Record<
        'CHART' | 'PHARMACY' | 'BILLING' | 'ELIGIBILITY_PA' | 'SLOTS',
        Omit<ApiLogEntry, 'id' | 'timestamp' | 'correlationId' | 'idempotencyKey'>
      > = {
        CHART: {
          method: 'GET',
          endpoint: `/api/v1/patients/${pid}/chart`,
          adapter: 'EHR-A Clinical Chart Adapter (Simulated)',
          executionStatus: '200 OK',
          verificationResult: 'Verified',
          durationMs: 74,
          requestPayload: { patientId: pid, requestedBy: staffName, scope: 'allergies,conditions,meds,labs' },
          responsePayload: {
            patientId: pid,
            allergies: ['Penicillin (Mild rash)'],
            activeConditions: ['Essential Hypertension (I10)', 'Hyperlipidemia (E78.5)', 'Palpitations (R00.2)'],
            recentLab: 'Lipid Panel (Dec 14, 2026) — Total Cholesterol 178 mg/dL, LDL 96 mg/dL',
            lastEncounter: 'Dec 12, 2026 • Cardiology Eval (Dr. Emily Carter)'
          }
        },
        PHARMACY: {
          method: 'GET',
          endpoint: `/api/v1/pharmacy/refills/${prev.refill.id}`,
          adapter: 'Pharmacy System Adapter (Simulated)',
          executionStatus: '200 OK',
          verificationResult: 'Verified',
          durationMs: 88,
          requestPayload: { patientId: pid, refillId: prev.refill.id, agent: staffName },
          responsePayload: {
            medication: prev.refill.medication,
            pharmacy: prev.refill.pharmacy,
            status: prev.refill.status,
            lastUpdated: prev.refill.lastUpdated
          }
        },
        BILLING: {
          method: 'GET',
          endpoint: `/api/v1/billing/statements/${prev.billing.id}`,
          adapter: 'Billing System Adapter (Simulated)',
          executionStatus: '200 OK',
          verificationResult: 'Verified',
          durationMs: 94,
          requestPayload: { patientId: pid, statementId: prev.billing.id, agent: staffName },
          responsePayload: {
            visitDate: prev.billing.visitDate,
            totalCharge: prev.billing.totalCharge,
            insuranceAdjustment: prev.billing.insuranceAdjustment,
            patientResponsibility: prev.billing.patientResponsibility,
            status: prev.billing.status
          }
        },
        ELIGIBILITY_PA: {
          method: 'GET',
          endpoint: `/api/v1/authorizations/${prev.priorAuth.id}`,
          adapter: 'Payer Eligibility & PA Adapter (Simulated)',
          executionStatus: '200 OK',
          verificationResult: 'Verified',
          durationMs: 112,
          requestPayload: { patientId: pid, authorizationId: prev.priorAuth.id, payer: prev.eligibility.payer },
          responsePayload: {
            eligibilityStatus: prev.eligibility.status,
            memberId: prev.eligibility.memberId,
            procedure: prev.priorAuth.procedure,
            authorizationStatus: prev.priorAuth.status,
            missingItem: prev.priorAuth.missingItem
          }
        },
        SLOTS: {
          method: 'POST',
          endpoint: '/api/v1/scheduling/slots/search',
          adapter: 'Multi-EHR Scheduling Adapter (Simulated)',
          executionStatus: '200 OK',
          verificationResult: 'Verified',
          durationMs: 81,
          requestPayload: { patientId: pid, department, initiatedByAgent: staffName },
          responsePayload: {
            department,
            providers: PROVIDER_DIRECTORY.filter((p) => p.department === department).map((p) => ({
              doctor: p.doctor,
              location: p.location,
              slots: p.slots
            }))
          }
        }
      };

      const tpl = apiTemplates[endpointKey];
      const entry: ApiLogEntry = {
        id: makeId('API'),
        timestamp: ts,
        correlationId: makeId('corr'),
        idempotencyKey: makeId(`idem-${endpointKey.toLowerCase()}`),
        ...tpl
      };

      return {
        ...prev,
        apiLogs: appendApiLog(prev, entry),
        queue: prev.queue.map((q) =>
          q.id === queueId
            ? {
                ...q,
                auditTrail: [
                  ...q.auditTrail,
                  { timestamp: ts, actor: staffName, action: `Called ${tpl.method} ${tpl.endpoint}`, detail: '200 OK • Live data retrieved during call' }
                ]
              }
            : q
        )
      };
    });
  };

  const staffBookAppointmentOnBehalf: PlatformContextValue['staffBookAppointmentOnBehalf'] = (
    queueId,
    slot
  ) => {
    const target = state.queue.find((q) => q.id === queueId);
    const staffName = formatUjjwalAgent(target?.assignedAgent, target?.requestCategory);

    setState((prev) => {
      const ts = nowTime();
      const note = `Booked ${slot.specialty} with ${slot.provider} on ${slot.dateTime} (${slot.location}) on patient's behalf.`;
      return {
        ...prev,
        queue: prev.queue.map((q) =>
          q.id === queueId
            ? {
                ...q,
                assignedAgent: staffName,
                staffMessages: [
                  ...(q.staffMessages ?? []),
                  { id: makeId('SM'), sender: 'staff', senderName: staffName, timestamp: ts, text: note }
                ],
                auditTrail: [
                  ...q.auditTrail,
                  {
                    timestamp: ts,
                    actor: staffName,
                    action: 'Booked Slot on Patient Behalf',
                    detail: `${slot.specialty} with ${slot.provider} on ${slot.dateTime} (${slot.location})`
                  }
                ]
              }
            : q
        )
      };
    });
    executeBookingSequence(
      slot.slotId,
      slot.dateTime,
      `Booked ${slot.specialty} with ${slot.provider} (${slot.dateTime})`,
      false,
      slot.provider,
      slot.specialty,
      slot.location,
      staffName
    );
  };

  const staffMarkResolved = (queueId: string) => {
    setState((prev) => {
      const ts = nowTime();
      const target = prev.queue.find((q) => q.id === queueId);
      const staffName = formatUjjwalAgent(target?.assignedAgent, target?.requestCategory);
      const isSarah = target?.patientId === prev.patient.patientId;

      const sysMsg: ChatMessage | null = isSarah
        ? {
            id: makeId('MSG'),
            sender: 'system',
            senderName: 'Task Completion Service',
            channel: prev.activeChannel,
            timestamp: ts,
            autonomy: 'Human only',
            text: `Workflow verified and marked resolved by ${staffName}.`
          }
        : null;

      return {
        ...prev,
        billing: isSarah && prev.billing.status === 'Under Review' ? { ...prev.billing, status: 'Outstanding' } : prev.billing,
        resolutionLedger: isSarah
          ? appendLedger(
              prev,
              target?.requestCategory ?? 'Staff Resolution',
              `Resolved & verified by ${staffName}`,
              'Human Conductor + Backend Check',
              'Human only'
            )
          : prev.resolutionLedger,
        messages: sysMsg ? [...prev.messages, sysMsg] : prev.messages,
        queue: prev.queue.map((q) =>
          q.id === queueId
            ? {
                ...q,
                status: 'Verified Resolved',
                waitTime: '0 min',
                auditTrail: [
                  ...q.auditTrail,
                  {
                    timestamp: ts,
                    actor: staffName,
                    action: 'Marked Verified Resolved',
                    detail: 'Backend state reconciled and logged.'
                  }
                ]
              }
            : q
        ),
        workflows: prev.workflows.map((w) =>
          w.id === target?.workflowId
            ? {
                ...w,
                state: 'Verified Resolved',
                verifiedResolution: true,
                resolutionSeconds: w.resolutionSeconds ?? 240,
                unresolvedIssue: undefined,
                updatedAt: ts
              }
            : w
        )
      };
    });
  };

  const staffEscalateTeam = (queueId: string, teamName: string, reason: string) => {
    setState((prev) => {
      const ts = nowTime();
      const target = prev.queue.find((q) => q.id === queueId);
      const isSarah = target?.patientId === prev.patient.patientId;
      const nextAssignedAgent = formatUjjwalAgent(teamName);
      const handoffNote = `Escalated & transferred to ${nextAssignedAgent} — ${reason}`;

      const patientSysMsg: ChatMessage | null = isSarah
        ? {
            id: makeId('MSG'),
            sender: 'system',
            senderName: 'Department Escalation',
            channel: target?.channel ?? prev.activeChannel,
            timestamp: ts,
            autonomy: 'Human only',
            text: handoffNote
          }
        : null;

      return {
        ...prev,
        messages: patientSysMsg ? [...prev.messages, patientSysMsg] : prev.messages,
        queue: prev.queue.map((q) =>
          q.id === queueId
            ? {
                ...q,
                status: 'Human Escalation',
                priority: 'High',
                autonomy: 'Human only',
                assignedAgent: nextAssignedAgent,
                escalationContext: {
                  ...(q.escalationContext ?? {
                    reason,
                    context: q.summary,
                    recommendedNextAction: `Routed to ${nextAssignedAgent}`,
                    sla: '15 min'
                  }),
                  reason,
                  recommendedNextAction: `${nextAssignedAgent} to handle department request with full history.`
                },
                voiceWarmTransfer: q.voiceWarmTransfer
                  ? {
                      ...q.voiceWarmTransfer,
                      routedDepartment: teamName,
                      voiceTranscript: [
                        ...(q.voiceWarmTransfer.voiceTranscript ?? []),
                        {
                          sender: 'system',
                          senderName: 'Department Transfer',
                          timestamp: ts,
                          text: handoffNote
                        }
                      ]
                    }
                  : q.voiceWarmTransfer,
                staffMessages: [
                  ...(q.staffMessages ?? []),
                  {
                    id: makeId('SM'),
                    sender: 'system',
                    senderName: 'Department Escalation',
                    timestamp: ts,
                    text: handoffNote
                  }
                ],
                auditTrail: [
                  ...q.auditTrail,
                  { timestamp: ts, actor: nextAssignedAgent, action: `Escalated to ${teamName}`, detail: reason }
                ]
              }
            : q
        ),
        workflows: prev.workflows.map((w) =>
          w.id === target?.workflowId
            ? { ...w, state: 'Human Escalation', autonomy: 'Human only', assignedAgent: nextAssignedAgent, reasonForEscalation: reason, updatedAt: ts }
            : w
        )
      };
    });
  };

  const staffReturnToAi = (queueId: string) => {
    setState((prev) => {
      const ts = nowTime();
      const target = prev.queue.find((q) => q.id === queueId);
      const isSarah = target?.patientId === prev.patient.patientId;
      const aiMsg: ChatMessage | null = isSarah
        ? {
            id: makeId('MSG'),
            sender: 'ai',
            senderName: 'CareBridge Access AI',
            channel: prev.activeChannel,
            timestamp: ts,
            autonomy: 'Auto',
            text: "Our coordinator has updated your case and handed the thread back to me. I still have all of your context—let me know if there's anything else I can coordinate for you!"
          }
        : null;
      return {
        ...prev,
        messages: aiMsg ? [...prev.messages, aiMsg] : prev.messages,
        queue: prev.queue.map((q) =>
          q.id === queueId
            ? {
                ...q,
                status: 'Awaiting Patient Input',
                autonomy: 'Auto',
                assignedAgent: 'AI Orchestrator',
                auditTrail: [
                  ...q.auditTrail,
                  { timestamp: ts, actor: 'Staff Coordinator', action: 'Returned to AI', detail: 'Context preserved for autonomous follow-up.' }
                ]
              }
            : q
        ),
        workflows: prev.workflows.map((w) =>
          w.id === target?.workflowId ? { ...w, state: 'Awaiting Patient Input', autonomy: 'Auto', assignedAgent: 'AI Orchestrator', updatedAt: ts } : w
        )
      };
    });
  };

  const reviewSamplingAudit = (auditId: string, status: SamplingAuditItem['auditStatus']) => {
    setState((prev) => ({
      ...prev,
      samplingAudits: prev.samplingAudits.map((a) => (a.id === auditId ? { ...a, auditStatus: status } : a))
    }));
  };

  return (
    <PlatformContext.Provider
      value={{
        state,
        resetDemo,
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
        cancelAppointment,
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
        reviewSamplingAudit
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
};

export function usePlatform(): PlatformContextValue {
  const ctx = useContext(PlatformContext);
  if (!ctx) {
    throw new Error('usePlatform must be used within a PlatformProvider');
  }
  return ctx;
}
