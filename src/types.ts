/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Role =
  | 'SYSTEM_ADMIN' | 'SUPER_ADMIN' | 'BRANCH_ADMIN' | 'EQUB_MANAGER'
  | 'ACCOUNTANT' | 'AUDITOR' | 'CSO' | 'COMPLIANCE_OFFICER'
  | 'MEMBER' | 'GUEST';

export type MemberLifecycleState =
  | 'PENDING_REGISTRATION' | 'PENDING_KYC' | 'KYC_UNDER_REVIEW'
  | 'AWAITING_KYC_RESUBMIT' | 'KYC_REJECTED' | 'BRANCH_TRANSFER_PENDING'
  | 'ACTIVE' | 'SUSPENDED' | 'REACTIVATED' | 'CLOSED' | 'PENDING_DELETION';

export type PaymentIntentStatus =
  | 'AWAITING_MEMBER_PROOF' | 'PENDING_REVIEW' | 'AWAITING_MEMBER_RESUBMIT'
  | 'ESCALATED' | 'PARTIALLY_PAID' | 'APPROVED' | 'REJECTED' | 'REVERSED'
  | 'PENDING_VERIFICATION';

export type ReviewDecision = 'APPROVE' | 'REJECT' | 'REQUEST_INFO' | 'ESCALATE' | 'ESCALATE_TO_SENIOR_COMPLIANCE' | 'ESCALATE_TO_CEO';

export type DocumentType =
  | 'FAYDA_NATIONAL_ID' | 'ETHIOPIAN_NATIONAL_ID' | 'KEBELE_ID'
  | 'ETHIOPIAN_PASSPORT' | 'FOREIGN_PASSPORT' | 'OTHER_APPROVED';

export type EqubType = 'WEEKLY_PREMIUM' | 'MONTHLY_CORPORATE' | 'CUSTOM';

export interface User {
  id: string;
  fullName: string;
  fullNameAm?: string;
  phone: string;
  email: string;
  role: Role;
  branchId?: string;
  lifecycle: MemberLifecycleState;
  kycSubmissionId?: string;
  createdAt: string;
  boaAccount?: string;
  occupation?: string;
  dateOfBirth?: string;
  gender?: 'FEMALE' | 'MALE' | 'OTHER' | 'UNDISCLOSED';
  attributes?: Record<string, boolean | string | number>;
  passwordHash?: string;
  salt?: string;
}

export interface KYCSubmission {
  id: string;
  memberId: string;
  documentType: DocumentType;
  documentFrontPath: string;
  documentBackPath?: string;
  addressProofPath?: string;
  status: 'PENDING_REVIEW' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'REQUEST_RESUBMIT';
  assignedReviewerId?: string;
  lockExpiresAt?: string;
  slaDueAt: string;
  submittedAt: string;
  reviewedAt?: string;
  amlRiskScore?: 'LOW' | 'MEDIUM' | 'HIGH';
  escalatedTo?: 'SENIOR_COMPLIANCE' | 'CEO';
  escalationDueAt?: string;
}

export interface KYCReviewDecisionRecord {
  id: string;
  kycSubmissionId: string;
  reviewerId: string;
  decision: ReviewDecision | 'REQUEST_RESUBMIT';
  reasonCode?: string;
  reasonText: string;
  decidedAt: string;
}

export interface Equb {
  id: string;
  name: string;
  nameAm: string;
  type: EqubType;
  branchId: string;
  managerId: string;
  minContribution: number;
  cyclePayout: number;
  maxMembers: number;
  currentMembers: number;
  status: 'DRAFT' | 'ENROLLING' | 'ACTIVE' | 'COMPLETED';
  currentRound: number;
  totalRounds: number;
  administratorLotCpoRef: string;
  quorumPercent: number;
  nextDrawAt: string;
}

export interface Contribution {
  id: string;
  equbId: string;
  memberId: string;
  round: number;
  expectedAmount: number;
  dueDate: string;
  status: 'PENDING' | 'PAID' | 'LATE' | 'DEFAULTED';
  paymentIntentId?: string;
}

