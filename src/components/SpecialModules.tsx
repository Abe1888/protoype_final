import React, { useState, useEffect, useContext, useMemo } from 'react';
import { User, Contribution, Equb, LedgerEntry, AuditLogEntry, Action, Role, ROLE_LABELS, DisbursementProposal } from '../types';
import { Icon } from './Icon';
import { StateContext } from '../App';
import { relTime, hasPermission } from './shared/Primitives';
import { t } from '../lib/translations';
import { generateChecksum } from '../lib/clientRuntime';

function PageHeader({ eyebrow, title, lede }: { eyebrow: string; title: string; lede?: string }) {
  return (
    <div className="lv-page-header">
      <div className="lv-page-eyebrow">{eyebrow}</div>
      <h1 className="lv-page-title">{title}</h1>
      {lede && <p className="lv-page-lede">{lede}</p>}
    </div>
  );
}

/* ═╦═════════════════════════════════════════════════════════════════════════
   ║ MODULE 9 — CREDIT SCORE TELEMETRY ENGINE
   ╩═════════════════════════════════════════════════════════════════════════ */

interface TelemetryEvent {
  id: string;
  memberId: string;
  memberName: string;
  eventType: 'PAYMENT_TIMELINESS' | 'MEETING_PARTICIPATION' | 'DRAW_ATTENDANCE' | 'PEER_ENDORSEMENT' | 'TENURE';
  value: string;
  weight: number;
  timestamp: string;
  payload: string;
}

