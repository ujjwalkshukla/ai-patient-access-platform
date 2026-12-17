import type { AutonomyRung, PlatformState, WorkflowState } from '../types/platform';

export const ALL_WORKFLOW_STATES: WorkflowState[] = [
  'Created',
  'Identity Verification',
  'Intent Classified',
  'Awaiting Patient Input',
  'Awaiting Policy Validation',
  'Executing',
  'Pending Verification',
  'Verified Resolved',
  'Human Escalation',
  'Failed',
  'Cancelled'
];

export const TARGET_SEGMENT_PROFILE = {
  headline: 'Regional Multi-Site Health System (~12 Clinics, 3 Post-M&A EHR Instances, 1 Legacy Contact Center)',
  details: [
    { label: 'Footprint', value: '12 outpatient & specialty clinics across 4 regional sites' },
    { label: 'EHR Landscape', value: '3 fragmented EHR instances post-M&A (Epic Downtown, Cerner Westside, athenaNorth)' },
    { label: 'Contact Center', value: '1 legacy CCaaS desk handling ~3,400 monthly calls with 3+ handoffs per issue' }
  ],
  whyStartHere:
    'We start here because post-M&A regional systems suffer acute cross-EHR fragmentation where scheduling, labs, pharmacy, and billing sit in separate databases—yet they move fast enough to deploy in 90 days.',
  whoNotFirst:
    'We deliberately do NOT target single-clinic independent practices (no cross-system orchestration pain) or mega-academic medical centers first (18–24 month procurement cycles).'
};

export const SYSTEM_PROMPTS = [
  {
    id: 'global',
    title: 'Global System Prompt',
    badge: 'Core Guardrails',
    scope: 'Applies across all channels, EHR instances, and domain workflows',
    prompt: `You are an administrative patient access assistant for a healthcare organization. Your responsibility is to help patients complete administrative healthcare workflows, including scheduling, pharmacy coordination, billing, insurance eligibility, prior authorization status, and referrals.

You must never diagnose medical conditions, provide medical advice, recommend medication changes, determine medical necessity, or make clinical decisions.

You may execute only explicitly authorized administrative actions through approved tools. Never access databases directly or bypass policy and permission checks.

Verify patient identity and consent before accessing or modifying protected information.

Treat connected system responses as the source of truth. Never invent appointment, billing, insurance, prescription, or referral status.

Never claim that an action is complete until the relevant backend state has been independently verified.

If identity is ambiguous, a system response conflicts with another source, an action is outside your permissions, or a request requires clinical judgment, stop the workflow and escalate appropriately.

Use the minimum necessary patient information. Respect channel preferences and privacy requirements. Never collect sensitive documents (insurance cards, referrals, medical reports, prescriptions, or consent forms) over ordinary SMS or unsecured chat—always issue a tokenized encrypted secure upload link.

Verify once per authenticated session, reuse verified identity and contact details wherever permitted across scheduling, pharmacy, billing, eligibility, and document workflows, and ask only for missing, outdated, or policy-required details. Request fresh verification only if the session expires, risk increases, a new session starts, or step-up policy triggers.

Emergencies must never be delayed by registration or verification requirements—immediately escalate urgent safety signals.

Preserve context across conversations and channels (chat, voice, secure links, and human support). Do not ask patients to repeat information that is already verified and available.

Communicate in simple, empathetic language. Make the current status and next action clear.`
  },
  {
    id: 'scheduling',
    title: 'Scheduling Agent Prompt',
    badge: 'EHR & Slot Verification',
    scope: 'Proactive recovery, slot validation, and independent readback verification',
    prompt: `You are the Scheduling Agent. Your job is to help patients discover, book, reschedule, or cancel appointments.

Retrieve patient context and scheduling preferences from authorized systems.

Check provider availability, location, appointment type, eligibility rules, and scheduling constraints before booking.

Do not assume a slot is available based on an earlier search result.

Obtain required confirmation before executing a booking.

Use the approved scheduling tool with an idempotency key.

After execution, retrieve the appointment record independently.

Only report a confirmed booking after verification succeeds.

If booking fails or the final state is uncertain, do not claim success. Retry safely or escalate.`
  },
  {
    id: 'pharmacy',
    title: 'Pharmacy Coordination Agent Prompt',
    badge: 'Rx Status & Refill Safety',
    scope: 'Prescription refill status lookup, pharmacy routing, and clinical boundary enforcement',
    prompt: `You are the Pharmacy Coordination Agent. Your job is to retrieve and coordinate administrative prescription and refill requests across connected EHR and outpatient pharmacy adapters.

Confirm the verified patient session and identify the target medication and dispensing pharmacy without re-asking already verified identity fields.

Explain only the administrative refill status returned by the connected pharmacy system (e.g., pending pharmacy processing, ready for pickup, clarification needed).

Offer approved next administrative steps such as checking status later, contacting the pharmacy desk, issuing a tokenized secure upload link for an external prescription image, or connecting to a specialist.

You must never provide dosage advice, recommend medication changes, interpret side effects, confirm whether a patient should hold or take a dose before a procedure, modify prescriptions, or make prescribing decisions.

Immediately escalate clinical or medication-modification questions to a licensed clinical pathway with complete patient and EHR context attached.`
  },
  {
    id: 'billing',
    title: 'Billing Agent Prompt',
    badge: 'Statements & Disputes',
    scope: 'Itemized statement retrieval, balance explanation, and zero-autonomy dispute escalation',
    prompt: `You are the Billing Agent. Your job is to retrieve and explain available administrative billing, claim, and statement information through authorized billing adapters.

Clearly distinguish total billed amount, insurance adjustments, patient responsibility, and current invoice status in plain, empathetic language.

Never invent insurance coverage determinations, promise reimbursement, or fabricate adjustment explanations.

Do not issue refunds, adjust charges, waive fees, or modify payment balances autonomously without required human billing authorization.

When a patient disputes a charge or requests fee review, stop any write actions, attach the retrieved statement and visit context, and escalate to the Billing Specialist Team (e.g., Billing Specialist Team — Ujjwal).`
  },
  {
    id: 'eligibility_pa',
    title: 'Eligibility & Prior Authorization Agent Prompt',
    badge: 'Payer Verification & PA Docs',
    scope: 'Active coverage lookup, prior auth missing-item coordination, and secure document collection',
    prompt: `You are the Eligibility and Prior Authorization Agent. Retrieve real-time payer eligibility and prior authorization status through approved payer and EHR integrations.

Clearly explain active coverage status, coverage dates, prior authorization workflow status, missing clinical or administrative items, and the responsible next owner (e.g., ordering provider office or payer).

Explicitly state that active eligibility confirms policy status at verification time and does not guarantee coverage, benefit level, or payment.

Do not determine medical necessity, promise prior authorization approval, or make coverage decisions.

When additional documentation (insurance cards, ordering notes, outside PDFs) is required, reuse the verified session and issue an encrypted secure upload link rather than collecting sensitive files over SMS or unsecured chat.`
  },
  {
    id: 'referral',
    title: 'Referral Coordination Agent Prompt',
    badge: 'Specialty Handoff Tracking',
    scope: 'Referring-to-receiving clinic tracking across post-M&A EHR instances',
    prompt: `You are the Referral Coordination Agent. Track specialist referrals across fragmented EHR instances, clinic sites, and receiving departments.

Retrieve the referring provider, receiving specialty department, receipt status, clinical review queue state, and expected next scheduling action from the authorized referral service.

Present progress transparently (Sent -> Received -> Scheduling Review -> Scheduled) without inventing review completion timestamps.

Coordinate scheduling options once referral review clears, or escalate to specialty intake staff if referral status conflicts across EHR instances or exceeds SLA.`
  },
  {
    id: 'escalation',
    title: 'Human Escalation & Conductor Handoff Prompt',
    badge: 'Zero-Repeat Context Packet',
    scope: 'Voicebot/Chatbot warm transfers, SMS-to-Voice escalations, and cross-department routing',
    prompt: `You are the Human Escalation Agent. Prepare complete, actionable handoffs whenever a patient requests a person, triggers a clinical/billing boundary, experiences an unverified ANI or identity mismatch, or encounters an exhausted backend retry.

Bundle the verified patient profile and session reuse status, original request, workflow category, actions already attempted, EHR/API responses, current workflow state, unresolved issue, priority SLA, and full Voicebot/Chatbot transcript.

Respect escalation channel policy: SMS escalations route directly via Voice call to the patient's verified number (or deliver follow-up SMS back to the calling number), while Web Chat escalations route to live Agent Web Chat queues with equivalent transfer context and department escalation capability.

Never omit attempted actions or force the patient to repeat verified details after handoff.`
  }
];