export interface PaymentIntent {
  id: string;
  contributionId: string;
  memberId: string;
  idempotencyKey: string;
  adapterName: string;
  status: PaymentIntentStatus;
  expectedAmount: number;
  expectedAccountRef: string;
  createdAt: string;
  updatedAt: string;
  proof?: PaymentProof;
  slaDueAt?: string;
  legalHold: boolean;
  effectiveDate?: string;
  reversalDepth?: number;
  outageWindowId?: string;
}

export interface PaymentProof {
  ftReference: string;
  transferDateTime: string;
  transferredAmount: number;
  senderLast4: string;
  channelUsed: 'BOA_MOBILE' | 'BOA_WEB' | 'BOA_USSD' | 'TELEBIRR' | 'CHAPA' | 'SANTIMPAY' | 'ARIFPAY' | 'CBE_BIRR' | 'OTHER';
  proofAttachmentPath: string;
  proofSha256: string;
  submittedAt: string;
}

export interface PaymentReviewQueueEntry {
  id: string;
  paymentIntentId: string;
  branchId: string;
  assignedReviewerId?: string;
  lockExpiresAt?: string;
  slaDueAt: string;
  priority: 'NORMAL' | 'AMBER' | 'RED';
  createdAt: string;
}

export interface PaymentReviewDecisionRecord {
  id: string;
  paymentIntentId: string;
  reviewerId: string;
  reviewerRole: Role;
  decision: ReviewDecision;
  reasonCode?: string;
  reasonText: string;
  decidedAt: string;
  checksum: string;
}

// ─── Microfinance Engine Types ───────────────────────────────────────────────

export type LoanStatus =
  | 'PENDING_ASSESSMENT' | 'ASSESSED' | 'APPROVED' | 'ACTIVE'
  | 'REPAID' | 'DEFAULTED' | 'REJECTED' | 'RESTRUCTURED';

export type SavingsStatus = 'ACTIVE' | 'DORMANT' | 'CLOSED';

export type InterestMethod = 'FLAT' | 'DECLINING_BALANCE' | 'EIR';

export interface LoanScheduleEntry {
  installmentNo: number;
  dueDate: string;
  principal: number;
  interest: number;
  totalDue: number;
  paidAt?: string;
  status: 'PENDING' | 'PAID' | 'OVERDUE';
}

export interface Loan {
  id: string;
  memberId: string;
  branchId: string;
  appliedAt: string;
  amount: number;
  interestRatePercent: number;
  interestMethod: InterestMethod;
  termMonths: number;
  purpose: string;
  status: LoanStatus;
  creditScore: number;
  disbursedAt?: string;
  disbursedVia?: string; // tx_ref
  totalRepaid: number;
  schedule: LoanScheduleEntry[];
  assessorId?: string;
  assessedAt?: string;
  assessmentNotes?: string;
  darId?: string;
}

export interface SavingsAccount {
  id: string;
  memberId: string;
  branchId: string;
  status: SavingsStatus;
  balance: number;
  currency: 'ETB';
  openedAt: string;
  lastTransactionAt?: string;
  isDormant: boolean;
}

export interface SavingsTransaction {
  id: string;
  savingsAccountId: string;
  memberId: string;
  type: 'DEPOSIT' | 'WITHDRAWAL' | 'INTEREST_CREDIT';
  amount: number;
  chapaRef?: string;
  postedAt: string;
  postedBy: string;
  note?: string;
}

// ─── Ledger ───────────────────────────────────────────────────────────────────

export interface LedgerEntry {
  id: string;
  type: 'CONTRIBUTION_RECEIVED' | 'DISBURSEMENT' | 'CAPITAL_LEVY' | 'PLATFORM_FEE' | 'SELEME_SPLIT' | 'LOAN_DISBURSEMENT' | 'LOAN_REPAYMENT' | 'SAVINGS_DEPOSIT' | 'SAVINGS_WITHDRAWAL';
  amount: number;
  effectiveDate?: string;
  contributionId?: string;
  equbId?: string;
  memberId?: string;
  reviewDecisionId?: string;
  postedAt: string;
  postedBy: string;
}

export interface AuditLogEntry {
  id: string;
  category: string;
  actorId: string;
  actorRole: Role;
  action: string;
  targetType?: string;
  targetId?: string;
  metadata: Record<string, any>;
  timestamp: string;
  severity: 'INFO' | 'WARN' | 'CRITICAL';
  checksum: string;
}

