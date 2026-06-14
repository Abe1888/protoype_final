import React, { useState, useMemo, useContext, useEffect } from 'react';
import {
  Role, MemberLifecycleState, PaymentIntentStatus, ReviewDecision, DocumentType, EqubType,
  User, KYCSubmission, KYCReviewDecisionRecord, Equb, Contribution, PaymentIntent, PaymentProof,
  PaymentReviewQueueEntry, PaymentReviewDecisionRecord, LedgerEntry, AuditLogEntry, AdapterRegistration,
  Branch, Notification, Permission, ROLE_LABELS, RBAC, Action
} from '../../types';
import { Icon } from '../Icon';
import { PaymentReviewModal, KYCReviewModal, SLAIndicator } from '../ReviewWorkflows';
import { StateContext } from '../../App';
import { t, Language } from '../../lib/translations';
import { CreditTelemetryWidget, JointCustodyDARView, LiveDrawRoomComponent } from '../SpecialModules';
import { generateChecksum } from '../../lib/clientRuntime';


/* ═══════════════════════════════════════════════════════════════════════════
   SECTION 1 — INTERFACES & ROUTING HELPERS
   ═══════════════════════════════════════════════════════════════════════════ */

function routePayment(): string { return 'manual-payment'; }
function routeKYC(): string { return 'manual-kyc'; }

export function hasPermission(userOrRole: User | Role, perm: Permission): boolean {
  if (typeof userOrRole === 'string') {
    return RBAC[userOrRole]?.includes(perm) ?? false;
  }
  const { role, lifecycle } = userOrRole;
  if (role === 'MEMBER' && lifecycle !== 'ACTIVE' && lifecycle !== 'REACTIVATED') {
    const RESTRICTED: Permission[] = [
      'view_equbs', 'enroll_equb', 'view_contributions',
      'submit_payment_proof', 'view_seleme', 'place_seleme_bid', 'view_draw',
    ];
    if (RESTRICTED.includes(perm)) return false;
  }
  return RBAC[role]?.includes(perm) ?? false;
}

export function relTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const abs = Math.abs(diff);
  const future = diff < 0;
  const min = Math.floor(abs / 60_000);
  const hr = Math.floor(abs / 3600_000);
  const d = Math.floor(abs / 86400_000);
  let s = min < 60 ? `${min}m` : hr < 24 ? `${hr}h` : `${d}d`;
  return future ? `in ${s}` : `${s} ago`;
}

const hoursFromNow = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();

/* ═══════════════════════════════════════════════════════════════════════════
   SECTION 2 — GENERAL UI COMPONENTS
   ═══════════════════════════════════════════════════════════════════════════ */

export function PageHeader({ eyebrow, title, lede }: { eyebrow: string; title: string; lede?: string }) {
  return (
    <div className="lv-page-header">
      <div className="lv-page-eyebrow">{eyebrow}</div>
      <h1 className="lv-page-title">{title}</h1>
      {lede && <p className="lv-page-lede">{lede}</p>}
    </div>
  );
}

export function FailsafeBanner({ kind }: { kind: 'payment' | 'kyc' }) {
  const { language } = useContext(StateContext)!;
  return (
    <div className="lv-failsafe-banner">
      <div className="lv-failsafe-banner-icon">
        <Icon name="shield" size={18} />
      </div>
      <div className="lv-failsafe-banner-text">
        <div className="lv-failsafe-banner-title">{t('Permanent Failsafe Capability', language)}</div>
        <div className="lv-failsafe-banner-body">
          {kind === 'payment'
            ? t('Manual Payment Reconciliation is the v1.0 primary workflow and a permanent platform capability. Disabling requires Board resolution per Appendix G.', language)
            : t('Manual Identity Verification is the v1.0 primary workflow and a permanent platform capability. Disabling requires Board resolution per Appendix G.', language)}
        </div>
      </div>
      <span className="lv-badge ok">{t('Healthy', language)}</span>
    </div>
  );
}

export function Forbidden() {
  const { currentUser, language } = useContext(StateContext)!;
  const translatedRole = t(ROLE_LABELS[currentUser.role] || currentUser.role, language);
  return (
    <div className="lv-page">
      <PageHeader
        eyebrow={t('Access denied', language)}
        title={t('Insufficient permissions', language)}
        lede={`${t('Workspace', language)}: ${translatedRole}. ${t('Your role (${ROLE_LABELS[currentUser.role]}) does not have permission to view this resource. Switch persona using the top-right selector to explore other workflows.', language)}`}
      />
      <div className="lv-notice err">
        <div className="lv-notice-title">{t('RBAC Enforcement', language)}</div>
        <div className="lv-notice-body">{t('This is a UI-layer enforcement. In production, this same check is mirrored at the API gateway, application service, and PostgreSQL Row-Level Security layers.', language)}</div>
      </div>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    PENDING: 'warn', PAID: 'ok', LATE: 'err', DEFAULTED: 'err',
    ACTIVE: 'ok', SUSPENDED: 'err', CLOSED: 'neutral', REACTIVATED: 'ok',
    PENDING_KYC: 'warn', KYC_UNDER_REVIEW: 'info', AWAITING_KYC_RESUBMIT: 'warn',
    KYC_REJECTED: 'err', BRANCH_TRANSFER_PENDING: 'warn', PENDING_DELETION: 'err',
    DRAFT: 'neutral', ENROLLING: 'info', COMPLETED: 'ok',
  };
  return <span className={`lv-badge ${map[status] ?? 'neutral'}`}>{status.replace(/_/g, ' ')}</span>;
}

export function PaymentStatusBadge({ status }: { status: PaymentIntentStatus }) {
  const map: Record<PaymentIntentStatus, string> = {
    AWAITING_MEMBER_PROOF: 'warn',
    PENDING_VERIFICATION: 'info',
    PENDING_REVIEW: 'info',
    AWAITING_MEMBER_RESUBMIT: 'warn',
    ESCALATED: 'err',
    PARTIALLY_PAID: 'warn',
    APPROVED: 'ok',
    REJECTED: 'err',
    REVERSED: 'neutral',
  };
  return <span className={`lv-badge ${map[status]}`}>{status.replace(/_/g, ' ')}</span>;
}

export function Stat({ label, value, meta }: { label: string; value: string; meta?: React.ReactNode }) {
  return (
    <div className="lv-stat">
      <div className="lv-stat-label">{label}</div>
      <div className="lv-stat-value">{value}</div>
      {meta && <div className="lv-stat-meta">{meta}</div>}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   SECTION 3 — VIEW: DASHBOARD
   ═══════════════════════════════════════════════════════════════════════════ */

export type ViewKey =
  | 'dashboard' | 'members' | 'equbs' | 'contributions' | 'pay'
  | 'payment-queue' | 'kyc-queue' | 'ledger' | 'capital-fund'
  | 'draws' | 'seleme' | 'audit' | 'manual-ops' | 'adapters'
  | 'reports' | 'disputes' | 'notifications' | 'settings' | 'profile';

