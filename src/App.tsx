/**
 * Lakeview Digital Equb — PROTOTYPE
 * ─────────────────────────────────────────────────────────────────────────────
 * Fully self-contained. No PostgreSQL, no Express server.
 * State persists via localStorage. Seeded with rich dummy data.
 * Login: admin@admin.com (any password) or any seeded phone number.
 */

import React, { useState, useMemo, useCallback, useEffect, createContext, useContext } from 'react';
import {
  Role, MemberLifecycleState, PaymentIntentStatus, ReviewDecision, DocumentType,
  User, KYCSubmission, KYCReviewDecisionRecord, Equb, Contribution, PaymentIntent, PaymentProof,
  PaymentReviewQueueEntry, PaymentReviewDecisionRecord, LedgerEntry, AuditLogEntry, AdapterRegistration,
  Branch, Notification, Permission, RBAC, ROLE_LABELS, AppState, Action, DisbursementProposal
} from './types';

import { cssStyles } from './styles';
import { Icon } from './components/Icon';
import { Language, t } from './lib/translations';
import { InitialSetupWizard } from './components/InitialSetupWizard';
import { LoginRegistration } from './components/LoginRegistration';
import { AccountSetupWizard } from './components/AccountSetupWizard';
import { uid, nowISO, hoursFromNow, hoursAgo, generateChecksum } from './lib/clientRuntime';
import { loadState, saveState, isSetupComplete, clearSetup } from './lib/localStore';
import { hasPermission } from './components/shared/Primitives';

import {
  Dashboard, MakePaymentView, PaymentQueueView, KYCQueueView,
  LedgerView, CapitalFundView, EqubsView, MembersView, ContributionsView,
  AuditView, AdaptersView, ManualOpsView, NotificationsView, ProfileView,
  DrawsView, SelemeView, ReportsView, DisputesView, SettingsView, RisksView,
  ChapaTransactionsView, WebhookEventsQueue,
  SavingsView, LoansView, LoanOriginationQueue, MemberLedgerView
} from './components/Views';

// ─── Reducer ─────────────────────────────────────────────────────────────────