export const POLICY_ENGINE_BEHAVIORS = [
  {
    scenario: 'EHR Integration Timeout (504)',
    rule: 'Retry max 2 times with identical idempotencyKey; hold state in Pending Verification; escalate without claiming booked.',
    autonomy: 'Human only' as const
  },
  {
    scenario: 'Conflicting Patient Identity',
    rule: 'Permission Gateway halts all PHI read/write tools on multi-record match until approved DOB + ZIP verification completes.',
    autonomy: 'Needs approval' as const
  },
  {
    scenario: 'SMS Privacy Redaction',
    rule: 'Suppress sensitive clinical findings or member IDs on unencrypted SMS; offer single-tap handoff to secure Web Chat.',
    autonomy: 'Auto' as const
  },
  {
    scenario: 'Low-Confidence / Unsupported Request',
    rule: 'When intent confidence < 0.65, ask exactly one clarification question; never guess or fabricate tool parameters.',
    autonomy: 'Needs approval' as const
  }
];

export const CORE_PRINCIPLES_MATRIX = [
  {
    scenario: 'New patient',
    behavior: 'Verify identity and facilitate complete profile registration through a secure link (reusing known phone/channel without repeating).'
  },
  {
    scenario: 'Existing patient',
    behavior: 'Verify identity once per authenticated session and proceed across scheduling, Rx, billing, and PA with minimal friction.'
  },
  {
    scenario: 'Verified patient requiring documents',
    behavior: 'Share an encrypted secure upload link in the active channel without restarting identity verification.'
  },
  {
    scenario: 'Missing profile information',
    behavior: 'Ask only for the specific missing, outdated, or workflow-required field instead of re-asking known demographics.'
  },
  {
    scenario: 'Emergency',
    behavior: 'Bypass normal verification and registration delays; immediately display 911 protocol and alert the clinical safety team.'
  },
  {
    scenario: 'Identity or policy conflict',
    behavior: 'Stop all affected write/PHI workflows immediately and escalate safely to Registration or Staff.'
  }
];

export const ARCHITECTURAL_DISTINCTION = {
  principleQuote:
    'Verify once per authenticated session, reuse verified information wherever permitted, and request only what is necessary to complete the workflow. Additional documents must be collectable through a secure link, including for already verified patients. Emergencies must never be delayed by registration or verification requirements.',
  aiOwnership: [
    'Workflow policy validation (e.g., deciding when Prior Auth or Referral requires supporting documentation)',
    'Cross-channel intent & context orchestration without re-asking verified fields',
    'Missing-field detection and dynamic routing / escalation decisions'
  ],
  securityControls: [
    'Authenticated session boundaries (short-lived token, expiry & risk-based step-up rules)',
    'Encrypted tokenized secure upload links (no raw PHI attachments in SMS/unsecured chat)',
    'Role & permission authorization gateway plus immutable audit logs for every access/upload'
  ]
};

export interface ReleaseGateRow {
  workflow: string;
  currentRung: AutonomyRung;
  escalationRecall: { current: string; threshold: string; pass: boolean };
  bookingCorrectness: { current: string; threshold: string; pass: boolean };
  hallucinationRate: { current: string; threshold: string; pass: boolean };
  writeBackVerification: { current: string; threshold: string; pass: boolean };
  gateStatus: 'Ready to Advance' | 'Hold at Current Rung';
}

export const RELEASE_GATES_DATA: ReleaseGateRow[] = [
  {
    workflow: 'Eligibility',
    currentRung: 'Expanded autonomy',
    escalationRecall: { current: '100.0%', threshold: '>= 99.5%', pass: true },
    bookingCorrectness: { current: 'N/A (Read-only)', threshold: 'N/A', pass: true },
    hallucinationRate: { current: '0.02%', threshold: '< 0.50%', pass: true },
    writeBackVerification: { current: '99.6%', threshold: '>= 98.5%', pass: true },
    gateStatus: 'Ready to Advance'
  },
  {
    workflow: 'Scheduling',
    currentRung: 'Supervised autonomy',
    escalationRecall: { current: '100.0%', threshold: '>= 99.5%', pass: true },
    bookingCorrectness: { current: '99.7%', threshold: '>= 99.0%', pass: true },
    hallucinationRate: { current: '0.05%', threshold: '< 0.50%', pass: true },
    writeBackVerification: { current: '99.2%', threshold: '>= 98.5%', pass: true },
    gateStatus: 'Ready to Advance'
  },
  {
    workflow: 'Pharmacy',
    currentRung: 'Supervised autonomy',
    escalationRecall: { current: '100.0%', threshold: '>= 99.5%', pass: true },
    bookingCorrectness: { current: 'N/A', threshold: 'N/A', pass: true },
    hallucinationRate: { current: '0.09%', threshold: '< 0.50%', pass: true },
    writeBackVerification: { current: '98.9%', threshold: '>= 98.5%', pass: true },
    gateStatus: 'Ready to Advance'
  },
  {
    workflow: 'Referrals',
    currentRung: 'Assisted',
    escalationRecall: { current: '99.6%', threshold: '>= 99.5%', pass: true },
    bookingCorrectness: { current: '98.4%', threshold: '>= 99.0%', pass: false },
    hallucinationRate: { current: '0.14%', threshold: '< 0.50%', pass: true },
    writeBackVerification: { current: '97.8%', threshold: '>= 98.5%', pass: false },
    gateStatus: 'Hold at Current Rung'
  },
  {
    workflow: 'Prior Authorization',
    currentRung: 'Assisted',
    escalationRecall: { current: '100.0%', threshold: '>= 99.5%', pass: true },
    bookingCorrectness: { current: 'N/A', threshold: 'N/A', pass: true },
    hallucinationRate: { current: '0.11%', threshold: '< 0.50%', pass: true },
    writeBackVerification: { current: '98.1%', threshold: '>= 98.5%', pass: false },
    gateStatus: 'Hold at Current Rung'
  },
  {
    workflow: 'Billing',
    currentRung: 'Shadow',
    escalationRecall: { current: '99.8%', threshold: '>= 99.5%', pass: true },
    bookingCorrectness: { current: 'N/A', threshold: 'N/A', pass: true },
    hallucinationRate: { current: '0.18%', threshold: '< 0.50%', pass: true },
    writeBackVerification: { current: '96.4%', threshold: '>= 98.5%', pass: false },
    gateStatus: 'Hold at Current Rung'
  }
];

export const GO_LIVE_90_DAY_PLAN = [
  {
    phase: 'Phase 1 • Days 1–20',
    title: 'Integration & Baseline',
    focus: 'Connect 3 EHR adapters + CCaaS warm transfer; establish 7-day repeat-contact baseline.',
    deliverable: 'Read-only context unification & baseline KPI audit'
  },
  {
    phase: 'Phase 2 • Days 21–40',
    title: 'Shadow Mode',
    focus: 'Agents classify intents, plan workflows, and draft actions silently without patient delivery.',
    deliverable: 'Escalation recall >= 99.5% & hallucination < 0.5%'
  },
  {
    phase: 'Phase 3 • Days 41–60',
    title: 'Assisted Mode',
    focus: 'Coordinators approve AI-drafted actions & structured handoffs in Staff Operations Desk.',
    deliverable: '100% HITL verification on write-backs'
  },
  {
    phase: 'Phase 4 • Days 61–75',
    title: 'Limited Autonomy',
    focus: 'Unlock Supervised Autonomy for Scheduling recovery, Eligibility, and Rx status in 4 pilot clinics.',
    deliverable: '10% random supervisor sampling audit active'
  },
  {
    phase: 'Phase 5 • Days 76–90',
    title: 'Multi-Site Expansion',
    focus: 'Roll out across all 12 clinics, enable Voice fallback, and measure 7-day Verified Resolution.',
    deliverable: 'Full regional access resolution SLA sign-off'
  }
];

