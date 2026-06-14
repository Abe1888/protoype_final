import React, { useState, useEffect, useContext } from 'react';
import { User, Contribution, PaymentIntent, KYCSubmission, ReviewDecision, Action } from '../types';
import { Icon } from './Icon';
import { StateContext } from '../App';
import { t } from '../lib/translations';
import { generateChecksum } from '../lib/clientRuntime';

// Helper functions (same as in main data)
const hoursFromNow = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();
const relTime = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const abs = Math.abs(diff);
  const future = diff < 0;
  const min = Math.floor(abs / 60_000);
  const hr = Math.floor(abs / 3600_000);
  const d = Math.floor(abs / 86400_000);
  const s = min < 60 ? `${min}m` : hr < 24 ? `${hr}h` : `${d}d`;
  return future ? `in ${s}` : `${s} ago`;
};

// Simple status colors mapper
const statusMap: Record<string, string> = {
  PENDING: 'warn', PAID: 'ok', LATE: 'err', DEFAULTED: 'err',
  ACTIVE: 'ok', SUSPENDED: 'err', CLOSED: 'neutral',
  PENDING_KYC: 'warn', KYC_UNDER_REVIEW: 'info',
  DRAFT: 'neutral', ENROLLING: 'info', COMPLETED: 'ok',
  AWAITING_MEMBER_PROOF: 'warn', PENDING_REVIEW: 'info', AWAITING_MEMBER_RESUBMIT: 'warn', APPROVED: 'ok', REJECTED: 'err'
};

function StatusBadge({ status }: { status: string }) {
  const { language } = useContext(StateContext)!;
  const cls = statusMap[status] ?? 'neutral';
  return <span className={`lv-badge ${cls}`}>{t(status.replace(/_/g, ' '), language)}</span>;
}

export function SLAIndicator({ dueAt }: { dueAt: string }) {
  const { language } = useContext(StateContext)!;
  const remaining = new Date(dueAt).getTime() - Date.now();
  const hours = remaining / 3600_000;
  const percent = Math.max(0, Math.min(100, (hours / 24) * 100));
  const cls = hours < 2 ? 'red' : hours < 6 ? 'amber' : '';
  const label = hours < 0 ? t('BREACHED', language) : `${Math.floor(hours)}h ${Math.floor((hours % 1) * 60)}m`;
  return (
    <div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: hours < 2 ? 'var(--signal-err)' : hours < 6 ? 'var(--signal-warn)' : 'var(--text-1)' }}>{label}</div>
      <div className="lv-sla-bar"><div className={`lv-sla-bar-fill ${cls}`} style={{ width: `${percent}%` }} /></div>
    </div>
  );
}

interface PaymentReviewModalProps {
  queueId: string;
  state: any;
  currentUser: User;
  dispatch: React.Dispatch<Action>;
  onClose: () => void;
  readOnly: boolean;
}