export interface AdapterRegistration {
  name: string;
  type: 'PAYMENT' | 'IDENTITY' | 'NOTIFICATION';
  mode: 'MANUAL' | 'AUTOMATED' | 'HYBRID';
  isPermanent: boolean;
  isEnabled: boolean;
  lastHealthCheckAt: string;
  lastHealthStatus: 'OK' | 'FAILED' | 'DEGRADED';
  implementationClass: string;
}

export interface DataSubjectRequest {
  id: string;
  memberId: string;
  requestType: 'ACCESS' | 'RECTIFICATION' | 'ERASURE' | 'EXPORT';
  status: 'FILED' | 'IN_REVIEW' | 'FULFILLED' | 'REJECTED';
  filedAt: string;
  dueAt: string;
  fulfilledAt?: string;
  legalHoldOverride: boolean;
}

export interface BranchTransfer {
  id: string;
  memberId: string;
  fromBranchId: string;
  toBranchId: string;
  status: 'REQUESTED' | 'APPROVED' | 'REJECTED' | 'COMPLETED';
  requestedAt: string;
  approvedBy?: string;
  completedAt?: string;
}

export interface ReviewReversal {
  id: string;
  targetType: 'KYC' | 'PAYMENT';
  targetId: string;
  requestedBy: string;
  coApprovedBy?: string;
  reasonText: string;
  status: 'REQUESTED' | 'CO_APPROVED' | 'REJECTED' | 'APPLIED';
  createdAt: string;
  chainDepth: number;
}

export interface AdvanceCreditBalance {
  id: string;
  memberId: string;
  contributionId?: string;
  balance: number;
  currency: 'ETB';
  effectiveDate: string;
  updatedAt: string;
}

export interface OutageWindow {
  id: string;
  adapterName: string;
  startedAt: string;
  endedAt?: string;
  verifiedBy: string;
  penaltyWaiverEligible: boolean;
}

export interface SelemeBid {
  id: string;
  equbId: string;
  cycleNumber: number;
  memberId: string;
  bidPercent: number;
  timestamp: string;
  flagged: boolean; // true if >= 12%
}

export interface Dispute {
  id: string;
  memberId: string;
  category: 'PAYMENT' | 'KYC' | 'SELEME' | 'DRAW' | 'OTHER';
  status: 'OPEN' | 'RESOLVED';
  tier: 1 | 2 | 3 | 4; // 1: CSO, 2: Compliance, 3: Tribunal, 4: Arbitration (Legal Hold)
  description: string;
  createdAt: string;
  resolvedAt?: string;
  resolutionNotes?: string;
  legalHoldApplied: boolean;
}

export interface BoardResolution {
  id: string;
  title: string;
  description: string;
  passedDate: string;
  implementedDate?: string;
  impact: 'CONFIG_CHANGE' | 'MANUAL_FAILSAFE_TOGGLE' | 'CHAPA_EXCEPTION' | 'OTHER';
  signatures: string[];
}

export interface ChapaTransaction {
  id: string;
  paymentIntentId: string;
  tx_ref: string;
  chapa_status: 'pending' | 'success' | 'failed';
  verified_amount: number;
  currency: 'ETB';
  bank_code?: string;
  payment_method?: string;
  raw_verify_payload: Record<string, any>;
  verified_at?: string;
  created_at: string;
}

export interface ChapaWebhookEvent {
  id: string;
  event_type: 'charge.success' | 'charge.failed';
  signature_valid: boolean;
  tx_ref: string;
  payload_sha256: string;
  quarantined: boolean;
  quarantine_reason?: string;
  received_at: string;
}

export interface LegalHold {
  id: string;
  targetType: 'MEMBER' | 'PAYMENT' | 'KYC' | 'DISPUTE';
  targetId: string;
  reason: string;
  appliedBy: string;
  appliedAt: string;
  releasedAt?: string;
}

export interface Branch {
  id: string;
  name: string;
  city: string;
  managerId: string;
}

export interface Notification {
  id: string;
  userId: string;
  template: string;
  title: string;
  body: string;
  channel: 'IN_APP' | 'SMS' | 'EMAIL';
  read: boolean;
  createdAt: string;
}