function reducer(state: AppState, action: Action): AppState {
  const audit = (entry: Omit<AuditLogEntry, 'id' | 'checksum'>): AuditLogEntry => ({
    ...entry, id: uid('a'), checksum: generateChecksum(),
  });

  switch (action.type) {
    case 'SET_USER':
      return { ...state, currentUserId: action.userId };

    case 'REGISTER_USER':
      return { ...state, users: [...state.users, action.user] };

    case 'SUBMIT_PAYMENT_PROOF': {
      const contribution = state.contributions.find(c => c.id === action.contributionId);
      if (!contribution) return state;
      const me = state.users.find(u => u.id === state.currentUserId)!;
      const useManual = state.routingPolicy === 'ALWAYS_MANUAL' || state.automatedAdapterStatus === 'OUTAGE';
      const adapterName = useManual ? 'manual-payment' : 'boa-bank-api';
      const isAutoApproved = !useManual;
      const piId = uid('pi');
      const newPi: PaymentIntent = {
        id: piId, contributionId: contribution.id, memberId: contribution.memberId,
        idempotencyKey: 'idmp_' + generateChecksum(), adapterName,
        status: isAutoApproved ? 'APPROVED' : 'PENDING_REVIEW',
        expectedAmount: contribution.expectedAmount,
        expectedAccountRef: `BoA · 1000-EQUB-${contribution.equbId} · Round ${contribution.round}`,
        createdAt: nowISO(), updatedAt: nowISO(),
        proof: {
          ...action.proof,
          proofAttachmentPath: action.proof.proofAttachmentPath ?? `/proofs/${piId}.jpg`,
          proofSha256: generateChecksum() + generateChecksum(),
          submittedAt: nowISO(),
        },
        slaDueAt: hoursFromNow(24), legalHold: false,
      };
      const newQueueEntry: PaymentReviewQueueEntry = {
        id: uid('prq'), paymentIntentId: piId,
        branchId: state.users.find(u => u.id === contribution.memberId)?.branchId ?? 'br_dessie',
        slaDueAt: hoursFromNow(24), priority: 'NORMAL', createdAt: nowISO(),
      };
      let newLedger = state.ledger;
      let newContributions = state.contributions;
      let newQueue = state.paymentQueue;
      const newNotifs = [...state.notifications];
      if (isAutoApproved) {
        newLedger = [...newLedger,
          { id: uid('led'), type: 'CONTRIBUTION_RECEIVED', amount: contribution.expectedAmount, contributionId: contribution.id, equbId: contribution.equbId, memberId: contribution.memberId, postedAt: nowISO(), postedBy: 'system' },
          { id: uid('led'), type: 'CAPITAL_LEVY', amount: Math.round(contribution.expectedAmount * 0.01), equbId: contribution.equbId, postedAt: nowISO(), postedBy: 'system' },
          { id: uid('led'), type: 'PLATFORM_FEE', amount: Math.round(contribution.expectedAmount * 0.01), equbId: contribution.equbId, postedAt: nowISO(), postedBy: 'system' },
        ];
        newContributions = state.contributions.map(c => c.id === contribution.id ? { ...c, status: 'PAID' as const, paymentIntentId: piId } : c);
        newNotifs.push({ id: uid('n'), userId: me.id, template: 'payment_approved', title: 'Payment auto-approved ✓', body: `Your payment was automatically reconciled via Bank API.`, channel: 'IN_APP', read: false, createdAt: nowISO() });
      } else {
        newQueue = [...newQueue, newQueueEntry];
        newContributions = state.contributions.map(c => c.id === contribution.id ? { ...c, paymentIntentId: piId } : c);
        newNotifs.push({ id: uid('n'), userId: me.id, template: 'payment_proof_submitted_ack', title: 'Payment under review', body: `Your payment proof (${action.proof.ftReference}) has been submitted.`, channel: 'IN_APP', read: false, createdAt: nowISO() });
      }
      return {
        ...state,
        paymentIntents: [...state.paymentIntents, newPi],
        paymentQueue: newQueue, contributions: newContributions, ledger: newLedger,
        auditLog: [...state.auditLog, audit({ category: 'payment_review', actorId: me.id, actorRole: me.role, action: isAutoApproved ? 'payment_auto_approved' : 'payment_proof_submitted', targetType: 'payment_intent', targetId: piId, metadata: { ft: action.proof.ftReference, amount: action.proof.transferredAmount }, timestamp: nowISO(), severity: 'INFO' })],
        notifications: newNotifs,
      };
    }

    case 'LOCK_PAYMENT':
      return { ...state, paymentQueue: state.paymentQueue.map(q => q.id === action.queueId ? { ...q, assignedReviewerId: action.reviewerId, lockExpiresAt: hoursFromNow(5/60) } : q) };

    case 'DECIDE_PAYMENT': {
      const pi = state.paymentIntents.find(p => p.id === action.paymentIntentId);
      if (!pi) return state;
      const reviewer = state.users.find(u => u.id === action.reviewerId)!;
      const decisionRec: PaymentReviewDecisionRecord = { id: uid('prd'), paymentIntentId: pi.id, reviewerId: reviewer.id, reviewerRole: reviewer.role, decision: action.decision, reasonCode: action.reasonCode, reasonText: action.reasonText, decidedAt: nowISO(), checksum: generateChecksum() };
      let newStatus: PaymentIntentStatus = pi.status;
      let newLedger = state.ledger;
      let newContributions = state.contributions;
      const newNotifs: Notification[] = [];
      if (action.decision === 'APPROVE') {
        newStatus = 'APPROVED';
        const contribution = state.contributions.find(c => c.id === pi.contributionId)!;
        newLedger = [...newLedger,
          { id: uid('led'), type: 'CONTRIBUTION_RECEIVED', amount: pi.expectedAmount, contributionId: pi.contributionId, equbId: contribution.equbId, memberId: pi.memberId, reviewDecisionId: decisionRec.id, postedAt: nowISO(), postedBy: reviewer.id },
          { id: uid('led'), type: 'CAPITAL_LEVY', amount: Math.round(pi.expectedAmount * 0.01), equbId: contribution.equbId, reviewDecisionId: decisionRec.id, postedAt: nowISO(), postedBy: reviewer.id },
          { id: uid('led'), type: 'PLATFORM_FEE', amount: Math.round(pi.expectedAmount * 0.01), equbId: contribution.equbId, reviewDecisionId: decisionRec.id, postedAt: nowISO(), postedBy: reviewer.id },
        ];
        newContributions = newContributions.map(c => c.id === pi.contributionId ? { ...c, status: 'PAID' as const } : c);
        newNotifs.push({ id: uid('n'), userId: pi.memberId, template: 'payment_approved', title: 'Payment approved ✓', body: `Your contribution of ${pi.expectedAmount.toLocaleString()} ETB has been verified and posted to the ledger.`, channel: 'IN_APP', read: false, createdAt: nowISO() });
      } else if (action.decision === 'REJECT') {
        newStatus = 'REJECTED';
        newNotifs.push({ id: uid('n'), userId: pi.memberId, template: 'payment_rejected', title: 'Payment proof rejected', body: `Reason: ${action.reasonCode}. ${action.reasonText}`, channel: 'IN_APP', read: false, createdAt: nowISO() });
      } else if (action.decision === 'REQUEST_INFO') {
        newStatus = 'AWAITING_MEMBER_RESUBMIT';
        newNotifs.push({ id: uid('n'), userId: pi.memberId, template: 'payment_info_requested', title: 'Additional information requested', body: action.reasonText, channel: 'IN_APP', read: false, createdAt: nowISO() });
      }
      return {
        ...state,
        paymentIntents: state.paymentIntents.map(p => p.id === pi.id ? { ...p, status: newStatus, updatedAt: nowISO() } : p),
        paymentQueue: state.paymentQueue.filter(q => q.paymentIntentId !== pi.id),
        paymentDecisions: [...state.paymentDecisions, decisionRec],
        ledger: newLedger, contributions: newContributions,
        notifications: [...state.notifications, ...newNotifs],
        auditLog: [...state.auditLog, audit({ category: 'payment_review', actorId: reviewer.id, actorRole: reviewer.role, action: `payment_review_${action.decision.toLowerCase()}`, targetType: 'payment_intent', targetId: pi.id, metadata: { reasonCode: action.reasonCode, amount: pi.expectedAmount }, timestamp: nowISO(), severity: 'INFO' })],
      };
    }

    case 'SUBMIT_KYC': {
      const kycId = uid('kyc');
      const useManual = state.routingPolicy === 'ALWAYS_MANUAL' || state.automatedAdapterStatus === 'OUTAGE';
      const newKyc: KYCSubmission = { id: kycId, memberId: action.memberId, documentType: action.documentType, documentFrontPath: action.documentFrontPath, documentBackPath: action.documentBackPath, status: useManual ? 'PENDING_REVIEW' : 'APPROVED', slaDueAt: hoursFromNow(48), submittedAt: nowISO(), amlRiskScore: 'LOW' };
      return {
        ...state,
        kycSubmissions: [...state.kycSubmissions, newKyc],
        users: state.users.map(u => u.id === action.memberId ? { ...u, lifecycle: useManual ? 'KYC_UNDER_REVIEW' as MemberLifecycleState : 'ACTIVE' as MemberLifecycleState, kycSubmissionId: kycId } : u),
        auditLog: [...state.auditLog, audit({ category: 'kyc_review', actorId: action.memberId, actorRole: 'MEMBER', action: 'kyc_documents_uploaded', targetType: 'kyc_submission', targetId: kycId, metadata: { docType: action.documentType }, timestamp: nowISO(), severity: 'INFO' })],
        notifications: state.notifications,
      };
    }

    case 'LOCK_KYC':
      return { ...state, kycSubmissions: state.kycSubmissions.map(k => k.id === action.kycId ? { ...k, assignedReviewerId: action.reviewerId, lockExpiresAt: hoursFromNow(5/60), status: 'UNDER_REVIEW' as const } : k) };

    case 'DECIDE_KYC': {
      const kyc = state.kycSubmissions.find(k => k.id === action.kycId);
      if (!kyc) return state;
      const reviewer = state.users.find(u => u.id === action.reviewerId)!;
      const newStatus = action.decision === 'APPROVE' ? 'APPROVED' as const : action.decision === 'REJECT' ? 'REJECTED' as const : 'REQUEST_RESUBMIT' as const;
      const newLifecycle: MemberLifecycleState = action.decision === 'APPROVE' ? 'ACTIVE' : 'PENDING_KYC';
      return {
        ...state,
        kycSubmissions: state.kycSubmissions.map(k => k.id === kyc.id ? { ...k, status: newStatus, reviewedAt: nowISO() } : k),
        kycDecisions: [...state.kycDecisions, { id: uid('krd'), kycSubmissionId: kyc.id, reviewerId: reviewer.id, decision: action.decision, reasonCode: action.reasonCode, reasonText: action.reasonText, decidedAt: nowISO() }],
        users: state.users.map(u => u.id === kyc.memberId ? { ...u, lifecycle: newLifecycle } : u),
        notifications: [...state.notifications, { id: uid('n'), userId: kyc.memberId, template: action.decision === 'APPROVE' ? 'kyc_approved' : 'kyc_rejected', title: action.decision === 'APPROVE' ? 'Identity verified ✓' : 'KYC rejected', body: action.decision === 'APPROVE' ? 'Welcome to Lakeview. Your account is now active.' : action.reasonText, channel: 'IN_APP', read: false, createdAt: nowISO() }],
        auditLog: [...state.auditLog, audit({ category: 'kyc_review', actorId: reviewer.id, actorRole: reviewer.role, action: `kyc_review_${action.decision.toLowerCase()}`, targetType: 'kyc_submission', targetId: kyc.id, metadata: { reasonCode: action.reasonCode }, timestamp: nowISO(), severity: 'INFO' })],
      };
    }

    case 'CREATE_EQUB': {
      const newEqub: Equb = { ...action.equb, id: uid('equb'), currentMembers: 0, currentRound: 1 };
      return { ...state, equbs: [...state.equbs, newEqub], auditLog: [...state.auditLog, audit({ category: 'equb_ops', actorId: state.currentUserId, actorRole: state.users.find(u => u.id === state.currentUserId)?.role ?? 'SUPER_ADMIN', action: 'create_equb', targetType: 'equb', targetId: newEqub.id, metadata: { name: newEqub.name }, timestamp: nowISO(), severity: 'INFO' })] };
    }

    case 'ENROLL_EQUB': {
      const equb = state.equbs.find(e => e.id === action.equbId);
      if (!equb) return state;
      const enrollingUser = state.users.find(u => u.id === action.memberId);
      if (!enrollingUser || enrollingUser.lifecycle !== 'ACTIVE') return state;
      if (state.contributions.some(c => c.memberId === action.memberId && c.equbId === equb.id)) return state;
      const contribId = uid('c');
      return {
        ...state,
        equbs: state.equbs.map(e => e.id === equb.id ? { ...e, currentMembers: Math.min(e.maxMembers, e.currentMembers + 1) } : e),
        contributions: [...state.contributions, { id: contribId, equbId: equb.id, memberId: action.memberId, round: equb.currentRound, expectedAmount: equb.minContribution, dueDate: hoursFromNow(48), status: 'PENDING' }],
        notifications: [...state.notifications, { id: uid('n'), userId: action.memberId, template: 'equb_enrolled', title: `Enrolled in ${equb.name}!`, body: `First contribution of ${equb.minContribution.toLocaleString()} ETB is due.`, channel: 'IN_APP', read: false, createdAt: nowISO() }],
        auditLog: [...state.auditLog, audit({ category: 'equb_ops', actorId: action.memberId, actorRole: 'MEMBER', action: 'enroll_equb', targetType: 'equb', targetId: equb.id, metadata: { minContribution: equb.minContribution }, timestamp: nowISO(), severity: 'INFO' })],
      };
    }

    case 'TOGGLE_ADAPTER':
      return { ...state, adapters: state.adapters.map(a => a.name === action.name ? { ...a, isEnabled: action.enable } : a), auditLog: [...state.auditLog, audit({ category: 'adapter_routing_changed', actorId: state.currentUserId, actorRole: state.users.find(u => u.id === state.currentUserId)!.role, action: action.enable ? 'adapter_enabled' : 'adapter_disabled', targetType: 'adapter', targetId: action.name, metadata: {}, timestamp: nowISO(), severity: 'INFO' })] };

    case 'EXECUTE_DRAW': {
      const equb = state.equbs.find(e => e.id === action.equbId);
      if (!equb) return state;
      const winner = action.winnerId ? state.users.find(u => u.id === action.winnerId) : (() => {
        const active = state.users.filter(u => u.role === 'MEMBER' && u.lifecycle === 'ACTIVE');
        return active[Math.floor(Math.random() * active.length)] ?? null;
      })();
      if (!winner) return state;
      const finalPayoutAmount = action.payoutAmount || Math.round(equb.cyclePayout * 0.98);
      const selectedDarId = action.darId || `DAR-${new Date().getFullYear()}-${Math.floor(Math.random() * 900) + 100}`;
      const newProposal: DisbursementProposal = { id: selectedDarId, equbId: equb.id, equbName: equb.name, round: equb.currentRound, winnerId: winner.id, winnerName: winner.fullName, amount: finalPayoutAmount, boaEscrowAccount: `BoA Escrow · 1000-EQUB-${equb.id.toUpperCase()}`, createdAt: nowISO(), status: 'PENDING_ACCOUNTANT', signatures: {}, delegationActive: false };
      return {
        ...state,
        equbs: state.equbs.map(e => e.id === equb.id ? { ...e, currentRound: e.currentRound + 1, nextDrawAt: hoursFromNow(168) } : e),
        disbursementProposals: [newProposal, ...state.disbursementProposals],
        notifications: [{ id: uid('n'), userId: winner.id, template: 'payment_approved', title: 'Equb Draw Winner! 🎉', body: `Congratulations! You have been selected as round #${equb.currentRound} winner for ${equb.name}. Payout: ${finalPayoutAmount.toLocaleString()} ETB.`, channel: 'IN_APP', read: false, createdAt: nowISO() }, ...state.notifications],
        auditLog: [...state.auditLog, audit({ category: 'draw', actorId: state.currentUserId, actorRole: state.users.find(u => u.id === state.currentUserId)!.role, action: 'draw_executed', targetType: 'equb', targetId: equb.id, metadata: { round: equb.currentRound, winnerName: winner.fullName, payoutAmount: finalPayoutAmount }, timestamp: nowISO(), severity: 'INFO' })],
      };
    }

    case 'SIGN_DAR':
      return { ...state, disbursementProposals: state.disbursementProposals.map(p => p.id === action.darId ? { ...p, status: action.nextStatus, signatures: { ...p.signatures, [action.targetRole]: { signedBy: action.signedBy, timestamp: action.timestamp, method: action.method } } } : p) };

    case 'OVERRIDE_DAR':
      return { ...state, disbursementProposals: state.disbursementProposals.map(p => p.id === action.darId ? { ...p, status: 'EMERGENCY_OVERRIDDEN', signatures: { ...p.signatures, ceo: { signedBy: action.signedBy, timestamp: action.timestamp, method: action.method } } } : p) };

    case 'SET_ROUTING_POLICY':
      return { ...state, routingPolicy: action.policy };

    case 'SET_AUTOMATED_STATUS':
      return { ...state, automatedAdapterStatus: action.status };

    case 'ADD_AUDIT':
      return { ...state, auditLog: [...state.auditLog, audit(action.entry)] };

    case 'NOTIFY':
      return { ...state, notifications: [...state.notifications, { id: uid('n'), userId: action.userId, template: action.template, title: action.title, body: action.body, channel: 'IN_APP', read: false, createdAt: nowISO() }] };

    case 'INIT_CHAPA_TX': {
      const intent = state.paymentIntents.find(i => i.id === action.intentId);
      if (!intent) return state;
      const chapaTx: any = {
        id: uid('ctx'),
        paymentIntentId: intent.id,
        tx_ref: action.tx_ref,
        chapa_status: 'pending',
        verified_amount: 0,
        currency: 'ETB',
        payment_method: action.paymentMethod,
        raw_verify_payload: {},
        created_at: nowISO()
      };
      const updatedIntents = state.paymentIntents.map(i => i.id === action.intentId ? { ...i, status: 'PENDING_VERIFICATION' as const, idempotencyKey: action.tx_ref } : i);
      const updatedContributions = state.contributions.map(c => c.id === intent.contributionId ? { ...c, paymentIntentId: action.intentId } : c);
      return {
        ...state,
        paymentIntents: updatedIntents,
        contributions: updatedContributions,
        chapaTransactions: [...(state.chapaTransactions || []), chapaTx],
        auditLog: [...state.auditLog, audit({ category: 'chapa_api', actorId: intent.memberId, actorRole: 'MEMBER', action: 'chapa_tx_initialized', targetType: 'payment_intent', targetId: intent.id, metadata: { tx_ref: action.tx_ref, amount: action.amount }, timestamp: nowISO(), severity: 'INFO' })]
      };
    }

    case 'VERIFY_CHAPA_TX': {
      const chapaTxs = state.chapaTransactions || [];
      const ctx = chapaTxs.find(c => c.tx_ref === action.tx_ref);
      if (!ctx) return state;
      
      const payload = action.payload;
      const isSuccess = payload.status === 'success';
      const updatedCtx = { ...ctx, chapa_status: isSuccess ? 'success' as const : 'failed' as const, verified_amount: parseFloat(payload.amount || '0'), raw_verify_payload: payload, verified_at: nowISO() };
      
      const intent = state.paymentIntents.find(i => i.id === ctx.paymentIntentId);
      if (!intent) return state;

      let newLedger = state.ledger;
      let newContributions = state.contributions;
      const newNotifs = [...state.notifications];

      if (isSuccess) {
        const contribution = state.contributions.find(c => c.id === intent.contributionId)!;
        newLedger = [...newLedger,
          { id: uid('led'), type: 'CONTRIBUTION_RECEIVED', amount: intent.expectedAmount, contributionId: intent.contributionId, equbId: contribution.equbId, memberId: intent.memberId, postedAt: nowISO(), postedBy: 'chapa-system' },
          { id: uid('led'), type: 'CAPITAL_LEVY', amount: Math.round(intent.expectedAmount * 0.01), equbId: contribution.equbId, postedAt: nowISO(), postedBy: 'chapa-system' },
          { id: uid('led'), type: 'PLATFORM_FEE', amount: Math.round(intent.expectedAmount * 0.01), equbId: contribution.equbId, postedAt: nowISO(), postedBy: 'chapa-system' },
        ];
        newContributions = state.contributions.map(c => c.id === intent.contributionId ? { ...c, status: 'PAID' as const } : c);
        newNotifs.push({ id: uid('n'), userId: intent.memberId, template: 'payment_approved', title: 'Payment verified via Chapa ✓', body: `Your contribution of ${intent.expectedAmount.toLocaleString()} ETB was verified automatically.`, channel: 'IN_APP', read: false, createdAt: nowISO() });
      } else {
        newNotifs.push({ id: uid('n'), userId: intent.memberId, template: 'payment_rejected', title: 'Chapa Verification Failed', body: `We could not verify your payment. Please try again.`, channel: 'IN_APP', read: false, createdAt: nowISO() });
      }

      return {
        ...state,
        chapaTransactions: chapaTxs.map(c => c.id === ctx.id ? updatedCtx : c),
        paymentIntents: state.paymentIntents.map(i => i.id === intent.id ? { ...i, status: isSuccess ? 'APPROVED' as const : 'REJECTED' as const, updatedAt: nowISO() } : i),
        ledger: newLedger,
        contributions: newContributions,
        notifications: newNotifs,
        auditLog: [...state.auditLog, audit({ category: 'chapa_api', actorId: 'system', actorRole: 'SYSTEM_ADMIN', action: isSuccess ? 'chapa_tx_verified_success' : 'chapa_tx_verified_failed', targetType: 'payment_intent', targetId: intent.id, metadata: { tx_ref: action.tx_ref, amount: payload.amount }, timestamp: nowISO(), severity: 'INFO' })]
      };
    }

    case 'SIMULATE_CHAPA_WEBHOOK': {
      const newWebhook: any = {
        id: uid('hook'),
        event_type: action.payload.event || 'charge.success',
        signature_valid: action.isValidSignature,
        tx_ref: action.payload.tx_ref || 'unknown',
        payload_sha256: generateChecksum(),
        quarantined: !action.isValidSignature,
        quarantine_reason: action.isValidSignature ? undefined : 'INVALID_HMAC_SIGNATURE',
        received_at: nowISO()
      };
      return {
        ...state,
        webhookEvents: [newWebhook, ...(state.webhookEvents || [])],
        auditLog: [...state.auditLog, audit({ category: 'chapa_api', actorId: 'system', actorRole: 'SYSTEM_ADMIN', action: 'chapa_webhook_received', targetType: 'webhook', targetId: newWebhook.id, metadata: { tx_ref: newWebhook.tx_ref, valid: newWebhook.signature_valid }, timestamp: nowISO(), severity: newWebhook.signature_valid ? 'INFO' : 'WARN' })]
      };
    }

    case 'TOGGLE_MFI_FLAG': {
      return {
        ...state,
        mfiActive: action.active,
        auditLog: [...state.auditLog, audit({ category: 'governance', actorId: action.actorId, actorRole: 'SUPER_ADMIN', action: action.active ? 'mfi_activated' : 'mfi_deactivated', targetType: 'system', targetId: 'mfi_flag', metadata: {}, timestamp: nowISO(), severity: 'CRITICAL' })]
      };
    }

    case 'DEPOSIT_SAVINGS': {
      const accounts = state.savingsAccounts || [];
      const account = accounts.find(a => a.memberId === action.memberId && a.status === 'ACTIVE');
      if (!account) return state;
      const tx: any = { id: uid('st'), savingsAccountId: account.id, memberId: action.memberId, type: 'DEPOSIT', amount: action.amount, chapaRef: action.chapaRef, postedAt: nowISO(), postedBy: 'chapa-system', note: 'Deposit via Chapa' };
      const ledgerEntry: any = { id: uid('led'), type: 'SAVINGS_DEPOSIT', amount: action.amount, memberId: action.memberId, postedAt: nowISO(), postedBy: 'chapa-system' };
      return {
        ...state,
        savingsAccounts: accounts.map(a => a.id === account.id ? { ...a, balance: a.balance + action.amount, lastTransactionAt: nowISO() } : a),
        savingsTransactions: [...(state.savingsTransactions || []), tx],
        ledger: [...state.ledger, ledgerEntry],
        notifications: [...state.notifications, { id: uid('n'), userId: action.memberId, template: 'savings_deposit', title: 'Savings Deposit Successful', body: `${action.amount.toLocaleString()} ETB deposited to your savings account.`, channel: 'IN_APP' as const, read: false, createdAt: nowISO() }]
      };
    }

    case 'WITHDRAW_SAVINGS': {
      const accounts = state.savingsAccounts || [];
      const account = accounts.find(a => a.memberId === action.memberId && a.status === 'ACTIVE');
      if (!account || account.balance < action.amount) return state;
      const tx: any = { id: uid('st'), savingsAccountId: account.id, memberId: action.memberId, type: 'WITHDRAWAL', amount: action.amount, chapaRef: action.chapaRef, postedAt: nowISO(), postedBy: 'chapa-system', note: 'Withdrawal via Chapa' };
      const ledgerEntry: any = { id: uid('led'), type: 'SAVINGS_WITHDRAWAL', amount: action.amount, memberId: action.memberId, postedAt: nowISO(), postedBy: 'chapa-system' };
      return {
        ...state,
        savingsAccounts: accounts.map(a => a.id === account.id ? { ...a, balance: a.balance - action.amount, lastTransactionAt: nowISO() } : a),
        savingsTransactions: [...(state.savingsTransactions || []), tx],
        ledger: [...state.ledger, ledgerEntry],
        notifications: [...state.notifications, { id: uid('n'), userId: action.memberId, template: 'savings_withdrawal', title: 'Withdrawal Processed', body: `${action.amount.toLocaleString()} ETB withdrawn from your savings.`, channel: 'IN_APP' as const, read: false, createdAt: nowISO() }]
      };
    }

    case 'APPLY_LOAN': {
      const generateSchedule = (amount: number, rate: number, term: number, method: string) => {
        const schedule = [];
        const monthlyRate = rate / 100 / 12;
        let balance = amount;
        for (let i = 1; i <= term; i++) {
          const dueDate = new Date(Date.now() + i * 30 * 24 * 3600_000).toISOString();
          let interest = 0;
          const principal = parseFloat((amount / term).toFixed(2));
          if (method === 'FLAT') {
            interest = parseFloat((amount * monthlyRate).toFixed(2));
          } else {
            interest = parseFloat((balance * monthlyRate).toFixed(2));
            balance -= principal;
          }
          schedule.push({ installmentNo: i, dueDate, principal, interest, totalDue: principal + interest, status: 'PENDING' as const });
        }
        return schedule;
      };
      const newLoan: any = {
        id: uid('loan'),
        memberId: action.memberId,
        branchId: state.users.find(u => u.id === action.memberId)?.branchId || 'br_addis',
        appliedAt: nowISO(),
        amount: action.amount,
        interestRatePercent: action.interestRatePercent,
        interestMethod: action.interestMethod,
        termMonths: action.termMonths,
        purpose: action.purpose,
        status: 'PENDING_ASSESSMENT',
        creditScore: 600,
        totalRepaid: 0,
        schedule: generateSchedule(action.amount, action.interestRatePercent, action.termMonths, action.interestMethod),
      };
      return {
        ...state,
        loans: [...(state.loans || []), newLoan],
        auditLog: [...state.auditLog, audit({ category: 'mfi_loan', actorId: action.memberId, actorRole: 'MEMBER', action: 'loan_applied', targetType: 'loan', targetId: newLoan.id, metadata: { amount: action.amount, purpose: action.purpose }, timestamp: nowISO(), severity: 'INFO' })],
        notifications: [...state.notifications, { id: uid('n'), userId: action.memberId, template: 'loan_applied', title: 'Loan Application Received', body: `Your loan application for ${action.amount.toLocaleString()} ETB is under assessment. Credit score: 600.`, channel: 'IN_APP' as const, read: false, createdAt: nowISO() }]
      };
    }

    case 'ASSESS_LOAN': {
      const loans = state.loans || [];
      const loan = loans.find(l => l.id === action.loanId);
      if (!loan) return state;
      const approved = action.decision === 'APPROVE';
      const newStatus = approved ? 'APPROVED' as const : 'REJECTED' as const;
      const updatedLoan = { ...loan, status: newStatus, assessorId: action.assessorId, assessedAt: nowISO(), assessmentNotes: action.notes };
      return {
        ...state,
        loans: loans.map(l => l.id === action.loanId ? updatedLoan : l),
        notifications: [...state.notifications, { id: uid('n'), userId: loan.memberId, template: approved ? 'loan_approved' : 'loan_rejected', title: approved ? '🎉 Loan Approved!' : 'Loan Application Update', body: approved ? `Your loan of ${loan.amount.toLocaleString()} ETB has been approved and will be disbursed via Chapa.` : `Your loan application was not approved. Reason: ${action.notes}`, channel: 'IN_APP' as const, read: false, createdAt: nowISO() }],
        auditLog: [...state.auditLog, audit({ category: 'mfi_loan', actorId: action.assessorId, actorRole: 'ACCOUNTANT', action: approved ? 'loan_approved' : 'loan_rejected', targetType: 'loan', targetId: action.loanId, metadata: { decision: action.decision, notes: action.notes }, timestamp: nowISO(), severity: 'INFO' })]
      };
    }

    case 'REPAY_LOAN': {
      const loans = state.loans || [];
      const loan = loans.find(l => l.id === action.loanId);
      if (!loan) return state;
      const updatedSchedule = loan.schedule.map(s => s.installmentNo === action.installmentNo ? { ...s, status: 'PAID' as const, paidAt: nowISO() } : s);
      const allPaid = updatedSchedule.every(s => s.status === 'PAID');
      const ledgerEntry: any = { id: uid('led'), type: 'LOAN_REPAYMENT', amount: action.amount, memberId: loan.memberId, postedAt: nowISO(), postedBy: 'chapa-system' };
      return {
        ...state,
        loans: loans.map(l => l.id === action.loanId ? { ...l, schedule: updatedSchedule, totalRepaid: l.totalRepaid + action.amount, status: allPaid ? 'REPAID' as const : 'ACTIVE' as const } : l),
        ledger: [...state.ledger, ledgerEntry],
        notifications: [...state.notifications, { id: uid('n'), userId: loan.memberId, template: 'loan_repaid', title: allPaid ? 'Loan Fully Repaid! 🎉' : 'Installment Paid', body: allPaid ? `Congratulations! Your loan of ${loan.amount.toLocaleString()} ETB has been fully repaid.` : `Installment #${action.installmentNo} of ${action.amount.toLocaleString()} ETB received.`, channel: 'IN_APP' as const, read: false, createdAt: nowISO() }]
      };
    }

    // ─── Seleme Engine ───────────────────────────────────────────────────────
    case 'PLACE_SELEME_BID': {
      const newBid: any = {
        id: uid('bid'),
        equbId: action.equbId,
        cycleNumber: action.cycleNumber,
        memberId: action.memberId,
        bidPercent: action.bidPercent,
        timestamp: nowISO(),
        flagged: action.bidPercent >= 12
      };
      return {
        ...state,
        selemeBids: [...(state.selemeBids || []), newBid],
        auditLog: [...state.auditLog, audit({ category: 'seleme', actorId: action.memberId, actorRole: 'MEMBER', action: 'bid_placed', targetType: 'seleme', metadata: { bidPercent: action.bidPercent }, timestamp: nowISO(), severity: newBid.flagged ? 'WARN' : 'INFO' })]
      };
    }

    case 'RESOLVE_SELEME': {
      // Find the winning bid
      const bids = (state.selemeBids || []).filter(b => b.equbId === action.equbId && b.cycleNumber === action.cycleNumber);
      if (bids.length === 0) return state;
      const winningBid = bids.reduce((prev, current) => (prev.bidPercent > current.bidPercent) ? prev : current);
      
      const equb = state.equbs.find(e => e.id === action.equbId);
      if (!equb) return state;
      
      const totalDiscount = equb.cyclePayout * (winningBid.bidPercent / 100);
      const splitAmount = totalDiscount / 2;
      
      const ledgerEntry: any = { id: uid('led'), type: 'SELEME_SPLIT', amount: splitAmount, equbId: action.equbId, postedAt: nowISO(), postedBy: 'system' };
      
      return {
        ...state,
        ledger: [...state.ledger, ledgerEntry],
        auditLog: [...state.auditLog, audit({ category: 'seleme', actorId: 'system', actorRole: 'SYSTEM_ADMIN', action: 'auction_resolved', targetType: 'seleme', metadata: { winningBidId: winningBid.id, splitAmount }, timestamp: nowISO(), severity: 'INFO' })],
        notifications: [...state.notifications, { id: uid('n'), userId: winningBid.memberId, template: 'seleme_won', title: 'Seleme Auction Won', body: `Your bid of ${winningBid.bidPercent}% won the auction.`, channel: 'IN_APP' as const, read: false, createdAt: nowISO() }]
      };
    }

    // ─── Disputes Tribunal ───────────────────────────────────────────────────
    case 'FILE_DISPUTE': {
      const newDispute: any = {
        id: uid('disp'),
        memberId: action.memberId,
        category: action.category,
        status: 'OPEN',
        tier: 1, // Starts at CSO
        description: action.description,
        createdAt: nowISO(),
        legalHoldApplied: false
      };
      return {
        ...state,
        disputes: [...(state.disputes || []), newDispute],
        auditLog: [...state.auditLog, audit({ category: 'compliance', actorId: action.memberId, actorRole: 'MEMBER', action: 'dispute_filed', targetType: 'dispute', targetId: newDispute.id, metadata: { category: action.category }, timestamp: nowISO(), severity: 'INFO' })]
      };
    }

    case 'ESCALATE_DISPUTE': {
      const disputes = state.disputes || [];
      const dispute = disputes.find(d => d.id === action.disputeId);
      if (!dispute) return state;
      
      const newTier = action.targetTier;
      const appliesLegalHold = newTier === 4; // Arbitration forces legal hold
      
      let newHolds = state.legalHolds || [];
      if (appliesLegalHold && !dispute.legalHoldApplied) {
        newHolds = [...newHolds, { id: uid('hold'), targetType: 'MEMBER', targetId: dispute.memberId, reason: `Auto-applied for Tier 4 Dispute ${dispute.id}`, appliedBy: 'system', appliedAt: nowISO(), status: 'ACTIVE' } as any];
      }

      return {
        ...state,
        disputes: disputes.map(d => d.id === action.disputeId ? { ...d, tier: newTier, legalHoldApplied: d.legalHoldApplied || appliesLegalHold } : d),
        legalHolds: newHolds,
        auditLog: [...state.auditLog, audit({ category: 'compliance', actorId: 'system', actorRole: 'SYSTEM_ADMIN', action: 'dispute_escalated', targetType: 'dispute', targetId: action.disputeId, metadata: { newTier, legalHoldApplied: appliesLegalHold }, timestamp: nowISO(), severity: appliesLegalHold ? 'CRITICAL' : 'WARN' })]
      };
    }

    case 'RESOLVE_DISPUTE': {
      const disputes = state.disputes || [];
      return {
        ...state,
        disputes: disputes.map(d => d.id === action.disputeId ? { ...d, status: 'RESOLVED', resolutionNotes: action.resolutionNotes, resolvedAt: nowISO() } : d),
        auditLog: [...state.auditLog, audit({ category: 'compliance', actorId: 'system', actorRole: 'SYSTEM_ADMIN', action: 'dispute_resolved', targetType: 'dispute', targetId: action.disputeId, metadata: {}, timestamp: nowISO(), severity: 'INFO' })]
      };
    }

    // ─── Governance & Board Resolutions ──────────────────────────────────────
    case 'RECORD_RESOLUTION': {
      const newRes = { ...action.resolution, id: uid('br') } as any;
      return {
        ...state,
        boardResolutions: [...(state.boardResolutions || []), newRes],
        auditLog: [...state.auditLog, audit({ category: 'governance', actorId: 'system', actorRole: 'SYSTEM_ADMIN', action: 'board_resolution_recorded', targetType: 'system', targetId: newRes.id, metadata: { impact: newRes.impact }, timestamp: nowISO(), severity: 'CRITICAL' })]
      };
    }

    default:
      return state;
  }
}

