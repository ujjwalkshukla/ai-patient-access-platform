export type AppSection = 'landing' | 'patient' | 'staff' | 'manager' | 'architecture';

export type Channel = 'SMS' | 'Web Chat' | 'Patient Portal' | 'Voice';

export type AutonomyLevel = 'Auto' | 'Needs approval' | 'Human only';

export type AutonomyRung = 'Shadow' | 'Assisted' | 'Supervised autonomy' | 'Expanded autonomy';

export type EhrSource =
  | 'EHR-A (Epic Downtown)'
  | 'EHR-B (Cerner Westside)'
  | 'EHR-C (athenaNorth)';

export type WorkflowCategory =
  | 'Scheduling'
  | 'Pharmacy'
  | 'Billing'
  | 'Eligibility'
  | 'Prior Authorization'
  | 'Referrals'
  | 'Clinical Escalation'
  | 'Identity Verification'
  | 'General Access';

export type WorkflowState =
  | 'Created'
  | 'Identity Verification'
  | 'Intent Classified'
  | 'Awaiting Patient Input'
  | 'Awaiting Policy Validation'
  | 'Executing'
  | 'Pending Verification'
  | 'Verified Resolved'
  | 'Human Escalation'
  | 'Failed'
  | 'Cancelled';

export type Priority = 'Normal' | 'High' | 'Urgent';

export interface PatientProfile {
  patientId: string;
  name: string;
  dob: string;
  phone: string;
  email: string;
  existingProvider: string;
  specialty: string;
  preferredLocation: string;
  preferredChannel: 'SMS' | 'Web Chat';
  preferredTiming: string;
  identityVerified: boolean;
  identityConflict: boolean;
  consentRecorded: boolean;
  ehrInstance: EhrSource;
}

export interface AppointmentRecord {
  id: string;
  provider: string;
  specialty: string;
  dateTime: string;
  location: string;
  ehrSource: EhrSource;
  status: 'Confirmed' | 'Pending' | 'Cancelled' | 'Rescheduled';
  isPrimary?: boolean;
  verificationSource?: string;
}

export interface PrescriptionRefill {
  id: string;
  medication: string;
  dosageNote: string;
  pharmacy: string;
  status: string;
  lastUpdated: string;
}

export interface BillingStatement {
  id: string;
  visitDate: string;
  provider: string;
  serviceSummary: string;
  totalCharge: number;
  insuranceAdjustment: number;
  patientResponsibility: number;
  status: 'Outstanding' | 'Under Review' | 'Paid';
}

export interface InsuranceEligibility {
  payer: string;
  memberId: string;
  status: 'Active' | 'Inactive';
  coveragePeriod: string;
  lastVerified: string;
}

export interface PriorAuthorization {
  id: string;
  procedure: string;
  status: string;
  missingItem: string;
  nextAction: string;
  lastUpdated: string;
}

export interface ReferralRecord {
  id: string;
  referringProvider: string;
  receivingDepartment: string;
  status: 'Sent' | 'Received' | 'Scheduling Team Review' | 'Scheduled';
  reviewStatus: string;
  expectedNextAction: string;
}

export interface ResolutionLedgerItem {
  id: string;
  category: string;
  summary: string;
  verifiedBy: string;
  timestamp: string;
  autonomy: AutonomyLevel;
}

export interface EpisodeTranscriptLine {
  sender: 'patient' | 'ai' | 'staff' | 'system';
  senderName: string;
  timestamp: string;
  text: string;
}

export interface EpisodeHistoryItem {
  id: string;
  dayLabel: string;
  dateLabel: string;
  channel: 'SMS' | 'IVR / Voice' | 'Chatbot (Web)' | 'SMS + Voice (Concurrent)';
  topic: string;
  aiSummary: string;
  outcome: string;
  status: 'Verified Resolved' | 'Open Follow-Up' | 'Active Now';
  contextCarried: string;
  transcript: EpisodeTranscriptLine[];
}

export interface VerificationReceipt {
  id: string;
  title: string;
  whatWasDone: string;
  confirmedBy: string;
  timestamp: string;
}

export type SecureDocumentType =
  | 'Insurance Card'
  | 'Referral Letter'
  | 'Prescription'
  | 'Medical Report'
  | 'Consent Form'
  | 'Government ID';

export interface SecureDocLinkRequest {
  tokenId: string;
  url: string;
  mode: 'verified_patient' | 'new_patient_registration';
  workflowTitle: string;
  requiredDocTypes: SecureDocumentType[];
  allowedFormats: string;
  mandatoryFieldLabel: string;
  instructions: string;
  reusedIdentity: boolean;
  completed?: boolean;
}

export interface SubmittedDocument {
  id: string;
  docType: SecureDocumentType;
  fileName: string;
  format: string;
  sizeLabel: string;
  workflowContext: string;
  mandatoryFieldLabel: string;
  mandatoryFieldValue: string;
  validationStatus: 'Validated & Complete' | 'Pending Review';
  uploadedAt: string;
  channelIssued: Channel;
  securityToken: string;
}

export interface AuthSessionState {
  sessionId: string;
  authenticated: boolean;
  verifiedOnceInSession: boolean;
  verificationMethod: string;
  verifiedAt: string;
  expiresInMinutes: number;
  stepUpRequired: boolean;
  stepUpReason?: string;
  reusedCount: number;
  knownProfileFields: string[];
}

export interface QuickReplyOption {
  id: string;
  label: string;
  actionType: string;
  payload?: Record<string, string>;
  variant?: 'primary' | 'secondary' | 'danger';
}

