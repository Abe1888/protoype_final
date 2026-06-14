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
import { KYCQueueTable, PaymentQueueTable } from '../admin/AdminViews';
import { ChapaCheckoutFlow } from '../shared/ChapaCheckoutFlow';


export function MemberDashboard({ onNav }: { onNav: (k: ViewKey) => void }) {
  const { state, currentUser, dispatch, language } = useContext(StateContext)!;
  const role = currentUser.role;

  // KYC form states for logged-in members
  const [selectedDocType, setSelectedDocType] = useState<DocumentType>('FAYDA_NATIONAL_ID');
  const [isDragging, setIsDragging] = useState(false);
  const [frontDocName, setFrontDocName] = useState<string | null>(null);
  const [backDocName, setBackDocName] = useState<string | null>(null);

  const currentPolicy = state.routingPolicy ?? 'ALWAYS_MANUAL';
  const apiStatus = state.automatedAdapterStatus ?? 'ONLINE';

  // Member dashboard
  if (role === 'MEMBER') {
    const myContribs = state.contributions.filter(c => c.memberId === currentUser.id);
    const pending = myContribs.filter(c => c.status === 'PENDING').length;
    const myIntents = state.paymentIntents.filter(p => p.memberId === currentUser.id);
    const myNotifs = state.notifications.filter(n => n.userId === currentUser.id && !n.read);

    return (
      <div className="lv-page">
        <PageHeader
          eyebrow={t('Member Workspace', language)}
          title={`${t('Welcome,', language)} ${currentUser.fullName.split(' ')[0]}.`}
          lede={currentUser.lifecycle === 'ACTIVE'
            ? t('Your account is verified. Track contributions, place Seleme bids, and join your draw sessions.', language)
            : t('Your identity is under review by our Compliance team. You will be notified once verification is complete.', language)}
        />

        {currentUser.lifecycle === 'PENDING_KYC' && (
          <div className="lv-card" style={{ marginBottom: 32, borderLeft: '3px solid var(--signal-warn)' }}>
            <div className="lv-card-header" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
              <div className="lv-card-subtitle" style={{ color: 'var(--signal-warn)' }}>{t('Identity Verification Required', language)}</div>
              <h2 className="lv-card-title">{t('National Bank of Ethiopia Mandatory User Registration', language)}</h2>
              <p style={{ color: 'var(--text-2)', fontSize: 13, margin: '4px 0 0' }}>
                {t('Under Directive No. SBB/71/2021, all digital saving and Equb participants must hold verified biometric Fayda ID, passports, or national credentials.', language)}
              </p>
            </div>
            <div className="lv-card-body">
              <form onSubmit={(e) => {
                e.preventDefault();
                dispatch({
                  type: 'SUBMIT_KYC',
                  memberId: currentUser.id,
                  documentType: selectedDocType,
                  documentFrontPath: frontDocName ? `/kyc/${frontDocName}` : '/kyc/fayda_front_' + currentUser.fullName.split(' ')[0].toLowerCase() + '.jpg',
                  documentBackPath: backDocName ? `/kyc/${backDocName}` : (selectedDocType !== 'ETHIOPIAN_PASSPORT' ? '/kyc/fayda_back_' + currentUser.fullName.split(' ')[0].toLowerCase() + '.jpg' : undefined)
                });
              }}>
                <div className="lv-grid-2" style={{ gap: 24 }}>
                  <div>
                    <div className="lv-field">
                      <label className="lv-label">{t('Identity Document Type', language)}</label>
                      <select 
                        className="lv-select" 
                        value={selectedDocType} 
                        onChange={(e) => {
                          setSelectedDocType(e.target.value as DocumentType);
                          setFrontDocName(null);
                          setBackDocName(null);
                        }}
                      >
                        <option value="FAYDA_NATIONAL_ID">{t('Fayda Digital National ID', language)}</option>
                        <option value="ETHIOPIAN_NATIONAL_ID">{t('Ethiopian National ID (Paper)', language)}</option>
                        <option value="KEBELE_ID">{t('Kebele Residency ID Card', language)}</option>
                        <option value="ETHIOPIAN_PASSPORT">{t('Federal Ethiopian Passport', language)}</option>
                      </select>
                    </div>

                    <div className="lv-field" style={{ marginTop: 16 }}>
                      <label className="lv-label">{t('Associated Full Name (Matches ID)', language)}</label>
                      <input 
                        type="text" 
                        className="lv-input" 
                        value={currentUser.fullName} 
                        disabled 
                        style={{ opacity: 0.7 }}
                      />
                    </div>

                    <div className="lv-field" style={{ marginTop: 16 }}>
                      <label className="lv-label">{t('Associated Phone Number', language)}</label>
                      <input 
                        type="text" 
                        className="lv-input" 
                        value={currentUser.phone} 
                        disabled 
                        style={{ opacity: 0.7 }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="lv-field">
                      <label className="lv-label">{t('Upload Front Side of Document', language)}</label>
                      <div 
                        className="lv-doc-preview" 
                        style={{ 
                          cursor: 'pointer', 
                          border: isDragging ? '1px dashed var(--accent)' : '1px dashed var(--line)',
                          background: isDragging ? 'var(--ink-3)' : 'var(--ink-2)',
                        }}
                        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setIsDragging(false);
                          if (e.dataTransfer.files.length > 0) {
                            setFrontDocName(e.dataTransfer.files[0].name);
                          }
                        }}
                        onClick={() => {
                          const fileInput = document.createElement('input');
                          fileInput.type = 'file';
                          fileInput.accept = 'image/*,application/pdf';
                          fileInput.onchange = (e: any) => {
                            if (e.target.files.length > 0) {
                              setFrontDocName(e.target.files[0].name);
                            }
                          };
                          fileInput.click();
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                          <span style={{ color: frontDocName ? 'var(--signal-ok)' : 'var(--text-3)' }}>
                            <Icon name={frontDocName ? "check" : "upload"} size={24} />
                          </span>
                          <div style={{ marginTop: 8, fontWeight: 500 }}>
                            {frontDocName ? frontDocName : t('Drag and drop file or click to select', language)}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>
                            {t('JPEG, PNG, or PDF up to 10MB', language)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {selectedDocType !== 'ETHIOPIAN_PASSPORT' && (
                      <div className="lv-field" style={{ marginTop: 16 }}>
                        <label className="lv-label">{t('Upload Back Side of Document', language)}</label>
                        <div 
                          className="lv-doc-preview" 
                          style={{ 
                            cursor: 'pointer', 
                            border: '1px dashed var(--line)',
                            background: 'var(--ink-2)',
                          }}
                          onClick={() => {
                            const fileInput = document.createElement('input');
                            fileInput.type = 'file';
                            fileInput.accept = 'image/*,application/pdf';
                            fileInput.onchange = (e: any) => {
                              if (e.target.files.length > 0) {
                                setBackDocName(e.target.files[0].name);
                              }
                            };
                            fileInput.click();
                          }}
                        >
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                            <span style={{ color: backDocName ? 'var(--signal-ok)' : 'var(--text-3)' }}>
                              <Icon name={backDocName ? "check" : "upload"} size={24} />
                            </span>
                            <div style={{ marginTop: 8, fontWeight: 500 }}>
                              {backDocName ? backDocName : t('Drag and drop file or click to select', language)}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20 }}>
                  <button type="submit" className="lv-btn" disabled={!frontDocName}>
                    <Icon name="shield" size={14} />
                    {t('Submit KYC Submission', language)}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {currentUser.lifecycle === 'KYC_UNDER_REVIEW' && (
          <div className="lv-notice warn">
            <div className="lv-notice-title">{t('KYC Status — Under Compliance Review', language)}</div>
            <div className="lv-notice-body">
              {t('Your identity documents have been submitted and are under review by our Compliance Officer. Review SLA: 48 hours.', language)}
            </div>
          </div>
        )}

        {currentUser.lifecycle !== 'ACTIVE' && currentUser.lifecycle !== 'PENDING_KYC' && currentUser.lifecycle !== 'KYC_UNDER_REVIEW' && (
          <div className="lv-notice warn">
            <div className="lv-notice-title">{t('KYC Status —', language)} {t(currentUser.lifecycle, language)}</div>
            <div className="lv-notice-body">
              {t('Your identity documents are with our Compliance Officer. Review SLA: 48 hours.', language)}
            </div>
          </div>
        )}

        {currentUser.lifecycle === 'ACTIVE' && myContribs.length === 0 && (
          <div className="lv-notice info" style={{ marginBottom: 32, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
            <div style={{ flex: '1 1 300px' }}>
              <div className="lv-notice-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="animate-pulse" style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent)', display: 'inline-block' }} />
                {t('Onboarding Checklist — Welcome Active Member!', language)}
              </div>
              <div className="lv-notice-body" style={{ color: 'var(--text-1)', fontSize: '13px', marginTop: 4 }}>
                {t('Your identity is fully verified under NBE guidelines. To get started, browse our active Equbs and enroll in a weekly/monthly round to make your first contribution.', language)}
              </div>
            </div>
            <button 
              className="lv-btn lv-btn-sm" 
              style={{ background: 'var(--accent)', color: 'var(--ink-0)', whiteSpace: 'nowrap' }}
              onClick={() => onNav('equbs')}
            >
              <Icon name="equb" size={12} style={{ marginRight: 6 }} /> {t('Browse active Equbs', language)} <Icon name="arrow" size={10} style={{ marginLeft: 6 }} />
            </button>
          </div>
        )}

        <div className="lv-stat-grid">
          <Stat label={t('Active Equbs', language)} value={state.equbs.filter(e => e.status === 'ACTIVE').length.toString()} meta={t('Open for enrollment', language)} />
          <Stat label={t('Pending Contributions', language)} value={pending.toString()} meta={pending > 0 ? <span className="delta-down">{t('Action needed', language)}</span> : t('All settled', language)} />
          <Stat label={t('Payments in Review', language)} value={myIntents.filter(p => p.status === 'PENDING_REVIEW').length.toString()} meta="≤24h SLA" />
          <Stat label={t('Unread Notifications', language)} value={myNotifs.length.toString()} meta={t('In-app, SMS, Email', language)} />
        </div>

        <div className="lv-grid-2">
          <div className="lv-card">
            <div className="lv-card-header">
              <h2 className="lv-card-title">{t('Your contribution status', language)}</h2>
            </div>
            <div style={{ padding: 0 }}>
              <table className="lv-table">
                <thead>
                  <tr><th>{t('Equb', language)}</th><th>{t('Round', language)}</th><th>{t('Amount', language)}</th><th>{t('Due', language)}</th><th>{t('Status', language)}</th></tr>
                </thead>
                <tbody>
                  {myContribs.length === 0 ? (
                    <tr><td colSpan={5}><div className="lv-empty"><div className="lv-empty-title">No contributions yet</div><div className="lv-empty-body">Enroll in an active Equb to begin.</div></div></td></tr>
                  ) : myContribs.map(c => {
                    const equb = state.equbs.find(e => e.id === c.equbId);
                    return (
                      <tr key={c.id}>
                        <td>{equb?.name}</td>
                        <td className="mono">#{c.round}</td>
                        <td className="mono">{c.expectedAmount.toLocaleString()} ETB</td>
                        <td>{relTime(c.dueDate)}</td>
                        <td><StatusBadge status={c.status} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lv-card">
            <div className="lv-card-header">
              <h2 className="lv-card-title">Payment activity</h2>
            </div>
            <div style={{ padding: 0 }}>
              {myIntents.length === 0 ? (
                <div className="lv-empty">
                  <div className="lv-empty-title">No payments yet</div>
                  <div className="lv-empty-body">Initiate a payment from the "Make Payment" workflow.</div>
                </div>
              ) : (
                <table className="lv-table">
                  <thead><tr><th>Intent</th><th>Amount</th><th>FT Ref</th><th>Address Router</th><th>Status</th></tr></thead>
                  <tbody>
                    {myIntents.map(pi => (
                      <tr key={pi.id}>
                        <td className="mono">{pi.id}</td>
                        <td className="mono">{pi.expectedAmount.toLocaleString()} ETB</td>
                        <td className="mono">{pi.proof?.ftReference ?? '—'}</td>
                        <td>
                          <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', padding: '2px 6px', borderRadius: 4, background: pi.adapterName === 'manual-payment' ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)', color: pi.adapterName === 'manual-payment' ? 'var(--err)' : 'var(--ok)' }}>
                            {pi.adapterName}
                          </span>
                        </td>
                        <td><PaymentStatusBadge status={pi.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {pending > 0 && (
          <div style={{ marginTop: 24, textAlign: 'center' }}>
            <button className="lv-btn" onClick={() => onNav('pay')}>
              <Icon name="payment" size={14} /> Pay contribution now
            </button>
          </div>
        )}
      </div>
    );
  }

  // Compliance dashboard
  if (role === 'COMPLIANCE_OFFICER') {
    const pendingKYC = state.kycSubmissions.filter(k => k.status === 'PENDING_REVIEW' || k.status === 'UNDER_REVIEW');
    const breachingKYC = pendingKYC.filter(k => new Date(k.slaDueAt).getTime() - Date.now() < 2 * 3600_000);
    return (
      <div className="lv-page">
        <PageHeader eyebrow={t('Compliance Workspace', language)} title={t('KYC operations command', language)} lede={t('Real-time view of identity verification queue, SLA adherence, and AML monitoring.', language)} />
        <FailsafeBanner kind="kyc" />
        <div className="lv-stat-grid">
          <Stat label={t('KYC Queue', language)} value={pendingKYC.length.toString()} meta={t('Awaiting review', language)} />
          <Stat label={t('SLA Breaching', language)} value={breachingKYC.length.toString()} meta={breachingKYC.length > 0 ? <span className="delta-down">{'<2h'} remaining</span> : <span className="delta-up">{t('On track', language)}</span>} />
          <Stat label={t('Decisions today', language)} value={state.kycDecisions.length.toString()} meta={t('Approve/reject/resubmit', language)} />
          <Stat label={t('AML High-Risk', language)} value={state.kycSubmissions.filter(k => k.amlRiskScore === 'HIGH').length.toString()} meta={t('Elevated review', language)} />
        </div>
        <div className="lv-card">
          <div className="lv-card-header">
            <h2 className="lv-card-title">{t('Active KYC review queue', language)}</h2>
            <button className="lv-btn lv-btn-sm" onClick={() => onNav('kyc-queue')}>{t('Open queue', language)} <Icon name="arrow" size={12} /></button>
          </div>
          <KYCQueueTable limit={5} onNav={onNav} />
        </div>
      </div>
    );
  }

  // Accountant dashboard
  if (role === 'ACCOUNTANT') {
    const queue = state.paymentQueue;
    const breaching = queue.filter(q => new Date(q.slaDueAt).getTime() - Date.now() < 6 * 3600_000);
    return (
      <div className="lv-page">
        <PageHeader eyebrow={t('Finance Workspace', language)} title={t('Payment reconciliation command', language)} lede={t('Review, verify, and post member contributions to the ledger. All decisions are immutably audit-logged.', language)} />
        <FailsafeBanner kind="payment" />
        <div className="lv-stat-grid">
          <Stat label={t('Payment Queue', language)} value={queue.length.toString()} meta={t('Pending review', language)} />
          <Stat label={t('SLA Breaching', language)} value={breaching.length.toString()} meta={breaching.length > 0 ? <span className="delta-down">{'<6h'} remaining</span> : <span className="delta-up">{t('On track', language)}</span>} />
          <Stat label={t('Posted today', language)} value={state.paymentDecisions.filter(d => d.decision === 'APPROVE').length.toString()} meta={t('Ledger entries', language)} />
          <Stat label={t('Volume today', language)} value={(state.paymentDecisions.filter(d => d.decision === 'APPROVE').length * 50000).toLocaleString() + ' ETB'} meta={t('Approved contributions', language)} />
        </div>
        <div className="lv-card">
          <div className="lv-card-header">
            <h2 className="lv-card-title">{t('Payment review queue', language)}</h2>
            <button className="lv-btn lv-btn-sm" onClick={() => onNav('payment-queue')}>{t('Open queue', language)} <Icon name="arrow" size={12} /></button>
          </div>
          <PaymentQueueTable limit={5} onNav={onNav} />
        </div>
      </div>
    );
  }

  // Default: ops/admin/auditor view
  return (
    <div className="lv-page">
      <PageHeader
        eyebrow={`${t(ROLE_LABELS[role] || role, language)} ${t('workspace', language)}`}
        title={t('Platform overview', language)}
        lede={t('Operational metrics across manual review queues, ledger activity, and adapter health.', language)}
      />

      {/* DUAL-MODE ROUTING SIMULATOR CONTROL CORE */}
      <div className="lv-card" style={{ marginBottom: 24, border: '1px solid var(--accent)', background: 'linear-gradient(135deg, var(--ink-2) 0%, rgba(59,130,246,0.08) 100%)' }}>
        <div className="lv-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 className="lv-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="lv-adapter-dot ok" style={{ animation: 'pulse 2s infinite' }} />
              Dual-Mode Adapter Routing Policy Controller
            </h2>
          </div>
          <span className="lv-adapter-perm">v2.1.0 Simulator</span>
        </div>
        <div style={{ padding: 20 }}>
          <div className="lv-grid-2" style={{ gap: 20 }}>
            {/* Policy Toggle */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-1)' }}>Routing Mode Policy:</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className={`lv-btn lv-btn-sm ${currentPolicy === 'ALWAYS_MANUAL' ? 'ok' : 'secondary'}`}
                  style={{ flex: 1, padding: '10px', fontSize: 12 }}
                  onClick={() => dispatch?.({ type: 'SET_ROUTING_POLICY', policy: 'ALWAYS_MANUAL' })}
                >
                  Always Manual (v1 Failsafe)
                </button>
                <button
                  className={`lv-btn lv-btn-sm ${currentPolicy === 'POLICY_BASED' ? 'ok' : 'secondary'}`}
                  style={{ flex: 1, padding: '10px', fontSize: 12 }}
                  onClick={() => dispatch?.({ type: 'SET_ROUTING_POLICY', policy: 'POLICY_BASED' })}
                >
                  Dynamic Policy (Phase 2)
                </button>
              </div>
              <p style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>
                {currentPolicy === 'ALWAYS_MANUAL' 
                  ? 'Forces 100% of payment proofs and KYC uploads to manual review queues for maximum validation.'
                  : 'Enables dual-mode rules: small payments auto-reconcile with BoA APIs; Fayda National ID auto-verifies.'}
              </p>
            </div>

            {/* Provider Outage Status Injector */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-1)' }}>External Integrations Status:</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className={`lv-btn lv-btn-sm ${apiStatus === 'ONLINE' ? 'ok' : 'secondary'}`}
                  style={{ flex: 1, padding: '10px', fontSize: 12 }}
                  onClick={() => dispatch?.({ type: 'SET_AUTOMATED_STATUS', status: 'ONLINE' })}
                >
                  All Automated APIs Online
                </button>
                <button
                  className={`lv-btn lv-btn-sm ${apiStatus === 'OUTAGE' ? 'err' : 'secondary'}`}
                  style={{ flex: 1, padding: '10px', fontSize: 12 }}
                  onClick={() => dispatch?.({ type: 'SET_AUTOMATED_STATUS', status: 'OUTAGE' })}
                >
                  Simulate API Outage
                </button>
              </div>
              <p style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>
                {apiStatus === 'ONLINE'
                  ? 'External automated endpoint APIs are performance-compliant with 100% operational uptime.'
                  : 'Under Phase 2, a simulated third-party outage will automatically activate the manual queue failsafe.'}
              </p>
            </div>
          </div>

          <div className="lv-notice" style={{ marginTop: 16, borderLeft: '3px solid', borderColor: currentPolicy === 'POLICY_BASED' && apiStatus === 'OUTAGE' ? 'var(--err)' : currentPolicy === 'ALWAYS_MANUAL' ? 'var(--warn)' : 'var(--ok)', background: 'var(--ink-3)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div className={`lv-adapter-dot ${currentPolicy === 'POLICY_BASED' && apiStatus === 'ONLINE' ? 'ok' : currentPolicy === 'ALWAYS_MANUAL' ? 'disabled' : 'err'}`} />
              <strong style={{ fontSize: 12, color: 'var(--text-0)' }}>
                Routing Engine Resolution: {currentPolicy === 'ALWAYS_MANUAL' ? 'ALWAYS MANUAL REVIEW (Failsafe Mode)' : apiStatus === 'OUTAGE' ? 'MANUAL REVIEW ACTIVE (Auto-Failback)' : 'DUAL-MODE AUTOMATED ROUTING ACTIVE'}
              </strong>
            </div>
            <p style={{ fontSize: 11, color: 'var(--text-2)', marginTop: 4 }}>
              {currentPolicy === 'ALWAYS_MANUAL' 
                ? 'Manual-payment and manual-kyc adapters are active. Automated integrations are bypassed.'
                : apiStatus === 'OUTAGE'
                  ? 'CRITICAL EXCEPTION: Failsafe triggered due to Simulated API outage. Standards fall back to 100% manual review queues.'
                  : 'Fayda API and BoA core API adapters are running. High-risk transactions trigger alerts; standard proofs auto-clear.'}
            </p>
          </div>
        </div>
      </div>

      <div className="lv-stat-grid">
        <Stat label={t('Active Equbs', language)} value={state.equbs.filter(e => e.status === 'ACTIVE').length.toString()} meta={t('3 types', language)} />
        <Stat label={t('Active Members', language)} value={state.users.filter(u => u.role === 'MEMBER' && u.lifecycle === 'ACTIVE').length.toString()} meta={t('Year 1 target: 700', language)} />
        <Stat label={t('Payment Queue', language)} value={state.paymentQueue.length.toString()} meta="≤24h SLA" />
        <Stat label={t('KYC Queue', language)} value={state.kycSubmissions.filter(k => k.status === 'PENDING_REVIEW' || k.status === 'UNDER_REVIEW').length.toString()} meta="≤48h SLA" />
      </div>

      <div className="lv-grid-2">
        <div className="lv-card">
          <div className="lv-card-header">
            <h2 className="lv-card-title">{t('Adapter health', language)}</h2>
          </div>
          <div style={{ padding: 0 }}>
            {state.adapters.filter(a => a.isPermanent).map(a => (
              <div className="lv-adapter-row" key={a.name}>
                <div className={`lv-adapter-dot ok`} />
                <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
                  <div className="lv-adapter-name" style={{ margin: 0 }}>{a.name}</div>
                </div>
                <span className="lv-adapter-perm">{t('Permanent', language)}</span>
                <span className="lv-badge ok">{a.lastHealthStatus}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-3)' }}>{relTime(a.lastHealthCheckAt)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lv-card">
          <div className="lv-card-header">
            <h2 className="lv-card-title">{t('Recent audit events', language)}</h2>
            <button className="lv-btn lv-btn-sm secondary" onClick={() => onNav('audit')}>{t('View all', language)}</button>
          </div>
          <div style={{ padding: 0 }}>
            <table className="lv-table">
              <tbody>
                {state.auditLog.slice(-5).reverse().map(a => (
                  <tr key={a.id}>
                    <td style={{ width: 80 }}>
                      <span className={`lv-badge ${a.severity === 'CRITICAL' ? 'err' : a.severity === 'WARN' ? 'warn' : 'info'}`}>{a.severity}</span>
                    </td>
                    <td>
                      <div style={{ color: 'var(--text-0)', fontSize: 12 }}>{t(a.action, language)}</div>
                      <div style={{ color: 'var(--text-3)', fontSize: 11, fontFamily: 'var(--font-mono)' }}>{a.category}</div>
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-3)' }}>{relTime(a.timestamp)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MakePaymentView() {
  const { state, currentUser, dispatch, language } = useContext(StateContext)!;
  const myPending = state.contributions.filter(c => c.memberId === currentUser.id && c.status === 'PENDING');
  const [selectedId, setSelectedId] = useState<string | null>(myPending[0]?.id ?? null);
  const [step, setStep] = useState<'init' | 'transfer' | 'proof' | 'submitted' | 'chapa'>('init');
  const [form, setForm] = useState({
    ftReference: '', amount: '', senderLast4: '',
    channelUsed: 'BOA_MOBILE' as PaymentProof['channelUsed'],
    transferDateTime: new Date().toISOString().slice(0, 16),
  });

  const selectedContribution = state.contributions.find(c => c.id === selectedId);
  const idempotencyKey = useMemo(() => 'idmp_' + generateChecksum(), [selectedId]);

  if (!hasPermission(currentUser, 'submit_payment_proof')) {
    return <Forbidden />;
  }

  if (myPending.length === 0) {
    return (
      <div className="lv-page">
        <PageHeader eyebrow={t('Member · Payment', language)} title={t('No pending contributions', language)} lede={t('All your contributions for the current cycle are settled.', language)} />
      </div>
    );
  }

  const submit = () => {
    if (!selectedContribution) return;
    dispatch({
      type: 'SUBMIT_PAYMENT_PROOF',
      contributionId: selectedContribution.id,
      proof: {
        ftReference: form.ftReference,
        transferDateTime: new Date(form.transferDateTime).toISOString(),
        transferredAmount: parseFloat(form.amount) || selectedContribution.expectedAmount,
        senderLast4: form.senderLast4,
        channelUsed: form.channelUsed,
      },
    });
    setStep('submitted');
  };

  return (
    <div className="lv-page">
      <PageHeader
        eyebrow={t('Member · Payment Workflow', language)}
        title={t('Make a contribution', language)}
        lede={t('Transfer funds via your preferred banking channel, then submit your proof for verification. Our Accountant will review within 24 hours.', language)}
      />

      <div className="lv-failsafe-banner">
        <div className="lv-failsafe-banner-icon"><Icon name="shield" size={18} /></div>
        <div className="lv-failsafe-banner-text">
          <div className="lv-failsafe-banner-title">{t('Manual Payment Reconciliation', language)}</div>
          <div className="lv-failsafe-banner-body">{t('Every contribution is reviewed by a trained Accountant before posting to the ledger. Adapter:', language)} <code style={{fontFamily:'var(--font-mono)'}}>manual-payment</code></div>
        </div>
      </div>

      <div className="lv-grid-2">
        <div>
          <div className="lv-card" style={{ marginBottom: 24 }}>
            <div className="lv-card-header">
              <h2 className="lv-card-title">{t('Step', language)} {step === 'init' ? 1 : step === 'transfer' ? 2 : step === 'proof' ? 3 : 4} {t('of 4', language)}</h2>
            </div>
            <div className="lv-card-body">
              <div className="lv-step done">
                <div className="lv-step-num"><Icon name="check" size={12} /></div>
                <div className="lv-step-content">
                  <div className="lv-step-title">{t('Select contribution', language)}</div>
                  <div className="lv-step-desc">{t('Choose which pending round to pay', language)}</div>
                </div>
              </div>
              <div className={`lv-step ${step === 'transfer' ? 'current' : step === 'proof' || step === 'submitted' ? 'done' : ''}`}>
                <div className="lv-step-num">{step === 'proof' || step === 'submitted' ? <Icon name="check" size={12} /> : '2'}</div>
                <div className="lv-step-content">
                  <div className="lv-step-title">{t('Transfer funds externally', language)}</div>
                  <div className="lv-step-desc">{t('Use BoA mobile/web/USSD, Telebirr, Chapa, or any supported channel', language)}</div>
                  <div style={{ display: 'flex', gap: 16, marginTop: 12, alignItems: 'center' }}>
                    <img src="/assets/BankofAbyssinia-logo.png" alt="BoA" style={{ height: 24, objectFit: 'contain', borderRadius: 4 }} />
                    <img src="/assets/telebirr-logo.png" alt="Telebirr" style={{ height: 24, objectFit: 'contain', borderRadius: 4 }} />
                    <img src="/assets/chapalogo.png" alt="Chapa" style={{ height: 24, objectFit: 'contain', borderRadius: 4 }} />
                  </div>
                </div>
              </div>
              <div className={`lv-step ${step === 'proof' ? 'current' : step === 'submitted' ? 'done' : ''}`}>
                <div className="lv-step-num">{step === 'submitted' ? <Icon name="check" size={12} /> : '3'}</div>
                <div className="lv-step-content">
                  <div className="lv-step-title">{t('Submit FT reference + proof', language)}</div>
                  <div className="lv-step-desc">{t('Upload screenshot or PDF of the transaction receipt', language)}</div>
                </div>
              </div>
              <div className={`lv-step ${step === 'submitted' ? 'current' : ''}`}>
                <div className="lv-step-num">4</div>
                <div className="lv-step-content">
                  <div className="lv-step-title">{t('Wait for Accountant review', language)}</div>
                  <div className="lv-step-desc">{t('SLA: 24 hours. You will be notified by SMS, Email, and in-app.', language)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div>
          {step === 'init' && (
            <div className="lv-card">
              <div className="lv-card-header"><h2 className="lv-card-title">{t('Choose contribution to pay', language)}</h2></div>
              <div className="lv-card-body">
                {myPending.map(c => {
                  const equb = state.equbs.find(e => e.id === c.equbId);
                  return (
                    <label key={c.id} style={{ display: 'block', padding: 14, border: `1px solid ${selectedId === c.id ? 'var(--accent)' : 'var(--line)'}`, borderRadius: 4, marginBottom: 10, cursor: 'pointer', background: selectedId === c.id ? 'rgba(200,169,106,0.04)' : 'transparent' }}>
                      <input type="radio" name="contrib" checked={selectedId === c.id} onChange={() => setSelectedId(c.id)} style={{ marginRight: 12 }} />
                      <strong>{equb?.name}</strong>
                      <div style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 4 }}>
                        {t('Round', language)} #{c.round} · {t('Due', language)} {relTime(c.dueDate)} · <span className="mono" style={{color:'var(--text-0)'}}>{c.expectedAmount.toLocaleString()} ETB</span>
                      </div>
                    </label>
                  );
                })}
                <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
                  <button className="lv-btn secondary" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setStep('transfer')} disabled={!selectedId}>
                    {t('Manual transfer', language)} <Icon name="arrow" size={12} />
                  </button>
                  <button className="lv-btn" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: '#00e676', color: '#000', borderColor: '#00e676' }} onClick={() => {
                    const c = state.contributions.find(c => c.id === selectedId);
                    if (c) {
                      dispatch({
                        type: 'INIT_CHAPA_TX',
                        intentId: `pi_${Date.now()}`,
                        tx_ref: idempotencyKey,
                        amount: c.expectedAmount
                      });
                      setStep('chapa');
                    }
                  }} disabled={!selectedId}>
                    <span>{t('Pay instantly with', language)}</span>
                    <img src="/assets/chapalogo.png" alt="Chapa" style={{ height: 20, objectFit: 'contain' }} />
                    <Icon name="arrow" size={12} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {step === 'chapa' && selectedContribution && (
            <ChapaCheckoutFlow 
              intentId={`pi_${Date.now()}`}
              txRef={idempotencyKey}
              amount={selectedContribution.expectedAmount}
              onClose={() => setStep('submitted')} 
            />
          )}

          {step === 'transfer' && selectedContribution && (
            <div className="lv-card">
              <div className="lv-card-header"><h2 className="lv-card-title">{t('Transfer instructions', language)}</h2></div>
              <div className="lv-card-body">
                <div className="lv-notice">
                  <div className="lv-notice-title">{t('BoA destination account', language)}</div>
                  <div className="lv-notice-body" style={{ fontFamily: 'var(--font-mono)', fontSize: 13, lineHeight: 1.8 }}>
                    {t('Bank: Bank of Abyssinia', language)}<br />
                    {t('Account:', language)} <strong style={{ color: 'var(--text-0)' }}>1000-EQUB-WEEKLY-01</strong><br />
                    {t('Beneficiary:', language)} <strong style={{ color: 'var(--text-0)' }}>Lakeview Equb Escrow</strong><br />
                    {t('Amount:', language)} <strong style={{ color: 'var(--accent)' }}>{selectedContribution.expectedAmount.toLocaleString()} ETB</strong><br />
                    {t('Reference:', language)} <strong style={{ color: 'var(--text-0)' }}>EQUB-R{selectedContribution.round}-{currentUser.id.slice(-4)}</strong>
                  </div>
                </div>
                <div style={{ background: 'var(--ink-2)', padding: 12, borderRadius: 4, marginBottom: 16 }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 1.5, color: 'var(--text-2)' }}>{t('IDEMPOTENCY KEY', language)}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-1)', marginTop: 4 }}>{idempotencyKey}</div>
                </div>
                <p style={{ fontSize: 12, color: 'var(--text-2)', lineHeight: 1.6 }}>
                  {t('Open your banking app (BoA, Telebirr, Chapa, etc.) and complete the transfer using the details above. Once done, return here with your FT reference.', language)}
                </p>
                <button className="lv-btn" style={{ marginTop: 12, width: '100%', justifyContent: 'center' }} onClick={() => setStep('proof')}>
                  {t("I've completed the transfer", language)} <Icon name="arrow" size={12} />
                </button>
              </div>
            </div>
          )}

          {step === 'proof' && selectedContribution && (
            <div className="lv-card">
              <div className="lv-card-header"><h2 className="lv-card-title">{t('Submit payment proof', language)}</h2></div>
              <div className="lv-card-body">
                <div className="lv-field">
                  <label className="lv-label">{t('FT / Transaction Reference', language)}</label>
                  <input className="lv-input" placeholder="e.g. FT2026060500342" value={form.ftReference} onChange={e => setForm({ ...form, ftReference: e.target.value })} />
                </div>
                <div className="lv-grid-2">
                  <div className="lv-field">
                    <label className="lv-label">{t('Amount transferred', language)}</label>
                    <input className="lv-input" type="number" placeholder={selectedContribution.expectedAmount.toString()} value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} />
                  </div>
                  <div className="lv-field">
                    <label className="lv-label">{t('Sender last 4 digits', language)}</label>
                    <input className="lv-input" placeholder="7890" value={form.senderLast4} onChange={e => setForm({ ...form, senderLast4: e.target.value })} maxLength={4} />
                  </div>
                </div>
                <div className="lv-grid-2">
                  <div className="lv-field">
                    <label className="lv-label">{t('Payment channel', language)}</label>
                    <select className="lv-select" value={form.channelUsed} onChange={e => setForm({ ...form, channelUsed: e.target.value as any })}>
                      <option value="BOA_MOBILE">BoA Mobile</option>
                      <option value="BOA_WEB">BoA Web</option>
                      <option value="BOA_USSD">BoA USSD</option>
                      <option value="TELEBIRR">Telebirr</option>
                      <option value="CHAPA">Chapa</option>
                      <option value="SANTIMPAY">SantimPay</option>
                      <option value="ARIFPAY">ArifPay</option>
                      <option value="CBE_BIRR">CBE Birr</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                  <div className="lv-field">
                    <label className="lv-label">{t('Transfer date/time', language)}</label>
                    <input className="lv-input" type="datetime-local" value={form.transferDateTime} onChange={e => setForm({ ...form, transferDateTime: e.target.value })} />
                  </div>
                </div>
                <div className="lv-field">
                  <label className="lv-label">{t('Proof attachment (simulated)', language)}</label>
                  <div className="lv-doc-preview">
                    <Icon name="upload" size={24} />
                    <div style={{ marginTop: 8 }}>{t("JPEG / PNG / PDF · ≤5MB · AES-256 encrypted at rest", language)}</div>
                    <div style={{ marginTop: 4, fontSize: 10, fontFamily: 'var(--font-mono)' }}>receipt_{Date.now()}.jpg</div>
                  </div>
                </div>
                <button
                  className="lv-btn"
                  style={{ width: '100%', justifyContent: 'center' }}
                  onClick={submit}
                  disabled={!form.ftReference || !form.senderLast4}
                >
                  {t('Submit for manual review', language)} <Icon name="arrow" size={12} />
                </button>
              </div>
            </div>
          )}

          {step === 'submitted' && (() => {
            const intent = selectedContribution ? state.paymentIntents.find(i => i.contributionId === selectedContribution.id) : null;
            const isAutoApproved = intent?.status === 'APPROVED';
            return (
              <div className="lv-card">
                <div className="lv-card-body" style={{ textAlign: 'center', padding: 40 }}>
                  <div style={{ width: 56, height: 56, background: 'rgba(107,163,104,0.12)', borderRadius: '50%', margin: '0 auto 20px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--signal-ok)' }}>
                    <Icon name="check" size={28} />
                  </div>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 24, color: 'var(--text-0)', margin: '0 0 8px' }}>
                    {isAutoApproved ? t('Payment Successful', language) : t('Proof submitted', language)}
                  </h3>
                  <p style={{ color: 'var(--text-2)', fontSize: 13, marginBottom: 24 }}>
                    {isAutoApproved 
                      ? t('Your payment was automatically verified by Chapa and posted to the ledger.', language)
                      : t("Your payment is in queue for Accountant review.<br />SLA: 24 hours · You'll be notified on decision.", language).split('<br />').map((text, idx) => <React.Fragment key={idx}>{text}{idx === 0 && <br />}</React.Fragment>)}
                  </p>
                  <div className="lv-kv" style={{ textAlign: 'left', maxWidth: 360, margin: '0 auto' }}>
                    <dt>{t('Status', language)}</dt><dd><PaymentStatusBadge status={intent?.status || 'PENDING_REVIEW'} /></dd>
                    {!isAutoApproved && <><dt>{t('Queue position', language)}</dt><dd className="mono">#{state.paymentQueue.length}</dd></>}
                    <dt>{t('Adapter', language)}</dt><dd className="mono">{intent?.adapterName || 'manual-payment'}</dd>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}

export function ProfileView() {
  const { currentUser, state, language } = useContext(StateContext)!;
  const branch = state.branches.find(b => b.id === currentUser.branchId);
  const initials = currentUser.fullName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  const employeeId = 'LV' + currentUser.id.replace(/\D/g, '').substring(0, 5).padStart(5, '0');
  const ROLE_TITLE: Record<string, string> = {
    SUPER_ADMIN: 'Super Administrator', SYSTEM_ADMIN: 'Systems Administrator',
    BRANCH_ADMIN: 'Branch Administrator', EQUB_MANAGER: 'Equb Manager',
    ACCOUNTANT: 'Accountant', AUDITOR: 'Internal Auditor',
    CSO: 'Customer Service Officer', COMPLIANCE_OFFICER: 'Compliance Officer',
    MEMBER: 'Member',
  };

  // Barcode-like SVG strips
  const BarcodeStrips = () => (
    <svg width="180" height="32" viewBox="0 0 180 32" xmlns="http://www.w3.org/2000/svg">
      {[2,6,9,13,16,19,23,26,30,33,37,40,44,47,51,54,58,62,65,69,72,76,79,83,86,90,93,97,100,104,107,111,115,118,122,126,129,133,136,140,143,147,150,154,157,161,164,168,171,175].map((x, i) => (
        <rect key={i} x={x} y={0} width={i % 3 === 0 ? 2 : 1} height={32} fill="rgba(200,169,106,0.85)" />
      ))}
    </svg>
  );

  return (
    <div className="lv-page">
      <PageHeader eyebrow={t('My Account · Profile', language)} title={t('Digital Identity Card', language)} lede={t('Your Lakeview Digital Equb & Microfinance member credential.', language)} />

      <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 20, alignItems: 'start' }}>

        {/* ── ID CARD ─────────────────────────────────────────── */}
        <div style={{
          background: 'linear-gradient(160deg, #0d1117 0%, #111827 60%, #0a0f1a 100%)',
          border: '1px solid rgba(200,169,106,0.3)',
          borderRadius: 14,
          overflow: 'hidden',
          boxShadow: '0 16px 48px rgba(0,0,0,0.55), 0 0 0 1px rgba(200,169,106,0.1)',
          position: 'relative',
        }}>
          {/* Gold accent bar top */}
          <div style={{ height: 3, background: 'linear-gradient(90deg, #c8a96a, #f0d080, #c8a96a)' }} />

          {/* Decorative watermarks */}
          <div style={{ position: 'absolute', right: -30, top: 50, width: 160, height: 160, borderRadius: '50%', border: '1px solid rgba(200,169,106,0.07)', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', right: -10, top: 70, width: 110, height: 110, borderRadius: '50%', border: '1px solid rgba(200,169,106,0.04)', pointerEvents: 'none' }} />

          {/* Header: Logo + Brand */}
          <div style={{ padding: '12px 16px 10px', display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid rgba(200,169,106,0.12)' }}>
            <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg, rgba(200,169,106,0.15), rgba(200,169,106,0.05))', border: '1.5px solid rgba(200,169,106,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 }}>🏔</div>
            <div>
              <div style={{ color: '#fff', fontWeight: 800, fontSize: 13, letterSpacing: 2, textTransform: 'uppercase' }}>LAKEVIEW</div>
              <div style={{ color: '#c8a96a', fontSize: 8, letterSpacing: 1.5, textTransform: 'uppercase', fontWeight: 600 }}>Digital Equb &amp; Microfinance</div>
              <div style={{ color: 'rgba(200,169,106,0.45)', fontSize: 7, letterSpacing: 0.8, marginTop: 1 }}>— SAVE TOGETHER, GROW TOGETHER. —</div>
            </div>
          </div>

          {/* Avatar + Name */}
          <div style={{ padding: '16px 16px 10px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ width: 76, height: 76, borderRadius: 10, background: 'linear-gradient(135deg, #1a2540, #0f172a)', border: '2px solid rgba(200,169,106,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 700, color: '#c8a96a', boxShadow: '0 6px 18px rgba(0,0,0,0.4)', letterSpacing: 2 }}>
              {initials}
            </div>
            <div style={{ marginTop: 12, textAlign: 'center' }}>
              <div style={{ color: '#fff', fontSize: 14, fontWeight: 800, letterSpacing: 1.2, textTransform: 'uppercase' }}>{currentUser.fullName}</div>
              {currentUser.fullNameAm && <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 10, marginTop: 1 }}>{currentUser.fullNameAm}</div>}
              <div style={{ color: '#c8a96a', fontSize: 10, fontWeight: 600, marginTop: 3 }}>{ROLE_TITLE[currentUser.role] || currentUser.role}</div>
              <div style={{ width: 32, height: 2, background: 'linear-gradient(90deg, #c8a96a, #f0d080)', borderRadius: 1, margin: '7px auto 0' }} />
            </div>
          </div>

          {/* Contact rows */}
          <div style={{ padding: '0 14px 10px' }}>
            {[
              { icon: '📞', value: currentUser.phone },
              { icon: '✉️', value: currentUser.email },
              { icon: '🌐', value: 'www.lakeviewequb.com' },
              { icon: '📍', value: branch ? branch.name + ', Ethiopia' : 'Ethiopia' },
            ].map((row, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', borderBottom: i < 3 ? '1px solid rgba(255,255,255,0.04)' : 'none' }}>
                <span style={{ fontSize: 12, width: 16, textAlign: 'center', flexShrink: 0 }}>{row.icon}</span>
                <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.7)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{row.value}</span>
              </div>
            ))}
          </div>

          {/* Employee ID + Barcode */}
          <div style={{ background: 'rgba(200,169,106,0.04)', borderTop: '1px solid rgba(200,169,106,0.15)', padding: '10px 16px 14px', textAlign: 'center' }}>
            <div style={{ color: '#c8a96a', fontSize: 8, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 4 }}>EMPLOYEE ID</div>
            <div style={{ color: '#fff', fontSize: 18, fontWeight: 800, fontFamily: 'var(--font-mono)', letterSpacing: 3, marginBottom: 10 }}>{employeeId}</div>
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <BarcodeStrips />
            </div>
          </div>

          {/* Gold accent bar bottom */}
          <div style={{ height: 3, background: 'linear-gradient(90deg, #c8a96a, #f0d080, #c8a96a)' }} />
        </div>

        {/* ── DETAILS PANEL ───────────────────────────────────── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

          <div className="lv-card">
            <div className="lv-card-header"><h2 className="lv-card-title">{t('Account Information', language)}</h2></div>
            <div className="lv-card-body" style={{ padding: '12px 20px' }}>
              <dl className="lv-kv" style={{ gap: 8 }}>
                <dt>{t('Member ID', language)}</dt><dd className="mono" style={{ color: 'var(--accent)' }}>{currentUser.id}</dd>
                <dt>{t('Role', language)}</dt><dd><span className="lv-badge info">{ROLE_TITLE[currentUser.role] || currentUser.role}</span></dd>
                <dt>{t('Status', language)}</dt><dd><StatusBadge status={currentUser.lifecycle} /></dd>
                <dt>{t('Branch', language)}</dt><dd>{branch?.name || '—'}</dd>
                <dt>{t('Member Since', language)}</dt><dd>{relTime(currentUser.createdAt)}</dd>
                {currentUser.occupation && <><dt>{t('Occupation', language)}</dt><dd>{currentUser.occupation}</dd></>}
                {currentUser.gender && <><dt>{t('Gender', language)}</dt><dd>{currentUser.gender}</dd></>}
              </dl>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="lv-card">
              <div className="lv-card-header"><h2 className="lv-card-title">{t('Contact Details', language)}</h2></div>
              <div className="lv-card-body" style={{ padding: '12px 20px' }}>
                <dl className="lv-kv" style={{ gap: 8 }}>
                  <dt>{t('Phone', language)}</dt><dd className="mono">{currentUser.phone}</dd>
                  <dt>{t('Email', language)}</dt><dd className="mono">{currentUser.email}</dd>
                  {currentUser.boaAccount && <><dt>{t('BoA Account', language)}</dt><dd className="mono">{currentUser.boaAccount}</dd></>}
                </dl>
              </div>
            </div>

            {currentUser.kycSubmissionId && (() => {
              const kyc = state.kycSubmissions.find(k => k.id === currentUser.kycSubmissionId);
              return kyc ? (
                <div className="lv-card">
                  <div className="lv-card-header"><h2 className="lv-card-title">{t('KYC Verification', language)}</h2></div>
                  <div className="lv-card-body" style={{ padding: '12px 20px' }}>
                    <dl className="lv-kv" style={{ gap: 8 }}>
                      <dt>{t('KYC Status', language)}</dt><dd><StatusBadge status={kyc.status} /></dd>
                      <dt>{t('Document Type', language)}</dt><dd>{kyc.documentType.replace(/_/g, ' ')}</dd>
                      <dt>{t('Submitted', language)}</dt><dd>{relTime(kyc.submittedAt)}</dd>
                      {kyc.amlRiskScore && <><dt>{t('AML Risk Score', language)}</dt><dd><span className={`lv-badge ${kyc.amlRiskScore === 'LOW' ? 'ok' : kyc.amlRiskScore === 'MEDIUM' ? 'warn' : 'err'}`}>{kyc.amlRiskScore}</span></dd></>}
                    </dl>
                  </div>
                </div>
              ) : null;
            })()}
          </div>
        </div>
      </div>

      <div style={{ marginTop: 20 }}>
        <CreditTelemetryWidget memberId={currentUser.role === 'MEMBER' ? currentUser.id : 'all'} isStaff={currentUser.role !== 'MEMBER'} />
      </div>
    </div>
  );
}

export function NotificationsView() {
  const { state, currentUser, language } = useContext(StateContext)!;
  const my = state.notifications.filter(n => n.userId === currentUser.id).reverse();
  return (
    <div className="lv-page">
      <PageHeader eyebrow={t('Workspace · Notifications', language)} title={t('In-app notifications', language)} lede={t('SMS, Email, and In-App channels. Push (FCM/APNS) reclassified to v1.1.', language)} />
      <div className="lv-card">
        <div className="lv-card-header"><h2 className="lv-card-title">{my.length} {t('notification(s)', language)}</h2></div>
        {my.length === 0 ? (
          <div className="lv-empty"><div className="lv-empty-title">{t('No notifications', language)}</div><div className="lv-empty-body">{t("You're all caught up.", language)}</div></div>
        ) : (
          <div>
            {my.map(n => (
              <div key={n.id} style={{ padding: '16px 20px', borderBottom: '1px solid var(--line-soft)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <div style={{ color: 'var(--text-0)', fontWeight: 600 }}>{n.title}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-3)' }}>{n.channel} · {relTime(n.createdAt)}</div>
                </div>
                <div style={{ color: 'var(--text-2)', marginTop: 6, fontSize: 13 }}>{n.body}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-3)', marginTop: 6 }}>template: {n.template}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function ContributionsView() {
  const { state, currentUser, language } = useContext(StateContext)!;
  if (!hasPermission(currentUser, 'view_contributions')) return <Forbidden />;
  return (
    <div className="lv-page">
      <PageHeader eyebrow={t('Finance · Contributions', language)} title={t('Contribution tracking', language)} lede={t('All member contributions across active Equbs and rounds.', language)} />
      <div className="lv-card">
        <table className="lv-table">
          <thead><tr><th>ID</th><th>{t('Equb', language)}</th><th>{t('Member', language)}</th><th>{t('Round', language)}</th><th>{t('Amount', language)}</th><th>{t('Due', language)}</th><th>{t('Status', language)}</th></tr></thead>
          <tbody>
            {state.contributions.map(c => {
              const eq = state.equbs.find(e => e.id === c.equbId);
              const m = state.users.find(u => u.id === c.memberId);
              return (
                <tr key={c.id}>
                  <td className="mono">{c.id}</td>
                  <td>{eq?.name}</td>
                  <td>{m?.fullName}</td>
                  <td className="mono">#{c.round}</td>
                  <td className="mono" style={{color:'var(--text-0)'}}>{c.expectedAmount.toLocaleString()} ETB</td>
                  <td>{relTime(c.dueDate)}</td>
                  <td><StatusBadge status={c.status} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function MemberLedgerView() {
  const { state, currentUser, language } = useContext(StateContext)!;
  
  if (!hasPermission(currentUser, 'view_own_profile')) return <Forbidden />;

  // Filter global ledger for only transactions involving this member
  const myLedger = (state.ledger || []).filter(l => l.memberId === currentUser.id).sort((a, b) => new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime());
  
  const totalContributions = myLedger.filter(l => l.type === 'CONTRIBUTION_RECEIVED').reduce((sum, l) => sum + l.amount, 0);
  const totalPayouts = myLedger.filter(l => l.type === 'DISBURSEMENT').reduce((sum, l) => sum + l.amount, 0);
  const totalPenalties = myLedger.filter(l => l.type === 'CAPITAL_LEVY' || l.type === 'PLATFORM_FEE').reduce((sum, l) => sum + l.amount, 0);

  const typeColor: Record<string, string> = {
    'CONTRIBUTION_RECEIVED': 'ok',
    'DISBURSEMENT': 'info',
    'CAPITAL_LEVY': 'warn',
    'PLATFORM_FEE': 'neutral',
    'SELEME_SPLIT': 'ok',
    'LOAN_DISBURSEMENT': 'info',
    'LOAN_REPAYMENT': 'ok',
    'SAVINGS_DEPOSIT': 'ok',
    'SAVINGS_WITHDRAWAL': 'neutral',
  };

  return (
    <div className="lv-page">
      <PageHeader eyebrow={t('Finance · My Ledger', language)} title={t('Personal Financial Ledger', language)} lede={t('Your complete history of contributions, payouts, and financial movements within the Lakeview ecosystem.', language)} />
      
      <div className="lv-stat-grid" style={{ marginBottom: 24 }}>
        <Stat label={t('Total Contributions', language)} value={`${totalContributions.toLocaleString()} ETB`} meta={t('All-time payments in', language)} />
        <Stat label={t('Total Payouts Won', language)} value={`${totalPayouts.toLocaleString()} ETB`} meta={t('All-time Equb winnings', language)} />
        <Stat label={t('Penalties / Fees', language)} value={`${totalPenalties.toLocaleString()} ETB`} meta={t('Late fees and platform cuts', language)} />
      </div>

      <div className="lv-card">
        <div className="lv-card-header"><h2 className="lv-card-title">{t('Transaction History', language)}</h2></div>
        {myLedger.length === 0 ? (
          <div className="lv-empty" style={{ padding: 40 }}><div className="lv-empty-title">{t('No transactions recorded yet.', language)}</div></div>
        ) : (
          <table className="lv-table">
            <thead>
              <tr>
                <th>{t('ID', language)}</th>
                <th>{t('Type', language)}</th>
                <th>{t('Amount', language)}</th>
                <th>{t('Equb context', language)}</th>
                <th>{t('Date', language)}</th>
              </tr>
            </thead>
            <tbody>
              {myLedger.map(l => {
                const equb = l.equbId ? state.equbs.find(e => e.id === l.equbId) : null;
                return (
                  <tr key={l.id}>
                    <td className="mono">{l.id}</td>
                    <td><span className={`lv-badge ${typeColor[l.type] || 'neutral'}`}>{l.type.replace(/_/g, ' ')}</span></td>
                    <td className="mono" style={{ color: 'var(--text-0)', fontWeight: 500 }}>
                      {l.type === 'DISBURSEMENT' || l.type === 'LOAN_DISBURSEMENT' || l.type === 'SAVINGS_WITHDRAWAL' ? '+' : '-'} {l.amount.toLocaleString()} ETB
                    </td>
                    <td>{equb?.name || '—'}</td>
                    <td style={{ color: 'var(--text-2)', fontSize: 12 }}>{relTime(l.postedAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