// ─── Context ──────────────────────────────────────────────────────────────────

type ViewKey =
  | 'dashboard' | 'members' | 'equbs' | 'contributions' | 'pay'
  | 'payment-queue' | 'kyc-queue' | 'ledger' | 'capital-fund'
  | 'draws' | 'seleme' | 'audit' | 'manual-ops' | 'adapters'
  | 'reports' | 'disputes' | 'notifications' | 'settings' | 'profile' | 'risks'
  | 'chapa-transactions' | 'webhook-events'
  | 'savings' | 'loans' | 'loan-queue' | 'member-ledger';

export const StateContext = createContext<{
  state: AppState;
  dispatch: (action: Action) => Promise<void> | void;
  currentUser: User;
  language: Language;
  setLanguage: (lang: Language) => void;
  isLoggedIn?: boolean;
  setIsLoggedIn?: (val: boolean) => void;
  view?: string;
  setView?: (v: ViewKey) => void;
} | null>(null);

// ─── Navigation ───────────────────────────────────────────────────────────────

const NAV_GROUPS: Array<{ title: string; items: Array<{ key: ViewKey; label: string; icon: string; perm: Permission | Permission[]; badge?: 'queue' | 'notifications' }> }> = [
  { title: 'Workspace', items: [
    { key: 'dashboard', label: 'Dashboard', icon: 'home', perm: 'view_dashboard' },
    { key: 'notifications', label: 'Notifications', icon: 'notif', perm: 'view_notifications', badge: 'notifications' },
  ]},
  { title: 'Member', items: [
    { key: 'profile', label: 'My Profile', icon: 'members', perm: 'view_own_profile' },
    { key: 'member-ledger', label: 'My Ledger', icon: 'ledger', perm: 'view_own_profile' },
    { key: 'equbs', label: 'My Equbs', icon: 'equb', perm: 'enroll_equb' },
    { key: 'pay', label: 'Make Payment', icon: 'payment', perm: 'submit_payment_proof' },
    { key: 'seleme', label: 'Seleme Auction', icon: 'seleme', perm: 'place_seleme_bid' },
    { key: 'savings', label: 'Savings Account', icon: 'capital', perm: 'view_savings' },
    { key: 'loans', label: 'Loans', icon: 'ledger', perm: 'view_loans' },
  ]},
  { title: 'Operations', items: [
    { key: 'payment-queue', label: 'Payment Review', icon: 'review', perm: ['view_payment_queue', 'view_payment_readonly'], badge: 'queue' },
    { key: 'kyc-queue', label: 'KYC Review', icon: 'shield', perm: ['view_kyc_queue', 'view_kyc_readonly'], badge: 'queue' },
    { key: 'members', label: 'Members', icon: 'members', perm: 'view_members' },
    { key: 'manual-ops', label: 'Manual Ops Console', icon: 'admin', perm: 'view_manual_ops_dashboard' },
  ]},
  { title: 'Finance', items: [
    { key: 'ledger', label: 'General Ledger', icon: 'ledger', perm: 'view_ledger' },
    { key: 'capital-fund', label: 'Capital Fund', icon: 'capital', perm: 'view_capital_fund' },
    { key: 'contributions', label: 'Contributions', icon: 'payment', perm: 'view_contributions' },
    { key: 'chapa-transactions', label: 'Chapa Transactions', icon: 'review', perm: 'view_manual_ops_dashboard' },
    { key: 'loan-queue', label: 'Loan Origination', icon: 'review', perm: 'manage_loans' },
  ]},
  { title: 'Equb Operations', items: [
    { key: 'equbs', label: 'Active Equbs', icon: 'equb', perm: 'view_equbs' },
    { key: 'draws', label: 'Draw Sessions', icon: 'draw', perm: 'view_draw' },
  ]},
  { title: 'Compliance', items: [
    { key: 'audit', label: 'Audit Trail', icon: 'audit', perm: 'view_audit_log' },
    { key: 'risks', label: 'Risk Register', icon: 'shield', perm: 'view_audit_log' },
    { key: 'disputes', label: 'Disputes', icon: 'dispute', perm: 'view_disputes' },
  ]},
  { title: 'Platform', items: [
    { key: 'adapters', label: 'Adapter Registry', icon: 'adapter', perm: 'view_adapter_registry' },
    { key: 'webhook-events', label: 'Webhook Logs', icon: 'review', perm: 'view_adapter_registry' },
    { key: 'reports', label: 'Reports', icon: 'reports', perm: 'view_reports' },
    { key: 'settings', label: 'Settings', icon: 'settings', perm: 'view_dashboard' },
  ]},
];