export interface BackendStep {
  id: string;
  label: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  timestamp?: string;
  detail?: string;
  autonomy?: AutonomyLevel;
}

export interface ChatMessage {
  id: string;
  sender: 'patient' | 'ai' | 'system' | 'staff';
  senderName: string;
  channel: Channel;
  timestamp: string;
  text: string;
  autonomy?: AutonomyLevel;
  options?: QuickReplyOption[];
  appointmentCardId?: string;
  billingCardId?: string;
  eligibilityCard?: boolean;
  referralCardId?: string;
  pharmacyCardId?: string;
  handoffCardId?: string;
  episodeHistoryCard?: boolean;
  secureDocLink?: SecureDocLinkRequest;
  verificationReceipt?: VerificationReceipt;
  emergencyBanner?: boolean;
  backendSteps?: BackendStep[];
}

export interface ApiLogEntry {
  id: string;
  timestamp: string;
  method: 'GET' | 'POST';
  endpoint: string;
  adapter: string;
  correlationId: string;
  idempotencyKey: string;
  executionStatus: '200 OK' | '201 Created' | '409 Conflict' | '504 Gateway Timeout' | '403 Blocked';
  verificationResult: 'Verified' | 'Pending' | 'Failed' | 'N/A';
  durationMs: number;
  requestPayload: Record<string, unknown>;
  responsePayload: Record<string, unknown>;
}

export interface WorkflowInstance {
  id: string;
  patientId: string;
  patientName: string;
  clinicSite: string;
  ehrSource: EhrSource;
  category: WorkflowCategory;
  state: WorkflowState;
  channel: Channel;
  priority: Priority;
  autonomy: AutonomyLevel;
  waitTimeMinutes: number;
  assignedAgent: string;
  startedAt: string;
  updatedAt: string;
  actionsAttempted: string[];
  ehrResponses: string[];
  unresolvedIssue?: string;
  reasonForEscalation?: string;
  recommendedNextAction: string;
  aiSummary: string;
  slaTarget: string;
  verifiedResolution: boolean;
  resolutionSeconds?: number;
}

export interface SamplingAuditItem {
  id: string;
  workflowId: string;
  patientName: string;
  category: WorkflowCategory;
  ehrSource: EhrSource;
  actionSummary: string;
  timestamp: string;
  verificationCheck: string;
  auditStatus: 'Pending Sample Review' | 'Audit Approved' | 'Flagged for Calibration';
}

export interface QueueItem {
  id: string;
  patientId: string;
  patientName: string;
  phone?: string;
  clinicSite: string;
  ehrSource: EhrSource;
  requestCategory: WorkflowCategory;
  channel: Channel;
  concurrentChannels?: Channel[];
  status: WorkflowState;
  priority: Priority;
  autonomy: AutonomyLevel;
  waitTime: string;
  assignedAgent: string;
  workflowId: string;
  isPrimaryDemo?: boolean;
  summary: string;
  voiceWarmTransfer?: {
    ccaasId: string;
    smsGapHours: number;
    matchedIntent?: string;
    routedDepartment?: string;
    voiceSummary: string;
    carriedContext: string[];
    voiceTranscript?: EpisodeTranscriptLine[];
  };
  escalationContext?: {
    reason: string;
    context: string;
    statementRetrieved?: string;
    invoiceStatus?: string;
    paymentAdjustmentAttempted?: string;
    recommendedNextAction: string;
    sla: string;
  };
  auditTrail: Array<{
    timestamp: string;
    actor: string;
    action: string;
    detail: string;
  }>;
  staffMessages?: Array<{
    id: string;
    sender: 'patient' | 'ai' | 'system' | 'staff';
    senderName: string;
    timestamp: string;
    text: string;
  }>;
  previousInteractions?: EpisodeHistoryItem[];
}

export interface PlatformState {
  patient: PatientProfile;
  activeChannel: 'SMS' | 'Web Chat' | 'Voice';
  appointments: AppointmentRecord[];
  availableAlternativeSlots: Array<{
    id: string;
    dateTime: string;
    provider: string;
    location: string;
    ehrSource: EhrSource;
  }>;
  refill: PrescriptionRefill;
  billing: BillingStatement;
  eligibility: InsuranceEligibility;
  priorAuth: PriorAuthorization;
  referral: ReferralRecord;
  resolutionLedger: ResolutionLedgerItem[];
  episodeHistory: EpisodeHistoryItem[];
  waitlistStatus: {
    position: number;
    specialty: string;
    reasonForWait: string;
    whatIsBeingDone: string;
    notificationPlan: string;
  };
  messages: ChatMessage[];
  workflows: WorkflowInstance[];
  queue: QueueItem[];
  samplingAudits: SamplingAuditItem[];
  apiLogs: ApiLogEntry[];
  activeExecutionSteps: BackendStep[];
  authSession: AuthSessionState;
  submittedDocuments: SubmittedDocument[];
  activeSecureDocModal: SecureDocLinkRequest | null;
  scenarioFlags: {
    slotUnavailableNextAttempt: boolean;
    emergencyHalted: boolean;
    voiceFallbackTriggered: boolean;
    activeCallConnected: boolean;
    dualChannelSmsAndVoice: boolean;
    multiDayReturnSimulated: boolean;
    aniUnverified: boolean;
    newPatientMode: boolean;
    incomingCallRinging?: {
      fromNumber: string;
      department: string;
      agentName: string;
    } | null;
  };
  selectedStaffQueueId: string;
}