export type Permission =
  | 'view_dashboard'
  | 'view_members' | 'create_member' | 'view_own_profile'
  | 'view_kyc_queue' | 'decide_kyc' | 'view_kyc_readonly'
  | 'view_equbs' | 'create_equb' | 'manage_equb' | 'enroll_equb'
  | 'view_contributions' | 'submit_payment_proof'
  | 'view_payment_queue' | 'decide_payment' | 'view_payment_readonly'
  | 'view_ledger' | 'view_capital_fund'
  | 'execute_draw' | 'view_draw'
  | 'submit_dar' | 'approve_dar_cfo' | 'approve_dar_ceo'
  | 'view_audit_log' | 'view_legal_holds' | 'manage_legal_holds'
  | 'view_seleme' | 'place_seleme_bid'
  | 'view_reports' | 'view_manual_ops_dashboard'
  | 'view_adapter_registry' | 'toggle_adapter'
  | 'view_disputes' | 'manage_disputes' | 'open_dispute'
  | 'view_notifications'
  | 'manage_dsr' | 'manage_branch_transfers' | 'reverse_reviews'
  | 'manage_board_resolutions' | 'operate_kill_switch' | 'manage_roles'
  | 'view_savings' | 'manage_savings' | 'view_loans' | 'apply_loan' | 'manage_loans' | 'toggle_mfi_flag';

export const RBAC: Record<Role, Permission[]> = {
  SYSTEM_ADMIN: [
    'view_dashboard', 'view_members', 'view_equbs', 'view_ledger',
    'view_audit_log', 'view_adapter_registry', 'toggle_adapter',
    'view_manual_ops_dashboard', 'view_reports', 'view_notifications',
    'view_payment_readonly', 'view_kyc_readonly',
  ],
  SUPER_ADMIN: [
    'view_dashboard', 'view_members', 'create_member', 'view_equbs', 'create_equb',
    'manage_equb', 'view_contributions', 'view_payment_queue', 'decide_payment',
    'view_kyc_queue', 'view_ledger', 'view_capital_fund', 'view_audit_log',
    'view_legal_holds', 'manage_legal_holds', 'view_seleme', 'execute_draw',
    'view_draw', 'view_reports', 'view_manual_ops_dashboard', 'view_disputes',
    'manage_disputes', 'view_adapter_registry', 'view_notifications',
    'manage_dsr', 'manage_branch_transfers', 'reverse_reviews',
    'manage_board_resolutions', 'operate_kill_switch', 'manage_roles',
    'toggle_mfi_flag', 'manage_loans',
  ],
  BRANCH_ADMIN: [
    'view_dashboard', 'view_members', 'create_member', 'view_equbs',
    'manage_equb', 'view_contributions', 'view_payment_queue', 'decide_payment',
    'view_ledger', 'view_reports', 'view_disputes', 'manage_disputes',
    'view_notifications', 'view_seleme', 'view_draw',
  ],
  EQUB_MANAGER: [
    'view_dashboard', 'view_members', 'view_equbs', 'manage_equb',
    'view_contributions', 'view_seleme', 'execute_draw', 'view_draw',
    'view_notifications', 'view_disputes',
  ],
  ACCOUNTANT: [
    'view_dashboard', 'view_payment_queue', 'decide_payment', 'view_ledger',
    'view_contributions', 'submit_dar', 'view_capital_fund', 'view_reports',
    'view_notifications', 'view_audit_log', 'manage_loans',
  ],
  AUDITOR: [
    'view_dashboard', 'view_audit_log', 'view_ledger', 'view_capital_fund',
    'view_members', 'view_equbs', 'view_legal_holds', 'view_reports',
    'view_payment_readonly', 'view_kyc_readonly', 'view_notifications',
  ],
  CSO: [
    'view_dashboard', 'view_members', 'view_payment_readonly', 'view_kyc_readonly',
    'view_disputes', 'manage_disputes', 'view_notifications',
  ],
  COMPLIANCE_OFFICER: [
    'view_dashboard', 'view_members', 'view_kyc_queue', 'decide_kyc',
    'view_audit_log', 'view_legal_holds', 'manage_legal_holds',
    'view_payment_readonly', 'view_manual_ops_dashboard', 'view_notifications',
    'manage_dsr', 'reverse_reviews',
  ],
  MEMBER: [
    'view_dashboard', 'view_own_profile', 'view_equbs', 'enroll_equb',
    'view_contributions', 'submit_payment_proof', 'view_seleme', 'place_seleme_bid',
    'view_draw', 'open_dispute', 'view_notifications',
    'view_savings', 'manage_savings', 'view_loans', 'apply_loan',
  ],
  GUEST: ['view_dashboard'],
};