const viewBreadcrumbs: Record<ViewKey, string> = {
  dashboard: 'Dashboard', notifications: 'Notifications', profile: 'My Profile', equbs: 'My Equbs',
  pay: 'Make Payment', seleme: 'Seleme Auction', 'payment-queue': 'Payment Review', 'kyc-queue': 'KYC Review',
  members: 'Members', 'manual-ops': 'Manual Ops Console', ledger: 'General Ledger',
  'capital-fund': 'Capital Fund', contributions: 'Contributions', draws: 'Draw Sessions',
  audit: 'Audit Trail', risks: 'Risk Register', disputes: 'Disputes',
  adapters: 'Adapter Registry', reports: 'Reports', settings: 'Settings',
  'chapa-transactions': 'Chapa Transactions', 'webhook-events': 'Webhook Logs',
  savings: 'My Savings Account', loans: 'My Loans', 'loan-queue': 'Loan Origination Queue',
  'member-ledger': 'My Ledger',
};

// ─── Sidebar ──────────────────────────────────────────────────────────────────

function Sidebar({ active, onNav }: { active: ViewKey; onNav: (k: ViewKey) => void }) {
  const ctx = useContext(StateContext)!;
  const { currentUser, state, language, setIsLoggedIn } = ctx;
  const pendingPayments = state.paymentQueue.length;
  const pendingKYC = state.kycSubmissions.filter(k => k.status === 'PENDING_REVIEW' || k.status === 'UNDER_REVIEW').length;
  const unreadNotifications = state.notifications.filter(n => n.userId === currentUser.id && !n.read).length;
  const initials = currentUser.fullName.split(' ').map(s => s[0]).slice(0, 2).join('');

  return (
    <aside className="lv-sidebar">
      <div>
        <div className="lv-brand" style={{ paddingBottom: '16px', marginBottom: '12px' }}>
          <div className="lv-brand-mark">
            <span className="lv-brand-name">{t('Lakeview', language)}</span>
            <span className="lv-brand-dot" />
          </div>
          <div className="lv-brand-sub">{t('Digital Equb · v1.0', language)}</div>
        </div>
        <div style={{ padding: '0 24px 16px', borderBottom: '1px solid var(--line-soft)', marginBottom: '16px' }}>
          <div className="lv-user-chip" style={{ background: 'var(--ink-2)', border: '1px solid var(--line)', borderRadius: '6px', padding: '10px 14px', width: '100%', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="lv-user-avatar" style={{ flexShrink: 0, width: '32px', height: '32px', borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent), var(--accent-deep))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, color: 'var(--ink-0)', fontSize: '13px' }}>{initials}</div>
            <div style={{ overflow: 'hidden' }}>
              <div className="lv-user-name" style={{ fontSize: '13px', fontWeight: 600, whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden', color: 'var(--text-0)' }}>{currentUser.fullName}</div>
              <div className="lv-user-role" style={{ fontSize: '9px', opacity: 0.8, color: 'var(--text-2)', letterSpacing: '1px', textTransform: 'uppercase', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>{t(ROLE_LABELS[currentUser.role] || currentUser.role, language)}</div>
            </div>
          </div>
        </div>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', paddingBottom: '16px' }}>
        {NAV_GROUPS.map((group, idx) => {
          const visible = group.items.filter(item => {
            const perms = Array.isArray(item.perm) ? item.perm : [item.perm];
            return perms.some(p => hasPermission(currentUser, p));
          });
          if (visible.length === 0) return null;
          return (
            <div className="lv-nav-section" key={group.title} style={{ padding: '8px 0' }}>
              <div className="lv-nav-section-title">{t(group.title, language)}</div>
              {visible.map(item => (
                <div key={item.key} className={`lv-nav-item ${active === item.key ? 'active' : ''}`} onClick={() => onNav(item.key)}>
                  <Icon name={item.icon} size={16} />
                  <span>{t(item.label, language)}</span>
                  {item.badge === 'queue' && item.key === 'payment-queue' && pendingPayments > 0 && <span className="lv-nav-badge">{pendingPayments}</span>}
                  {item.badge === 'queue' && item.key === 'kyc-queue' && pendingKYC > 0 && <span className="lv-nav-badge warn">{pendingKYC}</span>}
                  {item.badge === 'notifications' && item.key === 'notifications' && unreadNotifications > 0 && <span className="lv-nav-badge">{unreadNotifications}</span>}
                </div>
              ))}
            </div>
          );
        })}
      </div>
      <div style={{ padding: '12px 24px 0', borderTop: '1px solid var(--line-soft)' }}>
        <button id="btn-logout-sidebar" className="lv-btn secondary btn-logout" style={{ width: '100%', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', fontSize: '13px', fontWeight: 500, borderRadius: '4px', border: '1px solid var(--line)', background: 'transparent', color: 'var(--text-1)' }} onClick={() => { if (setIsLoggedIn) setIsLoggedIn(false); }} title={t('Sign Out', language)}>
          <Icon name="logout" size={14} /><span>{t('Sign Out', language)}</span>
        </button>
      </div>
    </aside>
  );
}

// ─── Topbar ───────────────────────────────────────────────────────────────────

function Topbar({ view }: { view: ViewKey }) {
  const ctx = useContext(StateContext)!;
  const { currentUser, state, dispatch, language, setLanguage } = ctx;
  const personae = state.users.filter(u => u.role !== 'GUEST');
  const mappedBreadcrumb = viewBreadcrumbs[view] || view;
  return (
    <header className="lv-topbar">
      <div className="lv-breadcrumb">{t('Platform', language)} · {t(mappedBreadcrumb, language)}</div>
      <div className="lv-topbar-right">
        <button id="btn-lang-toggle" className="lv-role-switcher" style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', gap: 4, alignItems: 'center', fontSize: '10px', letterSpacing: 1, color: 'var(--text-3)', padding: '4px 8px' }} onClick={() => setLanguage(language === 'EN' ? 'AM' : 'EN')}>
          <span style={{ color: language === 'EN' ? 'var(--accent)' : 'var(--text-3)' }}>EN</span>
          <span style={{ color: 'var(--line-soft)' }}>|</span>
          <span style={{ color: language === 'AM' ? 'var(--accent)' : 'var(--text-3)' }}>AM</span>
        </button>
        <select className="lv-role-switcher" value={currentUser.id} onChange={e => dispatch({ type: 'SET_USER', userId: e.target.value })} title="Switch persona">
          <optgroup label={t('Operations', language)}>
            {personae.filter(u => u.role !== 'MEMBER').map(u => <option key={u.id} value={u.id}>{t(ROLE_LABELS[u.role] || u.role, language)}</option>)}
          </optgroup>
          <optgroup label={t('Members', language)}>
            {personae.filter(u => u.role === 'MEMBER').map(u => <option key={u.id} value={u.id}>{u.fullName}</option>)}
          </optgroup>
        </select>
      </div>
    </header>
  );
}

// ─── Root App ─────────────────────────────────────────────────────────────────

export default function App() {
  const [setupDone, setSetupDone] = useState<boolean>(() => isSetupComplete());
  const [state, setState] = useState<AppState>(() => loadState());
  const [view, setView] = useState<ViewKey>('dashboard');
  const [language, setLanguage] = useState<Language>('EN');
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [accountSetupDone, setAccountSetupDone] = useState<boolean>(false);

  // Persist every state change to localStorage
  useEffect(() => { saveState(state); }, [state]);

  useEffect(() => {
    if (language === 'AM') document.documentElement.classList.add('lang-am');
    else document.documentElement.classList.remove('lang-am');
  }, [language]);

  useEffect(() => { setView('dashboard'); }, [state.currentUserId]);

  // Synchronous local dispatch — no network calls needed
  const dispatch = useCallback((action: Action) => {
    setState(prev => reducer(prev, action));
  }, []);

  const currentUser = useMemo(() => state.users.find(u => u.id === state.currentUserId), [state]);

  // ── Setup wizard gate (first run only) ─────────────────────────────────
  if (!setupDone) {
    return (
      <>
        <style>{cssStyles}</style>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=Noto+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" />
        <InitialSetupWizard onCompleted={() => {
          setState(loadState());  // pick up the state written by the wizard
          setSetupDone(true);
        }} />
      </>
    );
  }

  // ── Login screen ─────────────────────────────────────────────────────────
  if (!isLoggedIn) {
    return (
      <StateContext.Provider value={{ state, dispatch, currentUser: currentUser as User, language, setLanguage, isLoggedIn, setIsLoggedIn, view, setView }}>
        <style>{cssStyles}</style>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=Noto+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;500;600;700&display=swap" />
        <LoginRegistration
          onLoginSuccess={(userId, skipSetup) => { setIsLoggedIn(true); setAccountSetupDone(skipSetup); }}
          onContinueAsGuest={() => { setIsLoggedIn(true); setAccountSetupDone(true); }}
          onResetDatabaseSetup={() => { clearSetup(); setSetupDone(false); }}
        />
      </StateContext.Provider>
    );
  }

  if (!currentUser) {
    return (
      <>
        <style>{cssStyles}</style>
        <div className="lv-app-shell" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
          <div className="lv-empty">
            <div className="lv-empty-title">Loading prototype data</div>
            <div className="lv-empty-body">Initialising local state...</div>
          </div>
        </div>
      </>
    );
  }

  // ── Account setup gate ───────────────────────────────────────────────────
  if (!accountSetupDone) {
    return (
      <>
        <style>{cssStyles}</style>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=Noto+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" />
        <AccountSetupWizard 
          role={currentUser.role} 
          onCompleted={() => {
            setAccountSetupDone(true);
            setView('dashboard');
          }} 
        />
      </>
    );
  }

  // ── Main App Shell ────────────────────────────────────────────────────────
  const renderView = () => {
    switch (view) {
      case 'dashboard':     return <Dashboard onNav={setView} />;
      case 'pay':           return <MakePaymentView />;
      case 'payment-queue': return <PaymentQueueView />;
      case 'kyc-queue':     return <KYCQueueView />;
      case 'ledger':        return <LedgerView />;
      case 'capital-fund':  return <CapitalFundView />;
      case 'equbs':         return <EqubsView />;
      case 'members':       return <MembersView />;
      case 'contributions': return <ContributionsView />;
      case 'audit':         return <AuditView />;
      case 'risks':         return <RisksView />;
      case 'adapters':      return <AdaptersView />;
      case 'manual-ops':    return <ManualOpsView />;
      case 'notifications': return <NotificationsView />;
      case 'profile':       return <ProfileView />;
      case 'draws':         return <DrawsView />;
      case 'seleme':        return <SelemeView />;
      case 'reports':       return <ReportsView />;
      case 'disputes':      return <DisputesView />;
      case 'settings':      return <SettingsView />;
      case 'chapa-transactions': return <ChapaTransactionsView />;
      case 'webhook-events': return <WebhookEventsQueue />;
      case 'savings':        return <SavingsView />;
      case 'loans':          return <LoansView />;
      case 'loan-queue':     return <LoanOriginationQueue />;
      case 'member-ledger':  return <MemberLedgerView />;
      default:              return <Dashboard onNav={setView} />;
    }
  };

  return (
    <StateContext.Provider value={{ state, dispatch, currentUser, language, setLanguage, isLoggedIn, setIsLoggedIn, view, setView }}>
      <style>{cssStyles}</style>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=Noto+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" />
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;500;600;700&display=swap" />
      <div className={`lv-shell ${language === 'AM' ? 'lang-am' : ''}`}>
        <Sidebar active={view} onNav={setView} />
        <div className="lv-main">
          <Topbar view={view} />
          {renderView()}
        </div>
      </div>
    </StateContext.Provider>
  );
}