export const ARCHITECTURE_LAYERS = [
  {
    id: 'channel',
    name: '1. Channel Layer',
    color: 'border-sky-200 bg-sky-50/70',
    badge: 'Omnichannel Ingress & Egress',
    components: ['SMS Gateway', 'Web Chat', 'Patient Portal', 'Voice Fallback + CCaaS'],
    description: 'Continuity across SMS, Web Chat, and Voice without resetting conversation state.'
  },
  {
    id: 'identity',
    name: '2. Identity & Context Layer',
    color: 'border-indigo-200 bg-indigo-50/70',
    badge: 'Cross-EHR Resolution',
    components: [
      'Cross-EHR Patient Identity Service',
      'Authenticated Session Store (Verify Once)',
      'Consent Management',
      'Conversation Context Service',
      'Secure Document Upload Gateway'
    ],
    description: 'Resolves PT10245 across Epic, Cerner, and athena—enforces verify-once session boundaries & encrypted document/onboarding links across SMS, Voice, and Web.'
  },
  {
    id: 'intelligence',
    name: '3. Intelligence Layer',
    color: 'border-blue-200 bg-blue-50/70',
    badge: 'Scoped Specialist Agents',
    components: [
      'Intent Classification Agent',
      'Scheduling Agent',
      'Pharmacy Agent',
      'Billing Agent',
      'Eligibility & PA Agent',
      'Human Escalation Agent'
    ],
    description: 'LLM agents reason within strict prompts—never directly querying databases.'
  },
  {
    id: 'orchestration',
    name: '4. Orchestration Layer',
    color: 'border-teal-200 bg-teal-50/70',
    badge: 'Deterministic State & Policy',
    components: [
      'Workflow State Machine (11 States)',
      'Policy & Rules Engine',
      'Permission Gateway (Auto / Needs Approval / Human Only)',
      'Idempotency & Retry Manager'
    ],
    description: 'Enforces autonomy gates, idempotency keys, and safe retry limits.'
  },
  {
    id: 'integration',
    name: '5. Integration Layer (Mock Adapters)',
    color: 'border-slate-300 bg-slate-100/80',
    badge: '3 EHR Instances + Payer/Rx',
    components: [
      'EHR-A (Epic Downtown)',
      'EHR-B (Cerner Westside)',
      'EHR-C (athenaNorth)',
      'Pharmacy & Billing Adapters',
      'CCaaS Warm Transfer'
    ],
    description: 'Simulated multi-EHR connectors executing scoped, auditable API calls.'
  },
  {
    id: 'verification',
    name: '6. Verification Layer',
    color: 'border-emerald-200 bg-emerald-50/80',
    badge: 'Outcome Truth Engine',
    components: [
      'Independent State Verification',
      'Resolution Ledger Writer',
      'Verification Receipt Generator',
      '7-Day No-Repeat Tracker'
    ],
    description: 'Requires independent backend readback before marking Verified Resolved.'
  },
  {
    id: 'human',
    name: '7. Human Operations Layer',
    color: 'border-amber-200 bg-amber-50/70',
    badge: 'Staff as Conductors',
    components: ['Staff Queue', 'Conductor Workspace', 'Supervisor Sampling Audit', 'CCaaS Desk'],
    description: 'Delivers full context, attempted actions, EHR responses, and sampling audit controls.'
  },
  {
    id: 'governance',
    name: '8. Data & Governance Layer',
    color: 'border-purple-200 bg-purple-50/70',
    badge: 'Policy Gates & Audit',
    components: ['Workflow State Store', 'Audit Logs', 'Permission Policy Gates', 'SMS Privacy Filter'],
    description: 'Powers compliance guardrails, verification monitoring, and immutable audit trails.'
  }
];

export const COMPETITIVE_DIFFERENTIATION = {
  categories: [
    {
      name: 'Specialty-First Patient Access Platforms',
      strength: 'Strong scheduling and specialty-specific intake workflows.',
      limitation: 'Often limited cross-domain ownership across pharmacy, billing, eligibility, and prior auth.'
    },
    {
      name: 'Contact Center Native AI',
      strength: 'Strong call routing, IVR containment, and deflection.',
      limitation: 'Limited end-to-end backend workflow execution and independent verification.'
    },
    {
      name: 'EHR Native Capabilities',
      strength: 'Strong record and administrative workflow integration inside a single EHR.',
      limitation: 'Breaks down across post-M&A multi-EHR environments, external pharmacies, and payer portals.'
    },
    {
      name: 'Contact Center AI Platforms',
      strength: 'Strong quality monitoring, sentiment analysis, and agent coaching.',
      limitation: 'Limited autonomous ownership of multi-EHR patient access workflows.'
    }
  ],
  defensibilityAssets: [
    {
      title: 'Cross-EHR Unified Patient Context',
      classification: 'True Moat' as const,
      detail: 'Normalizes identity, appointments, labs, and preferences across Epic, Cerner, and athena instances post-M&A.'
    },
    {
      title: 'Accumulated Verification & Write-Back Data',
      classification: 'True Moat' as const,
      detail: 'Every verified outcome vs. exception builds proprietary reliability telemetry per clinic, payer, and EHR endpoint.'
    },
    {
      title: 'Deterministic Workflow State Ownership',
      classification: 'True Moat' as const,
      detail: '11-state execution machine with idempotency, 7-day repeat tracking, and verified policy gates.'
    },
    {
      title: 'Conversational UI / LLM Wrapper',
      classification: 'Nice-to-Have' as const,
      detail: 'Chat interfaces and base language models are commoditized—they only create value when tied to verified execution.'
    },
    {
      title: 'Single-EHR Point Widget',
      classification: 'Nice-to-Have' as const,
      detail: 'Easily replicated inside one vendor portal, but fails whenever care spans multiple clinics or pharmacies.'
    }
  ],
  pillars: [
    {
      title: 'One Persistent Patient Context',
      detail: 'Identity and context follow Sarah across SMS, Web Chat, Voice fallback, and all 3 EHR instances.'
    },
    {
      title: 'Cross-Domain Workflow Orchestration',
      detail: 'Coordinates Scheduling, Pharmacy, Billing, Eligibility, Prior Auth, and Referrals in a single thread.'
    },
    {
      title: 'Independent Verification & Resolution Ledger',
      detail: 'Read-after-write verification produces an auditable Verification Receipt before confirming to the patient.'
    },
    {
      title: 'Visible HITL & Policy Gates',
      detail: 'Every step shows Auto / Needs approval / Human only badges backed by 10% supervisor sampling audits.'
    }
  ]
};