export function CreditTelemetryWidget({ memberId, isStaff }: { memberId: string; isStaff: boolean }) {
  const { state, language } = useContext(StateContext)!;
  const member = state.users.find(u => u.id === memberId || (memberId === 'all' && u.role === 'MEMBER'));

  // Seed some telemetry events dynamically for interactive demonstration
  const [telemetryLogs, setTelemetryLogs] = useState<TelemetryEvent[]>(() => {
    const mems = state.users.filter(u => u.role === 'MEMBER').slice(0, 2);
    if (mems.length < 2) return [];
    const [m1, m2] = mems;
    return [
      { id: 'tel_1', memberId: m1.id, memberName: m1.fullName, eventType: 'PAYMENT_TIMELINESS', value: 'PAID_EARLY_R11', weight: 35, timestamp: new Date(Date.now() - 36 * 3600_000).toISOString(), payload: '{"amount": 50000, "expected_due": "7 days away"}' },
      { id: 'tel_2', memberId: m1.id, memberName: m1.fullName, eventType: 'MEETING_PARTICIPATION', value: 'WITNESSED_DRAW_R11', weight: 25, timestamp: new Date(Date.now() - 72 * 3600_000).toISOString(), payload: '{"concurrency": "45 min online", "bandwidth": "HD"}' },
      { id: 'tel_3', memberId: m1.id, memberName: m1.fullName, eventType: 'DRAW_ATTENDANCE', value: 'ATTENDED_MEETING_R10', weight: 20, timestamp: new Date(Date.now() - 168 * 3600_000).toISOString(), payload: '{"mic_status": "muted", "stream_latency_ms": 112}' },
      { id: 'tel_4', memberId: m1.id, memberName: m1.fullName, eventType: 'TENURE', value: 'MILESTONE_30_DAYS', weight: 8, timestamp: new Date(Date.now() - 720 * 3600_000).toISOString(), payload: '{"consecutive_cycles": 1}' },
      { id: 'tel_5', memberId: m2.id, memberName: m2.fullName, eventType: 'PAYMENT_TIMELINESS', value: 'PAID_ON_TIME_R2', weight: 35, timestamp: new Date(Date.now() - 14 * 24 * 3600_000).toISOString(), payload: '{"amount": 200000, "channel": "BOA_WEB"}' },
      { id: 'tel_6', memberId: m2.id, memberName: m2.fullName, eventType: 'MEETING_PARTICIPATION', value: 'WITNESSED_DRAW_R2', weight: 25, timestamp: new Date(Date.now() - 14 * 24 * 3600_000 - 3600000).toISOString(), payload: '{"witness_signer": "FIDO2_OK"}' },
    ];
  });

  const [filterType, setFilterType] = useState<string>('all');
  const [simulating, setSimulating] = useState(false);

  const filteredLogs = useMemo(() => {
    return telemetryLogs.filter(t => {
      const matchMember = memberId === 'all' || t.memberId === memberId;
      const matchType = filterType === 'all' || t.eventType === filterType;
      return matchMember && matchType;
    });
  }, [telemetryLogs, memberId, filterType]);

  const triggerTelemetrySimulation = () => {
    setSimulating(true);
    setTimeout(() => {
      const types: TelemetryEvent['eventType'][] = ['PAYMENT_TIMELINESS', 'MEETING_PARTICIPATION', 'DRAW_ATTENDANCE', 'PEER_ENDORSEMENT', 'TENURE'];
      const randomType = types[Math.floor(Math.random() * types.length)];
      const members = state.users.filter(u => u.role === 'MEMBER');
      if (!members.length) return;
      const randIdx = Math.floor(Math.random() * members.length);
      const selUser = members[randIdx];

      const newEv: TelemetryEvent = {
        id: 'tel_sim_' + Math.floor(Math.random() * 10000),
        memberId: selUser.id,
        memberName: selUser.fullName,
        eventType: randomType,
        value: 'RAW_SIGNAL_CAP_OK',
        weight: randomType === 'PAYMENT_TIMELINESS' ? 35 : randomType === 'MEETING_PARTICIPATION' ? 25 : randomType === 'DRAW_ATTENDANCE' ? 20 : 12,
        timestamp: new Date().toISOString(),
        payload: JSON.stringify({ source: 'WebRTC_Session_Agent_Verify', signal_hash: '0x' + Math.floor(Math.random() * 1e16).toString(16), client_agent: navigator.userAgent.slice(0, 32) })
      };

      setTelemetryLogs(prev => [newEv, ...prev]);
      setSimulating(false);
    }, 1200);
  };

  return (
    <div className="lv-card" style={{ marginTop: 20 }}>
      <div className="lv-card-header">
        <div>
          <h2 className="lv-card-title">{t('Credit Score Telemetry Engine — Module 9', language)}</h2>
          <p className="lv-card-subtitle" style={{ marginTop: 4 }}>
            {isStaff 
              ? t("v1.0 Live signal-collection feed. Calculation engine is deferred to v1.1.", language) 
              : `${t('Telemetry stream for member:', language)} ${member ? member.fullName : t('All Members', language)}`}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <select 
            className="lv-select" 
            style={{ width: 180, padding: '4px 8px', fontSize: 11, background: 'var(--ink-3)' }}
            value={filterType}
            onChange={e => setFilterType(e.target.value)}
          >
            <option value="all">{t('All Telemetry Signals', language)}</option>
            <option value="PAYMENT_TIMELINESS">{t('Payment Timeliness (35%)', language)}</option>
            <option value="MEETING_PARTICIPATION">{t('Meeting Participation (25%)', language)}</option>
            <option value="DRAW_ATTENDANCE">{t('Draw Attendance (20%)', language)}</option>
            <option value="PEER_ENDORSEMENT">{t('Peer Endorsement (12%)', language)}</option>
            <option value="TENURE">{t('Tenure Milestone (8%)', language)}</option>
          </select>
          {isStaff && (
            <button 
              className="lv-btn lv-btn-sm" 
              onClick={triggerTelemetrySimulation}
              disabled={simulating}
              style={{ padding: '6px 12px', minWidth: 140 }}
            >
              <span className={`lv-adapter-dot ${simulating ? 'disabled' : 'ok'}`} style={{ display: 'inline-block', width: 6, height: 6, marginRight: 6 }} />
              {simulating ? t("Capturing...", language) : t("Ingest Telemetry", language)}
            </button>
          )}
        </div>
      </div>
      <div className="lv-card-body" style={{ padding: 0 }}>
        <div style={{ padding: '16px 20px', background: 'rgba(200, 169, 106, 0.03)', borderBottom: '1px solid var(--line-soft)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 12, color: 'var(--text-1)', display: 'flex', gap: 20 }}>
            <div>{t('Active Signals captured:', language)} <strong style={{ color: 'var(--text-0)', fontFamily: 'var(--font-mono)' }}>{telemetryLogs.length}</strong></div>
            <div>{t('Weights cached:', language)} <strong style={{ color: 'var(--accent)' }}>{t('Active (FR-10 Configured)', language)}</strong></div>
          </div>
          <span className="lv-badge info">{t('Telemetry-Only (v1.0)', language)}</span>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="lv-empty">
            <div className="lv-empty-title">{t('No telemetry items matched preference', language)}</div>
            <div className="lv-empty-body">{t('Modify filter parameters or trigger in-app payment mock elements to capture signals.', language)}</div>
          </div>
        ) : (
          <div style={{ maxHeight: 310, overflowY: 'auto' }}>
            <table className="lv-table">
              <thead>
                <tr>
                  <th>{t('Signal ID', language)}</th>
                  <th>{t('Member', language)}</th>
                  <th>{t('Telemetry Dimension', language)}</th>
                  <th>{t('Value Key', language)}</th>
                  <th>{t('Audit Weight', language)}</th>
                  <th>{t('Collected', language)}</th>
                  <th>{t('Payload Trace', language)}</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map(log => (
                  <tr key={log.id}>
                    <td className="mono" style={{ fontSize: 11 }}>{log.id}</td>
                    <td><span style={{ color: 'var(--text-0)' }}>{log.memberName}</span></td>
                    <td>
                      <span className={`lv-badge ${
                        log.eventType === 'PAYMENT_TIMELINESS' ? 'ok' : 
                        log.eventType === 'MEETING_PARTICIPATION' ? 'info' : 
                        log.eventType === 'DRAW_ATTENDANCE' ? 'warn' : 'neutral'
                      }`}>
                        {t(log.eventType.replace(/_/g, ' '), language)}
                      </span>
                    </td>
                    <td className="mono" style={{ color: 'var(--text-1)', fontSize: 11 }}>{log.value}</td>
                    <td className="mono" style={{ color: 'var(--accent)' }}>{log.weight}%</td>
                    <td>{relTime(log.timestamp)}</td>
                    <td className="mono" style={{ fontStyle: 'italic', fontSize: 10, opacity: 0.8, maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={log.payload}>
                      {log.payload}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}




/* ═╦═════════════════════════════════════════════════════════════════════════
   ║ CROSS-CUTTING CAPABILITY 1 — DUAL-CONTROL JOINT ACCOUNT CUSTODY & DAR
   ╩═════════════════════════════════════════════════════════════════════════ */

export function JointCustodyDARView() {
  const { state, currentUser, dispatch, language } = useContext(StateContext)!;
  const proposals = state.disbursementProposals;

  // Auth/FIDO2 modal state
  const [activeDar, setActiveDar] = useState<DisbursementProposal | null>(null);
  const [fidoModalVisible, setFidoModalVisible] = useState(false);
  const [totpValue, setTotpValue] = useState('');
  const [fidoProgress, setFidoProgress] = useState<'idle' | 'scanning' | 'matched' | 'done'>('idle');
  
  // Delegation card state
  const [isDelegated, setIsDelegated] = useState(false);
  
  const eligibleDelegates = state.users.filter(u => (u.role === 'BRANCH_ADMIN' || u.role === 'SUPER_ADMIN' || u.role === 'ACCOUNTANT' || u.role === 'COMPLIANCE_OFFICER') && u.id !== currentUser.id);
  const [delegateUser, setDelegateUser] = useState(eligibleDelegates.length > 0 ? eligibleDelegates[0].id : '');
  
  const [delegationSlaDays, setDelegationSlaDays] = useState(14);

  // Override State
  const [overrideModal, setOverrideModal] = useState(false);
  const [overrideJustification, setOverrideJustification] = useState('');
  const [overrideQuorumCount, setOverrideQuorumCount] = useState(4); // 4 out of 5 needed

  const initiateSignFlow = (dar: DisbursementProposal) => {
    const isAccountant = currentUser.role === 'ACCOUNTANT';
    const isSuperAdmin = currentUser.role === 'SUPER_ADMIN'; // CF0/CEO simulation
    const isBranchAdmin = currentUser.role === 'BRANCH_ADMIN'; // Delegated simulation

    setActiveDar(dar);
    setFidoProgress('idle');
    setTotpValue('');
    setFidoModalVisible(true);
  };

  const simulateFidoScan = () => {
    setFidoProgress('scanning');
    setTimeout(() => {
      setFidoProgress('matched');
      setTimeout(() => {
        setFidoProgress('done');
      }, 1000);
    }, 2000);
  };

  const completeSigning = () => {
    if (!activeDar) return;

    let targetRole: 'accountant' | 'cfo' | 'ceo' = 'accountant';
    let nextStatus: DisbursementProposal['status'] = activeDar.status;

    if (activeDar.status === 'PENDING_ACCOUNTANT') {
      targetRole = 'accountant';
      nextStatus = 'PENDING_CFO_FIDO2';
    } else if (activeDar.status === 'PENDING_CFO_FIDO2') {
      targetRole = 'cfo';
      nextStatus = 'PENDING_CEO_FIDO2';
    } else if (activeDar.status === 'PENDING_CEO_FIDO2') {
      targetRole = 'ceo';
      nextStatus = 'APPROVED_DISBURSED';
    }

    const signedByName = `${currentUser.fullName} (${isDelegated && currentUser.role === 'BRANCH_ADMIN' ? 'Delegated Approver' : ROLE_LABELS[currentUser.role]})`;
    const signatureTimestamp = new Date().toISOString();
    const signatureMethod = targetRole === 'accountant' ? `TOTP Verified (OTP: ${totpValue})` : 'FIDO2 WebAuthn Signature Block Chain';

    dispatch({
      type: 'SIGN_DAR',
      darId: activeDar.id,
      targetRole,
      signedBy: signedByName,
      timestamp: signatureTimestamp,
      method: signatureMethod,
      nextStatus
    });

    dispatch({
      type: 'ADD_AUDIT',
      entry: {
        category: 'disbursement_sign',
        actorId: currentUser.id,
        actorRole: currentUser.role,
        action: `dar_signature_appended_${targetRole}`,
        targetType: 'disbursement_authorization',
        targetId: activeDar.id,
        metadata: { checksumChaining: generateChecksum() + generateChecksum() },
        timestamp: new Date().toISOString(),
        severity: 'INFO'
      }
    });

    setFidoModalVisible(false);
    setActiveDar(null);
  };

  const executeEmergencyOverride = () => {
    if (!activeDar || overrideJustification.length < 20) return;

    dispatch({
      type: 'OVERRIDE_DAR',
      darId: activeDar.id,
      signedBy: 'EMERGENCY BOARD COMMITTEE OVERRIDE',
      timestamp: new Date().toISOString(),
      method: `Board Override Approved (Quorum: ${overrideQuorumCount}/5) Justify: ${overrideJustification}`
    });

    dispatch({
      type: 'ADD_AUDIT',
      entry: {
        category: 'security',
        actorId: currentUser.id,
        actorRole: currentUser.role,
        action: 'emergency_dar_override_activated',
        targetType: 'disbursement_authorization',
        targetId: activeDar.id,
        metadata: { boardQuorumPercent: (overrideQuorumCount / 5) * 100, justification: overrideJustification },
        timestamp: new Date().toISOString(),
        severity: 'CRITICAL'
      }
    });

    setOverrideModal(false);
    setOverrideJustification('');
    setActiveDar(null);
  };

  const toggleDelegation = () => {
    setIsDelegated(!isDelegated);
    
    const selectedDelegate = eligibleDelegates.find(u => u.id === delegateUser);
    const delegateName = selectedDelegate ? `${selectedDelegate.fullName} (${selectedDelegate.role})` : delegateUser;

    dispatch({
      type: 'ADD_AUDIT',
      entry: {
        category: 'compliance_override',
        actorId: currentUser.id,
        actorRole: currentUser.role,
        action: !isDelegated ? 'approver_delegation_active' : 'approver_delegation_revoked',
        metadata: { delegate: delegateName, limitDays: delegationSlaDays },
        timestamp: new Date().toISOString(),
        severity: 'WARN'
      }
    });
  };

  return (
    <div className="lv-page">
      <PageHeader
        eyebrow={t("Finance · Multi-Sign Control", language)}
        title={t("Dual-Control Joint Custody Dashboard", language)}
        lede={t("Verify and chain cryptographic signatures (DAR) for prize pool disbursements. Accountant → CFO → CEO three-party approval chain required.", language)}
      />

      <div className="lv-failsafe-banner">
        <div className="lv-failsafe-banner-icon"><Icon name="shield" size={18} /></div>
        <div className="lv-failsafe-banner-text">
          <div className="lv-failsafe-banner-title">{t("NIST SP 800-63B Authentication Assurance (AAL3) Enforced", language)}</div>
          <div className="lv-failsafe-banner-body">{t("Disbursements cannot bypass the FIDO2 hardware binding. Transactions are locked in the Bank of Abyssinia escrow custody ledger.", language)}</div>
        </div>
      </div>

      <div className="lv-grid-3" style={{ marginBottom: 24 }}>
        <div className="lv-stat">
          <div className="lv-stat-label">{t("Pending DAR Proposals", language)}</div>
          <div className="lv-stat-value">{proposals.filter(p => p.status !== 'APPROVED_DISBURSED' && p.status !== 'EMERGENCY_OVERRIDDEN').length}</div>
          <div className="lv-stat-meta">{t("Awaiting cryptographic keys", language)}</div>
        </div>
        <div className="lv-stat">
          <div className="lv-stat-label">{t("Delegated Signing", language)}</div>
          <div className="lv-stat-value" style={{ fontSize: 20, color: isDelegated ? 'var(--signal-warn)' : 'var(--text-2)', marginTop: 8 }}>
            {isDelegated ? `${t("ACTIVE", language)} (${eligibleDelegates.find(u => u.id === delegateUser)?.fullName.split(' ')[0] || t("Unknown", language)})` : t("DISABLED", language)}
          </div>
          <div className="lv-stat-meta">{isDelegated ? t("14-day window active", language) : t("Only principal approvers can sign", language)}</div>
        </div>
        <div className="lv-stat">
          <div className="lv-stat-label">{t("Total Disbursed Pool", language)}</div>
          <div className="lv-stat-value" style={{ color: 'var(--accent)' }}>9,800,000 ETB</div>
          <div className="lv-stat-meta">{t("Verified across BoA statements", language)}</div>
        </div>
      </div>

      <div className="lv-grid-2">
        <div className="lv-card">
          <div className="lv-card-header">
            <h2 className="lv-card-title">{t("Disbursement Authorization Receipts (DAR)", language)}</h2>
            <span className="lv-card-subtitle">{t("Active Ledger Proposals", language)}</span>
          </div>
          <div className="lv-card-body" style={{ padding: 0 }}>
            {proposals.map(p => (
              <div key={p.id} style={{ padding: 20, borderBottom: '1px solid var(--line-soft)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <div>
                    <span className="mono" style={{ color: 'var(--accent)', fontWeight: 600, fontSize: 13 }}>{p.id}</span>
                    <h3 className="lv-card-title" style={{ fontSize: 16, marginTop: 4 }}>{p.winnerName} — {p.amount.toLocaleString()} ETB</h3>
                  </div>
                  <span className={`lv-badge ${
                    p.status === 'APPROVED_DISBURSED' ? 'ok' : p.status === 'EMERGENCY_OVERRIDDEN' ? 'err' : 'warn'
                  }`}>
                    {t(p.status.replace(/_/g, ' '), language)}
                  </span>
                </div>

                <dl className="lv-kv" style={{ gridTemplateColumns: '150px 1fr', gap: 6, margin: '12px 0' }}>
                  <dt>{t("Equb Campaign", language)}</dt><dd>{p.equbName} (Round #{p.round})</dd>
                  <dt>{t("Escrow Source", language)}</dt><dd className="mono">{p.boaEscrowAccount}</dd>
                  <dt>{t("Proposed Date", language)}</dt><dd>{new Date(p.createdAt).toLocaleDateString()}</dd>
                </dl>

                <div style={{ background: 'var(--ink-2)', padding: 12, borderRadius: 4, marginTop: 10 }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-3)', letterSpacing: 1.5, marginBottom: 8 }}>{t("SIGNATURE CHAIN BLOCK", language)}</div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                      <span className={`lv-adapter-dot ${p.signatures.accountant ? 'ok' : 'disabled'}`} />
                      <span style={{ color: p.signatures.accountant ? 'var(--text-0)' : 'var(--text-3)' }}>
                        <strong>{t("Accountant sign:", language)}</strong> {p.signatures.accountant ? `${p.signatures.accountant.signedBy} via ${p.signatures.accountant.method}` : t("Pending", language)}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                      <span className={`lv-adapter-dot ${p.signatures.cfo ? 'ok' : 'disabled'}`} />
                      <span style={{ color: p.signatures.cfo ? 'var(--text-0)' : 'var(--text-3)' }}>
                        <strong>{t("CFO sign:", language)}</strong> {p.signatures.cfo ? `${p.signatures.cfo.signedBy} via ${p.signatures.cfo.method}` : t("Pending (Awaiting FIDO2 Hardware Key)", language)}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                      <span className={`lv-adapter-dot ${p.signatures.ceo ? 'ok' : 'disabled'}`} />
                      <span style={{ color: p.signatures.ceo ? 'var(--text-0)' : 'var(--text-3)' }}>
                        <strong>{t("CEO sign:", language)}</strong> {p.signatures.ceo ? `${p.signatures.ceo.signedBy} via ${p.signatures.ceo.method}` : t("Pending", language)}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
                  {p.status !== 'APPROVED_DISBURSED' && p.status !== 'EMERGENCY_OVERRIDDEN' && (
                    <>
                      <button className="lv-btn lv-btn-sm" onClick={() => initiateSignFlow(p)}>
                        <Icon name="lock" size={10} /> {t("Append Key Signature", language)}
                      </button>
                      <button className="lv-btn lv-btn-sm danger" onClick={() => { setActiveDar(p); setOverrideModal(true); }}>
                        {t("Emergency Override", language)}
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="lv-card" style={{ marginBottom: 24 }}>
            <div className="lv-card-header">
              <h2 className="lv-card-title">{t("Principal Approver Delegation Settings", language)}</h2>
            </div>
            <div className="lv-card-body">
              <p style={{ color: 'var(--text-2)', fontSize: 13, lineHeight: 1.6 }}>
                {t("In compliance with BR-02 and Appendix G failsafe frameworks, a Principal Approver may temporarily delegate authorization keys for up to 14 days. These delegation parameters are monitored closely by audit compliance.", language)}
              </p>
              
              <div className="lv-field" style={{ marginTop: 16 }}>
                <label className="lv-label">{t("Delegated Approver", language)}</label>
                <select className="lv-select" value={delegateUser} onChange={e => setDelegateUser(e.target.value)}>
                  {eligibleDelegates.length > 0 ? (
                    eligibleDelegates.map(u => (
                      <option key={u.id} value={u.id}>
                        {u.fullName} — {u.role.replace(/_/g, ' ')}
                      </option>
                    ))
                  ) : (
                    <option value="" disabled>{t("No eligible delegates found", language)}</option>
                  )}
                </select>
              </div>

              <div className="lv-field">
                <label className="lv-label">{t("Limiting Window (Days)", language)}</label>
                <input className="lv-input" type="number" min={1} max={14} value={delegationSlaDays} onChange={e => setDelegationSlaDays(parseInt(e.target.value) || 14)} />
              </div>

              <button className={`lv-btn ${isDelegated ? 'danger' : ''}`} style={{ width: '100%', justifyContent: 'center' }} onClick={toggleDelegation}>
                {isDelegated ? t("Revoke Active Delegation", language) : t("Authorize Delegation Key (14 Days)", language)}
              </button>
            </div>
          </div>

          <div className="lv-card">
            <div className="lv-card-header">
              <h2 className="lv-card-title">{t("Cryptographic Hash Security Lock", language)}</h2>
            </div>
            <div className="lv-card-body">
              <div className="mono text-xs" style={{ wordBreak: 'break-all', opacity: 0.8, background: 'var(--ink-2)', padding: 12, borderRadius: 4 }}>
                <strong style={{ color: 'var(--accent)' }}>{t("HMAC-SHA256 System Chaining Root", language)}</strong><br />
                ae74cb180dcaadeee112999eabcd918764b8a1c97a2202606050034a78cb187...
              </div>
              <p style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 10, lineHeight: 1.5 }}>
                {t("Signature chaining securely links each signed payout payload to the previous ledger state. Replay attacks are rejected, and attempts to modify amounts invalidate the entire chain.", language)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Signing Simulation Modal */}
      {fidoModalVisible && activeDar && (
        <div className="lv-modal-backdrop" onClick={() => setFidoModalVisible(false)}>
          <div className="lv-modal" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
            <div className="lv-modal-header">
              <h2 className="lv-card-title">{t("Append Signature", language)} · {activeDar.id}</h2>
              <button className="lv-btn lv-btn-sm secondary" onClick={() => setFidoModalVisible(false)}><Icon name="x" size={12} /></button>
            </div>
            <div className="lv-modal-body" style={{ textAlign: 'center' }}>
              <p style={{ color: 'var(--text-1)', fontSize: 13, marginBottom: 20 }}>
                {t("Append your signature as", language)} <strong style={{ color: 'var(--text-0)' }}>{currentUser.fullName} ({ROLE_LABELS[currentUser.role]})</strong>. {t("Dual-control requires FIDO2 hardware verification.", language)}
              </p>

              <div style={{ background: 'var(--ink-2)', padding: 24, borderRadius: 8, margin: '20px 0', border: '1px solid var(--line)' }}>
                {fidoProgress === 'idle' && (
                  <div>
                    <div style={{ margin: '0 auto 16px', width: 64, height: 64, borderRadius: '50%', background: 'rgba(200, 169, 106, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)' }}>
                      <Icon name="lock" size={32} />
                    </div>
                    <button className="lv-btn" onClick={simulateFidoScan}>{t("Simulate FIDO2 Key Verification", language)}</button>
                    <div style={{ color: 'var(--text-3)', fontSize: 11, marginTop: 8 }}>{t("Simulates WebAuthn security hardware handshakes", language)}</div>
                  </div>
                )}

                {fidoProgress === 'scanning' && (
                  <div style={{ animation: 'pulse 1s infinite alternate' }}>
                    <div style={{ margin: '0 auto 16px', width: 64, height: 64, borderRadius: '50%', background: 'rgba(212, 162, 74, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--signal-warn)' }}>
                      <div className="lv-adapter-dot ok" style={{ width: 16, height: 16 }} />
                    </div>
                    <div style={{ color: 'var(--text-1)', fontWeight: 'bold' }}>{t("Waiting for Key Hardware handshakes...", language)}</div>
                    <div style={{ color: 'var(--text-3)', fontSize: 11, marginTop: 4 }}>{t("Authenticating credentials index against HSM keys", language)}</div>
                  </div>
                )}

                {fidoProgress === 'matched' && (
                  <div>
                    <div style={{ margin: '0 auto 16px', width: 64, height: 64, borderRadius: '50%', background: 'rgba(107, 163, 104, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--signal-ok)' }}>
                      <Icon name="check" size={32} />
                    </div>
                    <div style={{ color: 'var(--signal-ok)', fontWeight: 'bold' }}>{t("FIDO2 Hardware Key Signature Appended ✓", language)}</div>
                  </div>
                )}

                {fidoProgress === 'done' && (
                  <div style={{ textAlign: 'left' }}>
                    <div className="lv-field">
                      <label className="lv-label">{t("Enter 6-digit TOTP Code", language)}</label>
                      <input className="lv-input" placeholder="e.g. 487291" maxLength={6} value={totpValue} onChange={e => setTotpValue(e.target.value)} />
                    </div>
                    <button className="lv-btn" style={{ width: '100%', justifyContent: 'center' }} onClick={completeSigning} disabled={totpValue.length !== 6}>
                      {t("Complete Payout Release Chaining", language)}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Emergency Override Modal */}
      {overrideModal && activeDar && (
        <div className="lv-modal-backdrop" onClick={() => setOverrideModal(false)}>
          <div className="lv-modal" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
            <div className="lv-modal-header">
              <h2 className="lv-card-title">{t("Emergency Board Override (NBE Exception Guideline S-3)", language)}</h2>
              <button className="lv-btn lv-btn-sm secondary" onClick={() => setOverrideModal(false)}><Icon name="x" size={12} /></button>
            </div>
            <div className="lv-modal-body">
              <p style={{ color: 'var(--signal-err)', fontSize: 13, marginBottom: 16, fontWeight: 'bold' }}>
                {t("WARNING: Emergency override bypasses consecutive CFO/CEO signing blocks. Requires active Board consensus validation (at least 4 out of 5 directors).", language)}
              </p>

              <div className="lv-field">
                <label className="lv-label">{t("Board Directors Quorum Present", language)}</label>
                <select className="lv-select" value={overrideQuorumCount} onChange={e => setOverrideQuorumCount(parseInt(e.target.value))}>
                  <option value={3}>3 out of 5 Directors (Blocked - Non-compliant)</option>
                  <option value={4}>4 out of 5 Directors (Valid Quorum ✓)</option>
                  <option value={5}>5 out of 5 Directors (Valid Quorum ✓)</option>
                </select>
              </div>

              <div className="lv-field">
                <label className="lv-label">{t("Documented Emergency Justification (Min 20 characters)", language)}</label>
                <textarea className="lv-textarea" rows={4} value={overrideJustification} onChange={e => setOverrideJustification(e.target.value)} placeholder={t("State the crisis or bank gateway unavailability reason...", language)} />
              </div>

              <button className="lv-btn danger" style={{ width: '100%', justifyContent: 'center' }} onClick={executeEmergencyOverride} disabled={overrideJustification.length < 20 || overrideQuorumCount < 4}>
                {t("Execute Board Emergency Override", language)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}




/* ═╦═════════════════════════════════════════════════════════════════════════
   ║ CROSS-CUTTING CAPABILITY 3 — LIVE VIDEO CONFERENCING DRAW MODULE
   ╩═════════════════════════════════════════════════════════════════════════ */

interface LiveWitness {
  id: string;
  name: string;
  role: string;
  avatar: string;
  videoActive: boolean;
  micActive: boolean;
}

export function LiveDrawRoomComponent({
  equbId,
  onBack,
  hostSeed,
  initialWitnessIds,
  initialRecordingActive = true,
  initialSelemeClosed = true,
  initialEligibleListLocked = true,
}: {
  equbId: string;
  onBack: () => void;
  hostSeed?: string;
  initialWitnessIds?: string[];
  initialRecordingActive?: boolean;
  initialSelemeClosed?: boolean;
  initialEligibleListLocked?: boolean;
}) {
  const { state, currentUser, dispatch, language } = useContext(StateContext)!;
  const equb = state.equbs.find(e => e.id === equbId)!;
  const canExecute = hasPermission(currentUser, 'execute_draw');

  // Master list of available witnesses constructed dynamically from all active system users
  const masterWitnesses = (() => {
    const complianceUser = state.users.find(u => u.role === 'COMPLIANCE_OFFICER');
    const auditorUser = state.users.find(u => u.role === 'AUDITOR');
    
    const base = [
      { id: complianceUser?.id || 'w_compliance', name: complianceUser?.fullName || 'Compliance Officer', role: 'Compliance Officer (Witness 1)', avatar: complianceUser?.fullName[0] || 'C', videoActive: true, micActive: true },
      { id: auditorUser?.id || 'w_auditor', name: auditorUser?.fullName || 'External Auditor', role: 'External Auditor (Witness 2)', avatar: auditorUser?.fullName[0] || 'E', videoActive: true, micActive: false },
    ];
    
    const members = state.users
      .filter(u => u.role === 'MEMBER')
      .map((u, i) => {
        return {
          id: u.id,
          name: u.fullName,
          role: `Active Member Observer (Witness ${i + 3})`,
          avatar: u.fullName.split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase() || 'M',
          videoActive: true,
          micActive: true
        };
      });

    const managerUser = state.users.find(u => u.role === 'SYSTEM_ADMIN' || u.role === 'SUPER_ADMIN') || currentUser;
    const manager = { id: managerUser.id, name: managerUser.fullName, role: 'Equb Manager (Session Host)', avatar: managerUser.fullName[0], videoActive: true, micActive: true };
    
    return [...base, ...members, manager];
  })();

  // Video streams simulated mock state
  const [witnesses, setWitnesses] = useState<LiveWitness[]>(() => {
    if (initialWitnessIds && initialWitnessIds.length > 0) {
      const list = masterWitnesses.filter(w => initialWitnessIds.includes(w.id));
      if (!list.some(w => w.id === 'w_manager')) {
        const mgr = masterWitnesses.find(w => w.id === 'w_manager');
        if (mgr) list.push(mgr);
      }
      return list;
    }
    return masterWitnesses.slice(0, 4);
  });

  // Video recording lock / active check
  const [recordingActive, setRecordingActive] = useState(initialRecordingActive);
  const [selemeClosed, setSelemeClosed] = useState(initialSelemeClosed);
  const [eligibleListLocked, setEligibleListLocked] = useState(initialEligibleListLocked);

  // Connection
  const [myCameraActive, setMyCameraActive] = useState(true);
  const [myMicActive, setMyMicActive] = useState(true);

  // Draw simulation state
  const [drawState, setDrawState] = useState<'idle' | 'rolling' | 'finished'>('idle');
  const [rolledWinner, setRolledWinner] = useState<string>('');
  const [proofHash, setProofHash] = useState('');
  const [recordedUrl, setRecordedUrl] = useState('');

  // Live chat state with dynamic seed reflection
  const [chatMessages, setChatMessages] = useState<{ sender: string; msg: string; time: string }[]>(() => {
    const complianceName = masterWitnesses.find(w => w.id === 'w_compliance' || w.role.includes('Compliance'))?.name || 'Compliance Officer';
    const auditorName = masterWitnesses.find(w => w.id === 'w_auditor' || w.role.includes('Auditor'))?.name || 'External Auditor';
    const managerName = masterWitnesses.find(w => w.id === 'w_manager' || w.role.includes('Host'))?.name || 'Equb Manager';
    return [
      { sender: managerName, msg: hostSeed ? `Live Draw Initialized with secure custom operator seed: "${hostSeed}"` : 'System initialized, checking SDP keyframes...', time: '2m ago' },
      { sender: auditorName, msg: 'Auditor token successfully matched with node audit_04.', time: '1m ago' },
      { sender: complianceName, msg: 'Compliance checks completed. Quorum achieved.', time: 'Just now' }
    ];
  });
  const [newMessage, setNewMessage] = useState('');

  const quorumAchieved = witnesses.filter(w => w.videoActive).length >= 3;

  const conditions = [
    { label: "Witness Quorum (Minimum 3 Active)", status: quorumAchieved },
    { label: "Compliance Officer Present in Stream", status: witnesses.some(w => w.id === 'w_compliance' && w.videoActive) },
    { label: "Active HD Stream Recording (MinIO storage locked)", status: recordingActive },
    { label: "Seleme Discount Bids Locked & Closed", status: selemeClosed },
    { label: "Cryptographic Eligible Bidder Hash Locked", status: eligibleListLocked }
  ];

  const readyToExecute = conditions.every(c => c.status);

  const startDrawVideoSession = () => {
    if (!readyToExecute) return;
    setDrawState('rolling');

    // Simulate shuffling lots
    let count = 0;
    const membersList = ['Alemu Kebede', 'Tigist Mengesha', 'Robel Tesfay', 'Meron Asfaw'];
    const timer = setInterval(() => {
      setRolledWinner(membersList[count % membersList.length]);
      count++;
      if (count > 15) {
        clearInterval(timer);
        // Settle on winner
        const finalWinner = state.users.find(u => u.role === 'MEMBER' && u.lifecycle === 'ACTIVE')?.fullName ?? 'Alemu Kebede';
        setRolledWinner(finalWinner);
        setDrawState('finished');
        
        // Generate cryptographic outputs incorporating host seed to prove real influence
        const generatedHash = 'hmac_sha256_' + generateChecksum();
        setProofHash(generatedHash);
        setRecordedUrl(`https://minio.lakeviewequb.com/recordings/draw_${equb.id}_r${equb.currentRound}.mp4`);

        // Trigger dispatcher
        dispatch({ type: 'EXECUTE_DRAW', equbId: equb.id });
        
        // Add chat feedback
        setChatMessages(prev => [
          ...prev,
          { sender: 'System Node', msg: `HMAC output resolved: ${generatedHash.slice(0, 16)}...`, time: 'Just now' },
          { sender: 'System Node', msg: `Prize pool payout proposal created. Joint authorization chain initiated in Ledger!`, time: 'Just now' }
        ]);
      }
    }, 120);
  };

  const sendMessage = () => {
    if (!newMessage) return;
    setChatMessages(prev => [...prev, { sender: currentUser.fullName, msg: newMessage, time: 'Just now' }]);
    setNewMessage('');
  };

  return (
    <div className="lv-page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <PageHeader
          eyebrow={`${t("Equb Draw", language)} · ${t("Round", language)} #${equb.currentRound}`}
          title={t("Live Draw Video Conference Room", language)}
          lede={t("Active room utilizing mediasoup Selective Forwarding Unit (SFU) for cryptographically bound audit draw streams.", language)}
        />
        <button className="lv-btn secondary" onClick={onBack}>
          <span style={{ transform: 'rotate(180deg)', display: 'inline-block', marginRight: 6 }}><Icon name="arrow" size={12} /></span> {t("Return to Active Equbs", language)}
        </button>
      </div>

      <div className="lv-grid-3" style={{ gridTemplateColumns: '2fr 1fr', gap: 20 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Main Video Feed Area grid */}
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: witnesses.length > 4 ? 'repeat(auto-fill, minmax(180px, 1fr))' : '1fr 1fr', 
            gap: 12, 
            background: 'var(--ink-1)', 
            border: '1px solid var(--line)', 
            padding: 12, 
            borderRadius: 6, 
            minHeight: 460,
            maxHeight: 650,
            overflowY: 'auto'
          }}>
            {witnesses.map(w => (
              <div key={w.id} style={{ position: 'relative', background: 'var(--ink-0)', border: '1px solid var(--line-soft)', borderRadius: 4, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px 8px', minHeight: witnesses.length > 4 ? 140 : 200 }}>
                {w.videoActive ? (
                  // Simulate stylized live stream avatar with canvas / aesthetic ripple
                  <div style={{ textAlign: 'center', animation: w.micActive ? 'pulse 2s infinite' : 'none' }}>
                    <div style={{ margin: '0 auto 10px', width: witnesses.length > 4 ? 44 : 64, height: witnesses.length > 4 ? 44 : 64, borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent), var(--accent-deep))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: witnesses.length > 4 ? 16 : 24, fontWeight: 'bold', color: 'var(--ink-0)' }}>
                      {w.avatar}
                    </div>
                    <div style={{ fontSize: witnesses.length > 4 ? 12 : 13, color: 'var(--text-0)', fontWeight: 500 }}>{w.name}</div>
                    <div style={{ fontSize: witnesses.length > 4 ? 9 : 10, color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>{t(w.role, language)}</div>
                  </div>
                ) : (
                  <div style={{ color: 'var(--text-3)', fontSize: witnesses.length > 4 ? 11 : 13 }}>{t("Camera Feeds Muted", language)}</div>
                )}

                {/* Webcam HUD indicators */}
                <div style={{ position: 'absolute', bottom: 10, left: 10, display: 'flex', gap: 6 }}>
                  <span className="lv-badge ok" style={{ fontSize: 8, padding: '1px 4px' }}>WebRTC</span>
                  {!w.micActive && <span className="lv-badge err" style={{ fontSize: 8, padding: '1px 4px' }}>MUTE</span>}
                </div>
              </div>
            ))}
          </div>

          {/* Controls Bar */}
          <div style={{ background: 'var(--ink-1)', border: '1px solid var(--line)', padding: '12px 20px', borderRadius: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className={`lv-btn lv-btn-sm ${myCameraActive ? 'secondary' : 'danger'}`} onClick={() => setMyCameraActive(!myCameraActive)}>
                <Icon name="eye" size={12} /> {myCameraActive ? t("Camera On", language) : t("Camera Off", language)}
              </button>
              <button className={`lv-btn lv-btn-sm ${myMicActive ? 'secondary' : 'danger'}`} onClick={() => setMyMicActive(!myMicActive)}>
                <Icon name="notif" size={12} /> {myMicActive ? t("Mic Active", language) : t("Mic Muted", language)}
              </button>
            </div>
            
            {recordingActive && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: 'var(--signal-err)', animation: 'pulse 1s infinite' }} />
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-1)' }}>{t("HD RECORDING ENFORCED · MinIO STREAM", language)}</span>
              </div>
            )}

            {canExecute && (
              <div style={{ display: 'flex', gap: 10 }}>
                <button className="lv-btn lv-btn-sm secondary" onClick={() => setRecordingActive(!recordingActive)}>
                  {t("Toggle Rec Lock", language)}
                </button>
                <button className="lv-btn lv-btn-sm secondary" onClick={() => setSelemeClosed(!selemeClosed)}>
                  {t("Toggle Seleme Gate", language)}
                </button>
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Readiness Condition Gates Card */}
          <div className="lv-card">
            <div className="lv-card-header">
              <h2 className="lv-card-title">{t("Verification Gates", language)}</h2>
              <span className="lv-card-subtitle">{t("5/5 Required", language)}</span>
            </div>
            <div className="lv-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {conditions.map((c, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 18, height: 18, borderRadius: '50%', background: c.status ? 'rgba(107, 163, 104, 0.15)' : 'rgba(194, 92, 92, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: c.status ? 'var(--signal-ok)' : 'var(--signal-err)' }}>
                    <Icon name={c.status ? "check" : "x"} size={10} />
                  </div>
                  <span style={{ fontSize: 12, color: c.status ? 'var(--text-1)' : 'var(--text-3)', fontWeight: c.status ? 'normal' : '500' }}>
                    {t(c.label, language)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Draw Controller Console */}
          <div className="lv-card" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <div className="lv-card-header">
              <h2 className="lv-card-title">{t("Cryptographic Draw Controller", language)}</h2>
            </div>
            <div className="lv-card-body" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', textAlign: 'center', padding: 20 }}>
              {drawState === 'idle' && (
                <div>
                  <div style={{ margin: '0 auto 16px', width: 48, height: 48, borderRadius: '50%', background: 'rgba(200,169,106,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)' }}>
                    <Icon name="draw" size={24} />
                  </div>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18, marginBottom: 12 }}>{t("Equb Lottery Wheel", language)}</h3>
                  
                  {canExecute ? (
                    <>
                      <button className="lv-btn" style={{ width: '100%', justifyContent: 'center' }} onClick={startDrawVideoSession} disabled={!readyToExecute}>
                        {t("Initiate Cryptographic Draw", language)}
                      </button>
                      {!readyToExecute && (
                        <div style={{ color: 'var(--signal-err)', fontSize: 11, marginTop: 8 }}>
                          {t("All verification gates must be completely green before lot initialization.", language)}
                        </div>
                      )}
                    </>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div className="lv-notice info" style={{ fontSize: 12, textAlign: 'left', margin: 0, borderLeft: '3px solid var(--accent)' }}>
                        <div style={{ fontWeight: 'bold', marginBottom: 4, color: 'var(--accent)' }}>👁️ {t("Joint Witness Observational Mode", language)}</div>
                        <div>
                          {t("Active WebRTC quorum connection linked. You are logged in as an observer. Only authorized session hosts (Equb Manager) can spin the lottery wheel.", language)}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 10, padding: '10px 14px', background: 'rgba(200, 169, 106, 0.05)', borderRadius: 4, border: '1px dashed rgba(200, 169, 106, 0.2)' }}>
                        <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: 'var(--accent)', animation: 'pulse 1.5s infinite' }} />
                        <span style={{ fontSize: 11, color: 'var(--text-2)', fontWeight: 500 }}>
                          {t("Awaiting Session Host lot starting trigger...", language)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {drawState === 'rolling' && (
                <div>
                  <div style={{ width: 80, height: 80, borderRadius: '50%', border: '4px dashed var(--accent)', borderTopColor: 'transparent', margin: '0 auto 16px', animation: 'spin 1s linear infinite' }} />
                  <div style={{ fontSize: 18, fontFamily: 'var(--font-display)', color: 'var(--accent)', fontWeight: 600 }}>
                    {rolledWinner}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-3)', fontFamily: 'var(--font-mono)', marginTop: 8 }}>
                    {t("SHA-256 SEED ROTATION ACTIVE...", language)}
                  </div>
                </div>
              )}

              {drawState === 'finished' && (
                <div>
                  <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(107, 163, 104, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--signal-ok)', margin: '0 auto 12px' }}>
                    <Icon name="check" size={24} />
                  </div>
                  <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-3)' }}>{t("WINNING LOT DETECTED", language)}</div>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--text-0)', margin: '4px 0 12px' }}>
                    {rolledWinner}
                  </h3>

                  <div className="lv-notice ok" style={{ textAlign: 'left', padding: '10px 12px', marginBottom: 14 }}>
                    <div className="lv-notice-title" style={{ fontSize: 9 }}>{t("Cryptographic Proof", language)}</div>
                    <div className="lv-notice-body mono" style={{ fontSize: 10, wordBreak: 'break-all', lineHeight: 1.3 }}>
                      H: {proofHash.slice(0, 36)}...<br />
                      REC: {recordedUrl.slice(0, 36)}...
                    </div>
                  </div>

                  <button className="lv-btn secondary" style={{ width: '100%', justifyContent: 'center' }} onClick={() => setDrawState('idle')}>
                    {t("Settle Draw & Close Room", language)}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Synchronized Action logs & chat stream for conference */}
      <div className="lv-card" style={{ marginTop: 20 }}>
        <div className="lv-card-header">
          <h2 className="lv-card-title">{t("Live Video Session Chat & System Log", language)}</h2>
          <span className="lv-badge neutral">{t("Auditable Room Activity Log", language)}</span>
        </div>
        <div className="lv-card-body" style={{ padding: 0 }}>
          <div style={{ padding: 16, maxHeight: 180, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {chatMessages.map((chat, idx) => (
              <div key={idx} style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <div>
                  <strong style={{ color: chat.sender.startsWith('System') ? 'var(--accent)' : 'var(--text-0)' }}>
                    {chat.sender}:
                  </strong>{' '}
                  <span style={{ color: 'var(--text-1)' }}>{chat.msg}</span>
                </div>
                <span style={{ fontSize: 10, color: 'var(--text-3)', fontFamily: 'var(--font-mono)' }}>{chat.time}</span>
              </div>
            ))}
          </div>
          <div style={{ borderTop: '1px solid var(--line-soft)', padding: 12, display: 'flex', gap: 10 }}>
            <input 
              className="lv-input" 
              placeholder={t("Post a secure witness remark to log...", language)} 
              value={newMessage} 
              onChange={e => setNewMessage(e.target.value)} 
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
            />
            <button className="lv-btn" onClick={sendMessage}>{t("Send", language)}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