export const ROLE_LABELS: Record<Role, string> = {
  SYSTEM_ADMIN: 'System Administrator',
  SUPER_ADMIN: 'Super Administrator',
  BRANCH_ADMIN: 'Branch Administrator',
  EQUB_MANAGER: 'Equb Manager',
  ACCOUNTANT: 'Principal Accountant',
  AUDITOR: 'External Auditor',
  CSO: 'Customer Service Officer',
  COMPLIANCE_OFFICER: 'Compliance Officer',
  MEMBER: 'Member',
  GUEST: 'Guest',
};

export interface DisbursementProposal {
  id: string;
  equbId: string;
  equbName: string;
  round: number;
  winnerId: string;
  winnerName: string;
  amount: number;
  boaEscrowAccount: string;
  createdAt: string;
  status: 'PENDING_ACCOUNTANT' | 'PENDING_CFO_FIDO2' | 'PENDING_CEO_FIDO2' | 'APPROVED_DISBURSED' | 'EMERGENCY_OVERRIDDEN';
  signatures: {
    accountant?: { signedBy: string; timestamp: string; method: string };
    cfo?: { signedBy: string; timestamp: string; method: string };
    ceo?: { signedBy: string; timestamp: string; method: string };
  };
  delegationActive: boolean;
}

export interface AppState {
  currentUserId: string;
  users: User[];
  branches: Branch[];
  kycSubmissions: KYCSubmission[];
  kycDecisions: KYCReviewDecisionRecord[];
  equbs: Equb[];
  contributions: Contribution[];
  paymentIntents: PaymentIntent[];
  paymentQueue: PaymentReviewQueueEntry[];
  paymentDecisions: PaymentReviewDecisionRecord[];
  ledger: LedgerEntry[];
  auditLog: AuditLogEntry[];
  adapters: AdapterRegistration[];
  notifications: Notification[];
  disbursementProposals: DisbursementProposal[];
  routingPolicy?: 'ALWAYS_MANUAL' | 'POLICY_BASED';
  automatedAdapterStatus?: 'ONLINE' | 'OUTAGE';
  dataSubjectRequests?: DataSubjectRequest[];
  branchTransfers?: BranchTransfer[];
  reviewReversals?: ReviewReversal[];
  advanceCreditBalances?: AdvanceCreditBalance[];
  outageWindows?: OutageWindow[];
  boardResolutions?: BoardResolution[];
  legalHolds?: LegalHold[];
  selemeBids?: SelemeBid[];
  disputes?: Dispute[];
  chapaTransactions?: ChapaTransaction[];
  webhookEvents?: ChapaWebhookEvent[];
  // Microfinance Engine (FR-16) — NBE activation-gated
  mfiActive: boolean;
  savingsAccounts?: SavingsAccount[];
  savingsTransactions?: SavingsTransaction[];
  loans?: Loan[];
}

