import React, { useState, useMemo, useContext, useEffect, useRef } from 'react';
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
import { generateChecksum, nowISO } from '../../lib/clientRuntime';
import { ViewKey, hasPermission, relTime, PageHeader, FailsafeBanner, Forbidden, StatusBadge, PaymentStatusBadge, Stat } from '../shared/Primitives';


export function KYCQueueTable({ limit, onNav }: { limit?: number; onNav: (k: ViewKey) => void }) {
  const { state, currentUser, dispatch } = useContext(StateContext)!;
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const pending = state.kycSubmissions.filter(k => k.status === 'PENDING_REVIEW' || k.status === 'UNDER_REVIEW');
  const queue = limit ? pending.slice(0, limit) : pending;
  const canDecide = hasPermission(currentUser, 'decide_kyc');

  if (queue.length === 0) {
    return <div className="lv-empty"><div className="lv-empty-title">No pending KYC</div><div className="lv-empty-body">All identity submissions have been processed.</div></div>;
  }

  return (
    <>
      <table className="lv-table">
        <thead>
          <tr>
            <th>Submission</th><th>Member</th><th>Document type</th>
            <th>Submitted</th><th>SLA</th><th>AML Risk</th><th></th>
          </tr>
        </thead>
        <tbody>
          {queue.map(k => {
            const m = state.users.find(u => u.id === k.memberId);
            return (
              <tr key={k.id}>
                <td className="mono">{k.id}</td>
                <td>{m?.fullName}<div style={{fontSize:10,color:'var(--text-3)'}}>{m?.phone}</div></td>
                <td><span className="lv-badge neutral">{k.documentType.replace(/_/g, ' ')}</span></td>
                <td>{relTime(k.submittedAt)}</td>
                <td><SLAIndicator dueAt={k.slaDueAt} /></td>
                <td><span className={`lv-badge ${k.amlRiskScore === 'HIGH' ? 'err' : k.amlRiskScore === 'MEDIUM' ? 'warn' : 'ok'}`}>{k.amlRiskScore}</span></td>
                <td><button className="lv-btn lv-btn-sm" onClick={() => setReviewingId(k.id)}>{canDecide ? 'Review' : 'View'}</button></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {reviewingId && (
        <KYCReviewModal
          kycId={reviewingId}
          state={state}
          currentUser={currentUser}
          dispatch={dispatch}
          onClose={() => setReviewingId(null)}
          readOnly={!canDecide}
        />
      )}
    </>
  );
}

export function KYCQueueView() {
  const { currentUser, language } = useContext(StateContext)!;
  if (!hasPermission(currentUser, 'view_kyc_queue') && !hasPermission(currentUser, 'view_kyc_readonly')) return <Forbidden />;
  return (
    <div className="lv-page">
      <PageHeader
        eyebrow={t("Compliance · Identity Verification", language)}
        title={t("KYC review queue", language)}
        lede={t("Manually verify member identity documents. Decisions are restricted to the Compliance Officer role and are immutably audit-logged.", language)}
      />
      <FailsafeBanner kind="kyc" />
      <div className="lv-card">
        <div className="lv-card-header">
          <h2 className="lv-card-title">{t('KYC Review Queue', language)}</h2>
        </div>
        <KYCQueueTable onNav={() => {}} />
      </div>
    </div>
  );
}

export function PaymentQueueTable({ limit, onNav }: { limit?: number; onNav: (k: ViewKey) => void }) {
  const { state, currentUser, dispatch } = useContext(StateContext)!;
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const queue = limit ? state.paymentQueue.slice(0, limit) : state.paymentQueue;
  const canDecide = hasPermission(currentUser, 'decide_payment');

  if (queue.length === 0) {
    return <div className="lv-empty"><div className="lv-empty-title">Queue is clear</div><div className="lv-empty-body">No payment submissions are pending review.</div></div>;
  }

  return (
    <>
      <table className="lv-table">
        <thead>
          <tr>
            <th>Intent</th><th>Member</th><th>Amount</th><th>FT Reference</th>
            <th>Channel</th><th>SLA</th><th>Priority</th><th></th>
          </tr>
        </thead>
        <tbody>
          {queue.map(q => {
            const pi = state.paymentIntents.find(p => p.id === q.paymentIntentId);
            const member = state.users.find(u => u.id === pi?.memberId);
            return (
              <tr key={q.id}>
                <td className="mono">{pi?.id}</td>
                <td>{member?.fullName}<div style={{fontSize:10,color:'var(--text-3)'}}>{member?.id}</div></td>
                <td className="mono" style={{color:'var(--text-0)'}}>{pi?.expectedAmount.toLocaleString()} ETB</td>
                <td className="mono">{pi?.proof?.ftReference}</td>
                <td><span className="lv-badge neutral">{pi?.proof?.channelUsed.replace('_', ' ')}</span></td>
                <td><SLAIndicator dueAt={q.slaDueAt} /></td>
                <td><span className={`lv-badge ${q.priority === 'RED' ? 'err' : q.priority === 'AMBER' ? 'warn' : 'ok'}`}>{q.priority}</span></td>
                <td>
                  {canDecide ? (
                    <button className="lv-btn lv-btn-sm" onClick={() => setReviewingId(q.id)}>Review</button>
                  ) : (
                    <button className="lv-btn lv-btn-sm secondary" onClick={() => setReviewingId(q.id)}>View</button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {reviewingId && (
        <PaymentReviewModal
          queueId={reviewingId}
          state={state}
          currentUser={currentUser}
          dispatch={dispatch}
          onClose={() => setReviewingId(null)}
          readOnly={!canDecide}
        />
      )}
    </>
  );
}

export function PaymentQueueView() {
  const { state, currentUser, language } = useContext(StateContext)!;
  const canSee = hasPermission(currentUser, 'view_payment_queue') || hasPermission(currentUser, 'view_payment_readonly');
  if (!canSee) return <Forbidden />;
  return (
    <div className="lv-page">
      <PageHeader
        eyebrow={t("Operations · Payment Reconciliation", language)}
        title={t("Payment review queue", language)}
        lede={t("Verify member-submitted contribution proofs against bank statements. Approve to post to ledger; reject with documented reason.", language)}
      />
      <FailsafeBanner kind="payment" />
      <div className="lv-card">
        <div className="lv-card-header">
          <h2 className="lv-card-title">{t('Payment Review Queue', language)}</h2>
        </div>
        <PaymentQueueTable onNav={() => {}} />
      </div>
    </div>
  );
}

export function EqubsView() {
  const { state, currentUser, dispatch, language, setView } = useContext(StateContext)!;

  // Inner detailed helper component for metadata items
  const DetailBlock = ({ icon, label, value, valueColor, valueStyle }: { icon: string; label: string; value: string; valueColor?: string; valueStyle?: React.CSSProperties }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{
        width: 34,
        height: 34,
        borderRadius: '50%',
        border: '1px solid var(--line-soft)',
        background: 'var(--ink-2)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--text-2)',
        flexShrink: 0
      }}>
        <Icon name={icon} size={14} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        <span style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '9px',
          letterSpacing: '1px',
          textTransform: 'uppercase',
          color: 'var(--text-3)'
        }}>
          {label}
        </span>
        <span style={{
          fontSize: '13px',
          fontWeight: 600,
          color: valueColor ?? 'var(--text-0)',
          ...valueStyle
        }}>
          {value}
        </span>
      </div>
    </div>
  );

  // Create Equb form state
  const canCreate = hasPermission(currentUser, 'create_equb');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newEqubName, setNewEqubName] = useState('');
  const [newEqubNameAm, setNewEqubNameAm] = useState('');
  const [newEqubType, setNewEqubType] = useState<'WEEKLY_PREMIUM' | 'MONTHLY_CORPORATE' | 'CUSTOM'>('WEEKLY_PREMIUM');
  const [newEqubBranch, setNewEqubBranch] = useState(state.branches[0]?.id || 'br_merkato');
  const [newEqubMinContrib, setNewEqubMinContrib] = useState(5000);
  const [newEqubPayout, setNewEqubPayout] = useState(250000);
  const [newEqubMaxMembers, setNewEqubMaxMembers] = useState(50);
  const [newEqubTotalRounds, setNewEqubTotalRounds] = useState(50);
  const [newEqubQuorum, setNewEqubQuorum] = useState(80);
  const [newEqubCpoRef, setNewEqubCpoRef] = useState('');
  const [createSuccess, setCreateSuccess] = useState('');

  const handleCreateEqub = () => {
    if (!newEqubName.trim() || !newEqubCpoRef.trim()) return;
    const drawOffsetDays = newEqubType === 'WEEKLY_PREMIUM' ? 7 : 30;
    dispatch({
      type: 'CREATE_EQUB',
      equb: {
        name: newEqubName.trim(),
        nameAm: newEqubNameAm.trim() || newEqubName.trim(),
        type: newEqubType,
        branchId: newEqubBranch,
        managerId: currentUser.id,
        minContribution: newEqubMinContrib,
        cyclePayout: newEqubPayout,
        maxMembers: newEqubMaxMembers,
        status: 'ENROLLING',
        totalRounds: newEqubTotalRounds,
        administratorLotCpoRef: newEqubCpoRef.trim(),
        quorumPercent: newEqubQuorum,
        nextDrawAt: new Date(Date.now() + drawOffsetDays * 24 * 3600_000).toISOString(),
      }
    });
    setCreateSuccess(`✅ ${newEqubName} created successfully!`);
    setShowCreateForm(false);
    setNewEqubName(''); setNewEqubNameAm(''); setNewEqubCpoRef('');
    setTimeout(() => setCreateSuccess(''), 5000);
  };

  return (
    <div className="lv-page">
      <PageHeader 
        eyebrow={t('Equb Operations', language)} 
        title={t('Active Equbs', language)} 
        lede={t('Browse, manage, and join Equbs across both branches.', language)} 
      />

      {/* Create Equb Button & Form — only for authorized roles */}
      {canCreate && (
        <div style={{ marginBottom: 24 }}>
          {createSuccess && (
            <div className="lv-notice info" style={{ marginBottom: 16 }}>
              <div className="lv-notice-title">{createSuccess}</div>
            </div>
          )}

          {!showCreateForm ? (
            <button className="lv-btn" onClick={() => setShowCreateForm(true)} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon name="plus" size={14} /> {t('Create New Equb', language)}
            </button>
          ) : (
            <div className="lv-card" style={{ borderLeft: '3px solid var(--accent)' }}>
              <div className="lv-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h2 className="lv-card-title">{t('Create New Equb', language)}</h2>
                </div>
                <button className="lv-btn lv-btn-sm secondary" onClick={() => setShowCreateForm(false)}>{t('Cancel', language)}</button>
              </div>
              <div className="lv-card-body">
                <div className="lv-grid-2" style={{ gap: 20 }}>
                  {/* Left column */}
                  <div>
                    <div className="lv-field">
                      <label className="lv-label">{t('Equb Name (English)', language)} *</label>
                      <input className="lv-input" placeholder="e.g. Merkato Weekly Premium" value={newEqubName} onChange={e => setNewEqubName(e.target.value)} />
                    </div>
                    <div className="lv-field" style={{ marginTop: 14 }}>
                      <label className="lv-label">{t('Equb Name (Amharic)', language)}</label>
                      <input className="lv-input" placeholder="e.g. መርካቶ ሳምንታዊ ፕሪሚዬም" value={newEqubNameAm} onChange={e => setNewEqubNameAm(e.target.value)} />
                    </div>
                    <div className="lv-field" style={{ marginTop: 14 }}>
                      <label className="lv-label">{t('Equb Type', language)} *</label>
                      <select className="lv-select" value={newEqubType} onChange={e => {
                        const val = e.target.value as typeof newEqubType;
                        setNewEqubType(val);
                        if (val === 'WEEKLY_PREMIUM') { setNewEqubMinContrib(5000); setNewEqubPayout(250000); setNewEqubMaxMembers(50); setNewEqubTotalRounds(50); }
                        if (val === 'MONTHLY_CORPORATE') { setNewEqubMinContrib(25000); setNewEqubPayout(1500000); setNewEqubMaxMembers(60); setNewEqubTotalRounds(60); }
                      }}>
                        <option value="WEEKLY_PREMIUM">{t('Weekly Premium Equb', language)}</option>
                        <option value="MONTHLY_CORPORATE">{t('Monthly Corporate Equb', language)}</option>
                        <option value="CUSTOM">{t('Custom Equb', language)}</option>
                      </select>
                    </div>
                    <div className="lv-field" style={{ marginTop: 14 }}>
                      <label className="lv-label">{t('Branch', language)} *</label>
                      <select className="lv-select" value={newEqubBranch} onChange={e => setNewEqubBranch(e.target.value)}>
                        {state.branches.length > 0 ? state.branches.map(b => (
                          <option key={b.id} value={b.id}>{b.name} ({b.id})</option>
                        )) : (
                          <>
                            <option value="br_merkato">Merkato Branch</option>
                            <option value="br_bishoftu">Bishoftu Branch</option>
                          </>
                        )}
                      </select>
                    </div>
                    <div className="lv-field" style={{ marginTop: 14 }}>
                      <label className="lv-label">{t('Administrator Lot CPO Reference', language)} *</label>
                      <input className="lv-input" placeholder="CPO-WKL-MRK-2025-001" value={newEqubCpoRef} onChange={e => setNewEqubCpoRef(e.target.value)} />
                      <p style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>{t('Per BR-01: Lot 1 must be secured by BoA CPO before enrollment opens.', language)}</p>
                    </div>
                  </div>

                  {/* Right column */}
                  <div>
                    <div className="lv-grid-2" style={{ gap: 14 }}>
                      <div className="lv-field">
                        <label className="lv-label">{t('Min Contribution (ETB)', language)}</label>
                        <input className="lv-input" type="number" value={newEqubMinContrib} onChange={e => setNewEqubMinContrib(Number(e.target.value))} min={1000} />
                      </div>
                      <div className="lv-field">
                        <label className="lv-label">{t('Cycle Payout (ETB)', language)}</label>
                        <input className="lv-input" type="number" value={newEqubPayout} onChange={e => setNewEqubPayout(Number(e.target.value))} min={10000} />
                      </div>
                    </div>
                    <div className="lv-grid-2" style={{ gap: 14, marginTop: 14 }}>
                      <div className="lv-field">
                        <label className="lv-label">{t('Max Members', language)}</label>
                        <input className="lv-input" type="number" value={newEqubMaxMembers} onChange={e => setNewEqubMaxMembers(Number(e.target.value))} min={10} max={500} />
                      </div>
                      <div className="lv-field">
                        <label className="lv-label">{t('Total Rounds', language)}</label>
                        <input className="lv-input" type="number" value={newEqubTotalRounds} onChange={e => setNewEqubTotalRounds(Number(e.target.value))} min={4} />
                      </div>
                    </div>
                    <div className="lv-field" style={{ marginTop: 14 }}>
                      <label className="lv-label">{t('Draw Quorum %', language)}</label>
                      <input className="lv-input" type="number" value={newEqubQuorum} onChange={e => setNewEqubQuorum(Number(e.target.value))} min={40} max={100} />
                      <p style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>{t('Per FR-03: Configurable 40–80%, default 50%.', language)}</p>
                    </div>

                    {/* Summary preview */}
                    <div className="lv-notice" style={{ marginTop: 20, borderLeft: '3px solid var(--accent)', background: 'var(--ink-3)' }}>
                      <div className="lv-notice-title">{t('Equb Preview', language)}</div>
                      <div className="lv-notice-body" style={{ fontSize: 12, lineHeight: 1.8, fontFamily: 'var(--font-mono)' }}>
                        {newEqubName || '—'} ({newEqubType.replace(/_/g, ' ')})<br/>
                        {t('Contribution:', language)} {newEqubMinContrib.toLocaleString()} ETB · {t('Payout:', language)} {newEqubPayout.toLocaleString()} ETB<br/>
                        {t('Members:', language)} {newEqubMaxMembers} · {t('Rounds:', language)} {newEqubTotalRounds} · {t('Quorum:', language)} {newEqubQuorum}%
                      </div>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 24 }}>
                  <button className="lv-btn secondary" onClick={() => setShowCreateForm(false)}>{t('Cancel', language)}</button>
                  <button
                    className="lv-btn"
                    disabled={!newEqubName.trim() || !newEqubCpoRef.trim() || newEqubMinContrib <= 0 || newEqubPayout <= 0}
                    onClick={handleCreateEqub}
                  >
                    <Icon name="plus" size={14} /> {t('Create Equb', language)}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Empty state when no equbs exist */}
      {state.equbs.length === 0 && (
        <div className="lv-notice warn" style={{ marginBottom: 24 }}>
          <div className="lv-notice-title">{t('No Equbs Created Yet', language)}</div>
          <div className="lv-notice-body">
            {canCreate 
              ? t('Use the "Create New Equb" button above to set up your first Equb. Per BR-01, the Administrator Lot must be secured with a BoA CPO reference before enrollment opens.', language)
              : t('No Equbs have been created by the administration yet. Please contact a Super Administrator to set up an Equb for your branch.', language)
            }
          </div>
        </div>
      )}

      <div className="lv-grid-2" style={{ gap: 28, marginTop: 10 }}>
        {state.equbs.map((e, index) => {
          const enrolled = (e.currentMembers / e.maxMembers) * 100;
          
          // Detect theme based on names
          const isCorporate = e.type.toLowerCase().includes('corporate') || e.name.toLowerCase().includes('bishoftu');
          const isPremium = e.type.toLowerCase().includes('premium') || e.name.toLowerCase().includes('merkato');

          // Premium gradients
          let cardBackground = 'linear-gradient(135deg, #1e1b4b 0%, #311042 50%, #111827 100%)'; // default dark majestic purple
          if (isPremium) {
            cardBackground = 'linear-gradient(135deg, #091a33 0%, #0c2e5c 35%, #1952a2 70%, #103467 100%)'; // premium blue
          } else if (isCorporate) {
            cardBackground = 'linear-gradient(135deg, #02231b 0%, #073b2e 35%, #0e5e47 70%, #053326 100%)'; // corporate green
          }

          // Dynamic card numbers
          const cardNumSegment2 = 1000 + (e.id.charCodeAt(e.id.length - 1) || 5) * 82;
          const cardNumSegment4 = 3000 + (e.id.charCodeAt(0) || 45) * 7;
          const cardNumber = `4284  ${cardNumSegment2}  9012  ${cardNumSegment4}`;

          return (
            <div 
              key={e.id}
              style={{
                background: 'var(--ink-1)',
                border: '1px solid var(--line-soft)',
                borderRadius: '16px',
                overflow: 'hidden',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease'
              }}
              className="hover:scale-[1.01] hover:shadow-[0_8px_30px_rgba(0,0,0,0.25)]"
            >
              {/* Virtual Visa Card Section (Top Half) */}
              <div style={{
                background: cardBackground,
                padding: '24px 28px',
                position: 'relative',
                overflow: 'hidden',
                color: '#ffffff',
                borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
              }}>
                {/* Wavy line pattern overlay */}
                <div style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  opacity: 0.12,
                  pointerEvents: 'none',
                  overflow: 'hidden'
                }}>
                  <svg width="100%" height="100%" viewBox="0 0 400 240" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
                    <path d="M-50,180 Q100,50 250,160 T550,120" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
                    <path d="M-50,200 Q100,70 250,180 T550,140" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
                    <path d="M-50,160 Q100,30 250,140 T550,100" stroke="white" strokeWidth="1" strokeLinecap="round" />
                    <path d="M-50,140 Q100,10 250,120 T550,80" stroke="white" strokeWidth="0.5" strokeLinecap="round" />
                  </svg>
                </div>

                {/* Card Title Header Row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative', zIndex: 1, marginBottom: 28 }}>
                  <div>
                    <h2 style={{
                      margin: 0,
                      fontSize: '18px',
                      fontWeight: 700,
                      letterSpacing: '-0.3px',
                      textShadow: '0 1px 2px rgba(0,0,0,0.3)',
                      color: '#ffffff'
                    }}>
                      {language === 'AM' ? e.nameAm : e.name}
                    </h2>
                    <div style={{
                      fontSize: '9px',
                      fontWeight: 600,
                      color: 'rgba(255, 255, 255, 0.65)',
                      letterSpacing: '1.5px',
                      marginTop: 3,
                      textTransform: 'uppercase'
                    }}>
                      {t('DIGITAL VIRTUAL VISA', language)}
                    </div>
                  </div>

                  <span style={{
                    fontSize: '10px',
                    fontWeight: 600,
                    letterSpacing: '1px',
                    background: 'rgba(255, 255, 255, 0.12)',
                    color: '#4ade80',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    padding: '3px 10px',
                    borderRadius: '20px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#4ade80', display: 'inline-block' }} />
                    {e.status.toUpperCase()}
                  </span>
                </div>

                {/* EMV Gold Chip and Visa Row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 1, marginBottom: 28 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    {/* Simulated Shiny Gold EMV Chip */}
                    <div style={{
                      width: 46,
                      height: 34,
                      background: 'linear-gradient(135deg, #f5d061 0%, #dfb73c 100%)',
                      borderRadius: '6px',
                      padding: '5px',
                      boxShadow: 'inset 0 1px 1.5px rgba(255,255,255,0.5), 0 2px 4px rgba(0,0,0,0.35)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      position: 'relative'
                    }}>
                      <div style={{
                        position: 'absolute',
                        top: 5,
                        bottom: 5,
                        left: 14,
                        borderLeft: '1px solid rgba(0,0,0,0.2)',
                        borderRight: '1px solid rgba(0,0,0,0.2)',
                        width: 14
                      }} />
                      <div style={{
                        position: 'absolute',
                        left: 5,
                        right: 5,
                        top: 16,
                        borderTop: '1px solid rgba(0,0,0,0.2)',
                        height: 1
                      }} />
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <div style={{ width: 5, height: 5, border: '1px solid rgba(0,0,0,0.25)', borderRadius: 1 }} />
                        <div style={{ width: 5, height: 5, border: '1px solid rgba(0,0,0,0.25)', borderRadius: 1 }} />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <div style={{ width: 5, height: 5, border: '1px solid rgba(0,0,0,0.25)', borderRadius: 1 }} />
                        <div style={{ width: 5, height: 5, border: '1px solid rgba(0,0,0,0.25)', borderRadius: 1 }} />
                      </div>
                    </div>

                    {/* Wireless contactless wave waves */}
                    <svg width="18" height="22" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth="2.5" strokeLinecap="round">
                      <path d="M4 8a8 8 0 0 1 0 8" />
                      <path d="M9 5a13 13 0 0 1 0 14" />
                      <path d="M14 2a18 18 0 0 1 0 20" />
                    </svg>
                  </div>

                  {/* High Quality Visa Logo */}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', userSelect: 'none' }}>
                    <div style={{
                      fontSize: '24px',
                      fontWeight: 900,
                      fontStyle: 'italic',
                      color: '#ffffff',
                      lineHeight: '22px',
                      letterSpacing: '-1px',
                      fontFamily: 'system-ui, sans-serif'
                    }}>
                      VISA
                    </div>
                    <div style={{
                      fontSize: '7px',
                      fontWeight: 700,
                      color: 'rgba(255,255,255,0.7)',
                      letterSpacing: '2.5px',
                      marginTop: 2,
                      textTransform: 'uppercase'
                    }}>
                      {t('VIRTUAL', language)}
                    </div>
                  </div>
                </div>

                {/* Bottom Row - Monospace Card Number and Valid Thru */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', position: 'relative', zIndex: 1 }}>
                  <div style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '18px',
                    fontWeight: 500,
                    letterSpacing: '2.5px',
                    wordSpacing: '4px',
                    color: '#ffffff',
                    textShadow: '0 1px 2px rgba(0,0,0,0.4)',
                    opacity: 0.95
                  }}>
                    {cardNumber}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                    <span style={{
                      fontSize: '7px',
                      fontWeight: 700,
                      color: 'rgba(255, 255, 255, 0.55)',
                      letterSpacing: '0.8px',
                      textTransform: 'uppercase',
                      lineHeight: 1
                    }}>
                      {t('VALID THRU', language)}
                    </span>
                    <span style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11px',
                      fontWeight: 700,
                      color: '#ffffff',
                      marginTop: 3,
                      lineHeight: 1
                    }}>
                      08/27
                    </span>
                  </div>
                </div>
              </div>

              {/* Multi-Row Metadata Grid (Bottom Half) */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                background: 'var(--ink-0)',
                borderTop: '1px solid var(--line-soft)',
                borderRadius: currentUser.role === 'MEMBER' && currentUser.lifecycle === 'ACTIVE' ? '0' : '0 0 16px 16px',
                overflow: 'hidden'
              }}>
                {/* Row 1 */}
                <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--line-soft)', borderRight: '1px solid var(--line-soft)' }}>
                  <DetailBlock icon="payment" label={t('Type', language)} value={t(e.type, language)} />
                </div>
                <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--line-soft)' }}>
                  <DetailBlock icon="clock" label={t('Round', language)} value={`#${e.currentRound} of ${e.totalRounds}`} />
                </div>

                {/* Row 2 */}
                <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--line-soft)', borderRight: '1px solid var(--line-soft)' }}>
                  <DetailBlock icon="capital" label={t('Net Contribution', language)} value={`${e.minContribution.toLocaleString()} ETB`} />
                </div>
                <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--line-soft)' }}>
                  <DetailBlock 
                    icon="ledger" 
                    label={t('Admin Lot CFO', language)} 
                    value={e.administratorLotCpoRef} 
                    valueStyle={{ fontFamily: 'var(--font-mono)', fontSize: '11px', letterSpacing: '-0.3px' }} 
                  />
                </div>

                {/* Row 3 */}
                <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--line-soft)', borderRight: '1px solid var(--line-soft)' }}>
                  <DetailBlock icon="payment" label={t('Cycle Payout', language)} value={`${e.cyclePayout.toLocaleString()} ETB`} valueColor="var(--accent)" />
                </div>
                <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--line-soft)' }}>
                  <DetailBlock icon="review" label={t('Quorum', language)} value={`${e.quorumPercent}%`} />
                </div>

                {/* Row 4 */}
                <div style={{ padding: '16px 20px', borderRight: '1px solid var(--line-soft)' }}>
                  <DetailBlock icon="members" label={t('Members', language)} value={`${e.currentMembers} / ${e.maxMembers} (${enrolled.toFixed(0)}%)`} />
                </div>
                <div style={{ padding: '16px 20px' }}>
                  <DetailBlock icon="clock" label={t('Next Draw', language)} value={relTime(e.nextDrawAt)} />
                </div>
              </div>

              {currentUser.role === 'MEMBER' && currentUser.lifecycle === 'ACTIVE' && (() => {
                const myContribsForThisEqub = state.contributions.filter(c => c.memberId === currentUser.id && c.equbId === e.id);
                const hasContribution = myContribsForThisEqub.length > 0;
                const hasPendingCount = myContribsForThisEqub.filter(c => c.status === 'PENDING').length;

                return (
                  <div style={{
                    padding: '20px 24px',
                    background: 'var(--ink-2)',
                    borderTop: '1px solid var(--line-soft)',
                    borderRadius: '0 0 16px 16px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 16
                  }}>
                    {hasContribution ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--signal-ok)' }}>
                        <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#4ade80' }} />
                        <span style={{ fontSize: 13, fontWeight: 600 }}>{t('Enrolled & Active', language)}</span>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-3)' }}>
                        <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--text-3)' }} />
                        <span style={{ fontSize: 13 }}>{t('Not enrolled yet', language)}</span>
                      </div>
                    )}

                    {hasContribution ? (
                      hasPendingCount > 0 ? (
                        <button 
                          className="lv-btn lv-btn-sm" 
                          style={{ background: 'var(--accent)', color: 'var(--ink-0)' }}
                          onClick={() => {
                            if (setView) setView('pay');
                          }}
                        >
                          {t('Pay contribution now', language)} <Icon name="arrow" size={10} />
                        </button>
                      ) : (
                        <button 
                          className="lv-btn lv-btn-sm secondary" 
                          disabled
                          style={{ opacity: 0.6 }}
                        >
                          {t('Paid & Settled', language)}
                        </button>
                      )
                    ) : (
                      <button 
                        className="lv-btn lv-btn-sm" 
                        onClick={() => {
                          dispatch({ type: 'ENROLL_EQUB', memberId: currentUser.id, equbId: e.id });
                        }}
                      >
                        <Icon name="plus" size={12} style={{ marginRight: 4 }} /> {t('Enroll in Equb', language)}
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function MembersView() {
  const { state, currentUser, dispatch, language } = useContext(StateContext)!;
  if (!hasPermission(currentUser, 'view_members')) return <Forbidden />;

  const [activeTab, setActiveTab] = useState<'members' | 'staff'>('members');
  const [reviewingKycId, setReviewingKycId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBranch, setSelectedBranch] = useState('ALL');
  const [selectedRole, setSelectedRole] = useState('ALL');

  // New staff form states
  const [showAddStaffForm, setShowAddStaffForm] = useState(false);
  const [formName, setFormName] = useState('');
  const [formNameAm, setFormNameAm] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formRole, setFormRole] = useState<Role>('EQUB_MANAGER');
  const [formBranchId, setFormBranchId] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const isManagement = ['SYSTEM_ADMIN', 'SUPER_ADMIN', 'BRANCH_ADMIN', 'EQUB_MANAGER'].includes(currentUser.role);
  const canAddStaff = (hasPermission(currentUser, 'create_member') || currentUser.role === 'SYSTEM_ADMIN') && isManagement;
  const currentTab = isManagement ? activeTab : 'members';

  // Filters logic
  const filteredUsers = useMemo(() => {
    return state.users.filter(u => {
      // Tab matching
      if (currentTab === 'members') {
        if (u.role !== 'MEMBER') return false;
      } else {
        if (u.role === 'MEMBER' || u.role === 'GUEST') return false;
      }

      // Search matching
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = u.fullName.toLowerCase().includes(query);
        const matchesNameAm = u.fullNameAm?.toLowerCase().includes(query) ?? false;
        const matchesPhone = u.phone.toLowerCase().includes(query);
        const matchesEmail = u.email.toLowerCase().includes(query);
        if (!matchesName && !matchesNameAm && !matchesPhone && !matchesEmail) return false;
      }

      // Branch matching
      if (selectedBranch !== 'ALL') {
        if (u.branchId !== selectedBranch) return false;
      }

      // Role matching (only relevant for staff tab)
      if (currentTab === 'staff' && selectedRole !== 'ALL') {
        if (u.role !== selectedRole) return false;
      }

      return true;
    });
  }, [state.users, currentTab, searchQuery, selectedBranch, selectedRole]);

  const handleAddStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!formName.trim()) {
      setFormError('Full Name is required.');
      return;
    }
    if (!formPhone.trim()) {
      setFormError('Phone number is required.');
      return;
    }
    if (!formEmail.trim() || !formEmail.includes('@')) {
      setFormError('A valid email address is required.');
      return;
    }
    if (!formPassword.trim() || formPassword.length < 8) {
      setFormError('A strong password (min 8 characters) is required.');
      return;
    }

    // Phone validation warning helper (standard ethiopian phone starts with +251)
    let formattedPhone = formPhone.trim();
    if (formattedPhone.startsWith('0')) {
      formattedPhone = '+251' + formattedPhone.slice(1);
    } else if (!formattedPhone.startsWith('+')) {
      formattedPhone = '+251' + formattedPhone;
    }

    // Check unique email and phone
    const emailExists = state.users.some(u => u.email.toLowerCase() === formEmail.trim().toLowerCase());
    const phoneExists = state.users.some(u => u.phone === formattedPhone);
    if (emailExists) {
      setFormError('An account with this email already exists.');
      return;
    }
    if (phoneExists) {
      setFormError('An account with this phone number already exists.');
      return;
    }

    const newStaffUser: User = {
      id: 'u_staff_' + crypto.randomUUID().replace(/-/g, '').slice(0, 20),
      fullName: formName.trim(),
      fullNameAm: formNameAm.trim() || undefined,
      phone: formattedPhone,
      email: formEmail.trim().toLowerCase(),
      role: formRole,
      branchId: formBranchId || undefined,
      lifecycle: 'ACTIVE',
      createdAt: new Date().toISOString(),
      passwordHash: formPassword // In a real system, this would be hashed on the server
    };

    dispatch({ type: 'REGISTER_USER', user: newStaffUser });

    // Also add to audit log
    dispatch({
      type: 'ADD_AUDIT',
      entry: {
        category: 'STAFF',
        actorId: currentUser.id,
        actorRole: currentUser.role,
        action: `Staff Member added: ${newStaffUser.fullName} (${ROLE_LABELS[newStaffUser.role]})`,
        targetType: 'User',
        targetId: newStaffUser.id,
        metadata: {
          role: newStaffUser.role,
          branchId: newStaffUser.branchId,
          email: newStaffUser.email,
          phone: newStaffUser.phone
        },
        timestamp: new Date().toISOString(),
        severity: 'INFO'
      }
    });

    setFormSuccess(`Successfully registered ${newStaffUser.fullName} as ${ROLE_LABELS[newStaffUser.role]}!`);
    
    // Clear fields
    setFormName('');
    setFormNameAm('');
    setFormPhone('');
    setFormEmail('');
    setFormRole('EQUB_MANAGER');
    setFormBranchId('');
    setTimeout(() => {
      setShowAddStaffForm(false);
      setFormSuccess('');
    }, 2000);
  };

  return (
    <div className="lv-page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <PageHeader 
          eyebrow={t('Operations · Accounts', language)} 
          title={t('Directory Services', language)} 
          lede={t('Unified directory of active members and professional staff. Manage roles, branch keys, and verify security protocols.', language)} 
        />
        {canAddStaff && (
          <button className="lv-btn" onClick={() => {
            setShowAddStaffForm(!showAddStaffForm);
            setFormError('');
            setFormSuccess('');
          }}>
            <Icon name={showAddStaffForm ? 'close' : 'plus'} size={14} /> 
            {showAddStaffForm ? t('Close form', language) : t('Add Staff Member', language)}
          </button>
        )}
      </div>

      {showAddStaffForm && (
        <div className="lv-card" style={{ marginBottom: 24, border: '1px solid var(--accent)' }}>
          <div className="lv-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="lv-card-title">{t('Register New Staff Member', language)}</h2>
          </div>
          <form onSubmit={handleAddStaffSubmit} className="lv-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {formError && (
              <div className="lv-notice error" style={{ margin: 0 }}>{formError}</div>
            )}
            {formSuccess && (
              <div className="lv-notice success" style={{ margin: 0 }}>{formSuccess}</div>
            )}

            <div className="lv-grid-2" style={{ gap: 16 }}>
              <div>
                <label className="lv-label" style={{ marginBottom: 6 }}>{t('Full Name (Latin)', language)} *</label>
                <input 
                  type="text" 
                  className="lv-input" 
                  value={formName} 
                  onChange={e => setFormName(e.target.value)} 
                  placeholder="e.g. Martha Hailu"
                  required
                />
              </div>

              <div>
                <label className="lv-label" style={{ marginBottom: 6 }}>{t('Full Name (Amharic)', language)}</label>
                <input 
                  type="text" 
                  className="lv-input" 
                  value={formNameAm} 
                  onChange={e => setFormNameAm(e.target.value)} 
                  placeholder="e.g. ማርታ ኃይሉ"
                />
              </div>
            </div>

            <div className="lv-grid-2" style={{ gap: 16 }}>
              <div>
                <label className="lv-label" style={{ marginBottom: 6 }}>{t('Phone Number', language)} *</label>
                <input 
                  type="tel" 
                  className="lv-input font-mono" 
                  value={formPhone} 
                  onChange={e => setFormPhone(e.target.value)} 
                  placeholder="e.g. +251911234567"
                  required
                />
              </div>

              <div>
                <label className="lv-label" style={{ marginBottom: 6 }}>{t('Email Address', language)} *</label>
                <input 
                  type="email" 
                  className="lv-input font-mono" 
                  value={formEmail} 
                  onChange={e => setFormEmail(e.target.value)} 
                  placeholder="e.g. martha@lakeviewequb.com"
                  required
                />
              </div>
            </div>

            <div className="lv-grid-2" style={{ gap: 16 }}>
              <div>
                <label className="lv-label" style={{ marginBottom: 6 }}>{t('Password', language)} *</label>
                <input 
                  type="password" 
                  className="lv-input font-mono" 
                  value={formPassword} 
                  onChange={e => setFormPassword(e.target.value)} 
                  placeholder="Minimum 8 characters"
                  required
                />
              </div>
            </div>

            <div className="lv-grid-2" style={{ gap: 16 }}>
              <div>
                <label className="lv-label" style={{ marginBottom: 6 }}>{t('Staff Role', language)} *</label>
                <select 
                  className="lv-input" 
                  style={{ background: 'var(--ink-1)' }}
                  value={formRole} 
                  onChange={e => setFormRole(e.target.value as Role)}
                >
                  <option value="EQUB_MANAGER">{ROLE_LABELS['EQUB_MANAGER']}</option>
                  <option value="ACCOUNTANT">{ROLE_LABELS['ACCOUNTANT']}</option>
                  <option value="AUDITOR">{ROLE_LABELS['AUDITOR']}</option>
                  <option value="CSO">{ROLE_LABELS['CSO']}</option>
                  <option value="COMPLIANCE_OFFICER">{ROLE_LABELS['COMPLIANCE_OFFICER']}</option>
                  <option value="BRANCH_ADMIN">{ROLE_LABELS['BRANCH_ADMIN']}</option>
                  <option value="SUPER_ADMIN">{ROLE_LABELS['SUPER_ADMIN']}</option>
                  <option value="SYSTEM_ADMIN">{ROLE_LABELS['SYSTEM_ADMIN']}</option>
                </select>
              </div>

              <div>
                <label className="lv-label" style={{ marginBottom: 6 }}>{t('Branch Assignment', language)}</label>
                <select 
                  className="lv-input" 
                  style={{ background: 'var(--ink-1)' }}
                  value={formBranchId} 
                  onChange={e => setFormBranchId(e.target.value)}
                >
                  <option value="">Head Office / All Branches</option>
                  {state.branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name} ({b.city})</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 8 }}>
              <button type="button" className="lv-btn secondary" onClick={() => setShowAddStaffForm(false)}>
                {t('Cancel', language)}
              </button>
              <button type="submit" className="lv-btn">
                {t('Register Staff', language)}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Directory Navigation Tabs */}
      {isManagement && (
        <div style={{ display: 'flex', gap: 16, marginBottom: 20, borderBottom: '1px solid var(--line-soft)', paddingBottom: 10 }}>
          <button 
            onClick={() => { setActiveTab('members'); setSearchQuery(''); setSelectedBranch('ALL'); }}
            style={{
              background: 'none',
              border: 'none',
              color: activeTab === 'members' ? 'var(--accent)' : 'var(--text-3)',
              borderBottom: activeTab === 'members' ? '2px solid var(--accent)' : 'none',
              paddingBottom: 8,
              cursor: 'pointer',
              fontSize: 15,
              fontWeight: activeTab === 'members' ? 600 : 400,
              transition: 'all 0.2s ease',
              fontFamily: 'var(--font-display)'
            }}
          >
            {t('Member Directory', language)} ({state.users.filter(u => u.role === 'MEMBER').length})
          </button>
          <button 
            onClick={() => { setActiveTab('staff'); setSearchQuery(''); setSelectedBranch('ALL'); setSelectedRole('ALL'); }}
            style={{
              background: 'none',
              border: 'none',
              color: activeTab === 'staff' ? 'var(--accent)' : 'var(--text-3)',
              borderBottom: activeTab === 'staff' ? '2px solid var(--accent)' : 'none',
              paddingBottom: 8,
              cursor: 'pointer',
              fontSize: 15,
              fontWeight: activeTab === 'staff' ? 600 : 400,
              transition: 'all 0.2s ease',
              fontFamily: 'var(--font-display)'
            }}
          >
            {t('Staff Directory', language)} ({state.users.filter(u => u.role !== 'MEMBER' && u.role !== 'GUEST').length})
          </button>
        </div>
      )}

      <div className="lv-card" style={{ marginBottom: 20, padding: '16px 20px' }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <input 
              type="text" 
              className="lv-input" 
              value={searchQuery} 
              onChange={e => setSearchQuery(e.target.value)} 
              placeholder={currentTab === 'members' ? t('Search members by name, phone or email...', language) : t('Search staff by name, phone or email...', language)} 
            />
          </div>

          <div>
            <select 
              className="lv-input" 
              style={{ background: 'var(--ink-1)', minWidth: 160 }}
              value={selectedBranch} 
              onChange={e => setSelectedBranch(e.target.value)}
            >
              <option value="ALL">{t('All Branches', language)}</option>
              {state.branches.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>

          {currentTab === 'staff' && (
            <div>
              <select 
                className="lv-input" 
                style={{ background: 'var(--ink-1)', minWidth: 160 }}
                value={selectedRole} 
                onChange={e => setSelectedRole(e.target.value)}
              >
                <option value="ALL">{t('All Roles', language)}</option>
                <option value="SYSTEM_ADMIN">{ROLE_LABELS['SYSTEM_ADMIN']}</option>
                <option value="SUPER_ADMIN">{ROLE_LABELS['SUPER_ADMIN']}</option>
                <option value="BRANCH_ADMIN">{ROLE_LABELS['BRANCH_ADMIN']}</option>
                <option value="EQUB_MANAGER">{ROLE_LABELS['EQUB_MANAGER']}</option>
                <option value="ACCOUNTANT">{ROLE_LABELS['ACCOUNTANT']}</option>
                <option value="AUDITOR">{ROLE_LABELS['AUDITOR']}</option>
                <option value="CSO">{ROLE_LABELS['CSO']}</option>
                <option value="COMPLIANCE_OFFICER">{ROLE_LABELS['COMPLIANCE_OFFICER']}</option>
              </select>
            </div>
          )}
        </div>
      </div>

      <div className="lv-card">
        <div className="lv-card-header">
          <h2 className="lv-card-title">
            {currentTab === 'members' ? t('All members', language) : t('All staff accounts', language)} ({filteredUsers.length})
          </h2>
        </div>
        
        {filteredUsers.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-3)' }}>
            {t('No directory records matching your exact filter parameters.', language)}
          </div>
        ) : (
          <table className="lv-table">
            <thead>
              {currentTab === 'members' ? (
                <tr>
                  <th>{t('Name', language)}</th>
                  <th>{t('Phone', language)}</th>
                  <th>{t('Branch', language)}</th>
                  <th>{t('Occupation', language)}</th>
                  <th>{t('Lifecycle', language)}</th>
                  <th>{t('Member since', language)}</th>
                  <th>{t('Actions', language)}</th>
                </tr>
              ) : (
                <tr>
                  <th>{t('Name', language)}</th>
                  <th>{t('Functional Role', language)}</th>
                  <th>{t('Assigned Branch', language)}</th>
                  <th>{t('Email Address', language)}</th>
                  <th>{t('Phone', language)}</th>
                  <th>{t('Registered', language)}</th>
                </tr>
              )}
            </thead>
            <tbody>
              {filteredUsers.map(m => {
                const branch = state.branches.find(b => b.id === m.branchId);
                const canManage = ['SYSTEM_ADMIN', 'SUPER_ADMIN', 'BRANCH_ADMIN', 'EQUB_MANAGER', 'CSO', 'COMPLIANCE_OFFICER'].includes(currentUser.role);

                if (currentTab === 'members') {
                  const kycSub = state.kycSubmissions.find((k: KYCSubmission) => k.memberId === m.id);
                  return (
                    <tr key={m.id}>
                      <td>
                        <div style={{ color: 'var(--text-0)', fontWeight: 500 }}>{m.fullName}</div>
                        {m.fullNameAm && <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{m.fullNameAm}</div>}
                        <div style={{ fontSize: 10, color: 'var(--text-3)', fontFamily: 'var(--font-mono)' }}>ID: {m.id}</div>
                      </td>
                      <td className="mono">{m.phone}</td>
                      <td>{branch?.name ?? '—'}</td>
                      <td>{m.occupation ?? '—'}</td>
                      <td><StatusBadge status={m.lifecycle} /></td>
                      <td style={{ color: 'var(--text-2)' }}>{relTime(m.createdAt)}</td>
                      <td>
                        {m.lifecycle === 'PENDING_KYC' && canManage && (
                          <button
                            className="lv-btn lv-btn-sm"
                            style={{ padding: '3px 8px', fontSize: '11px', background: 'var(--accent)', color: 'var(--ink-0)' }}
                            onClick={() => {
                              dispatch({
                                type: 'SUBMIT_KYC',
                                memberId: m.id,
                                documentType: 'FAYDA_NATIONAL_ID',
                                documentFrontPath: '/kyc/fayda_front_' + m.fullName.split(' ')[0].toLowerCase() + '.jpg',
                                documentBackPath: '/kyc/fayda_back_' + m.fullName.split(' ')[0].toLowerCase() + '.jpg'
                              });
                              dispatch({
                                type: 'NOTIFY',
                                userId: currentUser.id,
                                template: 'custom',
                                title: 'KYC Submitted on Behalf',
                                body: `Successfully submitted Fayda National ID for ${m.fullName}. Ready for Compliance review.`,
                              });
                            }}
                          >
                            <Icon name="upload" size={12} />
                            {t('Submit KYC', language)}
                          </button>
                        )}
                        {m.lifecycle === 'KYC_UNDER_REVIEW' && canManage && (
                          <button
                            className="lv-btn lv-btn-sm info"
                            style={{ padding: '3px 8px', fontSize: '11px', background: 'var(--signal-info)', borderColor: 'var(--signal-info)', color: 'white' }}
                            onClick={() => {
                              if (kycSub) {
                                setReviewingKycId(kycSub.id);
                              } else {
                                alert(t('No active submission record found.', language));
                              }
                            }}
                          >
                            <Icon name="review" size={12} />
                            {t('Review KYC', language)}
                          </button>
                        )}
                        {m.lifecycle === 'ACTIVE' && (
                          <span style={{ color: 'var(--signal-ok)', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Icon name="check" size={12} />
                            {t('Verified', language)}
                          </span>
                        )}
                        {m.lifecycle !== 'PENDING_KYC' && m.lifecycle !== 'KYC_UNDER_REVIEW' && m.lifecycle !== 'ACTIVE' && (
                          <span style={{ color: 'var(--text-3)', fontSize: '12px' }}>—</span>
                        )}
                      </td>
                    </tr>
                  );
                } else {
                  return (
                    <tr key={m.id}>
                      <td>
                        <div style={{ color: 'var(--text-0)', fontWeight: 500 }}>{m.fullName}</div>
                        {m.fullNameAm && <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{m.fullNameAm}</div>}
                        <div style={{ fontSize: 10, color: 'var(--text-3)', fontFamily: 'var(--font-mono)' }}>ID: {m.id}</div>
                      </td>
                      <td>
                        <span 
                          className="lv-badge" 
                          style={{
                            background: m.role.includes('ADMIN') ? 'rgba(239, 68, 68, 0.08)' : m.role === 'EQUB_MANAGER' ? 'rgba(200, 169, 106, 0.08)' : 'rgba(59, 130, 246, 0.08)',
                            color: m.role.includes('ADMIN') ? '#f87171' : m.role === 'EQUB_MANAGER' ? 'var(--accent)' : '#60a5fa',
                            fontWeight: 500
                          }}
                        >
                          {ROLE_LABELS[m.role] || m.role}
                        </span>
                      </td>
                      <td>{branch?.name ?? t('Head Office / All', language)}</td>
                      <td className="mono">{m.email}</td>
                      <td className="mono">{m.phone}</td>
                      <td style={{ color: 'var(--text-2)' }}>{relTime(m.createdAt)}</td>
                    </tr>
                  );
                }
              })}
            </tbody>
          </table>
        )}
      </div>

      {reviewingKycId && (
        <KYCReviewModal
          kycId={reviewingKycId}
          state={state}
          currentUser={currentUser}
          dispatch={dispatch}
          onClose={() => setReviewingKycId(null)}
          readOnly={!hasPermission(currentUser, 'decide_kyc')}
        />
      )}
    </div>
  );
}

