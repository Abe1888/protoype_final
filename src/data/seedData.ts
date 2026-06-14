/**
 * seedData.ts
 * Rich dummy data for the Lakeview Prototype.
 * No database needed — everything is pre-seeded here.
 */
import type { AppState } from '../types';

const now = () => new Date().toISOString();
const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();
const hoursFromNow = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();
const daysAgo = (d: number) => hoursAgo(d * 24);

function ck() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

export const SEED_STATE: AppState = {
  currentUserId: 'u_superadmin_01',
  routingPolicy: 'ALWAYS_MANUAL',
  automatedAdapterStatus: 'ONLINE',
  mfiActive: false, // NBE license gate (FR-16.5) — toggle via Platform Settings

  branches: [
    { id: 'br_dessie',   name: 'Dessie Main Branch',   city: 'Dessie',   managerId: 'u_branch_admin_01' },
    { id: 'br_bishoftu', name: 'Bishoftu City Branch',  city: 'Bishoftu', managerId: 'u_branch_admin_01' },
    { id: 'br_addis',    name: 'Addis Ababa HQ Branch', city: 'Addis Ababa', managerId: 'u_superadmin_01' },
  ],

  users: [
    // Staff
    {
      id: 'u_superadmin_01', fullName: 'Abebaw Tadesse', fullNameAm: 'አበባው ታደሰ',
      phone: '+251911000001', email: 'admin@admin.com',
      role: 'SUPER_ADMIN', lifecycle: 'ACTIVE', createdAt: daysAgo(180),
      branchId: 'br_addis', occupation: 'CEO & Founder',
    },
    {
      id: 'u_compliance_01', fullName: 'Hiwot Girma', fullNameAm: 'ሕይወት ግርማ',
      phone: '+251922000002', email: 'hiwot.girma@lakeview.et',
      role: 'COMPLIANCE_OFFICER', lifecycle: 'ACTIVE', createdAt: daysAgo(120),
      branchId: 'br_dessie', occupation: 'Compliance Officer',
    },
    {
      id: 'u_accountant_01', fullName: 'Dawit Bekele', fullNameAm: 'ዳዊት በቀለ',
      phone: '+251933000003', email: 'dawit.bekele@lakeview.et',
      role: 'ACCOUNTANT', lifecycle: 'ACTIVE', createdAt: daysAgo(90),
      branchId: 'br_addis', occupation: 'Principal Accountant',
    },
    {
      id: 'u_branch_admin_01', fullName: 'Selam Haile', fullNameAm: 'ሰላም ኃይሌ',
      phone: '+251944000004', email: 'selam.haile@lakeview.et',
      role: 'BRANCH_ADMIN', lifecycle: 'ACTIVE', createdAt: daysAgo(150),
      branchId: 'br_dessie', occupation: 'Branch Manager',
    },
    {
      id: 'u_equb_mgr_01', fullName: 'Meron Tadesse', fullNameAm: 'ሜሮን ታደሰ',
      phone: '+251966000006', email: 'meron.tadesse@lakeview.et',
      role: 'EQUB_MANAGER', lifecycle: 'ACTIVE', createdAt: daysAgo(80),
      branchId: 'br_addis', occupation: 'Equb Manager',
    },
    {
      id: 'u_sysadmin_01', fullName: 'Yosef Alemu', fullNameAm: 'ዮሴፍ አለሙ',
      phone: '+251911000002', email: 'yosef.alemu@lakeview.et',
      role: 'SYSTEM_ADMIN', lifecycle: 'ACTIVE', createdAt: daysAgo(180),
      branchId: 'br_addis', occupation: 'Systems Administrator',
    },
    {
      id: 'u_auditor_01', fullName: 'Fasika Demissie', fullNameAm: 'ፋሲካ ደምሴ',
      phone: '+251911000003', email: 'fasika.demissie@lakeview.et',
      role: 'AUDITOR', lifecycle: 'ACTIVE', createdAt: daysAgo(100),
      branchId: 'br_addis', occupation: 'Internal Auditor',
    },
    {
      id: 'u_cso_01', fullName: 'Tigist Assefa', fullNameAm: 'ትዕግስት አሰፋ',
      phone: '+251911000004', email: 'tigist.assefa@lakeview.et',
      role: 'CSO', lifecycle: 'ACTIVE', createdAt: daysAgo(90),
      branchId: 'br_dessie', occupation: 'Customer Service Officer',
    },
    // Active Members
    {
      id: 'u_member_01', fullName: 'Almaz Worku', fullNameAm: 'አልማዝ ወርቁ',
      phone: '+251977001001', email: 'almaz.worku@gmail.com',
      role: 'MEMBER', lifecycle: 'ACTIVE', createdAt: daysAgo(60),
      branchId: 'br_dessie', occupation: 'Retail Merchant',
      boaAccount: '1000293847291', kycSubmissionId: 'kyc_001',
    },
    {
      id: 'u_member_02', fullName: 'Biruk Mesfin', fullNameAm: 'ቢሩክ መስፍን',
      phone: '+251977002002', email: 'biruk.mesfin@gmail.com',
      role: 'MEMBER', lifecycle: 'ACTIVE', createdAt: daysAgo(55),
      branchId: 'br_dessie', occupation: 'Teacher',
      boaAccount: '1000384729100', kycSubmissionId: 'kyc_002',
    },
    {
      id: 'u_member_03', fullName: 'Chaltu Negash', fullNameAm: 'ቻልቱ ነጋሽ',
      phone: '+251977003003', email: 'chaltu.negash@gmail.com',
      role: 'MEMBER', lifecycle: 'ACTIVE', createdAt: daysAgo(45),
      branchId: 'br_bishoftu', occupation: 'Government Employee',
      boaAccount: '1000847291003', kycSubmissionId: 'kyc_003',
    },
    {
      id: 'u_member_04', fullName: 'Dagmawi Solomon', fullNameAm: 'ዳግማዊ ሰለሞን',
      phone: '+251977004004', email: 'dagmawi.solomon@gmail.com',
      role: 'MEMBER', lifecycle: 'ACTIVE', createdAt: daysAgo(40),
      branchId: 'br_addis', occupation: 'Software Engineer',
      boaAccount: '1000293001004', kycSubmissionId: 'kyc_004',
    },
    {
      id: 'u_member_05', fullName: 'Eyerusalem Hailu', fullNameAm: 'ኢየሩሳሌም ኃይሉ',
      phone: '+251977005005', email: 'eyeru.hailu@gmail.com',
      role: 'MEMBER', lifecycle: 'PENDING_KYC', createdAt: daysAgo(10),
      branchId: 'br_dessie', occupation: 'Nurse',
    },
    {
      id: 'u_member_06', fullName: 'Fekadu Yilma', fullNameAm: 'ፈቃዱ ይልማ',
      phone: '+251977006006', email: 'fekadu.yilma@gmail.com',
      role: 'MEMBER', lifecycle: 'KYC_UNDER_REVIEW', createdAt: daysAgo(20),
      branchId: 'br_bishoftu', occupation: 'Farmer', kycSubmissionId: 'kyc_005',
    },
  ],

  equbs: [
    {
      id: 'equb_weekly_merkato_01',
      name: 'Merkato Weekly Premium',
      nameAm: 'መርካቶ ሳምንታዊ ፕሪሚዬም',
      type: 'WEEKLY_PREMIUM',
      branchId: 'br_addis',
      managerId: 'u_equb_mgr_01',
      minContribution: 5000,
      cyclePayout: 250000,
      maxMembers: 50,
      currentMembers: 4,
      status: 'ACTIVE',
      currentRound: 4,
      totalRounds: 50,
      administratorLotCpoRef: 'CPO-WKL-MRK-2025-001',
      quorumPercent: 80,
      nextDrawAt: hoursFromNow(48),
    },
    {
      id: 'equb_monthly_bishoftu_01',
      name: 'Bishoftu Monthly Corporate',
      nameAm: 'ቢሾፍቱ ወርሃዊ ኮርፖሬት',
      type: 'MONTHLY_CORPORATE',
      branchId: 'br_bishoftu',
      managerId: 'u_equb_mgr_01',
      minContribution: 25000,
      cyclePayout: 1500000,
      maxMembers: 60,
      currentMembers: 2,
      status: 'ENROLLING',
      currentRound: 1,
      totalRounds: 60,
      administratorLotCpoRef: 'CPO-MTH-BSF-2025-001',
      quorumPercent: 80,
      nextDrawAt: hoursFromNow(720),
    },
    {
      id: 'equb_dessie_custom_01',
      name: 'Dessie Community Savings',
      nameAm: 'ደሴ ማህበረሰብ ቁጠባ',
      type: 'CUSTOM',
      branchId: 'br_dessie',
      managerId: 'u_branch_admin_01',
      minContribution: 2000,
      cyclePayout: 100000,
      maxMembers: 50,
      currentMembers: 38,
      status: 'ACTIVE',
      currentRound: 12,
      totalRounds: 50,
      administratorLotCpoRef: 'CPO-CST-DSS-2024-007',
      quorumPercent: 75,
      nextDrawAt: hoursFromNow(168),
    },
  ],

  contributions: [
    { id: 'c_001', equbId: 'equb_weekly_merkato_01', memberId: 'u_member_01', round: 4, expectedAmount: 5000, dueDate: hoursFromNow(24), status: 'PENDING' },
    { id: 'c_002', equbId: 'equb_weekly_merkato_01', memberId: 'u_member_02', round: 4, expectedAmount: 5000, dueDate: hoursAgo(2), status: 'PAID', paymentIntentId: 'pi_001' },
    { id: 'c_003', equbId: 'equb_weekly_merkato_01', memberId: 'u_member_03', round: 4, expectedAmount: 5000, dueDate: hoursFromNow(12), status: 'PENDING' },
    { id: 'c_004', equbId: 'equb_weekly_merkato_01', memberId: 'u_member_04', round: 4, expectedAmount: 5000, dueDate: hoursAgo(48), status: 'LATE' },
    { id: 'c_005', equbId: 'equb_monthly_bishoftu_01', memberId: 'u_member_03', round: 1, expectedAmount: 25000, dueDate: hoursFromNow(360), status: 'PENDING' },
    { id: 'c_006', equbId: 'equb_dessie_custom_01',   memberId: 'u_member_01', round: 12, expectedAmount: 2000, dueDate: hoursAgo(5), status: 'PAID', paymentIntentId: 'pi_002' },
    // Historical paid contributions
    { id: 'c_h01', equbId: 'equb_weekly_merkato_01', memberId: 'u_member_01', round: 1, expectedAmount: 5000, dueDate: daysAgo(21), status: 'PAID' },
    { id: 'c_h02', equbId: 'equb_weekly_merkato_01', memberId: 'u_member_02', round: 1, expectedAmount: 5000, dueDate: daysAgo(21), status: 'PAID' },
    { id: 'c_h03', equbId: 'equb_weekly_merkato_01', memberId: 'u_member_01', round: 2, expectedAmount: 5000, dueDate: daysAgo(14), status: 'PAID' },
    { id: 'c_h04', equbId: 'equb_weekly_merkato_01', memberId: 'u_member_02', round: 2, expectedAmount: 5000, dueDate: daysAgo(14), status: 'PAID' },
    { id: 'c_h05', equbId: 'equb_weekly_merkato_01', memberId: 'u_member_01', round: 3, expectedAmount: 5000, dueDate: daysAgo(7), status: 'PAID' },
    { id: 'c_h06', equbId: 'equb_weekly_merkato_01', memberId: 'u_member_02', round: 3, expectedAmount: 5000, dueDate: daysAgo(7), status: 'PAID' },
  ],

  paymentIntents: [
    {
      id: 'pi_001', contributionId: 'c_002', memberId: 'u_member_02',
      idempotencyKey: 'idmp_biruk_round4', adapterName: 'manual-payment',
      status: 'APPROVED', expectedAmount: 5000,
      expectedAccountRef: 'BoA · 1000-EQUB-merkato · Round 4',
      createdAt: hoursAgo(3), updatedAt: hoursAgo(2), legalHold: false,
      proof: {
        ftReference: 'BOA-TXN-2026-0614-8473', transferDateTime: hoursAgo(3),
        transferredAmount: 5000, senderLast4: '7291',
        channelUsed: 'BOA_MOBILE', proofAttachmentPath: '/proofs/pi_001.jpg',
        proofSha256: ck(), submittedAt: hoursAgo(3),
      },
    },
    {
      id: 'pi_002', contributionId: 'c_006', memberId: 'u_member_01',
      idempotencyKey: 'idmp_almaz_dessie_r12', adapterName: 'manual-payment',
      status: 'APPROVED', expectedAmount: 2000,
      expectedAccountRef: 'BoA · 1000-EQUB-dessie · Round 12',
      createdAt: hoursAgo(6), updatedAt: hoursAgo(5), legalHold: false,
      proof: {
        ftReference: 'BOA-TXN-2026-0614-2910', transferDateTime: hoursAgo(6),
        transferredAmount: 2000, senderLast4: '3847',
        channelUsed: 'BOA_WEB', proofAttachmentPath: '/proofs/pi_002.jpg',
        proofSha256: ck(), submittedAt: hoursAgo(6),
      },
    },
    // Pending review items
    {
      id: 'pi_003', contributionId: 'c_001', memberId: 'u_member_01',
      idempotencyKey: 'idmp_almaz_merkato_r4', adapterName: 'manual-payment',
      status: 'PENDING_REVIEW', expectedAmount: 5000,
      expectedAccountRef: 'BoA · 1000-EQUB-merkato · Round 4',
      createdAt: hoursAgo(1), updatedAt: hoursAgo(1),
      slaDueAt: hoursFromNow(23), legalHold: false,
      proof: {
        ftReference: 'BOA-TXN-2026-0614-5522', transferDateTime: hoursAgo(1),
        transferredAmount: 5000, senderLast4: '3847',
        channelUsed: 'TELEBIRR', proofAttachmentPath: '/proofs/pi_003.jpg',
        proofSha256: ck(), submittedAt: hoursAgo(1),
      },
    },
  ],

  paymentQueue: [
    {
      id: 'prq_001', paymentIntentId: 'pi_003', branchId: 'br_addis',
      slaDueAt: hoursFromNow(23), priority: 'NORMAL', createdAt: hoursAgo(1),
    },
  ],

  paymentDecisions: [
    {
      id: 'prd_001', paymentIntentId: 'pi_001', reviewerId: 'u_accountant_01',
      reviewerRole: 'ACCOUNTANT', decision: 'APPROVE',
      reasonCode: 'VERIFIED_FT_REFERENCE', reasonText: 'Bank transfer reference verified against BoA portal.',
      decidedAt: hoursAgo(2), checksum: ck(),
    },
  ],

  kycSubmissions: [
    {
      id: 'kyc_001', memberId: 'u_member_01',
      documentType: 'FAYDA_NATIONAL_ID', documentFrontPath: '/kyc/almaz_fayda_front.jpg',
      status: 'APPROVED', slaDueAt: daysAgo(50), submittedAt: daysAgo(58),
      reviewedAt: daysAgo(57), amlRiskScore: 'LOW',
    },
    {
      id: 'kyc_002', memberId: 'u_member_02',
      documentType: 'KEBELE_ID', documentFrontPath: '/kyc/biruk_kebele_front.jpg',
      status: 'APPROVED', slaDueAt: daysAgo(46), submittedAt: daysAgo(53),
      reviewedAt: daysAgo(52), amlRiskScore: 'LOW',
    },
    {
      id: 'kyc_003', memberId: 'u_member_03',
      documentType: 'ETHIOPIAN_PASSPORT', documentFrontPath: '/kyc/chaltu_passport.jpg',
      status: 'APPROVED', slaDueAt: daysAgo(37), submittedAt: daysAgo(44),
      reviewedAt: daysAgo(43), amlRiskScore: 'LOW',
    },
    {
      id: 'kyc_004', memberId: 'u_member_04',
      documentType: 'FAYDA_NATIONAL_ID', documentFrontPath: '/kyc/dagmawi_fayda.jpg',
      status: 'APPROVED', slaDueAt: daysAgo(33), submittedAt: daysAgo(38),
      reviewedAt: daysAgo(37), amlRiskScore: 'LOW',
    },
    {
      id: 'kyc_005', memberId: 'u_member_06',
      documentType: 'KEBELE_ID', documentFrontPath: '/kyc/fekadu_kebele.jpg',
      status: 'PENDING_REVIEW', slaDueAt: hoursFromNow(30),
      submittedAt: hoursAgo(18), amlRiskScore: 'MEDIUM',
    },
  ],

  kycDecisions: [
    {
      id: 'krd_001', kycSubmissionId: 'kyc_001', reviewerId: 'u_compliance_01',
      decision: 'APPROVE', reasonCode: 'FAYDA_VERIFIED',
      reasonText: 'Fayda National ID verified against NIDP registry. AML score: LOW.',
      decidedAt: daysAgo(57),
    },
    {
      id: 'krd_002', kycSubmissionId: 'kyc_002', reviewerId: 'u_compliance_01',
      decision: 'APPROVE', reasonCode: 'KEBELE_VERIFIED',
      reasonText: 'Kebele ID cross-referenced with municipal records.',
      decidedAt: daysAgo(52),
    },
  ],

  ledger: [
    // Contributions received
    { id: 'led_001', type: 'CONTRIBUTION_RECEIVED', amount: 5000, contributionId: 'c_h01', equbId: 'equb_weekly_merkato_01', memberId: 'u_member_01', postedAt: daysAgo(21), postedBy: 'u_accountant_01' },
    { id: 'led_002', type: 'CAPITAL_LEVY',          amount: 50,   equbId: 'equb_weekly_merkato_01', postedAt: daysAgo(21), postedBy: 'u_accountant_01' },
    { id: 'led_003', type: 'PLATFORM_FEE',          amount: 50,   equbId: 'equb_weekly_merkato_01', postedAt: daysAgo(21), postedBy: 'u_accountant_01' },
    { id: 'led_004', type: 'CONTRIBUTION_RECEIVED', amount: 5000, contributionId: 'c_h02', equbId: 'equb_weekly_merkato_01', memberId: 'u_member_02', postedAt: daysAgo(21), postedBy: 'u_accountant_01' },
    { id: 'led_005', type: 'CONTRIBUTION_RECEIVED', amount: 5000, contributionId: 'c_h03', equbId: 'equb_weekly_merkato_01', memberId: 'u_member_01', postedAt: daysAgo(14), postedBy: 'u_accountant_01' },
    { id: 'led_006', type: 'CONTRIBUTION_RECEIVED', amount: 5000, contributionId: 'c_h04', equbId: 'equb_weekly_merkato_01', memberId: 'u_member_02', postedAt: daysAgo(14), postedBy: 'u_accountant_01' },
    // Disbursement round 1 winner
    { id: 'led_007', type: 'DISBURSEMENT', amount: 245000, equbId: 'equb_weekly_merkato_01', memberId: 'u_member_01', postedAt: daysAgo(20), postedBy: 'u_accountant_01' },
    { id: 'led_008', type: 'CONTRIBUTION_RECEIVED', amount: 5000, contributionId: 'c_h05', equbId: 'equb_weekly_merkato_01', memberId: 'u_member_01', postedAt: daysAgo(7), postedBy: 'u_accountant_01' },
    { id: 'led_009', type: 'CONTRIBUTION_RECEIVED', amount: 5000, contributionId: 'c_h06', equbId: 'equb_weekly_merkato_01', memberId: 'u_member_02', postedAt: daysAgo(7), postedBy: 'u_accountant_01' },
    { id: 'led_010', type: 'CONTRIBUTION_RECEIVED', amount: 2000, contributionId: 'c_006', equbId: 'equb_dessie_custom_01', memberId: 'u_member_01', postedAt: hoursAgo(5), postedBy: 'u_accountant_01' },
    { id: 'led_011', type: 'CAPITAL_LEVY',          amount: 20,   equbId: 'equb_dessie_custom_01', postedAt: hoursAgo(5), postedBy: 'u_accountant_01' },
  ],

  auditLog: [
    { id: 'a_001', category: 'auth', actorId: 'u_superadmin_01', actorRole: 'SUPER_ADMIN', action: 'initial_setup_completed', targetType: 'system', metadata: { db: 'lakeview_equb', version: '1.0.0' }, timestamp: daysAgo(180), severity: 'INFO', checksum: ck() },
    { id: 'a_002', category: 'auth', actorId: 'u_member_01', actorRole: 'MEMBER', action: 'user_registration', targetType: 'user', targetId: 'u_member_01', metadata: { phone: '+251977001001', role: 'MEMBER' }, timestamp: daysAgo(60), severity: 'INFO', checksum: ck() },
    { id: 'a_003', category: 'kyc_review', actorId: 'u_compliance_01', actorRole: 'COMPLIANCE_OFFICER', action: 'kyc_review_approve', targetType: 'kyc_submission', targetId: 'kyc_001', metadata: { reasonCode: 'FAYDA_VERIFIED' }, timestamp: daysAgo(57), severity: 'INFO', checksum: ck() },
    { id: 'a_004', category: 'equb_ops', actorId: 'u_superadmin_01', actorRole: 'SUPER_ADMIN', action: 'create_equb', targetType: 'equb', targetId: 'equb_weekly_merkato_01', metadata: { name: 'Merkato Weekly Premium', type: 'WEEKLY_PREMIUM' }, timestamp: daysAgo(30), severity: 'INFO', checksum: ck() },
    { id: 'a_005', category: 'draw', actorId: 'u_equb_mgr_01', actorRole: 'EQUB_MANAGER', action: 'draw_executed', targetType: 'equb', targetId: 'equb_weekly_merkato_01', metadata: { round: 1, winnerName: 'Almaz Worku', payoutAmount: 245000 }, timestamp: daysAgo(20), severity: 'INFO', checksum: ck() },
    { id: 'a_006', category: 'payment_review', actorId: 'u_accountant_01', actorRole: 'ACCOUNTANT', action: 'payment_review_approve', targetType: 'payment_intent', targetId: 'pi_001', metadata: { reasonCode: 'VERIFIED_FT_REFERENCE', amount: 5000 }, timestamp: hoursAgo(2), severity: 'INFO', checksum: ck() },
    { id: 'a_007', category: 'payment_review', actorId: 'u_member_01', actorRole: 'MEMBER', action: 'payment_proof_submitted', targetType: 'payment_intent', targetId: 'pi_003', metadata: { ft: 'BOA-TXN-2026-0614-5522', amount: 5000, channel: 'TELEBIRR' }, timestamp: hoursAgo(1), severity: 'INFO', checksum: ck() },
    { id: 'a_008', category: 'auth', actorId: 'u_member_06', actorRole: 'MEMBER', action: 'user_registration', targetType: 'user', targetId: 'u_member_06', metadata: { role: 'MEMBER' }, timestamp: daysAgo(20), severity: 'INFO', checksum: ck() },
    { id: 'a_009', category: 'kyc_review', actorId: 'u_member_06', actorRole: 'MEMBER', action: 'kyc_documents_uploaded', targetType: 'kyc_submission', targetId: 'kyc_005', metadata: { docType: 'KEBELE_ID', adapter: 'manual-kyc' }, timestamp: hoursAgo(18), severity: 'INFO', checksum: ck() },
  ],

  adapters: [
    { name: 'Manual Payment Adapter', type: 'PAYMENT', mode: 'MANUAL', isPermanent: true, isEnabled: true, lastHealthCheckAt: hoursAgo(0.5), lastHealthStatus: 'OK', implementationClass: 'ManualPaymentAdapter' },
    { name: 'Manual KYC Adapter',     type: 'IDENTITY', mode: 'MANUAL', isPermanent: true, isEnabled: true, lastHealthCheckAt: hoursAgo(0.5), lastHealthStatus: 'OK', implementationClass: 'ManualKYCAdapter' },
    { name: 'BoA Bank API',           type: 'PAYMENT', mode: 'AUTOMATED', isPermanent: false, isEnabled: false, lastHealthCheckAt: hoursAgo(2), lastHealthStatus: 'DEGRADED', implementationClass: 'BoaBankApiAdapter' },
    { name: 'Fayda NID API',          type: 'IDENTITY', mode: 'AUTOMATED', isPermanent: false, isEnabled: false, lastHealthCheckAt: hoursAgo(1), lastHealthStatus: 'OK', implementationClass: 'FaydaIdentityAdapter' },
    { name: 'Chapa Unified API',      type: 'PAYMENT', mode: 'AUTOMATED', isPermanent: false, isEnabled: true, lastHealthCheckAt: hoursAgo(0.1), lastHealthStatus: 'OK', implementationClass: 'ChapaUnifiedAdapter' },
    { name: 'Telebirr Gateway',        type: 'PAYMENT', mode: 'AUTOMATED', isPermanent: false, isEnabled: false, lastHealthCheckAt: hoursAgo(0.5), lastHealthStatus: 'OK', implementationClass: 'TelebirrPaymentAdapter' },
    { name: 'SMS Notification',        type: 'NOTIFICATION', mode: 'AUTOMATED', isPermanent: false, isEnabled: true, lastHealthCheckAt: hoursAgo(0.25), lastHealthStatus: 'OK', implementationClass: 'AfricasTalkingSmsAdapter' },
  ],

  notifications: [
    { id: 'n_001', userId: 'u_member_01', template: 'kyc_approved', title: 'Identity verified ✓', body: 'Welcome to Lakeview! Your FAYDA National ID has been verified. Your account is now active.', channel: 'IN_APP', read: true, createdAt: daysAgo(57) },
    { id: 'n_002', userId: 'u_member_01', template: 'equb_enrolled', title: 'Enrolled in Merkato Weekly Premium!', body: 'You have successfully enrolled. First contribution of 5,000 ETB for Round 1 is pending.', channel: 'IN_APP', read: true, createdAt: daysAgo(25) },
    { id: 'n_003', userId: 'u_member_01', template: 'payment_approved', title: 'Equb Draw Winner! 🎉', body: 'Congratulations! You have been selected as Round 1 winner. Payout of 245,000 ETB is pending joint control approval.', channel: 'IN_APP', read: true, createdAt: daysAgo(20) },
    { id: 'n_004', userId: 'u_member_02', template: 'kyc_approved', title: 'Identity verified ✓', body: 'Your Kebele ID has been verified. Account is now active.', channel: 'IN_APP', read: true, createdAt: daysAgo(52) },
    { id: 'n_005', userId: 'u_member_06', template: 'kyc_document_required', title: 'KYC Review in Progress', body: 'Your Kebele ID has been submitted and is under review. Expected decision within 48 hours.', channel: 'IN_APP', read: false, createdAt: hoursAgo(18) },
    { id: 'n_006', userId: 'u_superadmin_01', template: 'payment_queue_alert', title: 'Payment Review Pending', body: '1 payment proof is awaiting review in the payment queue. SLA: 23 hours remaining.', channel: 'IN_APP', read: false, createdAt: hoursAgo(1) },
    { id: 'n_007', userId: 'u_member_01', template: 'payment_proof_submitted_ack', title: 'Payment proof submitted', body: 'Your payment proof (BOA-TXN-2026-0614-5522) is under review. Decision expected within 24 hours.', channel: 'IN_APP', read: false, createdAt: hoursAgo(1) },
  ],

  disbursementProposals: [
    {
      id: 'DAR-2026-001',
      equbId: 'equb_weekly_merkato_01',
      equbName: 'Merkato Weekly Premium',
      round: 1,
      winnerId: 'u_member_01',
      winnerName: 'Almaz Worku',
      amount: 245000,
      boaEscrowAccount: 'BoA Escrow · 1000-EQUB-MERKATO-WEEKLY-01',
      createdAt: daysAgo(20),
      status: 'APPROVED_DISBURSED',
      signatures: {
        accountant: { signedBy: 'u_accountant_01', timestamp: daysAgo(20), method: 'FIDO2_PASSKEY' },
        cfo: { signedBy: 'u_superadmin_01', timestamp: daysAgo(20), method: 'FIDO2_PASSKEY' },
        ceo: { signedBy: 'u_superadmin_01', timestamp: daysAgo(20), method: 'HARDWARE_TOKEN_YUBIKEY' },
      },
      delegationActive: false,
    },
    {
      id: 'DAR-2026-002',
      equbId: 'equb_dessie_custom_01',
      equbName: 'Dessie Community Savings',
      round: 11,
      winnerId: 'u_member_02',
      winnerName: 'Biruk Mesfin',
      amount: 96000,
      boaEscrowAccount: 'BoA Escrow · 1000-EQUB-DESSIE-CUSTOM-01',
      createdAt: daysAgo(7),
      status: 'PENDING_CFO_FIDO2',
      signatures: {
        accountant: { signedBy: 'u_accountant_01', timestamp: daysAgo(7), method: 'FIDO2_PASSKEY' },
      },
      delegationActive: false,
    },
  ],

  dataSubjectRequests: [
    { id: 'dsr_001', memberId: 'u_member_01', requestType: 'ACCESS', status: 'FULFILLED', filedAt: daysAgo(30), dueAt: daysAgo(20), fulfilledAt: daysAgo(22), legalHoldOverride: false },
    { id: 'dsr_002', memberId: 'u_member_03', requestType: 'EXPORT', status: 'IN_REVIEW', filedAt: daysAgo(3), dueAt: hoursFromNow(168), legalHoldOverride: false },
  ],

  branchTransfers: [],
  reviewReversals: [],
  advanceCreditBalances: [],
  outageWindows: [],

  // boardResolutions moved to end of file

  legalHolds: [],

  // ─── Microfinance Engine (FR-16) ─────────────────────────────────────────
  savingsAccounts: [
    {
      id: 'sav_001', memberId: 'u_member_01', branchId: 'br_dessie',
      status: 'ACTIVE', balance: 12500, currency: 'ETB',
      openedAt: daysAgo(50), lastTransactionAt: daysAgo(7), isDormant: false,
    },
    {
      id: 'sav_002', memberId: 'u_member_02', branchId: 'br_dessie',
      status: 'ACTIVE', balance: 5800, currency: 'ETB',
      openedAt: daysAgo(45), lastTransactionAt: daysAgo(14), isDormant: false,
    },
    {
      id: 'sav_003', memberId: 'u_member_04', branchId: 'br_addis',
      status: 'DORMANT', balance: 200, currency: 'ETB',
      openedAt: daysAgo(90), lastTransactionAt: daysAgo(95), isDormant: true,
    },
  ],

  savingsTransactions: [
    { id: 'st_001', savingsAccountId: 'sav_001', memberId: 'u_member_01', type: 'DEPOSIT', amount: 5000, postedAt: daysAgo(50), postedBy: 'chapa-system', note: 'Initial deposit via Chapa' },
    { id: 'st_002', savingsAccountId: 'sav_001', memberId: 'u_member_01', type: 'DEPOSIT', amount: 5000, postedAt: daysAgo(20), postedBy: 'chapa-system', note: 'Monthly top-up' },
    { id: 'st_003', savingsAccountId: 'sav_001', memberId: 'u_member_01', type: 'INTEREST_CREDIT', amount: 2500, postedAt: daysAgo(7), postedBy: 'system', note: 'Monthly interest credit 5% p.a.' },
    { id: 'st_004', savingsAccountId: 'sav_002', memberId: 'u_member_02', type: 'DEPOSIT', amount: 6000, postedAt: daysAgo(45), postedBy: 'chapa-system', note: 'Opening deposit' },
    { id: 'st_005', savingsAccountId: 'sav_002', memberId: 'u_member_02', type: 'WITHDRAWAL', amount: 200, postedAt: daysAgo(14), postedBy: 'chapa-system', note: 'Partial withdrawal' },
  ],

  loans: [
    {
      id: 'loan_001', memberId: 'u_member_01', branchId: 'br_dessie',
      appliedAt: daysAgo(40), amount: 50000, interestRatePercent: 18,
      interestMethod: 'DECLINING_BALANCE', termMonths: 12, purpose: 'Business Working Capital',
      status: 'ACTIVE', creditScore: 720, totalRepaid: 8500,
      disbursedAt: daysAgo(30), disbursedVia: 'CHAPA-LOAN-001',
      assessorId: 'u_accountant_01', assessedAt: daysAgo(35), assessmentNotes: 'Verified income and KYC. Approved.',
      schedule: [
        { installmentNo: 1, dueDate: daysAgo(0), principal: 3750, interest: 750, totalDue: 4500, status: 'PAID', paidAt: daysAgo(2) },
        { installmentNo: 2, dueDate: hoursFromNow(24 * 30), principal: 3750, interest: 693, totalDue: 4443, status: 'PENDING' },
        { installmentNo: 3, dueDate: hoursFromNow(24 * 60), principal: 3750, interest: 636, totalDue: 4386, status: 'PENDING' },
        { installmentNo: 4, dueDate: hoursFromNow(24 * 90), principal: 3750, interest: 579, totalDue: 4329, status: 'PENDING' },
        { installmentNo: 5, dueDate: hoursFromNow(24 * 120), principal: 3750, interest: 522, totalDue: 4272, status: 'PENDING' },
        { installmentNo: 6, dueDate: hoursFromNow(24 * 150), principal: 3750, interest: 465, totalDue: 4215, status: 'PENDING' },
        { installmentNo: 7, dueDate: hoursFromNow(24 * 180), principal: 3750, interest: 408, totalDue: 4158, status: 'PENDING' },
        { installmentNo: 8, dueDate: hoursFromNow(24 * 210), principal: 3750, interest: 351, totalDue: 4101, status: 'PENDING' },
        { installmentNo: 9, dueDate: hoursFromNow(24 * 240), principal: 3750, interest: 294, totalDue: 4044, status: 'PENDING' },
        { installmentNo: 10, dueDate: hoursFromNow(24 * 270), principal: 3750, interest: 237, totalDue: 3987, status: 'PENDING' },
        { installmentNo: 11, dueDate: hoursFromNow(24 * 300), principal: 3750, interest: 180, totalDue: 3930, status: 'PENDING' },
        { installmentNo: 12, dueDate: hoursFromNow(24 * 330), principal: 3750, interest: 123, totalDue: 3873, status: 'PENDING' },
      ],
    },
    {
      id: 'loan_002', memberId: 'u_member_03', branchId: 'br_bishoftu',
      appliedAt: daysAgo(5), amount: 30000, interestRatePercent: 15,
      interestMethod: 'FLAT', termMonths: 6, purpose: 'Home Improvement',
      status: 'PENDING_ASSESSMENT', creditScore: 600, totalRepaid: 0,
      schedule: [],
    },
  ],

  selemeBids: [
    {
      id: 'bid_001', equbId: 'equb_weekly_merkato_01', cycleNumber: 12,
      memberId: 'u_member_01', bidPercent: 5.5, timestamp: hoursAgo(2), flagged: false
    },
    {
      id: 'bid_002', equbId: 'equb_weekly_merkato_01', cycleNumber: 12,
      memberId: 'u_member_02', bidPercent: 12.5, timestamp: hoursAgo(1), flagged: true
    }
  ],

  disputes: [
    {
      id: 'disp_001', memberId: 'u_member_03', category: 'SELEME',
      status: 'OPEN', tier: 2, description: 'Disputing the Seleme auction result. My bid was higher but system recorded lower.',
      createdAt: daysAgo(2), legalHoldApplied: false
    }
  ],

  boardResolutions: [
    {
      id: 'br_001', title: 'Approval of Manual Failsafe Fallback',
      description: 'The Board formally approves the Manual Payment Failsafe system as a permanent capability to ensure business continuity.',
      passedDate: daysAgo(100), implementedDate: daysAgo(95),
      impact: 'MANUAL_FAILSAFE_TOGGLE', signatures: ['signature_cfo', 'signature_ceo']
    }
  ]
};