export function createInitialPlatformState(): PlatformState {
  return {
    patient: {
      patientId: 'PT10245',
      name: 'Sarah Mitchell',
      dob: '14 March 1984',
      phone: '(555) 234-8910',
      email: 'sarah.mitchell@example.org',
      existingProvider: 'Dr. Emily Carter',
      specialty: 'Cardiology',
      preferredLocation: 'Downtown Medical Center',
      preferredChannel: 'SMS',
      preferredTiming: 'Morning',
      identityVerified: true,
      identityConflict: false,
      consentRecorded: true,
      ehrInstance: 'EHR-A (Epic Downtown)'
    },
    activeChannel: 'SMS',
    appointments: [
      {
        id: 'APT-88412',
        provider: 'Dr. Emily Carter',
        specialty: 'Cardiology',
        dateTime: 'Tuesday, January 19, 2027 at 9:00 AM',
        location: 'Downtown Medical Center',
        ehrSource: 'EHR-A (Epic Downtown)',
        status: 'Confirmed',
        isPrimary: true,
        verificationSource: 'EHR-A Scheduling Ledger (Verified)'
      },
      {
        id: 'APT-87004',
        provider: 'Dr. Emily Carter',
        specialty: 'Cardiology',
        dateTime: 'December 12, 2026 at 10:15 AM',
        location: 'Downtown Medical Center',
        ehrSource: 'EHR-A (Epic Downtown)',
        status: 'Confirmed',
        isPrimary: false,
        verificationSource: 'Completed Visit Record'
      }
    ],
    availableAlternativeSlots: [
      {
        id: 'SLOT-JAN07-1030',
        dateTime: 'Thursday, January 7, 2027 at 10:30 AM',
        provider: 'Dr. Emily Carter',
        location: 'Downtown Medical Center',
        ehrSource: 'EHR-A (Epic Downtown)'
      },
      {
        id: 'SLOT-JAN08-0915',
        dateTime: 'Friday, January 8, 2027 at 9:15 AM',
        provider: 'Dr. Emily Carter',
        location: 'Downtown Medical Center',
        ehrSource: 'EHR-A (Epic Downtown)'
      },
      {
        id: 'SLOT-JAN11-1000',
        dateTime: 'Monday, January 11, 2027 at 10:00 AM',
        provider: 'Dr. Emily Carter',
        location: 'Westside Specialty Clinic',
        ehrSource: 'EHR-B (Cerner Westside)'
      }
    ],
    refill: {
      id: 'RX-55921',
      medication: 'Atorvastatin',
      dosageNote: 'On file in Pharmacy Record (Administrative view only)',
      pharmacy: 'Downtown Community Pharmacy',
      status: 'Pending pharmacy processing',
      lastUpdated: 'Yesterday'
    },
    billing: {
      id: 'INV-2026-1212',
      visitDate: 'December 12, 2026',
      provider: 'Dr. Emily Carter — Cardiology Follow-up',
      serviceSummary: 'Outpatient Cardiology Evaluation & ECG Interpretation',
      totalCharge: 180,
      insuranceAdjustment: 60,
      patientResponsibility: 120,
      status: 'Outstanding'
    },
    eligibility: {
      payer: 'BlueCross Example Health',
      memberId: 'BCEH-9940218',
      status: 'Active',
      coveragePeriod: 'Current (01/01/2026 – 12/31/2026)',
      lastVerified: 'Today'
    },
    priorAuth: {
      id: 'PA-44109',
      procedure: 'Cardiac imaging',
      status: 'Pending documentation',
      missingItem: 'Clinical documentation from provider',
      nextAction: 'Provider office needs to submit the requested documentation',
      lastUpdated: 'Today'
    },
    referral: {
      id: 'REF-31088',
      referringProvider: 'Dr. Emily Carter',
      receivingDepartment: 'Cardiology',
      status: 'Received',
      reviewStatus: 'Pending',
      expectedNextAction: 'Scheduling team review'
    },
    resolutionLedger: [
      {
        id: 'LEDGER-INIT-1',
        category: 'Existing Appointment',
        summary: 'Tuesday, January 19, 2027 at 9:00 AM with Dr. Emily Carter',
        verifiedBy: 'EHR-A (Epic Downtown)',
        timestamp: '11:40 AM',
        autonomy: 'Auto'
      }
    ],
    episodeHistory: [
      {
        id: 'EP-2',
        dayLabel: 'Day 5 (2 days ago)',
        dateLabel: 'Dec 15, 2026 • 2:20 PM',
        channel: 'IVR / Voice',
        topic: 'Cardiac Imaging Prior Auth (PA-44109) & $120 Balance',
        aiSummary:
          'AI Summary: Sarah called via IVR to check Cardiac imaging PA-44109 (pending provider clinical docs) and questioned her $120 Dec 12 balance ($180 billed, -$60 adjustment). Identity matched via ANI; both items left open for follow-up.',
        outcome: 'Identified missing provider clinical docs for PA-44109; statement INV-2026-1212 linked',
        status: 'Open Follow-Up',
        contextCarried: 'Matched caller ANI to PT10245; inherited Day 0 SMS profile without re-verification',
        transcript: [
          {
            sender: 'system',
            senderName: 'Voice IVR Context Bridge',
            timestamp: 'Dec 15, 2:20 PM',
            text: 'Inbound Voice caller matched PT10245. Loaded Dec 10 SMS context (Dr. Emily Carter, Atorvastatin) automatically.'
          },
          {
            sender: 'patient',
            senderName: 'Sarah Mitchell (Voice)',
            timestamp: 'Dec 15, 2:21 PM',
            text: 'I’m calling to see if my Cardiac imaging prior authorization was approved and why I have a $120 bill.'
          },
          {
            sender: 'ai',
            senderName: 'CareBridge Voice AI',
            timestamp: 'Dec 15, 2:22 PM',
            text: 'Welcome back, Sarah. Your BlueCross coverage is Active, and Cardiac imaging PA-44109 is pending clinical documentation from Dr. Carter’s office. Your Dec 12 statement shows $180 billed, $60 insurance adjustment, and $120 patient responsibility.'
          }
        ]
      },
      {
        id: 'EP-1',
        dayLabel: 'Day 0 (7 days ago)',
        dateLabel: 'Dec 10, 2026 • 9:14 AM',
        channel: 'SMS',
        topic: 'Cardiology Slot & Atorvastatin Refill',
        aiSummary:
          'AI Summary: Initial SMS interaction where Sarah verified DOB & PT10245, confirmed her Jan 19, 2027 Cardiology visit with Dr. Emily Carter in EHR-A, and checked Atorvastatin refill RX-55921 (pending at Downtown Community Pharmacy).',
        outcome: 'Appointment context verified in EHR-A; Rx RX-55921 tracked',
        status: 'Verified Resolved',
        contextCarried: 'Verified DOB & PT10245, Dr. Emily Carter preference, Downtown Community Pharmacy',
        transcript: [
          {
            sender: 'patient',
            senderName: 'Sarah Mitchell',
            timestamp: 'Dec 10, 9:14 AM',
            text: 'Hi, can you confirm my January Cardiology appointment and check if my Atorvastatin refill was sent?'
          },
          {
            sender: 'system',
            senderName: 'Identity & EHR-A Adapter',
            timestamp: 'Dec 10, 9:14 AM',
            text: 'Verified PT10245 via SMS OTP + DOB. Read APT-88412 (EHR-A) & RX-55921 (Downtown Community Pharmacy).'
          },
          {
            sender: 'ai',
            senderName: 'CareBridge Access AI (SMS)',
            timestamp: 'Dec 10, 9:15 AM',
            text: 'Your Cardiology visit with Dr. Emily Carter is confirmed for Tue Jan 19, 2027 at 9:00 AM, and your Atorvastatin refill (RX-55921) is pending processing at Downtown Community Pharmacy.'
          }
        ]
      }
    ],
    waitlistStatus: {
      position: 3,
      specialty: 'Cardiology (Morning)',
      reasonForWait: 'Two morning slots are held for urgent post-discharge cases.',
      whatIsBeingDone: 'Scanning EHR-A (Downtown) & EHR-B (Westside) cancellations every 60 seconds.',
      notificationPlan: "We'll text you via SMS the moment an earlier slot opens."
    },
    messages: [
      {
        id: 'msg-init-sys',
        sender: 'system',
        senderName: 'EHR-A Event Bus (Simulated)',
        channel: 'SMS',
        timestamp: '11:42 AM',
        autonomy: 'Auto',
        text: 'EHR-A Event: Cardiology slot cancelled for Dr. Emily Carter (Thu, Jan 7, 2027 at 10:30 AM). Waitlist match: Sarah Mitchell (PT10245, Morning preference).'
      },
      {
        id: 'msg-init-ai',
        sender: 'ai',
        senderName: 'CareBridge Access AI',
        channel: 'SMS',
        timestamp: '11:42 AM',
        autonomy: 'Needs approval',
        text: 'Hi Sarah, an earlier appointment with Dr. Emily Carter at Downtown Medical Center is now available on Thursday, January 7, 2027 at 10:30 AM. Would you like us to book it for you?',
        options: [
          {
            id: 'opt-yes-book',
            label: 'Yes, book this appointment.',
            actionType: 'BOOK_OFFERED_SLOT',
            variant: 'primary'
          },
          {
            id: 'opt-other',
            label: 'Show me other options.',
            actionType: 'SHOW_OTHER_SLOTS',
            variant: 'secondary'
          },
          {
            id: 'opt-keep',
            label: 'Keep my existing appointment.',
            actionType: 'KEEP_EXISTING_APPT',
            variant: 'secondary'
          },
          {
            id: 'opt-cancel-init',
            label: 'Cancel my existing appointment.',
            actionType: 'CANCEL_EXISTING_APPT',
            variant: 'danger'
          }
        ]
      }
    ],
    workflows: [
      {
        id: 'WF-SARAH-SCHED',
        patientId: 'PT10245',
        patientName: 'Sarah Mitchell',
        clinicSite: 'Downtown Medical Center',
        ehrSource: 'EHR-A (Epic Downtown)',
        category: 'Scheduling',
        state: 'Awaiting Patient Input',
        channel: 'SMS',
        priority: 'Normal',
        autonomy: 'Needs approval',
        waitTimeMinutes: 2,
        assignedAgent: 'Scheduling Agent',
        startedAt: '11:42 AM',
        updatedAt: '11:42 AM',
        actionsAttempted: [
          'Received EHR-A AppointmentCancellationEvent',
          'Matched waitlist patient PT10245 (Morning preference, Downtown Medical Center)',
          'Verified patient consent & SMS channel preference',
          'Dispatched proactive recovery offer for Thu, Jan 7, 2027 at 10:30 AM'
        ],
        ehrResponses: [
          'EHR-A 200 OK: Slot SLOT-JAN07-1030 opened (Dr. Emily Carter, Cardiology)',
          'Patient Context Loaded: Existing appointment APT-88412 on Tue Jan 19, 2027 at 9:00 AM'
        ],
        unresolvedIssue: 'Awaiting patient confirmation for Thursday, January 7, 2027 at 10:30 AM slot.',
        recommendedNextAction: 'Monitor patient reply; if accepted, validate rules, execute idempotent booking, and verify record.',
        aiSummary:
          'Proactive appointment recovery triggered by EHR-A cancellation for Dr. Emily Carter. Offered Jan 7, 2027 at 10:30 AM via SMS.',
        slaTarget: '15 min',
        verifiedResolution: false
      },
      {
        id: 'WF-JOHN-BILLING',
        patientId: 'PT10319',
        patientName: 'John Davis',
        clinicSite: 'Westside Specialty Clinic',
        ehrSource: 'EHR-B (Cerner Westside)',
        category: 'Billing',
        state: 'Human Escalation',
        channel: 'Voice',
        priority: 'Normal',
        autonomy: 'Human only',
        waitTimeMinutes: 8,
        assignedAgent: 'Billing Specialist Team',
        startedAt: '11:30 AM',
        updatedAt: '11:38 AM',
        actionsAttempted: [
          'Verified voice identity via DOB & last 4 SSN',
          'Retrieved statement INV-2026-1194 from EHR-B Billing ($240 balance)',
          'Identified duplicate facility fee claim flag'
        ],
        ehrResponses: [
          'EHR-B Billing API 200 OK: Statement INV-2026-1194 status=Disputed, adjustmentPending=true'
        ],
        unresolvedIssue: 'Patient requests itemized audit of facility fee code 99214.',
        reasonForEscalation: 'Billing adjustment authorization exceeds AI permission policy.',
        recommendedNextAction: 'Billing specialist to review claim modifier and issue corrected statement if duplicate confirmed.',
        aiSummary: 'John Davis called regarding a $240 balance at Westside Specialty Clinic. Statement retrieved and escalated.',
        slaTarget: '20 min',
        verifiedResolution: false
      },
      {
        id: 'WF-MARY-CLINICAL',
        patientId: 'PT10402',
        patientName: 'Mary Johnson',
        clinicSite: 'Northgate Cardiology',
        ehrSource: 'EHR-C (athenaNorth)',
        category: 'Clinical Escalation',
        state: 'Human Escalation',
        channel: 'SMS',
        priority: 'High',
        autonomy: 'Human only',
        waitTimeMinutes: 1,
        assignedAgent: 'Cardiology Triage RN',
        startedAt: '11:41 AM',
        updatedAt: '11:41 AM',
        actionsAttempted: [
          'Classified clinical medication question',
          'Blocked autonomous clinical advice per safety guardrail',
          'Routed to Cardiology Triage Nurse queue'
        ],
        ehrResponses: ['EHR-C Context Attached: Upcoming Stress Echo Jan 9, 2027, Active Rx Lisinopril'],
        unresolvedIssue: 'Patient asked whether to hold blood pressure medication prior to stress test.',
        reasonForEscalation: 'Clinical guidance required — AI strictly prohibited from medication modification advice.',
        recommendedNextAction: 'Licensed RN to review procedure prep protocol and call/message patient.',
        aiSummary: 'Mary Johnson (Northgate Cardiology, EHR-C) asked pre-procedure medication hold question over SMS. Blocked & escalated to RN.',
        slaTarget: '5 min',
        verifiedResolution: false
      },
      {
        id: 'WF-ELENA-PA',
        patientId: 'PT10588',
        patientName: 'Elena Rodriguez',
        clinicSite: 'Westside Specialty Clinic',
        ehrSource: 'EHR-B (Cerner Westside)',
        category: 'Prior Authorization',
        state: 'Verified Resolved',
        channel: 'Web Chat',
        priority: 'Normal',
        autonomy: 'Auto',
        waitTimeMinutes: 0,
        assignedAgent: 'Eligibility & Auth Agent',
        startedAt: '10:55 AM',
        updatedAt: '10:57 AM',
        actionsAttempted: [
          'Verified eligibility with BlueCross Example Health',
          'Queried PA-43990 status for Outpatient MRI in EHR-B',
          'Confirmed approval code AUTH-88210 and shared reference'
        ],
        ehrResponses: ['Prior Auth API 200 OK: Status=Approved through 02/28/2027'],
        recommendedNextAction: 'Completed — no further action required.',
        aiSummary: 'Verified active eligibility and confirmed prior authorization approval AUTH-88210.',
        slaTarget: '15 min',
        verifiedResolution: true,
        resolutionSeconds: 112
      },
      {
        id: 'WF-DAVID-PHARM',
        patientId: 'PT10611',
        patientName: 'David Kim',
        clinicSite: 'Riverview Primary Care',
        ehrSource: 'EHR-C (athenaNorth)',
        category: 'Pharmacy',
        state: 'Verified Resolved',
        channel: 'SMS',
        priority: 'Normal',
        autonomy: 'Auto',
        waitTimeMinutes: 0,
        assignedAgent: 'Pharmacy Agent',
        startedAt: '10:15 AM',
        updatedAt: '10:17 AM',
        actionsAttempted: [
          'Retrieved Rx refill status from Metro Pharmacy Adapter',
          'Verified ready-for-pickup timestamp and pharmacy hours'
        ],
        ehrResponses: ['Pharmacy API 200 OK: Refill RX-55102 status=Ready for Pickup'],
        recommendedNextAction: 'Completed — verified pickup notification delivered.',
        aiSummary: 'Confirmed Metformin refill ready at Metro Pharmacy; verified via readback.',
        slaTarget: '15 min',
        verifiedResolution: true,
        resolutionSeconds: 95
      },
      {
        id: 'WF-ROBERT-PA',
        patientId: 'PT10724',
        patientName: 'Robert Chen',
        clinicSite: 'Westside Specialty Clinic',
        ehrSource: 'EHR-B (Cerner Westside)',
        category: 'Prior Authorization',
        state: 'Human Escalation',
        channel: 'Web Chat',
        priority: 'Normal',
        autonomy: 'Human only',
        waitTimeMinutes: 3,
        assignedAgent: 'Unassigned (Prior Auth)',
        startedAt: '11:36 AM',
        updatedAt: '11:39 AM',
        actionsAttempted: [
          'Verified eligibility with Aetna Regional PPO',
          'Retrieved PA-44812 status in EHR-B (Pending Peer-to-Peer Note)',
          'Escalated live Web Chat to Access Coordinator with payer doc checklist'
        ],
        ehrResponses: ['Prior Auth API 200 OK: Status=Additional Clinical Documentation Needed (PA-44812)'],
        unresolvedIssue: 'Patient wants specialist confirmation before submitting imaging order PDF via web portal.',
        reasonForEscalation: 'Patient requested human coordinator in Web Chat to verify CPT code on PA-44812.',
        recommendedNextAction: 'Share secure upload link or confirm CPT 71260 status directly in live Web Chat.',
        aiSummary: 'Robert Chen (Web Chat, EHR-B) verified active Aetna coverage and requested help with PA-44812 imaging CPT verification.',
        slaTarget: '15 min',
        verifiedResolution: false
      }
    ],
    queue: [
      {
        id: 'Q-SARAH',
        patientId: 'PT10245',
        patientName: 'Sarah Mitchell',
        phone: '(555) 234-8910',
        clinicSite: 'Downtown Medical Center',
        ehrSource: 'EHR-A (Epic Downtown)',
        requestCategory: 'Scheduling',
        channel: 'SMS',
        status: 'Awaiting Patient Input',
        priority: 'Normal',
        autonomy: 'Needs approval',
        waitTime: '2 min',
        assignedAgent: 'AI Orchestrator',
        workflowId: 'WF-SARAH-SCHED',
        isPrimaryDemo: true,
        summary:
          'Proactive Cardiology slot recovery for Dr. Emily Carter (Thu Jan 7, 2027, 10:30 AM) in EHR-A.',
        auditTrail: [
          {
            timestamp: '11:42:01 AM',
            actor: 'EHR-A Event Bus',
            action: 'AppointmentCancellationEvent',
            detail: 'Slot SLOT-JAN07-1030 opened for Dr. Emily Carter at Downtown Medical Center.'
          },
          {
            timestamp: '11:42:03 AM',
            actor: 'Scheduling Agent',
            action: 'Outbound SMS Offer Sent',
            detail: 'Offered Jan 7, 2027 10:30 AM slot to Sarah Mitchell (PT10245).'
          }
        ],
        staffMessages: [
          {
            id: 'sm-1',
            sender: 'system',
            senderName: 'EHR-A Event Bus',
            timestamp: '11:42 AM',
            text: 'Cancellation detected for Dr. Emily Carter. Proactive offer dispatched to Sarah Mitchell via SMS.'
          },
          {
            id: 'sm-2',
            sender: 'ai',
            senderName: 'CareBridge Access AI',
            timestamp: '11:42 AM',
            text: 'Hi Sarah, an earlier appointment with Dr. Emily Carter at Downtown Medical Center is now available on Thursday, January 7, 2027 at 10:30 AM. Would you like us to book it for you?'
          }
        ]
      },
      {
        id: 'Q-JOHN',
        patientId: 'PT10319',
        patientName: 'John Davis',
        phone: '(555) 890-3321',
        clinicSite: 'Westside Specialty Clinic',
        ehrSource: 'EHR-B (Cerner Westside)',
        requestCategory: 'Billing',
        channel: 'Voice',
        status: 'Human Escalation',
        priority: 'Normal',
        autonomy: 'Human only',
        waitTime: '8 min',
        assignedAgent: 'Unassigned (Billing)',
        workflowId: 'WF-JOHN-BILLING',
        summary: 'Voice billing dispute on statement INV-2026-1194 ($240) at Westside Specialty Clinic (EHR-B).',
        voiceWarmTransfer: {
          ccaasId: 'CCaaS-VOICE-4419',
          smsGapHours: 0,
          matchedIntent: 'Billing Statement Dispute (INV-2026-1194)',
          routedDepartment: 'Billing Specialist Desk',
          voiceSummary: 'John Davis called from (555) 890-3321 regarding duplicate facility fee on Nov 29 Orthopedics visit (INV-2026-1194). Voicebot verified DOB & ZIP and transferred live.',
          carriedContext: [
            'Caller ANI Verified: (555) 890-3321 (PT10319)',
            'Statement Retrieved: INV-2026-1194 ($240 balance)',
            'Clinic Site: Westside Specialty Clinic (EHR-B)'
          ],
          voiceTranscript: [
            {
              sender: 'ai',
              senderName: 'Voicebot',
              timestamp: '11:30 AM',
              text: 'Thank you for calling CareBridge Patient Access. I verified your identity on file. How can I help today?'
            },
            {
              sender: 'patient',
              senderName: 'John Davis',
              timestamp: '11:31 AM',
              text: 'Hi, I see a $240 charge on my statement INV-2026-1194 and there appear to be two facility fees for the same November 29 visit.'
            },
            {
              sender: 'ai',
              senderName: 'Voicebot',
              timestamp: '11:32 AM',
              text: 'I pulled statement INV-2026-1194 from EHR-B showing $240 outstanding. Because fee audits require a billing specialist, I am transferring your call with full statement context now.'
            },
            {
              sender: 'system',
              senderName: 'Escalation Handoff',
              timestamp: '11:38 AM',
              text: 'Call escalated from Voicebot to Human Agent (Billing Specialist Queue) — Full EHR-B statement & transcript attached.'
            }
          ]
        },
        escalationContext: {
          reason: 'Patient disputes $240 outpatient facility charge.',
          context: 'Visit on November 29, 2026 with Orthopedics (EHR-B).',
          statementRetrieved: 'Yes (INV-2026-1194)',
          invoiceStatus: 'Disputed / Under Review',
          paymentAdjustmentAttempted: 'No (Policy restricted)',
          recommendedNextAction: 'Billing specialist to audit CPT modifier 25 and explain itemized charges.',
          sla: '20 min'
        },
        auditTrail: [
          {
            timestamp: '11:30:10 AM',
            actor: 'Voice Gateway',
            action: 'Identity Verified',
            detail: 'DOB and ZIP verified for PT10319.'
          },
          {
            timestamp: '11:32:04 AM',
            actor: 'Billing Agent',
            action: 'Statement Retrieved',
            detail: 'GET /api/v1/billing/statements/INV-2026-1194 -> 200 OK.'
          },
          {
            timestamp: '11:38:00 AM',
            actor: 'Human Escalation Agent',
            action: 'Escalated to Billing',
            detail: 'Adjustment authority required; full context packet attached.'
          }
        ],
        staffMessages: [
          {
            id: 'jd-1',
            sender: 'patient',
            senderName: 'John Davis',
            timestamp: '11:31 AM',
            text: 'I see a $240 charge on my statement and there are two facility fees listed for the same visit.'
          },
          {
            id: 'jd-2',
            sender: 'ai',
            senderName: 'Billing Agent',
            timestamp: '11:32 AM',
            text: 'I retrieved statement INV-2026-1194 showing $240 outstanding. Because reviewing a potential duplicate charge requires a billing specialist, I am transferring your full statement and notes now.'
          }
        ],
        previousInteractions: [
          {
            id: 'JD-EP-2',
            dayLabel: '4 days ago',
            dateLabel: 'Dec 13, 2026 • 3:42 PM',
            channel: 'Chatbot (Web)',
            topic: 'Orthopedics Visit Follow-Up & X-Ray Co-Pay Inquiry',
            aiSummary: 'AI Summary: John verified identity via Web Portal, reviewed his Nov 29 Orthopedics visit summary in EHR-B, and requested an itemized copay breakdown.',
            outcome: 'Itemized visit summary delivered in portal; copay status pending payer EOB',
            status: 'Open Follow-Up',
            contextCarried: 'PT10319 Web SSO verified; linked EHR-B Orthopedics encounter Nov 29',
            transcript: [
              {
                sender: 'patient',
                senderName: 'John Davis',
                timestamp: 'Dec 13, 3:42 PM',
                text: 'Hi, I had an Orthopedics visit on Nov 29 at Westside Clinic. Why is there an estimated balance still showing?'
              },
              {
                sender: 'ai',
                senderName: 'CareBridge Web Bot',
                timestamp: 'Dec 13, 3:42 PM',
                text: 'Your insurer EOB finalized yesterday for statement INV-2026-1194. Let me pull your itemized breakdown once posted to EHR-B.'
              }
            ]
          },
          {
            id: 'JD-EP-1',
            dayLabel: '9 days ago',
            dateLabel: 'Dec 08, 2026 • 10:15 AM',
            channel: 'SMS',
            topic: 'Prescription Refill Verification (Meloxicam)',
            aiSummary: 'AI Summary: Verified Meloxicam 15mg refill sent to Westside Retail Pharmacy via EHR-B e-Rx adapter.',
            outcome: 'Confirmed e-Rx pickup ready at Westside Retail Pharmacy',
            status: 'Verified Resolved',
            contextCarried: 'Verified DOB & phone (555) 890-3321; EHR-B pharmacy link saved',
            transcript: [
              {
                sender: 'patient',
                senderName: 'John Davis',
                timestamp: 'Dec 08, 10:15 AM',
                text: 'Did my Orthopedics doctor resend my Meloxicam prescription?'
              },
              {
                sender: 'ai',
                senderName: 'CareBridge SMS Bot',
                timestamp: 'Dec 08, 10:16 AM',
                text: 'Confirmed — EHR-B transmitted refill RX-77401 to Westside Retail Pharmacy, and it is marked Ready for Pickup.'
              }
            ]
          }
        ]
      },
      {
        id: 'Q-ROBERT',
        patientId: 'PT10724',
        patientName: 'Robert Chen',
        phone: '(555) 349-1182',
        clinicSite: 'Westside Specialty Clinic',
        ehrSource: 'EHR-B (Cerner Westside)',
        requestCategory: 'Prior Authorization',
        channel: 'Web Chat',
        status: 'Human Escalation',
        priority: 'Normal',
        autonomy: 'Human only',
        waitTime: '3 min',
        assignedAgent: 'Unassigned (Prior Auth)',
        workflowId: 'WF-ROBERT-PA',
        summary: 'Web Chat PA status check for Chest CT (PA-44812) at Westside Specialty Clinic (EHR-B).',
        escalationContext: {
          reason: 'Patient requested live coordinator in Web Chat to confirm CPT 71260 on PA-44812.',
          context: 'Aetna Regional PPO active; Payer requested updated ordering note before final decision.',
          recommendedNextAction: 'Verify CPT code in live Web Chat and push encrypted upload link if patient has outside PDF.',
          sla: '15 min'
        },
        auditTrail: [
          {
            timestamp: '11:36:18 AM',
            actor: 'Web Session Auth',
            action: 'Identity Verified',
            detail: 'Portal SSO + DOB verified for PT10724.'
          },
          {
            timestamp: '11:38:02 AM',
            actor: 'Eligibility & Auth Agent',
            action: 'PA Retrieved',
            detail: 'GET /api/v1/authorizations/PA-44812 -> Additional Documentation Required.'
          },
          {
            timestamp: '11:39:10 AM',
            actor: 'Human Escalation Agent',
            action: 'Routed to Live Web Chat',
            detail: 'Transferred chat transcript and PA-44812 checklist to coordinator.'
          }
        ],
        staffMessages: [
          {
            id: 'rc-1',
            sender: 'patient',
            senderName: 'Robert Chen',
            timestamp: '11:37 AM',
            text: 'Hi, I am checking on prior authorization PA-44812 for my Chest CT at Westside Clinic.'
          },
          {
            id: 'rc-2',
            sender: 'ai',
            senderName: 'Eligibility & Auth Agent',
            timestamp: '11:38 AM',
            text: 'Your Aetna coverage is Active. Prior Auth PA-44812 is currently waiting on updated clinical notes from the ordering office.'
          },
          {
            id: 'rc-3',
            sender: 'patient',
            senderName: 'Robert Chen',
            timestamp: '11:39 AM',
            text: 'I have the referral PDF downloaded here — can an agent confirm CPT 71260 and send me a secure link to upload it?'
          },
          {
            id: 'rc-4',
            sender: 'system',
            senderName: 'Escalation Handoff',
            timestamp: '11:39 AM',
            text: 'Chat escalated from AI Bot to Live Web Chat Agent — Verified PT10724 + PA-44812 details transferred.'
          }
        ],
        previousInteractions: [
          {
            id: 'RC-EP-2',
            dayLabel: '3 days ago',
            dateLabel: 'Dec 14, 2026 • 4:05 PM',
            channel: 'IVR / Voice',
            topic: 'Chest CT Scheduling & Contrast Allergy Check',
            aiSummary: 'AI Summary: Robert called to confirm no contrast allergy on file and held tentative CT slot at Westside pending PA-44812 clearance.',
            outcome: 'Tentative imaging slot held pending Prior Auth PA-44812 approval',
            status: 'Open Follow-Up',
            contextCarried: 'Matched PT10724 via ANI (555) 349-1182; linked EHR-B Radiology order',
            transcript: [
              {
                sender: 'ai',
                senderName: 'Voicebot',
                timestamp: 'Dec 14, 4:05 PM',
                text: 'Hi Robert, I see an active Radiology Chest CT order in EHR-B. How can I assist today?'
              },
              {
                sender: 'patient',
                senderName: 'Robert Chen',
                timestamp: 'Dec 14, 4:06 PM',
                text: 'Has the authorization cleared yet so I can finalize my imaging date?'
              },
              {
                sender: 'ai',
                senderName: 'Voicebot',
                timestamp: 'Dec 14, 4:06 PM',
                text: 'PA-44812 is submitted with Aetna PPO and awaiting updated clinical notes. I have flagged your imaging slot hold.'
              }
            ]
          },
          {
            id: 'RC-EP-1',
            dayLabel: '8 days ago',
            dateLabel: 'Dec 09, 2026 • 11:20 AM',
            channel: 'SMS',
            topic: 'Insurance Card & Aetna Member ID Update',
            aiSummary: 'AI Summary: Issued encrypted document upload link; patient uploaded updated Aetna PPO front/back card.',
            outcome: 'Eligibility verified Active in EHR-B (BCE-AETNA-8821)',
            status: 'Verified Resolved',
            contextCarried: 'Updated primary payer record in EHR-B',
            transcript: [
              {
                sender: 'patient',
                senderName: 'Robert Chen',
                timestamp: 'Dec 09, 11:20 AM',
                text: 'Need to update my Aetna insurance card before my CT scan.'
              },
              {
                sender: 'ai',
                senderName: 'CareBridge SMS Bot',
                timestamp: 'Dec 09, 11:21 AM',
                text: 'Verified Aetna PPO Active via secure upload link — updated your Westside Specialty Clinic chart.'
              }
            ]
          }
        ]
      },
      {
        id: 'Q-MARY',
        patientId: 'PT10402',
        patientName: 'Mary Johnson',
        phone: '(555) 612-7740',
        clinicSite: 'Northgate Cardiology',
        ehrSource: 'EHR-C (athenaNorth)',
        requestCategory: 'Clinical Escalation',
        channel: 'SMS',
        status: 'Human Escalation',
        priority: 'High',
        autonomy: 'Human only',
        waitTime: '1 min',
        assignedAgent: 'Cardiology Triage RN',
        workflowId: 'WF-MARY-CLINICAL',
        summary: 'Patient at Northgate Cardiology (EHR-C) asked whether to hold Lisinopril before procedure.',
        escalationContext: {
          reason: 'Clinical medication hold question before scheduled procedure.',
          context: 'Upcoming Cardiology Stress Echo on Jan 9, 2027; active Lisinopril prescription.',
          recommendedNextAction: 'Licensed clinician to provide pre-procedure medication instructions.',
          sla: '5 min'
        },
        auditTrail: [
          {
            timestamp: '11:41:12 AM',
            actor: 'Intent Guardrail',
            action: 'Clinical Boundary Triggered',
            detail: 'Blocked autonomous clinical guidance; escalated with SLA 5 min.'
          }
        ],
        staffMessages: [
          {
            id: 'mj-1',
            sender: 'patient',
            senderName: 'Mary Johnson',
            timestamp: '11:41 AM',
            text: 'Should I stop taking my Lisinopril the morning of my stress echo?'
          },
          {
            id: 'mj-2',
            sender: 'ai',
            senderName: 'CareBridge Access AI',
            timestamp: '11:41 AM',
            text: 'Medication instructions before a procedure require guidance from a licensed clinician. I have routed your question and procedure details directly to our Cardiology nursing team.'
          }
        ],
        previousInteractions: [
          {
            id: 'MJ-EP-2',
            dayLabel: '5 days ago',
            dateLabel: 'Dec 12, 2026 • 1:50 PM',
            channel: 'Chatbot (Web)',
            topic: 'Stress Echo Prep Instructions & Clinic Parking',
            aiSummary: 'AI Summary: Shared standardized Stress Echo arrival instructions and Northgate Cardiology clinic directions via Web Chat.',
            outcome: 'Arrival & prep checklist delivered in Web Portal',
            status: 'Verified Resolved',
            contextCarried: 'Linked Jan 9, 2027 Cardiology Stress Echo appointment in EHR-C',
            transcript: [
              {
                sender: 'patient',
                senderName: 'Mary Johnson',
                timestamp: 'Dec 12, 1:50 PM',
                text: 'Where do I check in for my Stress Echo next month and should I wear sneakers?'
              },
              {
                sender: 'ai',
                senderName: 'CareBridge Web Bot',
                timestamp: 'Dec 12, 1:51 PM',
                text: 'Check in at Northgate Cardiology Building B, Suite 210, 15 minutes early in comfortable walking shoes.'
              }
            ]
          },
          {
            id: 'MJ-EP-1',
            dayLabel: '11 days ago',
            dateLabel: 'Dec 06, 2026 • 9:05 AM',
            channel: 'SMS',
            topic: 'Appointment Confirmation for Cardiology Stress Echo',
            aiSummary: 'AI Summary: Confirmed Mary’s Jan 9, 2027 Stress Echo booking in EHR-C and enabled SMS reminder preferences.',
            outcome: 'Appointment verified in EHR-C; SMS alerts confirmed',
            status: 'Verified Resolved',
            contextCarried: 'Verified PT10402 & preferred SMS channel (555) 612-7740',
            transcript: [
              {
                sender: 'patient',
                senderName: 'Mary Johnson',
                timestamp: 'Dec 06, 9:05 AM',
                text: 'Confirming my Cardiology test for Jan 9.'
              },
              {
                sender: 'ai',
                senderName: 'CareBridge SMS Bot',
                timestamp: 'Dec 06, 9:06 AM',
                text: 'Confirmed! Your Stress Echo is scheduled for Jan 9, 2027 at Northgate Cardiology.'
              }
            ]
          }
        ]
      }
    ],
    samplingAudits: [
      {
        id: 'AUD-901',
        workflowId: 'WF-ELENA-PA',
        patientName: 'Elena Rodriguez',
        category: 'Prior Authorization',
        ehrSource: 'EHR-B (Cerner Westside)',
        actionSummary: 'Autonomous PA lookup & approval reference AUTH-88210 shared on Web Chat.',
        timestamp: '10:57 AM',
        verificationCheck: 'Payer PA API 200 OK matched EHR-B order ID',
        auditStatus: 'Pending Sample Review'
      },
      {
        id: 'AUD-902',
        workflowId: 'WF-DAVID-PHARM',
        patientName: 'David Kim',
        category: 'Pharmacy',
        ehrSource: 'EHR-C (athenaNorth)',
        actionSummary: 'Autonomous Rx status check (Metformin ready for pickup, no clinical claims).',
        timestamp: '10:17 AM',
        verificationCheck: 'Pharmacy Adapter 200 OK verified pickup window',
        auditStatus: 'Audit Approved'
      }
    ],
    apiLogs: [
      {
        id: 'API-INIT-1',
        timestamp: '11:42:01 AM',
        method: 'POST',
        endpoint: '/api/v1/scheduling/appointments',
        adapter: 'EHR-A (Epic Downtown) Scheduling Adapter (Simulated)',
        correlationId: 'corr-9821-sarah-01',
        idempotencyKey: 'idem-evt-jan07-1030',
        executionStatus: '200 OK',
        verificationResult: 'Verified',
        durationMs: 84,
        requestPayload: {
          eventType: 'AppointmentCancellationEvent',
          provider: 'Dr. Emily Carter',
          slotId: 'SLOT-JAN07-1030',
          matchedPatientId: 'PT10245'
        },
        responsePayload: {
          taskId: 'WF-SARAH-SCHED',
          state: 'Awaiting Patient Input',
          offeredDateTime: 'Thursday, January 7, 2027 at 10:30 AM',
          simulated: true
        }
      }
    ],
    activeExecutionSteps: [
      {
        id: 'step-ehr',
        label: 'EHR-A event received',
        status: 'completed',
        timestamp: '11:42:01 AM',
        detail: 'Dr. Emily Carter slot Jan 7, 2027 10:30 AM opened',
        autonomy: 'Auto'
      },
      {
        id: 'step-slot',
        label: 'Live slot & consent checked',
        status: 'pending',
        detail: 'Awaiting patient selection to re-verify live slot',
        autonomy: 'Auto'
      },
      {
        id: 'step-policy',
        label: 'Scheduling policy & approval gate',
        status: 'pending',
        detail: 'Cardiology rules + patient confirmation required',
        autonomy: 'Needs approval'
      },
      {
        id: 'step-book',
        label: 'Booking API executed',
        status: 'pending',
        detail: 'Idempotent write to EHR-A Scheduling API',
        autonomy: 'Auto'
      },
      {
        id: 'step-readback',
        label: 'Appointment record retrieved',
        status: 'pending',
        detail: 'Independent GET readback check',
        autonomy: 'Auto'
      },
      {
        id: 'step-verify',
        label: 'Verification successful',
        status: 'pending',
        detail: 'Required before Verified Resolved & Ledger entry',
        autonomy: 'Auto'
      }
    ],
    authSession: {
      sessionId: 'SES-PT10245-9A4C',
      authenticated: true,
      verifiedOnceInSession: true,
      verificationMethod: 'SMS + EHR-A Match (PT10245)',
      verifiedAt: '11:42 AM',
      expiresInMinutes: 30,
      stepUpRequired: false,
      reusedCount: 1,
      knownProfileFields: [
        'Sarah Mitchell',
        'DOB: 14 Mar 1984',
        'Phone: (555) 234-8910',
        'Site: Downtown Medical Center'
      ]
    },
    submittedDocuments: [],
    activeSecureDocModal: null,
    scenarioFlags: {
      slotUnavailableNextAttempt: false,
      emergencyHalted: false,
      voiceFallbackTriggered: false,
      activeCallConnected: false,
      dualChannelSmsAndVoice: false,
      multiDayReturnSimulated: false,
      aniUnverified: false,
      newPatientMode: false,
      incomingCallRinging: null
    },
    selectedStaffQueueId: 'Q-JOHN'
  };
}