export function DrawsView() {
  const { state, currentUser, dispatch, language } = useContext(StateContext)!;
  const [activeDrawRoomEqubId, setActiveDrawRoomEqubId] = useState<string | null>(null);

  // States for full host starting draw configuration wizard
  const [hostDrawSetupEqubId, setHostDrawSetupEqubId] = useState<string | null>(null);
  const [setupSeed, setSetupSeed] = useState(() => 'host_entropy_' + Math.floor(Math.random() * 999999));

  const candidateWitnesses = useMemo(() => {
    const base = [
      { id: 'w_compliance', name: 'Dawit Haile', role: 'Compliance Officer (Witness 1)', avatar: 'DH' },
      { id: 'w_auditor', name: 'Selam Demeke', role: 'External Auditor (Witness 2)', avatar: 'SD' }
    ];
    
    // Grab all registered members dynamically
    const members = state.users
      .filter(u => u.role === 'MEMBER')
      .map((u, i) => {
        return {
          id: u.id,
          name: u.fullName,
          role: `${t('Active Member Observer', language)} (Witness ${i + 3})`,
          avatar: u.fullName.split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase() || 'M'
        };
      });

    return [...base, ...members];
  }, [state.users, language]);

  const [setupWitnessIds, setSetupWitnessIds] = useState<string[]>(['w_compliance', 'w_auditor', 'w_member']);
  const [setupRecordingActive, setSetupRecordingActive] = useState(true);
  const [setupSelemeClosed, setSetupSelemeClosed] = useState(true);
  const [setupEligibleListLocked, setSetupEligibleListLocked] = useState(true);

  // States for one-click interactive draw
  const [drawingEqub, setDrawingEqub] = useState<any | null>(null);
  const [drawStep, setDrawStep] = useState<'idle' | 'shuffling' | 'revealed'>('idle');
  const [scrollingName, setScrollingName] = useState('');
  const [revealedWinner, setRevealedWinner] = useState<any | null>(null);
  const [proofHashText, setProofHashText] = useState('');
  const [activeDarId, setActiveDarId] = useState('');

  // Shuffle effect for lottery visualization
  useEffect(() => {
    let interval: ReturnType<typeof setTimeout>;
    if (drawStep === 'shuffling' && drawingEqub) {
      const eligibleUsers = state.users.filter(u => u.role === 'MEMBER' && u.lifecycle === 'ACTIVE');
      const fallbackUsers = state.users.filter(u => u.role === 'MEMBER');
      const shuffleList = eligibleUsers.length > 0 ? eligibleUsers : fallbackUsers;
      let idx = 0;
      interval = setInterval(() => {
        if (shuffleList.length > 0) {
          const u = shuffleList[idx % shuffleList.length];
          setScrollingName(u.fullName);
          idx++;
        } else {
          setScrollingName('Loading entropy pool...');
        }
      }, 70);
    }
    return () => clearInterval(interval);
  }, [drawStep, drawingEqub, state.users]);

  // One-click draw sequence trigger
  const triggerOneClickDraw = (e: any) => {
    setDrawingEqub(e);
    setDrawStep('shuffling');
    
    // Simulate high-security lottery entropy accumulation for 2.2 seconds before picking winner
    setTimeout(() => {
      // Pick eligible ACTIVE winner per enterprise v2.1.0 guidelines
      const eligibleUsers = state.users.filter(u => u.role === 'MEMBER' && u.lifecycle === 'ACTIVE');
      const fallbackUsers = state.users.filter(u => u.role === 'MEMBER');
      const winner = eligibleUsers[Math.floor(Math.random() * eligibleUsers.length)] || 
                     fallbackUsers[Math.floor(Math.random() * fallbackUsers.length)];
      if (!winner) {
        handleCloseModal();
        return;
      }
      
      const generatedHash = 'hmac_sha256_oneclick_' + Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
      const randomDarId = `DAR-2026-${Math.floor(Math.random() * 800) + 200}`;
      const payoutAmount = Math.round(e.cyclePayout * 0.98); // 1% Capital Levy, 1% Platform Fee auto-deducted

      setRevealedWinner(winner);
      setProofHashText(generatedHash);
      setActiveDarId(randomDarId);
      setDrawStep('revealed');

      // Dispatch to global AppState store to execute draw and trigger multi-sign authorization flows
      dispatch({
        type: 'EXECUTE_DRAW',
        equbId: e.id,
        winnerId: winner.id,
        payoutAmount,
        proofHash: generatedHash,
        darId: randomDarId
      });
    }, 2200);
  };

  const handleCloseModal = () => {
    setDrawingEqub(null);
    setDrawStep('idle');
    setRevealedWinner(null);
    setProofHashText('');
    setActiveDarId('');
  };

  if (activeDrawRoomEqubId) {
    return (
      <LiveDrawRoomComponent
        equbId={activeDrawRoomEqubId}
        onBack={() => setActiveDrawRoomEqubId(null)}
        hostSeed={setupSeed}
        initialWitnessIds={setupWitnessIds}
        initialRecordingActive={setupRecordingActive}
        initialSelemeClosed={setupSelemeClosed}
        initialEligibleListLocked={setupEligibleListLocked}
      />
    );
  }

  const setupEqub = state.equbs.find(e => e.id === hostDrawSetupEqubId);

  if (hostDrawSetupEqubId && setupEqub) {
    return (
      <div className="lv-page">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <PageHeader 
            eyebrow={t("Host Protocol Setup · Launch Live Draw", language)} 
            title={setupEqub.name} 
            lede={`${t("Configure cryptographic seed and verify WebRTC witness connections for Round", language)} #${setupEqub.currentRound}.`} 
          />
          <button className="lv-btn secondary" onClick={() => setHostDrawSetupEqubId(null)}>
            {t("Cancel Protocol", language)}
          </button>
        </div>

        <div className="lv-grid-2" style={{ gap: 20 }}>
          <div className="lv-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="lv-card-header">
              <h2 className="lv-card-title">{t("1. Secure Entropy & Hashing", language)}</h2>
            </div>
            <div className="lv-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="lv-label" style={{ marginBottom: 6 }}>{t("HMAC Operator Salt / Host Seed", language)}</label>
                <div style={{ display: 'flex', gap: 10 }}>
                  <input 
                    className="lv-input font-mono text-sm" 
                    value={setupSeed} 
                    onChange={e => setSetupSeed(e.target.value)} 
                    placeholder="Enter security salt..."
                  />
                  <button className="lv-btn secondary" style={{ paddingTop: 6, paddingBottom: 6 }} onClick={() => setSetupSeed('session_seed_' + Math.floor(100000 + Math.random() * 900000))}>
                    {t("Regen Seed", language)}
                  </button>
                </div>
                <p style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 8, lineHeight: 1.4 }}>
                  This seed is mixed directly with the block height sequence to seed the pseudorandom lottery wheel securely.
                </p>
              </div>

              <div>
                <label className="lv-label" style={{ marginBottom: 6 }}>{t("Hashing Core", language)}</label>
                <select className="lv-input" style={{ background: 'var(--ink-1)' }} disabled>
                  <option>HMAC-SHA-256 (Ethiopian National Bank Standard)</option>
                  <option>HMAC-SHA-512 (Extended Security)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="lv-card">
            <div className="lv-card-header">
              <h2 className="lv-card-title">{t("2. Verification Gate Enforcements", language)}</h2>
            </div>
            <div className="lv-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: 12, cursor: 'pointer', fontSize: 13, color: 'var(--text-1)' }}>
                <input 
                  type="checkbox" 
                  checked={setupRecordingActive} 
                  onChange={e => setSetupRecordingActive(e.target.checked)} 
                  style={{ accentColor: 'var(--accent)', marginTop: 3 }}
                />
                <div>
                  <strong>{t("Enforce HD Audio/Video Stream Recording", language)}</strong>
                  <div style={{ fontSize: 11, color: 'var(--text-3)' }}>Locks streams directly in high-performance MinIO/S3 servers.</div>
                </div>
              </label>

              <label style={{ display: 'flex', alignItems: 'flex-start', gap: 12, cursor: 'pointer', fontSize: 13, color: 'var(--text-1)' }}>
                <input 
                  type="checkbox" 
                  checked={setupSelemeClosed} 
                  onChange={e => setSetupSelemeClosed(e.target.checked)} 
                  style={{ accentColor: 'var(--accent)', marginTop: 3 }}
                />
                <div>
                  <strong>{t("Close Seleme Bids", language)}</strong>
                  <div style={{ fontSize: 11, color: 'var(--text-3)' }}>Terminates and locks early-payout discount bidding.</div>
                </div>
              </label>

              <label style={{ display: 'flex', alignItems: 'flex-start', gap: 12, cursor: 'pointer', fontSize: 13, color: 'var(--text-1)' }}>
                <input 
                  type="checkbox" 
                  checked={setupEligibleListLocked} 
                  onChange={e => setSetupEligibleListLocked(e.target.checked)} 
                  style={{ accentColor: 'var(--accent)', marginTop: 3 }}
                />
                <div>
                  <strong>{t("Cryptographic Bidder Eligibility Locking", language)}</strong>
                  <div style={{ fontSize: 11, color: 'var(--text-3)' }}>Freezes member list and produces static address keys prior to lottery wheel spin.</div>
                </div>
              </label>
            </div>
          </div>
        </div>

        <div className="lv-card" style={{ marginTop: 20 }}>
          <div className="lv-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h2 className="lv-card-title">{t("3. Active WebRTC Witness Panel Allocation", language)}</h2>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button 
                className="lv-btn lv-btn-sm secondary" 
                style={{ fontSize: 11, padding: '6px 12px', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 500 }}
                onClick={() => setSetupWitnessIds(candidateWitnesses.map(w => w.id))}
              >
                <span>➕</span> {t("Invite All Members", language)}
              </button>
              <button 
                className="lv-btn lv-btn-sm secondary" 
                style={{ fontSize: 11, padding: '6px 12px', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 500 }}
                onClick={() => setSetupWitnessIds([])}
              >
                <span>❌</span> {t("Clear Selection", language)}
              </button>
            </div>
          </div>
          <div className="lv-card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
            {candidateWitnesses.map(w => {
              const selected = setupWitnessIds.includes(w.id);
              return (
                <div 
                  key={w.id} 
                  onClick={() => {
                    if (selected) {
                      setSetupWitnessIds(prev => prev.filter(id => id !== w.id));
                    } else {
                      setSetupWitnessIds(prev => [...prev, w.id]);
                    }
                  }}
                  style={{ 
                    border: selected ? '1px solid var(--accent)' : '1px solid var(--line-soft)', 
                    background: selected ? 'rgba(200, 169, 106, 0.05)' : 'var(--ink-0)', 
                    padding: 16, 
                    borderRadius: 6, 
                    cursor: 'pointer', 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: 12,
                    transition: 'all 0.2s ease'
                  }}
                >
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: selected ? 'var(--accent)' : 'var(--line)', color: selected ? 'var(--ink-0)' : 'var(--text-1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 'bold' }}>
                    {w.avatar}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-0)' }}>{w.name}</div>
                    <div style={{ fontSize: 10, color: 'var(--text-3)' }}>{w.role}</div>
                  </div>
                  <div style={{ width: 16, height: 16, border: '1px solid var(--line)', borderRadius: 3, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {selected && <span style={{ width: 10, height: 10, background: 'var(--accent)', borderRadius: 1.5 }} />}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12, marginTop: 24, justifyContent: 'flex-end', alignItems: 'center' }}>
          <button className="lv-btn secondary" onClick={() => setHostDrawSetupEqubId(null)}>
            {t("Cancel Protocol", language)}
          </button>
          <button 
            className="lv-btn" 
            onClick={() => {
              setActiveDrawRoomEqubId(setupEqub.id);
              setHostDrawSetupEqubId(null);
            }}
            disabled={setupWitnessIds.length < 2}
          >
            <Icon name="draw" size={14} /> {t("Deploy Secured Live Draw Room", language)}
          </button>
        </div>
        {setupWitnessIds.length < 2 && (
          <div style={{ color: 'var(--signal-err)', fontSize: 11, textAlign: 'right', marginTop: 8 }}>
            {t("Must select at least 2 witnesses to satisfy joint multi-signature quorum constraints.", language)}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="lv-page">
      <PageHeader eyebrow={t('Equb Operations · Draw', language)} title={t('Draw sessions', language)} lede={t('Cryptographically verifiable draws with HMAC-SHA-256 proof. Quorum, witness, and recording enforced over interactive WebRTC streams.', language)} />
      {state.equbs.map(e => (
        <div className="lv-card" key={e.id} style={{ marginBottom: 16 }}>
          <div className="lv-card-header">
            <div>
              <h2 className="lv-card-title">{e.name}</h2>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {hasPermission(currentUser, 'execute_draw') && (
                <button className="lv-btn lv-btn-sm" onClick={() => setHostDrawSetupEqubId(e.id)}>
                  <Icon name="settings" size={12} /> {t('Host Starting Draw (Full Config)', language)}
                </button>
              )}
              <button className="lv-btn lv-btn-sm secondary" onClick={() => {
                // Initialize defaults before launch
                setSetupSeed('session_seed_' + Math.floor(100000 + Math.random() * 900000));
                setSetupWitnessIds(['w_compliance', 'w_auditor', 'w_member']);
                setSetupRecordingActive(true);
                setSetupSelemeClosed(true);
                setSetupEligibleListLocked(true);
                setActiveDrawRoomEqubId(e.id);
              }}>
                <span className="inline-flex items-center gap-1"><Icon name="eye" size={12} /> {hasPermission(currentUser, 'execute_draw') ? t('Launch Video Session', language) : t('Witness Live Video Session', language)}</span>
              </button>
              {hasPermission(currentUser, 'execute_draw') && (
                <button className="lv-btn lv-btn-sm secondary" onClick={() => triggerOneClickDraw(e)}>
                  <Icon name="draw" size={12} /> {t('Quick Draw (One-click)', language)}
                </button>
              )}
            </div>
          </div>
          <div className="lv-card-body">
            <div className="lv-grid-3">
              <div>
                <div className="lv-label">{t('Quorum required', language)}</div>
                <div style={{fontFamily:'var(--font-display)',fontSize:24,color:'var(--text-0)'}}>{e.quorumPercent}%</div>
              </div>
              <div>
                <div className="lv-label">{t('Members enrolled', language)}</div>
                <div style={{fontFamily:'var(--font-display)',fontSize:24,color:'var(--text-0)'}}>{e.currentMembers} / {e.maxMembers}</div>
              </div>
              <div>
                <div className="lv-label">{t('Cycle payout', language)}</div>
                <div style={{fontFamily:'var(--font-display)',fontSize:24,color:'var(--accent)'}}>{e.cyclePayout.toLocaleString()} ETB</div>
              </div>
            </div>
          </div>
        </div>
      ))}

      {/* Polish one-click draw simulation dialog */}
      {drawingEqub && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[var(--ink-0)] border border-[var(--line)] rounded-lg max-w-lg w-full overflow-hidden shadow-2xl p-6 relative flex flex-col gap-6" style={{ background: 'var(--ink-0)', borderColor: 'var(--line)' }}>
            
            {drawStep === 'shuffling' && (
              <div className="text-center py-8 flex flex-col items-center gap-6">
                {/* Rolling spinner wheel */}
                <div style={{ width: 64, height: 64, borderRadius: '50%', border: '4px dashed var(--accent)', borderTopColor: 'transparent', animation: 'spin 1.2s linear infinite' }} />
                
                <div className="flex flex-col gap-2">
                  <span className="text-xs uppercase tracking-widest text-orange-500 font-mono">
                    HMAC-SHA-256 Entropy Rotation Active
                  </span>
                  <div className="text-2xl font-serif font-bold text-[var(--text-0)] tracking-tight">
                    {scrollingName}
                  </div>
                </div>

                <div className="w-full bg-[var(--ink-2)] border border-[var(--line-soft)] p-4 rounded text-left flex flex-col gap-2">
                  <div className="text-[10px] font-mono text-[var(--text-3)] uppercase tracking-wider">Verification Checklist Gates</div>
                  <div className="flex items-center gap-2 text-xs text-[var(--text-1)]">
                    <span className="text-[var(--signal-ok)]">✓</span> Quorum validated at {drawingEqub.quorumPercent}% limit Check passed
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[var(--text-1)]">
                    <span className="text-[var(--signal-ok)]">✓</span> Witness handshakes verified correctly
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[var(--text-1)]">
                    <span className="text-[var(--signal-ok)]">✓</span> Escrow vault liquidity reserve active
                  </div>
                </div>
              </div>
            )}

            {drawStep === 'revealed' && revealedWinner && (
              <div className="flex flex-col gap-4 text-center">
                <div className="mx-auto bg-green-500/10 border border-green-500/30 text-green-500 rounded-full w-12 h-12 flex items-center justify-center text-xl">
                  ✓
                </div>
                
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-widest text-[var(--accent)] font-mono">
                    WINNING LOT DETECTED 🎉
                  </span>
                  <h3 className="text-2xl font-bold tracking-tight text-[var(--text-0)]">
                    {revealedWinner.fullName}
                    {revealedWinner.fullNameAm && <span className="block text-sm text-[var(--text-2)] font-sans font-normal mt-1">{revealedWinner.fullNameAm}</span>}
                  </h3>
                </div>

                <div className="bg-[var(--ink-1)] border border-[var(--line-soft)] p-4 rounded text-left flex flex-col gap-3">
                  <div className="flex justify-between items-center border-b border-[var(--line-soft)] pb-2 text-xs text-[var(--text-2)]">
                    <span>Equb campaign</span>
                    <span className="font-semibold text-[var(--text-0)]">{drawingEqub.name} (Round #{drawingEqub.currentRound})</span>
                  </div>

                  <div className="flex justify-between items-center text-sm font-semibold">
                    <span>Gross cycle payout</span>
                    <span className="font-mono">{drawingEqub.cyclePayout.toLocaleString()} ETB</span>
                  </div>

                  <div className="flex justify-between items-center text-xs text-red-500/80 font-mono">
                    <span>- 1.0% Capital levy deduction</span>
                    <span>{(drawingEqub.cyclePayout * 0.01).toLocaleString()} ETB</span>
                  </div>

                  <div className="flex justify-between items-center text-xs text-red-500/80 font-mono">
                    <span>- 1.0% Administration platform fee</span>
                    <span>{(drawingEqub.cyclePayout * 0.01).toLocaleString()} ETB</span>
                  </div>

                  <div className="flex justify-between items-center text-base font-bold text-[var(--accent)] border-t border-[var(--line-soft)] pt-3">
                    <span>Net payout amount</span>
                    <span className="font-mono">{(drawingEqub.cyclePayout * 0.98).toLocaleString()} ETB</span>
                  </div>
                </div>

                <div className="bg-[var(--ink-2)] border border-[var(--line-soft)] p-3 rounded text-left text-[11px] font-mono flex flex-col gap-1 text-[var(--text-2)]">
                  <div><strong className="text-[var(--text-1)]">HMAC Seed Proof:</strong> {proofHashText}</div>
                  <div><strong className="text-[var(--text-1)]">Disbursement DAR:</strong> {activeDarId} (Status: Awaiting Accountant Sign)</div>
                </div>

                <div className="text-xs text-[var(--text-3)] bg-blue-500/5 border border-blue-500/10 p-3 rounded text-center">
                  An automated congratulations notification has been generated and dispatched to the winner. Payout Joint Custody Proposal ({activeDarId}) is now listed in the finance queue.
                </div>

                <button className="lv-btn w-full justify-center mt-2" onClick={handleCloseModal}>
                  Settle Draw & Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function SelemeView() {
  const { state, currentUser, dispatch, language } = useContext(StateContext)!;
  const [bidPercent, setBidPercent] = useState<number>(5.0);
  const [selectedEqubId, setSelectedEqubId] = useState<string>('');
  
  const canBid = hasPermission(currentUser, 'place_seleme_bid');
  const canResolve = hasPermission(currentUser, 'execute_draw'); // Admins resolving draws

  // Get active equbs the member is in (or all active equbs if admin)
  const activeEqubs = state.equbs.filter(e => e.status === 'ACTIVE' && (canResolve || state.contributions.some(c => c.equbId === e.id && c.memberId === currentUser.id)));
  const currentEqub = state.equbs.find(e => e.id === selectedEqubId) || activeEqubs[0];

  useEffect(() => {
    if (!selectedEqubId && activeEqubs.length > 0) setSelectedEqubId(activeEqubs[0].id);
  }, [activeEqubs, selectedEqubId]);

  if (!canBid && !canResolve) return <Forbidden />;

  const handleBid = () => {
    if (!currentEqub) return;
    dispatch({ type: 'PLACE_SELEME_BID', memberId: currentUser.id, equbId: currentEqub.id, cycleNumber: currentEqub.currentRound, bidPercent });
    setBidPercent(5.0);
  };

  const handleResolve = () => {
    if (!currentEqub) return;
    dispatch({ type: 'RESOLVE_SELEME', equbId: currentEqub.id, cycleNumber: currentEqub.currentRound });
  };

  const bidsForEqub = (state.selemeBids || []).filter(b => b.equbId === currentEqub?.id && b.cycleNumber === currentEqub?.currentRound);
  const myBid = bidsForEqub.find(b => b.memberId === currentUser.id);

  return (
    <div className="lv-page">
      <PageHeader eyebrow={t('Equb · Seleme Auction', language)} title={t('Discount bidding', language)} lede={t('Bid 1.0–15.0% discount for early payout. ≥12% triggers compliance flag. 50/50 atomic split with Capital Fund.', language)} />
      
      {activeEqubs.length === 0 ? (
        <div className="lv-card">
          <div className="lv-card-body" style={{textAlign:'center',padding:60}}>
            <div style={{fontFamily:'var(--font-display)',fontSize:24,color:'var(--text-1)',marginBottom:8}}>{t('No active Seleme rounds', language)}</div>
            <div style={{color:'var(--text-2)',fontSize:13}}>{t('Auctions open 24h before each draw. Check back closer to next draw window.', language)}</div>
          </div>
        </div>
      ) : (
        <>
          <div style={{ marginBottom: 24, display: 'flex', gap: 12, alignItems: 'center' }}>
            <span style={{ fontSize: 13, color: 'var(--text-2)', fontWeight: 600 }}>{t('Select Equb:', language)}</span>
            <select className="lv-select" value={selectedEqubId} onChange={e => setSelectedEqubId(e.target.value)} style={{ maxWidth: 300 }}>
              {activeEqubs.map(e => (
                <option key={e.id} value={e.id}>{e.name} (Round {e.currentRound})</option>
              ))}
            </select>
          </div>

          <div className="lv-grid-2" style={{ alignItems: 'start' }}>
            {/* Member Bidding Panel */}
            {canBid && (
              <div className="lv-card">
                <div className="lv-card-header"><h2 className="lv-card-title">{t('Place Your Bid', language)}</h2></div>
                <div className="lv-card-body">
                  {myBid ? (
                    <div style={{ textAlign: 'center', padding: '32px 0' }}>
                      <div style={{ fontSize: 48, marginBottom: 16 }}>🎯</div>
                      <h3 style={{ color: 'var(--text-0)', marginBottom: 8 }}>Bid Submitted</h3>
                      <p style={{ color: 'var(--text-2)', fontSize: 13 }}>You placed a bid of <strong>{myBid.bidPercent}%</strong> for Round {currentEqub?.currentRound}.</p>
                      {myBid.flagged && <div style={{ marginTop: 16, display: 'inline-block' }}><span className="lv-badge warn">Compliance Flag (≥12%)</span></div>}
                    </div>
                  ) : (
                    <>
                      <div className="lv-field" style={{ marginBottom: 24 }}>
                        <label className="lv-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>{t('Discount Percentage', language)}</span>
                          <span className="mono" style={{ color: 'var(--accent)' }}>{bidPercent.toFixed(1)}%</span>
                        </label>
                        <input type="range" min={1.0} max={15.0} step={0.5} value={bidPercent} onChange={e => setBidPercent(parseFloat(e.target.value))} style={{ width: '100%', accentColor: 'var(--accent)' }} />
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-3)', marginTop: 8 }}>
                          <span>1.0%</span><span>15.0%</span>
                        </div>
                      </div>
                      
                      <div style={{ background: 'var(--ink-2)', padding: 16, borderRadius: 8, marginBottom: 24, fontSize: 13, color: 'var(--text-2)' }}>
                        If you win, the <strong>{(currentEqub?.cyclePayout * (bidPercent/100)).toLocaleString()} ETB</strong> discount is split atomically 50/50 between the Capital Fund and remaining members.
                      </div>

                      <button className="lv-btn" style={{ width: '100%', justifyContent: 'center' }} onClick={handleBid}>
                        {t('Submit Final Bid', language)}
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Admin/Leaderboard Panel */}
            <div className="lv-card">
              <div className="lv-card-header">
                <h2 className="lv-card-title">{t('Live Auction Leaderboard', language)}</h2>
                <span className="lv-badge info">{bidsForEqub.length} Bids</span>
              </div>
              <div style={{ padding: 0 }}>
                {bidsForEqub.length === 0 ? (
                  <div className="lv-empty"><div className="lv-empty-title">{t('No bids placed yet', language)}</div></div>
                ) : (
                  <table className="lv-table">
                    <thead><tr><th>{t('Member', language)}</th><th>{t('Bid', language)}</th><th>{t('Time', language)}</th></tr></thead>
                    <tbody>
                      {bidsForEqub.sort((a, b) => b.bidPercent - a.bidPercent).map(b => (
                        <tr key={b.id}>
                          <td>{state.users.find(u => u.id === b.memberId)?.fullName || b.memberId}</td>
                          <td>
                            <span className={`lv-badge ${b.flagged ? 'warn' : 'ok'}`} style={{ fontFamily: 'var(--font-mono)' }}>
                              {b.bidPercent.toFixed(1)}%
                            </span>
                          </td>
                          <td style={{ color: 'var(--text-2)', fontSize: 12 }}>{relTime(b.timestamp)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
              {canResolve && bidsForEqub.length > 0 && (
                <div className="lv-card-body" style={{ borderTop: '1px solid var(--line-soft)', background: 'var(--ink-1)' }}>
                  <button className="lv-btn" onClick={handleResolve} style={{ width: '100%', justifyContent: 'center', background: 'var(--signal-ok)', borderColor: 'var(--signal-ok)', color: '#fff' }}>
                    <Icon name="check" size={12} /> {t('Resolve Auction & Execute 50/50 Split', language)}
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function LedgerView() {
  const { state, currentUser, language } = useContext(StateContext)!;
  const [activeTab, setActiveTab] = useState<'ledger' | 'dar'>('ledger');
  
  if (!hasPermission(currentUser, 'view_ledger')) return <Forbidden />;
  
  if (activeTab === 'dar') {
    return (
      <div className="lv-page">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <span style={{ fontSize: 13, color: 'var(--text-3)' }}>{t('Finance Module Panel', language)}</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="lv-btn lv-btn-sm secondary" onClick={() => setActiveTab('ledger')}>{t('General Ledger', language)}</button>
            <button className="lv-btn lv-btn-sm" style={{ background: 'var(--accent)', color: 'var(--ink-0)' }} disabled>{t('Joint Control (DAR)', language)}</button>
          </div>
        </div>
        <JointCustodyDARView />
      </div>
    );
  }

  return (
    <div className="lv-page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <span style={{ fontSize: 13, color: 'var(--text-3)' }}>{t('Finance Module Panel', language)}</span>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="lv-btn lv-btn-sm" style={{ background: 'var(--accent)', color: 'var(--ink-0)' }} disabled>{t('General Ledger', language)}</button>
          <button className="lv-btn lv-btn-sm secondary" onClick={() => setActiveTab('dar')}>{t('Joint Control (DAR)', language)}</button>
        </div>
      </div>
      <PageHeader
        eyebrow={t("Finance · General Ledger", language)}
        title={t("Append-only transaction ledger", language)}
        lede={t("Every entry is posted only after Manual Payment Review approval. 10-year retention; legal-hold exception applies.", language)}
      />
      <div className="lv-card">
        <div className="lv-card-header">
          <h2 className="lv-card-title">{t('General Ledger', language)}</h2>
        </div>
        <table className="lv-table">
          <thead><tr><th>ID</th><th>Type</th><th>Amount</th><th>Equb</th><th>Posted by</th><th>Posted at</th></tr></thead>
          <tbody>
            {state.ledger.slice().reverse().map(l => {
              const poster = state.users.find(u => u.id === l.postedBy);
              const equb = state.equbs.find(e => e.id === l.equbId);
              const typeColor: Record<string, string> = {
                CONTRIBUTION_RECEIVED: 'ok', DISBURSEMENT: 'info', CAPITAL_LEVY: 'warn', PLATFORM_FEE: 'neutral', SELEME_SPLIT: 'info',
              };
              return (
                <tr key={l.id}>
                  <td className="mono">{l.id}</td>
                  <td><span className={`lv-badge ${typeColor[l.type] ?? 'neutral'}`}>{l.type.replace(/_/g, ' ')}</span></td>
                  <td className="mono" style={{color:'var(--text-0)'}}>{l.amount.toLocaleString()} ETB</td>
                  <td>{equb?.name ?? '—'}</td>
                  <td>{poster?.fullName ?? l.postedBy}</td>
                  <td>{relTime(l.postedAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function CapitalFundView() {
  const { state, currentUser, language } = useContext(StateContext)!;
  if (!hasPermission(currentUser, 'view_capital_fund')) return <Forbidden />;
  const capital = state.ledger.filter(l => l.type === 'CAPITAL_LEVY').reduce((s, l) => s + l.amount, 0);
  const target = 10_000_000;
  const pct = (capital / target) * 100;
  return (
    <div className="lv-page">
      <PageHeader
        eyebrow={t("Finance · Capital Accumulation", language)}
        title={t("Blocked Capital Fund", language)}
        lede={t("Ring-fenced reserve building toward NBE Microfinance Institution licensing threshold.", language)}
      />
      <div className="lv-stat-grid">
        <Stat label="Current Balance" value={capital.toLocaleString() + ' ETB'} meta="1% levy + 50% Seleme" />
        <Stat label="NBE Target" value={target.toLocaleString() + ' ETB'} meta="MFI license threshold" />
        <Stat label="Progress" value={pct.toFixed(2) + '%'} meta="Year 1 ramp" />
        <Stat label="Custody" value="Ring-fenced" meta="BoA escrow · Auditor-readable" />
      </div>
      <div className="lv-card">
        <div className="lv-card-header"><h2 className="lv-card-title">Capital Fund entries</h2></div>
        <table className="lv-table">
          <thead><tr><th>ID</th><th>Type</th><th>Amount</th><th>Source Equb</th><th>Posted</th></tr></thead>
          <tbody>
            {state.ledger.filter(l => l.type === 'CAPITAL_LEVY' || l.type === 'SELEME_SPLIT').map(l => {
              const equb = state.equbs.find(e => e.id === l.equbId);
              return (
                <tr key={l.id}>
                  <td className="mono">{l.id}</td>
                  <td><span className="lv-badge warn">{l.type.replace(/_/g, ' ')}</span></td>
                  <td className="mono" style={{color:'var(--text-0)'}}>{l.amount.toLocaleString()} ETB</td>
                  <td>{equb?.name ?? '—'}</td>
                  <td>{relTime(l.postedAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function DisputesView() {
  const { state, currentUser, dispatch, language } = useContext(StateContext)!;
  
  // Can either view all (compliance) or just own (member)
  const isCompliance = hasPermission(currentUser, 'manage_disputes') || hasPermission(currentUser, 'manage_roles');
  
  const [newCategory, setNewCategory] = useState<'PAYMENT' | 'KYC' | 'SELEME' | 'DRAW' | 'OTHER'>('PAYMENT');
  const [newDesc, setNewDesc] = useState('');
  
  const handleFileDispute = () => {
    if (!newDesc.trim()) return;
    dispatch({ type: 'FILE_DISPUTE', memberId: currentUser.id, category: newCategory, description: newDesc });
    setNewDesc('');
  };

  const handleEscalate = (id: string, currentTier: number) => {
    if (!isCompliance) return;
    if (currentTier >= 4) return;
    dispatch({ type: 'ESCALATE_DISPUTE', disputeId: id, targetTier: (currentTier + 1) as any });
  };

  const handleResolve = (id: string) => {
    if (!isCompliance) return;
    dispatch({ type: 'RESOLVE_DISPUTE', disputeId: id, resolutionNotes: 'Resolved by ' + currentUser.fullName });
  };

  const visibleDisputes = (state.disputes || []).filter(d => isCompliance || d.memberId === currentUser.id);
  const openDisputes = visibleDisputes.filter(d => d.status === 'OPEN');
  const resolvedDisputes = visibleDisputes.filter(d => d.status === 'RESOLVED');

  const getTierLabel = (tier: number) => {
    if (tier === 1) return 'Tier 1: CSO';
    if (tier === 2) return 'Tier 2: Compliance';
    if (tier === 3) return 'Tier 3: Tribunal';
    return 'Tier 4: Arbitration';
  };

  return (
    <div className="lv-page">
      <PageHeader eyebrow={t('Compliance · Disputes', language)} title={t('Dispute Resolution Tribunal', language)} lede={t('4-tier escalation: CSO → Compliance → Tribunal → Arbitration. Legal hold auto-applied at Tier 4.', language)} />
      
      {!isCompliance && (
        <div className="lv-card" style={{ marginBottom: 24 }}>
          <div className="lv-card-header"><h2 className="lv-card-title">{t('File a New Dispute', language)}</h2></div>
          <div className="lv-card-body" style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <select className="lv-select" value={newCategory} onChange={e => setNewCategory(e.target.value as any)}>
              <option value="PAYMENT">Payment Issue</option>
              <option value="KYC">KYC Rejection</option>
              <option value="SELEME">Seleme Auction</option>
              <option value="DRAW">Draw Results</option>
              <option value="OTHER">Other</option>
            </select>
            <input className="lv-input" style={{ flex: 1 }} placeholder="Describe the issue..." value={newDesc} onChange={e => setNewDesc(e.target.value)} />
            <button className="lv-btn" onClick={handleFileDispute}>File Dispute</button>
          </div>
        </div>
      )}

      <div className="lv-card" style={{ marginBottom: 24 }}>
        <div className="lv-card-header"><h2 className="lv-card-title">{t('Active Disputes', language)}</h2></div>
        {openDisputes.length === 0 ? (
          <div className="lv-empty" style={{ padding: 32 }}><div className="lv-empty-title">{t('No active disputes', language)}</div></div>
        ) : (
          <table className="lv-table">
            <thead>
              <tr>
                <th>{t('ID', language)}</th>
                <th>{t('Member', language)}</th>
                <th>{t('Category', language)}</th>
                <th>{t('Tier', language)}</th>
                <th>{t('Status / Holds', language)}</th>
                {isCompliance && <th style={{ textAlign: 'right' }}>{t('Actions', language)}</th>}
              </tr>
            </thead>
            <tbody>
              {openDisputes.map(d => (
                <tr key={d.id}>
                  <td className="mono">{d.id}</td>
                  <td>{state.users.find(u => u.id === d.memberId)?.fullName || d.memberId}</td>
                  <td>{d.category}</td>
                  <td>
                    <span className="lv-badge" style={{ background: d.tier === 4 ? 'var(--signal-critical)' : 'var(--ink-2)', color: d.tier === 4 ? '#fff' : 'var(--text-0)' }}>
                      {getTierLabel(d.tier)}
                    </span>
                  </td>
                  <td>
                    {d.legalHoldApplied ? <span className="lv-badge error">LEGAL HOLD</span> : <span className="lv-badge ok">ACTIVE</span>}
                  </td>
                  {isCompliance && (
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button className="lv-btn lv-btn-sm secondary" onClick={() => handleResolve(d.id)}>{t('Resolve', language)}</button>
                        {d.tier < 4 && <button className="lv-btn lv-btn-sm" style={{ background: 'var(--signal-warn)', color: '#000', borderColor: 'var(--signal-warn)' }} onClick={() => handleEscalate(d.id, d.tier)}>Escalate</button>}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {resolvedDisputes.length > 0 && (
        <div className="lv-card">
          <div className="lv-card-header"><h2 className="lv-card-title">{t('Resolved Disputes', language)}</h2></div>
          <table className="lv-table">
            <thead>
              <tr>
                <th>{t('ID', language)}</th>
                <th>{t('Category', language)}</th>
                <th>{t('Resolution', language)}</th>
                <th>{t('Date', language)}</th>
              </tr>
            </thead>
            <tbody>
              {resolvedDisputes.map(d => (
                <tr key={d.id}>
                  <td className="mono">{d.id}</td>
                  <td>{d.category}</td>
                  <td>{d.resolutionNotes || 'Resolved'}</td>
                  <td>{d.resolvedAt ? relTime(d.resolvedAt) : 'Unknown'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function SettingsView() {
  const { currentUser, language, setLanguage, state, dispatch } = useContext(StateContext)!;
  const canToggleMfi = hasPermission(currentUser, 'toggle_mfi_flag');
  return (
    <div className="lv-page">
      <PageHeader eyebrow={t('Account · Settings', language)} title={t('Platform preferences', language)} />
      <div className="lv-card">
        <div className="lv-card-body">
          <div className="lv-field">
            <label className="lv-label">{t('Language / ቋንቋ', language)}</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                id="settings-lang-en-btn"
                type="button"
                className={`lv-btn ${language === 'EN' ? 'primary' : 'secondary'}`}
                style={{ fontFamily: 'var(--font-sans)', fontSize: '12px', padding: '6px 14px' }}
                onClick={() => setLanguage('EN')}
              >
                English (EN)
              </button>
              <button
                id="settings-lang-am-btn"
                type="button"
                className={`lv-btn ${language === 'AM' ? 'primary' : 'secondary'}`}
                style={{ fontFamily: 'var(--font-sans)', fontSize: '12px', padding: '6px 14px' }}
                onClick={() => setLanguage('AM')}
              >
                አማርኛ (AM)
              </button>
            </div>
          </div>
          <div className="lv-field">
            <label className="lv-label">{t('Two-Factor Authentication / TOTP enabled', language)}</label>
            <div style={{display:'flex',gap:8,alignItems:'center'}}>
              <span className="lv-badge ok">TOTP enabled</span>
              {(currentUser.role === 'ACCOUNTANT' || ['SUPER_ADMIN'].includes(currentUser.role)) && <span className="lv-badge info">FIDO2 registered</span>}
            </div>
          </div>
          <div className="lv-field">
            <label className="lv-label">{t('Notification channels / SMS / Email / In-app', language)}</label>
            <div style={{display:'flex',gap:8}}>
              <span className="lv-badge ok">SMS</span>
              <span className="lv-badge ok">Email</span>
              <span className="lv-badge ok">In-app</span>
              <span className="lv-badge neutral">Push (v1.1)</span>
            </div>
          </div>
        </div>
      </div>

      {/* NBE Microfinance License Activation */}
      {canToggleMfi && (
        <div className="lv-card" style={{ marginTop: 24 }}>
          <div className="lv-card-header">
            <h2 className="lv-card-title">{t('NBE Microfinance License', language)}</h2>
            <span className={`lv-badge ${state.mfiActive ? 'ok' : 'warn'}`}>
              {state.mfiActive ? 'ACTIVATED' : 'PENDING NBE AUTHORIZATION'}
            </span>
          </div>
          <div className="lv-card-body">
            <p style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 16, lineHeight: 1.6 }}>
              {t('Toggling this flag activates the Microfinance Product Engine (FR-16) for all members. Savings deposits, withdrawals, loan applications, and disbursements will become operational. This action is audited as CRITICAL severity.', language)}
            </p>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <button
                className="lv-btn"
                onClick={() => dispatch({ type: 'TOGGLE_MFI_FLAG', active: !state.mfiActive, actorId: currentUser.id })}
                style={{
                  background: state.mfiActive ? 'var(--signal-err)' : 'var(--signal-ok)',
                  borderColor: state.mfiActive ? 'var(--signal-err)' : 'var(--signal-ok)',
                  color: '#fff',
                }}
              >
                {state.mfiActive ? t('Deactivate MFI License', language) : t('Activate NBE MFI License', language)}
              </button>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-3)' }}>
                ADR-030 · FR-16.5 · Board Resolution Required
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Governance & Board Resolutions */}
      {['SUPER_ADMIN', 'SYSTEM_ADMIN'].includes(currentUser.role) && (
        <div className="lv-card" style={{ marginTop: 24 }}>
          <div className="lv-card-header">
            <h2 className="lv-card-title">{t('Governance & Board Resolutions', language)}</h2>
          </div>
          <div className="lv-card-body">
            <p style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 16 }}>
              {t('Formal tracking of Board Resolutions required for activating exceptions, toggling manual failsafes, or structural platform changes (BR-13, BR-29).', language)}
            </p>
            
            {(!state.boardResolutions || state.boardResolutions.length === 0) ? (
              <div className="lv-empty" style={{ padding: 16 }}><div className="lv-empty-title">{t('No resolutions recorded', language)}</div></div>
            ) : (
              <table className="lv-table" style={{ marginBottom: 24 }}>
                <thead>
                  <tr>
                    <th>{t('ID', language)}</th>
                    <th>{t('Title', language)}</th>
                    <th>{t('Impact', language)}</th>
                    <th>{t('Passed Date', language)}</th>
                  </tr>
                </thead>
                <tbody>
                  {state.boardResolutions.map(br => (
                    <tr key={br.id}>
                      <td className="mono">{br.id}</td>
                      <td>
                        <div style={{ fontWeight: 500, color: 'var(--text-0)' }}>{br.title}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 2 }}>{br.description}</div>
                      </td>
                      <td><span className="lv-badge warn">{br.impact}</span></td>
                      <td style={{ color: 'var(--text-2)' }}>{relTime(br.passedDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            <div style={{ display: 'flex', gap: 12 }}>
              <button
                className="lv-btn secondary"
                onClick={() => {
                  const title = prompt('Enter Resolution Title:');
                  if (!title) return;
                  dispatch({ 
                    type: 'RECORD_RESOLUTION', 
                    resolution: { title, description: 'Recorded via Admin Console', passedDate: new Date().toISOString(), impact: 'CONFIG_CHANGE', signatures: [currentUser.id] } 
                  });
                }}
              >
                + {t('Record New Resolution', language)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Interactive Master Risk Register and Heat Map Component View for Compliance Audit

export function AdaptersView() {
  const { state, currentUser, dispatch, language } = useContext(StateContext)!;
  if (!hasPermission(currentUser, 'view_adapter_registry')) return <Forbidden />;
  const canToggle = hasPermission(currentUser, 'toggle_adapter');

  const policy = state.routingPolicy ?? 'ALWAYS_MANUAL';
  const automatedStatus = state.automatedAdapterStatus ?? 'ONLINE';

  return (
    <div className="lv-page">
      <PageHeader
        eyebrow={t("Platform · Integration Layer", language)}
        title={t("Adapter Registry", language)}
        lede={t("All payment and identity providers implement abstract interfaces. Manual adapters are permanent failsafes (Appendix G). Disabling requires Board resolution.", language)}
      />
      <FailsafeBanner kind="payment" />
      
      {/* Dynamic Simulator policy summary strip */}
      <div className="lv-notice" style={{ marginBottom: 24, borderLeft: '4px solid var(--accent)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-0)' }}>Active Registry Governance State</div>
          <div style={{ fontSize: 11, color: 'var(--text-2)', marginTop: 2 }}>
            Policy Mode: <span className="mono font-semibold" style={{ color: 'var(--accent)' }}>{policy}</span> · Automated Providers Status: <span className="mono font-semibold" style={{ color: automatedStatus === 'ONLINE' ? 'var(--ok)' : 'var(--err)' }}>{automatedStatus}</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <span style={{ fontSize: 10, background: 'var(--ink-2)', padding: '4px 8px', borderRadius: 4, border: '1px solid var(--border)', color: 'var(--text-2)' }}>
            System SLA: 100.00%
          </span>
        </div>
      </div>

      <div className="lv-card">
        <div className="lv-card-header">
          <h2 className="lv-card-title">Payment Provider Adapters</h2>
        </div>
        <div style={{ padding: 0 }}>
          {state.adapters.filter(a => a.type === 'PAYMENT').map(a => {
            const isManual = a.mode === 'MANUAL';
            const isActive = isManual || (policy === 'POLICY_BASED' && automatedStatus === 'ONLINE');
            return (
              <div className="lv-adapter-row" key={a.name}>
                <div className={`lv-adapter-dot ${isActive ? 'ok' : 'disabled'}`} />
                <div>
                  <div className="lv-adapter-name" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {a.name}
                    {!isManual && !isActive && <span style={{ fontSize: 9, background: 'rgba(239,68,68,0.1)', color: 'var(--err)', padding: '1px 4px', borderRadius: 2 }}>Outage Failback Bypass</span>}
                    {!isManual && isActive && <span style={{ fontSize: 9, background: 'rgba(16,185,129,0.1)', color: 'var(--ok)', padding: '1px 4px', borderRadius: 2 }}>Active Route</span>}
                    {isManual && <span style={{ fontSize: 9, background: 'rgba(147,51,234,0.1)', color: 'var(--accent)', padding: '1px 4px', borderRadius: 2 }}>Failsafe Backstop</span>}
                  </div>
                  <div className="lv-adapter-class">{a.implementationClass} · {a.mode} · Uptime: 100.00% · <span className="mono" style={{ fontSize: 10 }}>200ms SLO</span></div>
                </div>
                {a.isPermanent && <span className="lv-adapter-perm">Permanent</span>}
                <span className={`lv-badge ${isActive ? 'ok' : 'neutral'}`}>{isActive ? 'Healthy & Running' : 'Bypassed'}</span>
                {canToggle && (
                  a.isPermanent ? (
                    <button className="lv-btn lv-btn-sm secondary" disabled title="Board resolution required (Appendix G)">
                      <Icon name="lock" size={10} /> Protected
                    </button>
                  ) : (
                    <button className="lv-btn lv-btn-sm secondary" disabled title="Controlled by main simulation settings">Protected</button>
                  )
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="lv-card" style={{ marginTop: 24 }}>
        <div className="lv-card-header">
          <h2 className="lv-card-title">Identity Provider Adapters</h2>
        </div>
        <div style={{ padding: 0 }}>
          {state.adapters.filter(a => a.type === 'IDENTITY').map(a => {
            const isManual = a.mode === 'MANUAL';
            const isActive = isManual || (policy === 'POLICY_BASED' && automatedStatus === 'ONLINE');
            return (
              <div className="lv-adapter-row" key={a.name}>
                <div className={`lv-adapter-dot ${isActive ? 'ok' : 'disabled'}`} />
                <div>
                  <div className="lv-adapter-name" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {a.name}
                    {!isManual && !isActive && <span style={{ fontSize: 9, background: 'rgba(239,68,68,0.1)', color: 'var(--err)', padding: '1px 4px', borderRadius: 2 }}>Outage Failback Bypass</span>}
                    {!isManual && isActive && <span style={{ fontSize: 9, background: 'rgba(16,185,129,0.1)', color: 'var(--ok)', padding: '1px 4px', borderRadius: 2 }}>Active Route</span>}
                    {isManual && <span style={{ fontSize: 9, background: 'rgba(147,51,234,0.1)', color: 'var(--accent)', padding: '1px 4px', borderRadius: 2 }}>Failsafe Backstop</span>}
                  </div>
                  <div className="lv-adapter-class">{a.implementationClass} · {a.mode} · Uptime: 100.00% · <span className="mono" style={{ fontSize: 10 }}>500ms SLO</span></div>
                </div>
                {a.isPermanent && <span className="lv-adapter-perm">Permanent</span>}
                <span className={`lv-badge ${isActive ? 'ok' : 'neutral'}`}>{isActive ? 'Healthy & Running' : 'Bypassed'}</span>
                {canToggle && (
                  a.isPermanent ? (
                    <button className="lv-btn lv-btn-sm secondary" disabled title="Board resolution required (Appendix G)">
                      <Icon name="lock" size={10} /> Protected
                    </button>
                  ) : (
                    <button className="lv-btn lv-btn-sm secondary" disabled>Protected</button>
                  )
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function ManualOpsView() {
  const { state, currentUser, language } = useContext(StateContext)!;
  if (!hasPermission(currentUser, 'view_manual_ops_dashboard')) return <Forbidden />;

  const pqDepth = state.paymentQueue.length;
  const kqDepth = state.kycSubmissions.filter(k => k.status === 'PENDING_REVIEW' || k.status === 'UNDER_REVIEW').length;

  // Compile SLA Remaining Time calculations for both queues
  const getSlaDetails = (dueAtStr: string) => {
    const diffMs = new Date(dueAtStr).getTime() - Date.now();
    const diffHrs = diffMs / 3600_000;
    if (diffMs <= 0) {
      return { text: 'BREACHED', color: 'var(--err)', isUrgent: true, percent: 0 };
    }
    const roundedHrs = Math.floor(diffHrs);
    const mins = Math.ceil((diffMs % 3600_000) / 60_000);
    if (diffHrs <= 2) {
      // Urgent, T-2h territory
      return { text: `T-${roundedHrs}h ${mins}m (SLA Red Banner)`, color: 'var(--err)', isUrgent: true, percent: (diffHrs / 24) * 100 };
    }
    if (diffHrs <= 6) {
      return { text: `${Math.ceil(diffHrs)}h remaining`, color: 'var(--warn)', isUrgent: false, percent: (diffHrs / 24) * 100 };
    }
    return { text: `${Math.ceil(diffHrs)}h remaining`, color: 'var(--ok)', isUrgent: false, percent: (diffHrs / 24) * 100 };
  };

  // Build the list of active tasks with computed SLA times
  const activePaymentTasks = state.paymentQueue.map(q => {
    const pi = state.paymentIntents.find(p => p.id === q.paymentIntentId);
    const member = pi ? state.users.find(u => u.id === pi.memberId) : null;
    return {
      id: q.id,
      itemType: 'Payment Proof',
      refId: pi?.id ?? q.paymentIntentId,
      branchId: q.branchId,
      member: member?.fullName ?? 'Unknown Member',
      amountDisplay: pi ? `${pi.expectedAmount.toLocaleString()} ETB` : '—',
      sla: getSlaDetails(q.slaDueAt),
      dueDate: q.slaDueAt
    };
  });

  const activeKycTasks = state.kycSubmissions
    .filter(k => k.status === 'PENDING_REVIEW' || k.status === 'UNDER_REVIEW')
    .map(k => {
      const member = state.users.find(u => u.id === k.memberId);
      return {
        id: k.id,
        itemType: `KYC ID Verification (${k.documentType.replace('_', ' ')})`,
        refId: k.id,
        branchId: member?.branchId ?? 'br_dessie',
        member: member?.fullName ?? 'Unknown Member',
        amountDisplay: 'AML Verif Check',
        sla: getSlaDetails(k.slaDueAt),
        dueDate: k.slaDueAt
      };
    });

  const allActiveTasks = [...activePaymentTasks, ...activeKycTasks].sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

  // Check if any element has a T-2h red warning trigger active
  const anyT2HBreachWarning = allActiveTasks.some(t => t.sla.isUrgent);

  return (
    <div className="lv-page">
      <PageHeader
        eyebrow={t("Operations · Manual Workflow Command", language)}
        title={t("Manual Operations Console", language)}
        lede={t("Real-time visibility into reviewer throughput, queue depth, and SLA adherence across both failsafe workflows.", language)}
      />

      {/* Real-time T-2H Red Banner Notice Panel */}
      {anyT2HBreachWarning && (
        <div className="lv-notice err animate-pulse" style={{ marginBottom: 24, borderLeft: '4px solid var(--err)', background: 'rgba(239,68,68,0.12)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--err)', display: 'inline-block', boxShadow: '0 0 10px var(--err)' }} />
            <strong style={{ fontSize: 13, color: 'var(--text-0)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              SLA BREACH CRISIS FAILSAFE WARNING (T-2H Red Alert)
            </strong>
          </div>
          <p style={{ fontSize: 11, color: 'var(--text-1)', marginTop: 4 }}>
            Operational Review Queue detects unresolved manual tasks with less than 2 hours remaining on their mandatory SLA milestone limit. In accordance with AD-011 and ADR-013 backstop procedures, secondary roles and reserve specialists should review these items immediately.
          </p>
        </div>
      )}

      {/* Real-time Queue Depths Visually Enhanced */}
      <div className="lv-stat-grid">
        <Stat 
          label="Payment Queue Depth" 
          value={pqDepth.toString()} 
          meta={pqDepth > 0 ? <span className="delta-down" style={{ fontWeight: 600 }}>Active backlog · SLA 24h</span> : "Compliant (0 backlog)"} 
        />
        <Stat 
          label="KYC Queue Depth" 
          value={kqDepth.toString()} 
          meta={kqDepth > 0 ? <span className="delta-down" style={{ fontWeight: 600 }}>Under Review · SLA 48h</span> : "Compliant (0 backlog)"} 
        />
        <Stat label="Payment Decisions / 24h" value={state.paymentDecisions.length.toString()} meta="Reconciliation rate" />
        <Stat label="KYC Decisions / 24h" value={state.kycDecisions.length.toString()} meta="Verification rate" />
      </div>

      {/* SLA Ticking Milestone & Countdown Panel */}
      <div className="lv-card" style={{ marginBottom: 24 }}>
        <div className="lv-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 className="lv-card-title">Active Failsafe SLA Milestone Countdown</h2>
          </div>
          <span style={{ fontSize: 11, background: 'var(--ink-2)', padding: '4px 10px', borderRadius: 4, fontFamily: 'var(--font-mono)' }}>
            Active Tasks: {allActiveTasks.length}
          </span>
        </div>
        <div style={{ padding: 0 }}>
          {allActiveTasks.length === 0 ? (
            <div className="lv-empty" style={{ padding: '30px' }}>
              <div className="lv-empty-title">All Queues Completely Clear!</div>
              <div className="lv-empty-body">Congratulations, all manual payments and KYC submissions have been processed on target.</div>
            </div>
          ) : (
            <table className="lv-table">
              <thead>
                <tr>
                  <th>Task Category / ID</th>
                  <th>Member Name</th>
                  <th>Branch Location</th>
                  <th>Valuation/Check</th>
                  <th style={{ width: 220 }}>SLA Status Deadline</th>
                </tr>
              </thead>
              <tbody>
                {allActiveTasks.map(t => (
                  <tr key={t.id} style={{ background: t.sla.isUrgent ? 'rgba(239,68,68,0.06)' : 'transparent' }}>
                    <td>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-0)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        {t.sla.isUrgent && <span className="animate-ping" style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--err)' }} />}
                        {t.itemType}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-3)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>ID: {t.refId}</div>
                    </td>
                    <td>{t.member}</td>
                    <td className="mono">{t.branchId.toUpperCase().replace('_', ' ')}</td>
                    <td className="mono font-semibold">{t.amountDisplay}</td>
                    <td>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <span className="mono" style={{ fontSize: 11, color: t.sla.color, fontWeight: 600 }}>{t.sla.text}</span>
                      </div>
                      <div className="lv-sla-bar" style={{ background: 'var(--ink-3)', height: 5 }}>
                        <div 
                          className="lv-sla-bar-fill" 
                          style={{ 
                            width: `${Math.max(10, Math.min(100, t.sla.percent))}%`, 
                            backgroundColor: t.sla.color,
                            animation: t.sla.isUrgent ? 'pulse 1s infinite' : 'none'
                          }} 
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="lv-grid-2">
        <div className="lv-card">
          <div className="lv-card-header">
            <h2 className="lv-card-title">Payment Reviewer pool</h2>
          </div>
          <div style={{ padding: 0 }}>
            {state.users.filter(u => u.role === 'ACCOUNTANT' || u.role === 'BRANCH_ADMIN').map(u => (
              <div key={u.id} className="lv-adapter-row" style={{ gridTemplateColumns: '32px 1fr auto auto' }}>
                <div className="lv-adapter-dot ok" />
                <div>
                  <div className="lv-adapter-name" style={{fontFamily:'var(--font-sans)',fontSize:13,color:'var(--text-0)'}}>{u.fullName}</div>
                  <div className="lv-adapter-class">{ROLE_LABELS[u.role]} {u.role === 'BRANCH_ADMIN' && '(backup)'}</div>
                </div>
                <span className="lv-badge ok">Available</span>
                <span style={{fontFamily:'var(--font-mono)',fontSize:11,color:'var(--text-2)'}}>0 active</span>
              </div>
            ))}
          </div>
        </div>
        <div className="lv-card">
          <div className="lv-card-header">
            <h2 className="lv-card-title">KYC Reviewer pool</h2>
          </div>
          <div style={{ padding: 0 }}>
            {state.users.filter(u => u.role === 'COMPLIANCE_OFFICER').map(u => (
              <div key={u.id} className="lv-adapter-row" style={{ gridTemplateColumns: '32px 1fr auto auto' }}>
                <div className="lv-adapter-dot ok" />
                <div>
                  <div className="lv-adapter-name" style={{fontFamily:'var(--font-sans)',fontSize:13,color:'var(--text-0)'}}>{u.fullName}</div>
                  <div className="lv-adapter-class">{ROLE_LABELS[u.role]}</div>
                </div>
                <span className="lv-badge ok">Available</span>
                <span style={{fontFamily:'var(--font-mono)',fontSize:11,color:'var(--text-2)'}}>0 active</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Decision Audit Trail Ledger visual block */}
      <div className="lv-card" style={{ marginTop: 24 }}>
        <div className="lv-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 className="lv-card-title">Specialist Decision Audit Trail</h2>
          </div>
          <span style={{ fontSize: 10, border: '1px solid var(--border)', background: 'var(--ink-2)', padding: '2px 8px', borderRadius: 4 }}>
            Integrity Status: Verified ✓
          </span>
        </div>
        <div style={{ padding: 0 }}>
          {state.auditLog.filter(a => a.category === 'payment_review' || a.category === 'kyc_review').length === 0 ? (
            <div className="lv-empty" style={{ padding: '30px' }}>
              <div className="lv-empty-title">No actions recorded in past 24h</div>
              <div className="lv-empty-body">Specialist logs will populate as manual payment reconciliations and KYC evaluations are decided.</div>
            </div>
          ) : (
            <table className="lv-table" style={{ fontSize: 12 }}>
              <thead>
                <tr>
                  <th>Actor / role</th>
                  <th>Action</th>
                  <th>Target Type / reference</th>
                  <th>Audit Metadata Parameters</th>
                  <th>Timestamp</th>
                  <th style={{ textAlign: 'right' }}>Digital Signature (SHA256)</th>
                </tr>
              </thead>
              <tbody>
                {state.auditLog
                  .filter(a => a.category === 'payment_review' || a.category === 'kyc_review')
                  .slice()
                  .reverse()
                  .map(log => (
                    <tr key={log.id}>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-0)' }} className="mono">{log.actorId}</div>
                        <div style={{ fontSize: 11, color: 'var(--accent)' }}>{ROLE_LABELS[log.actorRole] || log.actorRole}</div>
                      </td>
                      <td>
                        <span className={`lv-badge ${log.action.includes('approved') ? 'ok' : 'info'}`}>
                          {log.action.toUpperCase()}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontSize: 11, color: 'var(--text-1)' }} className="mono">{log.targetType?.toUpperCase() || 'CORE'}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-3)', fontFamily: 'var(--font-mono)' }}>{log.targetId || '—'}</div>
                      </td>
                      <td>
                        <div style={{ maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-2)' }}>
                          {JSON.stringify(log.metadata)}
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-2)' }} className="mono">{relTime(log.timestamp)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-3)' }} className="mono">
                        {log.checksum.slice(0, 16)}...
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="lv-card" style={{ marginTop: 24 }}>
        <div className="lv-card-header">
          <h2 className="lv-card-title">Adapter health · last 24h</h2>
        </div>
        <div style={{ padding: 20 }}>
          <div className="lv-grid-2">
            {state.adapters.filter(a => a.isPermanent).map(a => (
              <div key={a.name} style={{ padding: 16, background: 'var(--ink-2)', borderRadius: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div className="lv-adapter-name">{a.name}</div>
                  <span className="lv-badge ok">{a.lastHealthStatus}</span>
                </div>
                <div className="lv-sla-bar" style={{ marginTop: 8 }}><div className="lv-sla-bar-fill" style={{ width: '100%' }} /></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AuditView() {
  const { state, currentUser, language } = useContext(StateContext)!;
  if (!hasPermission(currentUser, 'view_audit_log')) return <Forbidden />;
  const [filter, setFilter] = useState<string>('all');
  const filtered = filter === 'all' ? state.auditLog : state.auditLog.filter(a => a.category === filter);
  return (
    <div className="lv-page">
      <PageHeader eyebrow={t('Compliance · Audit', language)} title={t('Audit trail', language)} lede={t('Append-only audit log. All events SHA-256 checksummed. 10-year retention.', language)} />
      <div className="lv-tabs">
        {['all', 'auth', 'payment_review', 'kyc_review', 'manual_adapter_health_check', 'adapter_routing_changed', 'security'].map(c => (
          <button key={c} className={`lv-tab ${filter === c ? 'active' : ''}`} onClick={() => setFilter(c)}>{c.replace(/_/g, ' ')}</button>
        ))}
      </div>
      <div className="lv-card">
        <table className="lv-table">
          <thead><tr><th>ID</th><th>Severity</th><th>Category</th><th>Action</th><th>Actor</th><th>Target</th><th>Timestamp</th><th>Checksum</th></tr></thead>
          <tbody>
            {filtered.slice().reverse().map(a => {
              const actor = state.users.find(u => u.id === a.actorId);
              return (
                <tr key={a.id}>
                  <td className="mono">{a.id}</td>
                  <td><span className={`lv-badge ${a.severity === 'CRITICAL' ? 'err' : a.severity === 'WARN' ? 'warn' : 'info'}`}>{a.severity}</span></td>
                  <td className="mono" style={{fontSize:11}}>{a.category}</td>
                  <td style={{color:'var(--text-0)'}}>{a.action}</td>
                  <td>{actor?.fullName ?? a.actorId}<div style={{fontSize:10,color:'var(--text-3)'}}>{a.actorRole}</div></td>
                  <td className="mono" style={{fontSize:11}}>{a.targetId ?? '—'}</td>
                  <td>{relTime(a.timestamp)}</td>
                  <td className="mono" style={{fontSize:10,color:'var(--text-3)'}}>{a.checksum.slice(0,12)}…</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