export type Action =
  | { type: 'SET_USER'; userId: string }
  | { type: 'REGISTER_USER'; user: User }
  | { type: 'SUBMIT_PAYMENT_PROOF'; contributionId: string; proof: Omit<PaymentProof, 'proofSha256' | 'submittedAt' | 'proofAttachmentPath'> & { proofAttachmentPath?: string } }
  | { type: 'DECIDE_PAYMENT'; paymentIntentId: string; decision: ReviewDecision; reasonCode?: string; reasonText: string; reviewerId: string }
  | { type: 'LOCK_PAYMENT'; queueId: string; reviewerId: string }
  | { type: 'SUBMIT_KYC'; memberId: string; documentType: DocumentType; documentFrontPath: string; documentBackPath?: string }
  | { type: 'DECIDE_KYC'; kycId: string; decision: 'APPROVE' | 'REJECT' | 'REQUEST_RESUBMIT'; reasonCode?: string; reasonText: string; reviewerId: string }
  | { type: 'LOCK_KYC'; kycId: string; reviewerId: string }
  | { type: 'TOGGLE_ADAPTER'; name: string; enable: boolean; boardResolutionRef?: string }
  | { type: 'EXECUTE_DRAW'; equbId: string; winnerId?: string; payoutAmount?: number; proofHash?: string; darId?: string }
  | { type: 'ADD_AUDIT'; entry: Omit<AuditLogEntry, 'id' | 'checksum'> }
  | { type: 'NOTIFY'; userId: string; template: string; title: string; body: string }
  | { type: 'SIGN_DAR'; darId: string; targetRole: 'accountant' | 'cfo' | 'ceo'; signedBy: string; timestamp: string; method: string; nextStatus: 'PENDING_ACCOUNTANT' | 'PENDING_CFO_FIDO2' | 'PENDING_CEO_FIDO2' | 'APPROVED_DISBURSED' | 'EMERGENCY_OVERRIDDEN' }
  | { type: 'OVERRIDE_DAR'; darId: string; signedBy: string; timestamp: string; method: string }
  | { type: 'SET_ROUTING_POLICY'; policy: 'ALWAYS_MANUAL' | 'POLICY_BASED' }
  | { type: 'SET_AUTOMATED_STATUS'; status: 'ONLINE' | 'OUTAGE' }
  | { type: 'ENROLL_EQUB'; memberId: string; equbId: string }
  | { type: 'CREATE_EQUB'; equb: Omit<Equb, 'id' | 'currentMembers' | 'currentRound'> }
  | { type: 'FILE_DSR'; memberId: string; requestType: DataSubjectRequest['requestType'] }
  | { type: 'FULFILL_DSR'; requestId: string; actorId: string }
  | { type: 'REQUEST_BRANCH_TRANSFER'; memberId: string; toBranchId: string; actorId: string }
  | { type: 'APPROVE_BRANCH_TRANSFER'; transferId: string; actorId: string }
  | { type: 'REQUEST_REVIEW_REVERSAL'; targetType: ReviewReversal['targetType']; targetId: string; actorId: string; reasonText: string }
  | { type: 'REGISTER_BOARD_RESOLUTION'; reference: string; subject: string; approvedBy: string[] }
  | { type: 'KILL_SWITCH_MANUAL'; actorId: string; boardResolutionRef: string }
  | { type: 'INIT_CHAPA_TX'; intentId: string; tx_ref: string; amount: number; paymentMethod?: string }
  | { type: 'VERIFY_CHAPA_TX'; tx_ref: string; payload: Record<string, any> }
  | { type: 'SIMULATE_CHAPA_WEBHOOK'; payload: Record<string, any>; isValidSignature: boolean }
  // Microfinance Engine Actions
  | { type: 'TOGGLE_MFI_FLAG'; active: boolean; actorId: string }
  | { type: 'DEPOSIT_SAVINGS'; memberId: string; amount: number; chapaRef?: string }
  | { type: 'WITHDRAW_SAVINGS'; memberId: string; amount: number; chapaRef?: string }
  | { type: 'APPLY_LOAN'; memberId: string; amount: number; interestRatePercent: number; interestMethod: InterestMethod; termMonths: number; purpose: string }
  | { type: 'ASSESS_LOAN'; loanId: string; assessorId: string; decision: 'APPROVE' | 'REJECT'; notes: string }
  | { type: 'REPAY_LOAN'; loanId: string; installmentNo: number; amount: number; chapaRef?: string }
  // Remaining Modules Actions
  | { type: 'PLACE_SELEME_BID'; memberId: string; equbId: string; cycleNumber: number; bidPercent: number }
  | { type: 'RESOLVE_SELEME'; equbId: string; cycleNumber: number }
  | { type: 'FILE_DISPUTE'; memberId: string; category: Dispute['category']; description: string }
  | { type: 'ESCALATE_DISPUTE'; disputeId: string; targetTier: Dispute['tier'] }
  | { type: 'RESOLVE_DISPUTE'; disputeId: string; resolutionNotes: string }
  | { type: 'RECORD_RESOLUTION'; resolution: Omit<BoardResolution, 'id'> };