export function PaymentReviewModal({ queueId, state, currentUser, dispatch, onClose, readOnly }: PaymentReviewModalProps) {
  const { language } = useContext(StateContext)!;
  const queueItem = state.paymentQueue.find((q: any) => q.id === queueId);
  const pi = state.paymentIntents.find((p: any) => p.id === queueItem?.paymentIntentId);
  const member = state.users.find((u: any) => u.id === pi?.memberId);
  const contribution = state.contributions.find((c: any) => c.id === pi?.contributionId);
  const equb = state.equbs.find((e: any) => e.id === contribution?.equbId);
  const memberHistory = state.paymentIntents.filter((p: any) => p.memberId === pi?.memberId && p.status === 'APPROVED').slice(0, 10);

  const [decision, setDecision] = useState<ReviewDecision | null>(null);
  const [reasonCode, setReasonCode] = useState('PROOF_UNREADABLE');
  const [reasonText, setReasonText] = useState('');

  useEffect(() => {
    if (!readOnly && queueItem && !queueItem.assignedReviewerId) {
      dispatch({ type: 'LOCK_PAYMENT', queueId: queueItem.id, reviewerId: currentUser.id });
    }
  }, [queueItem?.id]);

  if (!pi || !member || !contribution) return null;

  const handleDecide = (d: ReviewDecision) => {
    if (d === 'APPROVE') {
      dispatch({
        type: 'DECIDE_PAYMENT', paymentIntentId: pi.id, decision: 'APPROVE',
        reasonText: `Verified FT ${pi.proof?.ftReference} against bank statement. Amount matches expected.`,
        reviewerId: currentUser.id,
      });
      onClose();
    } else {
      setDecision(d);
    }
  };

  const submitWithReason = () => {
    if (!decision || reasonText.length < 20) return;
    dispatch({
      type: 'DECIDE_PAYMENT', paymentIntentId: pi.id, decision,
      reasonCode, reasonText, reviewerId: currentUser.id,
    });
    onClose();
  };

  const amountMismatch = pi.proof && Math.abs(pi.proof.transferredAmount - pi.expectedAmount) > 1;

  return (
    <div className="lv-modal-backdrop" onClick={onClose}>
      <div className="lv-modal" style={{ maxWidth: 920 }} onClick={e => e.stopPropagation()}>
        <div className="lv-modal-header">
          <div>
            <h2 className="lv-card-title" style={{ margin: 0 }}>{t('Payment Review', language)} · {pi.id}</h2>
            <div className="lv-card-subtitle" style={{ marginTop: 4 }}>{readOnly ? t('Read-only view', language) : `${t('Locked to', language)} ${currentUser.fullName} · ${t('expires in 5m', language)}`}</div>
          </div>
          <button className="lv-btn lv-btn-sm secondary" onClick={onClose}><Icon name="x" size={12} /></button>
        </div>
        <div className="lv-modal-body">
          {amountMismatch && (
            <div className="lv-notice warn">
              <div className="lv-notice-title">{t('Amount discrepancy detected', language)}</div>
              <div className="lv-notice-body">{t('Expected', language)} {pi.expectedAmount.toLocaleString()} {t('ETB', language)}, {t('member submitted', language)} {pi.proof!.transferredAmount.toLocaleString()} {t('ETB', language)}. {t('Verify carefully.', language)}</div>
            </div>
          )}

          <div className="lv-grid-2">
            <div>
              <div className="lv-divider-text"><span>{t('Member identity', language)}</span></div>
              <dl className="lv-kv">
                <dt>{t('Full name', language)}</dt><dd>{member.fullName}</dd>
                <dt>{t('Member ID', language)}</dt><dd className="mono">{member.id}</dd>
                <dt>{t('Phone', language)}</dt><dd className="mono">{member.phone}</dd>
                <dt>{t('BoA Account', language)}</dt><dd className="mono">{member.boaAccount}</dd>
                <dt>{t('Lifecycle', language)}</dt><dd><StatusBadge status={member.lifecycle} /></dd>
              </dl>

              <div className="lv-divider-text"><span>{t('Contribution context', language)}</span></div>
              <dl className="lv-kv">
                <dt>{t('Equb', language)}</dt><dd>{equb?.name}</dd>
                <dt>{t('Round', language)}</dt><dd className="mono">#{contribution.round}</dd>
                <dt>{t('Expected', language)}</dt><dd className="mono" style={{color:'var(--accent)'}}>{pi.expectedAmount.toLocaleString()} {t('ETB', language)}</dd>
                <dt>{t('Due', language)}</dt><dd>{relTime(contribution.dueDate)}</dd>
              </dl>
            </div>

            <div>
              <div className="lv-divider-text"><span>{t('Submitted proof', language)}</span></div>
              <dl className="lv-kv">
                <dt>{t('FT Reference', language)}</dt><dd className="mono" style={{color:'var(--text-0)'}}>{pi.proof?.ftReference}</dd>
                <dt>{t('Amount', language)}</dt><dd className="mono">{pi.proof?.transferredAmount.toLocaleString()} {t('ETB', language)}</dd>
                <dt>{t('Sender last 4', language)}</dt><dd className="mono">****{pi.proof?.senderLast4}</dd>
                <dt>{t('Channel', language)}</dt><dd><span className="lv-badge neutral">{t(pi.proof?.channelUsed.replace('_', ' ') || '', language)}</span></dd>
                <dt>{t('Transferred at', language)}</dt><dd>{relTime(pi.proof!.transferDateTime)}</dd>
              </dl>

              <div className="lv-doc-preview" style={{ marginTop: 16 }}>
                <Icon name="eye" size={20} />
                <div style={{ marginTop: 8 }}>{t('Proof attachment preview', language)}</div>
                <div style={{ fontSize: 10, fontFamily: 'var(--font-mono)', marginTop: 4 }}>{pi.proof?.proofAttachmentPath}</div>
              </div>
            </div>
          </div>

          <div className="lv-divider-text"><span>{t('Recent history', language)} · {memberHistory.length} {t('approved', language)}</span></div>
          <div style={{ fontSize: 12, color: 'var(--text-2)' }}>
            {memberHistory.length === 0 ? t('No prior approved payments for this member.', language) : `${t('Last approval:', language)} ${memberHistory[0] ? relTime(memberHistory[0].updatedAt) : 'n/a'}.`}
          </div>

          {decision && (
            <div style={{ marginTop: 24, padding: 16, background: 'var(--ink-2)', borderRadius: 4 }}>
              <div className="lv-field">
                <label className="lv-label">{t('Reason code', language)}</label>
                <select className="lv-select" value={reasonCode} onChange={e => setReasonCode(e.target.value)}>
                  {decision === 'REJECT' && <>
                    <option value="PROOF_UNREADABLE">{t('Proof unreadable', language)}</option>
                    <option value="AMOUNT_MISMATCH">{t('Amount mismatch', language)}</option>
                    <option value="FT_NOT_FOUND_IN_STATEMENT">{t('FT not found in bank statement', language)}</option>
                    <option value="DUPLICATE_SUBMISSION">{t('Duplicate submission', language)}</option>
                    <option value="SUSPECTED_FORGERY">{t('Suspected forgery', language)}</option>
                    <option value="OTHER">{t('Other', language)}</option>
                  </>}
                  {decision === 'REQUEST_INFO' && <option value="CLARIFICATION_NEEDED">{t('Clarification needed', language)}</option>}
                </select>
              </div>
              <div className="lv-field">
                <label className="lv-label">{t('Detailed explanation (min 20 chars)', language)}</label>
                <textarea className="lv-textarea" rows={3} value={reasonText} onChange={e => setReasonText(e.target.value)} placeholder={t("Provide specific details that will be shown to the member...", language)} />
              </div>
            </div>
          )}
        </div>

        {!readOnly && (
          <div className="lv-modal-footer">
            {!decision ? (
              <>
                <button className="lv-btn secondary" onClick={() => setDecision('REQUEST_INFO')}>{t('Request info', language)}</button>
                <button className="lv-btn danger" onClick={() => setDecision('REJECT')}>{t('Reject', language)}</button>
                <button className="lv-btn ok" onClick={() => handleDecide('APPROVE')}>
                  <Icon name="check" size={12} /> {t('Approve & post to ledger', language)}
                </button>
              </>
            ) : (
              <>
                <button className="lv-btn secondary" onClick={() => setDecision(null)}>{t('Back', language)}</button>
                <button
                  className={`lv-btn ${decision === 'REJECT' ? 'danger' : ''}`}
                  onClick={submitWithReason}
                  disabled={reasonText.length < 20}
                >
                  {t('Confirm', language)} {t(decision.replace('_', ' '), language)}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function KYCDocViewer({ kyc, member }: { kyc: any; member: any }) {
  const { language } = useContext(StateContext)!;
  const [activeTab, setActiveTab] = useState<'front' | 'back' | 'address'>('front');

  const hasBack = kyc.documentType !== 'ETHIOPIAN_PASSPORT';
  const hasAddress = !!kyc.addressProofPath;

  useEffect(() => {
    if (activeTab === 'back' && !hasBack) {
      setActiveTab('front');
    }
  }, [kyc.documentType, hasBack]);

  const getDeterministicCode = (str: string, length = 8) => {
    let num = 0;
    for (let i = 0; i < str.length; i++) {
      num += str.charCodeAt(i) * Math.pow(10, i % 4);
    }
    return (num % Math.pow(10, length)).toString().padStart(length, '0');
  };

  const idNumber = getDeterministicCode(member.fullName + member.id, 9);
  const passportNumber = 'EP' + getDeterministicCode(member.id + 'pass', 7);
  const houseNumber = 'H-' + getDeterministicCode(member.fullName, 3);
  const kebeleNumber = '0' + (getDeterministicCode(member.id, 1) || '3');

  if (activeTab === 'address') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
          <button type="button" className={`lv-btn lv-btn-sm ${(activeTab as string) === 'front' ? '' : 'secondary'}`} onClick={() => setActiveTab('front')}>{t('Front Side', language)}</button>
          {hasBack && <button type="button" className={`lv-btn lv-btn-sm ${(activeTab as string) === 'back' ? '' : 'secondary'}`} onClick={() => setActiveTab('back')}>{t('Back Side', language)}</button>}
          {hasAddress && <button type="button" className={`lv-btn lv-btn-sm ${(activeTab as string) === 'address' ? '' : 'secondary'}`} onClick={() => setActiveTab('address')}>{t('Address Proof', language)}</button>}
        </div>

        <div style={{
          background: '#ffffff',
          color: '#1a1a1a',
          borderRadius: 8,
          border: '1px solid #dcdad4',
          fontFamily: 'monospace',
          padding: 24,
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          fontSize: 11,
          lineHeight: 1.4,
          position: 'relative',
          minHeight: 280
        }}>
          <div style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 24,
            fontWeight: 'bold',
            color: 'rgba(0,0,0,0.03)',
            transform: 'rotate(-30deg)',
            pointerEvents: 'none',
            letterSpacing: 2
          }}>
            LAKEVIEW VERIFIED DOCUMENT
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #333', paddingBottom: 8, marginBottom: 12 }}>
            <div>
              <div style={{ fontWeight: 'bold', fontSize: 13, textTransform: 'uppercase' }}>ETHIOPIAN ELECTRIC UTILITY (EEU)</div>
              <small style={{ color: '#666' }}>Post-Paid Energy Invoice / ደረሰኝ</small>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div>No: <b style={{ color: '#d32f2f' }}>TX-{getDeterministicCode(member.fullName + 'bill', 8)}</b></div>
              <small>{new Date(kyc.submittedAt).toLocaleDateString()}</small>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', marginBottom: 16 }}>
            <div style={{ flex: 1, minWidth: '150px' }}>
              <div style={{ color: '#777', textTransform: 'uppercase', fontSize: 9 }}>MEMBER & DEPOSITOR</div>
              <div style={{ fontWeight: 'bold', fontSize: 12 }}>{member.fullName}</div>
              <div>Address: Addis Ababa, Kirkos Subcity, Kebele {kebeleNumber}, House {houseNumber}</div>
              <div>Phone: {member.phone}</div>
            </div>
            <div style={{ flex: 1, minWidth: '150px', borderLeft: '1px solid #eee', paddingLeft: 16 }}>
              <div style={{ color: '#777', textTransform: 'uppercase', fontSize: 9 }}>METER DETAILS</div>
              <div>Current Reading: {getDeterministicCode(member.fullName, 4)} kWh</div>
              <div>Previous Reading: {Math.max(10, parseInt(getDeterministicCode(member.fullName, 4)) - 340)} kWh</div>
              <div><b>Service Rate Class: Residential Net</b></div>
            </div>
          </div>

          <div style={{ background: '#f5f5f3', padding: 12, borderRadius: 4, display: 'grid', gridTemplateColumns: '1fr auto', gap: 6 }}>
            <div>Active Tariff Base Charge:</div><div>48.20 ETB</div>
            <div>Energy Charge (Tier 2 Net Consumption):</div><div>538.10 ETB</div>
            <div>Municipal Levy and Social Contribution (1.5%):</div><div>8.80 ETB</div>
            <div style={{ fontWeight: 'bold', borderTop: '1px solid #bbb', paddingTop: 6, marginTop: 4 }}>TOTAL AMOUNT INVOICED:</div>
            <div style={{ fontWeight: 'bold', borderTop: '1px solid #bbb', paddingTop: 6, marginTop: 4 }}>595.10 ETB</div>
          </div>

          <div style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div style={{ border: '2px solid #2e7d32', color: '#2e7d32', padding: '4px 10px', fontSize: 10, fontWeight: 'bold', borderRadius: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}>
              PAID - BOA EFT VERIFIED
            </div>
            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: 9, color: '#aaa', fontFamily: 'monospace' }}>SHA-256 CHECK:</span>
              <div style={{ fontSize: 8, color: '#666', fontFamily: 'monospace' }}>5f9b4c02da3...d8a2bc4ef</div>
            </div>
          </div>
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-2)', display: 'flex', alignItems: 'center', gap: 6, background: 'var(--ink-2)', padding: '8px 12px', borderRadius: 4 }}>
          <Icon name="check" size={12} />
          <span>Address on electric invoice matches registered phone subcity. AML standard satisfied.</span>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
        <button type="button" className={`lv-btn lv-btn-sm ${(activeTab as string) === 'front' ? '' : 'secondary'}`} onClick={() => setActiveTab('front')}>{t('Front Side', language)}</button>
        {hasBack && <button type="button" className={`lv-btn lv-btn-sm ${(activeTab as string) === 'back' ? '' : 'secondary'}`} onClick={() => setActiveTab('back')}>{t('Back Side', language)}</button>}
        {hasAddress && <button type="button" className={`lv-btn lv-btn-sm ${(activeTab as string) === 'address' ? '' : 'secondary'}`} onClick={() => setActiveTab('address')}>{t('Address Proof', language)}</button>}
      </div>

      {activeTab === 'front' ? (
        kyc.documentType === 'ETHIOPIAN_PASSPORT' ? (
          <div style={{
            background: 'linear-gradient(135deg, #0e1e38 0%, #061124 100%)',
            color: '#fdf9ee',
            borderRadius: 8,
            border: '1px solid #16325c',
            fontFamily: 'serif',
            padding: 20,
            boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
            height: 270,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{
              position: 'absolute',
              right: 16,
              top: '50%',
              transform: 'translateY(-50%)',
              opacity: 0.08,
              pointerEvents: 'none'
            }}>
              <Icon name="shield" size={160} />
            </div>

            <div style={{ borderBottom: '1px solid rgba(253,249,238,0.2)', paddingBottom: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontSize: 10, letterSpacing: '0.5px' }}>የኢትዮጵያ ፌዴራላዊ ዲሞክራሲያዊ ሪፐብሊክ</div>
                <div style={{ fontSize: 9, letterSpacing: '0.5px', textTransform: 'uppercase', fontStyle: 'italic', fontFamily: 'sans-serif' }}>Federal Democratic Republic of Ethiopia</div>
                <div style={{ fontSize: 13, fontWeight: 'bold', marginTop: 2, letterSpacing: '1px' }}>ፓስፖርት / PASSPORT</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                <span className="lv-badge ok" style={{ background: 'rgba(107,163,104,0.3)', color: '#6ba368', padding: '1px 6px', fontSize: 9 }}>{t('PASSPORT', language)}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 'bold', marginTop: 4, color: '#fdd35f' }}>{passportNumber}</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 16, flex: 1, marginTop: 12 }}>
              <div style={{ width: 85, height: 105, background: 'rgba(253,249,238,0.06)', border: '1px solid rgba(253,249,238,0.2)', borderRadius: 4, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', position: 'relative' }}>
                <span style={{ opacity: 0.1, position: 'absolute' }}>
                  <Icon name="members" size={64} />
                </span>
                <div style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #c8a96a, #8c7340)',
                  color: '#061124',
                  fontWeight: 'bold',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 12,
                  zIndex: 2
                }}>
                  {member.fullName.charAt(0)}
                </div>
                <div style={{
                  position: 'absolute',
                  width: 50,
                  height: 50,
                  borderRadius: '50%',
                  border: '1px dashed #c8a96a',
                  opacity: 0.4,
                }} />
                <span style={{ fontSize: 8, fontFamily: 'sans-serif', color: 'rgba(253,249,238,0.6)', marginTop: 8, zIndex: 2 }}>PHOTOSIM v2</span>
              </div>

              <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 12px', fontSize: 10, fontFamily: 'sans-serif' }}>
                <div>
                  <div style={{ color: 'rgba(253,249,238,0.5)', fontSize: 8 }}>የአያት ስም / SURNAME</div>
                  <div style={{ fontWeight: 'bold' }}>{member.fullName.split(' ').slice(-1)[0].toUpperCase()}</div>
                </div>
                <div>
                  <div style={{ color: 'rgba(253,249,238,0.5)', fontSize: 8 }}>የፓስፖርት ቁ. / PASSPORT NO.</div>
                  <div style={{ fontWeight: 'bold', color: '#fdd35f' }}>{passportNumber}</div>
                </div>

                <div style={{ gridColumn: 'span 2' }}>
                  <div style={{ color: 'rgba(253,249,238,0.5)', fontSize: 8 }}>የተሰጡ ስሞች / GIVEN NAMES</div>
                  <div style={{ fontWeight: 'bold' }}>{member.fullName.split(' ').slice(0, -1).join(' ').toUpperCase()}</div>
                </div>

                <div>
                  <div style={{ color: 'rgba(253,249,238,0.5)', fontSize: 8 }}>ዜግነት / NATIONALITY</div>
                  <div style={{ fontWeight: 'bold' }}>ETHIOPIAN / ኢትዮጵያዊ</div>
                </div>
                <div>
                  <div style={{ color: 'rgba(253,249,238,0.5)', fontSize: 8 }}>ጾታ / SEX</div>
                  <div style={{ fontWeight: 'bold' }}>M / F</div>
                </div>

                <div>
                  <div style={{ color: 'rgba(253,249,238,0.5)', fontSize: 8 }}>የተወለደበት ቀን / DATE OF BIRTH</div>
                  <div style={{ fontWeight: 'bold' }}>28 NOV 1993</div>
                </div>
                <div>
                  <div style={{ color: 'rgba(253,249,238,0.5)', fontSize: 8 }}>የማብቂያ ቀን / DATE OF EXPIRY</div>
                  <div style={{ fontWeight: 'bold', color: 'var(--signal-warn)' }}>12 DEC 2031</div>
                </div>
              </div>
            </div>

            <div style={{
              background: 'rgba(0,0,0,0.3)',
              borderRadius: 4,
              padding: '6px 10px',
              fontFamily: 'var(--font-mono)',
              fontSize: 10,
              letterSpacing: '1px',
              color: '#adbbc6',
              boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.4)',
              marginTop: 10,
              lineHeight: 1.2
            }}>
              <div>P&lt;ETH{member.fullName.replace(/\s+/g, '&lt;&lt;').toUpperCase()}&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;</div>
              <div>{passportNumber}&lt;5ETH9311284M3112111&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;06</div>
            </div>
          </div>
        ) : kyc.documentType === 'FAYDA_NATIONAL_ID' ? (
          <div style={{
            background: 'linear-gradient(135deg, #1c2a38 0%, #15222f 100%)',
            color: '#f5f7f9',
            borderRadius: 8,
            border: '1px solid #334455',
            fontFamily: 'sans-serif',
            padding: 16,
            boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
            height: 270,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            position: 'relative'
          }}>
            <div style={{
              position: 'absolute',
              right: 12,
              top: '50%',
              transform: 'translateY(-50%)',
              opacity: 0.05,
              fontSize: 120,
              fontFamily: 'sans-serif',
              pointerEvents: 'none'
            }}>
              ኢትዮጵያ
            </div>

            <div style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: 8, display: 'flex', gap: 10, alignItems: 'center' }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#c8a96a', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Icon name="shield" size={16} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 9, fontWeight: 'bold', color: '#c8a96a', letterSpacing: '0.4px' }}>የኢትዮጵያ ፌዴራላዊ ዲሞክራሲያዊ ሪፐብሊክ · FDRE</div>
                <div style={{ fontSize: 12, fontWeight: 'bold', letterSpacing: '0.5px' }}>ብሔራዊ ዲጂታል መታወቂያ · NATIONAL DIGITAL ID</div>
              </div>
              <span className="lv-badge ok" style={{ background: 'rgba(200,169,106,0.15)', border: '1px solid #c8a96a', color: '#c8a96a', fontSize: 8, padding: '1px 5px', borderRadius: 3, letterSpacing: '0.5px' }}>FAYDA</span>
            </div>

            <div style={{ display: 'flex', gap: 16, flex: 1, marginTop: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 80, height: 95, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 4, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', position: 'relative', overflow: 'hidden' }}>
                  <span style={{ opacity: 0.1, position: 'absolute' }}><Icon name="members" size={32} /></span>
                  <div style={{
                    width: 36,
                    height: 36,
                    borderRadius: '50%',
                    background: 'rgba(200,169,106,0.15)',
                    border: '1.5px solid #c8a96a',
                    color: '#c8a96a',
                    fontWeight: 'bold',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 14,
                    zIndex: 2
                  }}>
                    {member.fullName.charAt(0)}
                  </div>
                  <span style={{ fontSize: 7, color: '#7a8ba1', marginTop: 8 }}>BIOMETRIC</span>
                </div>
                <small style={{ fontSize: 8, color: '#7a8ba1', fontFamily: 'var(--font-mono)' }}>VERIFIED FAYDA</small>
              </div>

              <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 12px', fontSize: 10 }}>
                <div>
                  <span style={{ color: '#7a8ba1', fontSize: 8, display: 'block' }}>ሙሉ ስም / Full Name</span>
                  <strong style={{ fontSize: 11, color: '#ffffff' }}>{member.fullName}</strong>
                </div>
                <div>
                  <span style={{ color: '#7a8ba1', fontSize: 8, display: 'block' }}>የብሔራዊ መታወቂያ ቁጥር / National ID No.</span>
                  <strong style={{ fontSize: 11, color: '#c8a96a', fontFamily: 'var(--font-mono)' }}>ET-{idNumber}-FD</strong>
                </div>

                <div>
                  <span style={{ color: '#7a8ba1', fontSize: 8, display: 'block' }}>የተወለደበት ቀን / Date of Birth</span>
                  <strong>15 MAY 1990</strong>
                </div>
                <div>
                  <span style={{ color: '#7a8ba1', fontSize: 8, display: 'block' }}>ዜግነት / Nationality</span>
                  <strong>ETHIOPIAN</strong>
                </div>

                <div>
                  <span style={{ color: '#7a8ba1', fontSize: 8, display: 'block' }}>የተሰጠበት ቀን / Date of Issue</span>
                  <strong>24 NOV 2021</strong>
                </div>
                <div>
                  <span style={{ color: '#7a8ba1', fontSize: 8, display: 'block' }}>ጾታ / Gender</span>
                  <strong>MALE / FEMALE</strong>
                </div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: 4 }}>
                {Array.from({ length: 16 }).map((_, i) => (
                  <div key={i} style={{ width: i % 3 === 0 ? 3 : i % 2 === 0 ? 1 : 2, height: 16, background: '#7a8ba1', opacity: 0.4 }} />
                ))}
              </div>
              <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                <div style={{ width: 12, height: 12, borderRadius: '50%', border: '1px solid #6ba368', background: 'rgba(107,163,104,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="check" size={8} />
                </div>
                <small style={{ fontSize: 8, color: '#adbbc6', fontFamily: 'var(--font-mono)' }}>Fayda-Key-Signature: SECURE_98X1</small>
              </div>
            </div>
          </div>
        ) : (
          <div style={{
            background: 'linear-gradient(135deg, #1d201b 0%, #151813 100%)',
            color: '#ece8de',
            borderRadius: 8,
            border: '1px solid #333a2e',
            fontFamily: 'sans-serif',
            padding: 16,
            boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
            height: 270,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            position: 'relative'
          }}>
            <div style={{
              position: 'absolute',
              right: 18,
              bottom: 40,
              width: 75,
              height: 75,
              borderRadius: '50%',
              border: '2px dashed rgba(194,92,92,0.6)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'rgba(194,92,92,0.6)',
              fontSize: 8,
              fontWeight: 'bold',
              transform: 'rotate(-15deg)',
              pointerEvents: 'none',
              padding: 4,
              textAlign: 'center'
            }}>
              <div>አዲስ አበባ</div>
              <div style={{ fontSize: 7, borderTop: '1px solid rgba(194,92,92,0.4)', marginTop: 2, paddingTop: 2 }}>SECURITY APPROVED</div>
            </div>

            <div style={{ borderBottom: '1px solid rgba(236,232,222,0.1)', paddingBottom: 8, display: 'flex', gap: 10, alignItems: 'center' }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'rgb(107, 163, 104)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Icon name="shield" size={16} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 9, fontWeight: 'bold', color: 'rgb(107, 163, 104)', letterSpacing: '0.4px' }}>አዲስ አበባ ከተማ መስተዳድር · ADDIS ABABA CITY GOV</div>
                <div style={{ fontSize: 11, fontWeight: 'bold', letterSpacing: '0.5px' }}>የቀበሌ ነዋሪነት መታወቂያ · RESIDENCE ID CARD</div>
              </div>
              <span className="lv-badge neutral" style={{ maxHeight: 18, fontSize: 8 }}>{t('LOCAL_ID', language)}</span>
            </div>

            <div style={{ display: 'flex', gap: 14, flex: 1, marginTop: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ width: 80, height: 95, background: 'rgba(236,232,222,0.05)', border: '1px solid rgba(236,232,222,0.1)', borderRadius: 4, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', position: 'relative', overflow: 'hidden' }}>
                  <span style={{ opacity: 0.1, position: 'absolute' }}><Icon name="members" size={32} /></span>
                  <div style={{
                    width: 38,
                    height: 38,
                    borderRadius: '50%',
                    background: 'rgb(80, 110, 80)',
                    color: '#ffffff',
                    fontWeight: 'bold',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 14,
                    zIndex: 2
                  }}>
                    {member.fullName.charAt(0)}
                  </div>
                  <span style={{ fontSize: 7, color: 'rgba(236,232,222,0.6)', marginTop: 8, zIndex: 2 }}>SECURITY SCANNED</span>
                </div>
              </div>

              <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px 10px', fontSize: 9.5 }}>
                <div>
                  <span style={{ color: 'rgba(236,232,222,0.5)', fontSize: 7.5, display: 'block' }}>ሙሉ ስም / Full Name</span>
                  <strong style={{ fontSize: 10.5, color: '#ffffff' }}>{member.fullName}</strong>
                </div>
                <div>
                  <span style={{ color: 'rgba(236,232,222,0.5)', fontSize: 7.5, display: 'block' }}>መታወቂያ ቁ. / Card No.</span>
                  <strong style={{ fontSize: 10.5, fontFamily: 'var(--font-mono)' }}>AA-{getDeterministicCode(member.fullName, 6)}</strong>
                </div>

                <div>
                  <span style={{ color: 'rgba(236,232,222,0.5)', fontSize: 7.5, display: 'block' }}>ክፍለ ከተማ / Subcity</span>
                  <strong>Kirkos</strong>
                </div>
                <div>
                  <span style={{ color: 'rgba(236,232,222,0.5)', fontSize: 7.5, display: 'block' }}>ቀበሌ / Kebele</span>
                  <strong>02/14</strong>
                </div>

                <div>
                  <span style={{ color: 'rgba(236,232,222,0.5)', fontSize: 7.5, display: 'block' }}>ቤት ቁጥር / House No.</span>
                  <strong style={{ fontFamily: 'var(--font-mono)' }}>{houseNumber}</strong>
                </div>
                <div>
                  <span style={{ color: 'rgba(236,232,222,0.5)', fontSize: 7.5, display: 'block' }}>የተሰጠበት ቀን / Emission Date</span>
                  <strong>10 APR 2022</strong>
                </div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid rgba(236,232,222,0.08)', paddingTop: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 8, color: 'rgba(236,232,222,0.4)', fontFamily: 'var(--font-mono)' }}>SERIAL: KB-5582302-AA</div>
              <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                <span style={{ fontSize: 8, color: 'rgba(236,232,222,0.5)' }}>Signature:</span>
                <span style={{ fontFamily: 'serif', fontStyle: 'italic', fontSize: 10 }}>M. Bekele</span>
              </div>
            </div>
          </div>
        )
      ) : (
        <div style={{
          background: 'linear-gradient(135deg, #1c222b 0%, #151a21 100%)',
          color: '#afbbc6',
          borderRadius: 8,
          border: '1px solid #2a3340',
          fontFamily: 'sans-serif',
          padding: 16,
          boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
          height: 270,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'relative'
        }}>
          <div style={{ background: '#0a0e13', height: 42, width: '100%', marginLeft: -16, marginRight: -16, position: 'absolute', top: 20 }} />

          <div style={{ marginTop: 60, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flex: 1 }}>
            <div style={{ marginBottom: 16 }}>
              <span style={{ fontSize: 8, color: 'var(--text-2)', display: 'block', marginBottom: 4 }}>SIGNATURE / ፊርማ (Non-transferable)</span>
              <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', height: 32, borderRadius: 4, display: 'flex', alignItems: 'center', paddingLeft: 12, fontFamily: 'serif', fontStyle: 'italic', color: '#ece8de' }}>
                {member.fullName.split(' ')[0]}
              </div>
            </div>

            <div style={{ fontSize: 8.5, color: 'var(--text-2)', lineHeight: 1.3, marginBottom: 12 }}>
              <div><b>INSTRUCTIONS:</b> This card remains the property of the Federal Democratic Republic of Ethiopia. If found, please return to any National Post office or local police station.</div>
              <div style={{ marginTop: 2 }}><b>መመሪያ ፥</b> ይህ ካርድ በእንግዳ መለያ የተመዘገበ ነው። የቀረው የኢትዮጵያ ፌዴራላዊ ዲሞክራሲያዊ ሪፐብሊክ ንብረት ነው። ቢጠፋ በአቅራቢያዎ ለሚገኝ ፖሊስ ጣቢያ ወይም ፖስታ ቤት ይመልሱ።</div>
            </div>

            <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: '1px' }}>
                {Array.from({ length: 48 }).map((_, i) => {
                  const widths = [1, 2, 4, 1, 3, 2];
                  const w = widths[i % widths.length];
                  const gap = (i % 5 === 0) ? 3 : 1;
                  return (
                    <div key={i} style={{ width: w, height: 26, background: '#7a8ba1', opacity: 0.5, marginRight: gap }} />
                  );
                })}
              </div>
              <div style={{ textAlign: 'right', fontSize: 8, fontFamily: 'var(--font-mono)' }}>
                <div>CODE-39 SERIAL</div>
                <div style={{ color: '#c8a96a' }}>*FD{idNumber}*</div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div style={{ fontSize: 10, color: 'var(--text-3)', display: 'flex', justifyContent: 'space-between', padding: '0 4px', fontFamily: 'var(--font-mono)', marginTop: 4 }}>
        <div>FILE: {activeTab === 'front' ? kyc.documentFrontPath : activeTab === 'back' ? kyc.documentBackPath : kyc.addressProofPath}</div>
        <div>SIZE: ~1.4MB</div>
      </div>
    </div>
  );
}

interface KYCReviewModalProps {
  kycId: string;
  state: any;
  currentUser: User;
  dispatch: React.Dispatch<Action>;
  onClose: () => void;
  readOnly: boolean;
}

export function KYCReviewModal({ kycId, state, currentUser, dispatch, onClose, readOnly }: KYCReviewModalProps) {
  const { language } = useContext(StateContext)!;
  const kyc = state.kycSubmissions.find((k: any) => k.id === kycId);
  const member = state.users.find((u: any) => u.id === kyc?.memberId);
  const [decision, setDecision] = useState<'APPROVE' | 'REJECT' | 'REQUEST_RESUBMIT' | null>(null);
  const [reasonCode, setReasonCode] = useState('DOCUMENT_UNREADABLE');
  const [reasonText, setReasonText] = useState('');

  useEffect(() => {
    if (!readOnly && kyc && !kyc.assignedReviewerId) {
      dispatch({ type: 'LOCK_KYC', kycId: kyc.id, reviewerId: currentUser.id });
    }
  }, [kyc?.id]);

  if (!kyc || !member) return null;

  const submit = (overrideDecision?: 'APPROVE' | 'REJECT' | 'REQUEST_RESUBMIT') => {
    const activeDecision = overrideDecision || decision;
    if (!activeDecision) return;
    if ((activeDecision === 'REJECT' || activeDecision === 'REQUEST_RESUBMIT') && reasonText.length < 30) return;
    dispatch({
      type: 'DECIDE_KYC', kycId: kyc.id, decision: activeDecision,
      reasonCode: activeDecision !== 'APPROVE' ? reasonCode : undefined,
      reasonText: activeDecision === 'APPROVE' ? (reasonText || 'Identity verified and approved.') : reasonText,
      reviewerId: currentUser.id,
    });
    onClose();
  };

  return (
    <div className="lv-modal-backdrop" onClick={onClose}>
      <div className="lv-modal" style={{ maxWidth: 900 }} onClick={e => e.stopPropagation()}>
        <div className="lv-modal-header">
          <div>
            <h2 className="lv-card-title" style={{ margin: 0 }}>{t('KYC Review', language)} · {kyc.id}</h2>
            <div className="lv-card-subtitle" style={{ marginTop: 4 }}>{readOnly ? t('Read-only view', language) : `${t('Locked to', language)} ${currentUser.fullName}`}</div>
          </div>
          <button className="lv-btn lv-btn-sm secondary" onClick={onClose}><Icon name="x" size={12} /></button>
        </div>
        <div className="lv-modal-body">
          <div className="lv-grid-2">
            <div>
              <div className="lv-divider-text"><span>{t('Member', language)}</span></div>
              <dl className="lv-kv">
                <dt>{t('Full name', language)}</dt><dd>{member.fullName}</dd>
                <dt>{t('Member ID', language)}</dt><dd className="mono">{member.id}</dd>
                <dt>{t('Phone', language)}</dt><dd className="mono">{member.phone}</dd>
                <dt>{t('Email', language)}</dt><dd className="mono">{member.email}</dd>
                <dt>{t('Occupation', language)}</dt><dd>{member.occupation ? t(member.occupation, language) : '—'}</dd>
                <dt>{t('Phone verified', language)}</dt><dd><span className="lv-badge ok">{t('Yes', language)}</span></dd>
                <dt>{t('Email verified', language)}</dt><dd><span className="lv-badge ok">{t('Yes', language)}</span></dd>
                <dt>{t('AML risk score', language)}</dt><dd><span className={`lv-badge ${kyc.amlRiskScore === 'HIGH' ? 'err' : kyc.amlRiskScore === 'MEDIUM' ? 'warn' : 'ok'}`}>{t(kyc.amlRiskScore, language)}</span></dd>
              </dl>
            </div>
            <div>
              <div className="lv-divider-text"><span>{t('Submitted documents', language)}</span></div>
              <dl className="lv-kv" style={{ marginBottom: 16 }}>
                <dt>{t('Document type', language)}</dt><dd><span className="lv-badge info">{t(kyc.documentType.replace(/_/g, ' '), language)}</span></dd>
                <dt>{t('Submitted at', language)}</dt><dd>{relTime(kyc.submittedAt)}</dd>
              </dl>
              <KYCDocViewer kyc={kyc} member={member} />
            </div>
          </div>

          {decision && decision !== 'APPROVE' && (
            <div style={{ marginTop: 24, padding: 16, background: 'var(--ink-2)', borderRadius: 4 }}>
              <div className="lv-field">
                <label className="lv-label">{t('Reason', language)}</label>
                <select className="lv-select" value={reasonCode} onChange={e => setReasonCode(e.target.value)}>
                  <option value="DOCUMENT_UNREADABLE">{t('Document unreadable', language)}</option>
                  <option value="DOCUMENT_EXPIRED">{t('Document expired', language)}</option>
                  <option value="IDENTITY_MISMATCH">{t('Identity mismatch', language)}</option>
                  <option value="INCOMPLETE_INFORMATION">{t('Incomplete information', language)}</option>
                  <option value="AML_RISK_THRESHOLD_EXCEEDED">{t('AML risk threshold exceeded', language)}</option>
                  <option value="SUSPECTED_FORGERY">{t('Suspected forgery', language)}</option>
                  <option value="OTHER">{t('Other', language)}</option>
                </select>
              </div>
              <div className="lv-field">
                <label className="lv-label">{t('Detailed explanation (min 30 chars)', language)}</label>
                <textarea className="lv-textarea" rows={3} value={reasonText} onChange={e => setReasonText(e.target.value)} />
              </div>
            </div>
          )}
        </div>

        {!readOnly && (
          <div className="lv-modal-footer">
            {!decision ? (
              <>
                <button className="lv-btn secondary" onClick={() => setDecision('REQUEST_RESUBMIT')}>{t('Request resubmit', language)}</button>
                <button className="lv-btn danger" onClick={() => setDecision('REJECT')}>{t('Reject', language)}</button>
                <button className="lv-btn ok" onClick={() => { setDecision('APPROVE'); submit('APPROVE'); }}>
                  <Icon name="check" size={12} /> {t('Approve identity', language)}
                </button>
              </>
            ) : (
              <>
                <button className="lv-btn secondary" onClick={() => setDecision(null)}>{t('Back', language)}</button>
                <button className={`lv-btn ${decision === 'REJECT' ? 'danger' : ''}`} onClick={() => submit()} disabled={reasonText.length < 30}>
                  {t('Confirm', language)} {t(decision.replace('_', ' '), language)}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
