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


export function ReportsView() {
  const { currentUser, language } = useContext(StateContext)!;
  if (!hasPermission(currentUser, 'view_reports')) return <Forbidden />;
  return (
    <div className="lv-page">
      <PageHeader eyebrow={t('Reports & Analytics', language)} title={t('Operational reports', language)} lede={t('Financial, compliance, executive, and manual-operations reports.', language)} />
      <div className="lv-grid-3">
        {[
          ['Financial', 'Ledger summary, cycle P&L, fee breakdown', 'reports'],
          ['Compliance', 'AML flags, STRs, KYC adherence', 'audit'],
          ['Executive', 'KPIs, member growth, revenue', 'reports'],
          ['Manual Operations', 'Queue depth, SLA, reviewer throughput', 'manual-ops'],
          ['Audit', 'Full audit trail export', 'audit'],
          ['NBE Quarterly', 'Capital Fund reconciliation', 'reports'],
        ].map(([title, desc]) => (
          <div className="lv-card" key={title as string}>
            <div className="lv-card-body">
              <div style={{fontFamily:'var(--font-display)',fontSize:18,color:'var(--text-0)',marginBottom:6}}>{t(title, language)}</div>
              <div style={{color:'var(--text-2)',fontSize:12,marginBottom:16,lineHeight:1.5}}>{t(desc, language)}</div>
              <button className="lv-btn lv-btn-sm secondary">{t('Generate report', language)}</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function RisksView() {
  const { language } = useContext(StateContext)!;
  const [search, setSearch] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'register' | 'heatmap'>('register');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [impactFilter, setImpactFilter] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const risksData = [
    { id: 'R-01', title: 'BoA API instability (Phase 2 dependency)', likelihood: 'MEDIUM', impact: 'HIGH', owner: 'CTO', mitigation: 'Phase 2 risk; v1.0 unaffected due to Manual workflow', status: 'Active (Failsafe Operational)' },
    { id: 'R-02', title: 'Cybersecurity breach pre-launch', likelihood: 'LOW', impact: 'CRITICAL', owner: 'CTO + Security', mitigation: 'Mandatory external pentest in Phase 2 of build (Month 9–10); zero unresolved Critical/High', status: 'Active' },
    { id: 'R-03', title: 'NBE withholds Administrator Lot pre-authorization', likelihood: 'LOW', impact: 'CRITICAL', owner: 'CEO + Legal', mitigation: 'Engaged from Month 1; alternative governance design standby', status: 'Active' },
    { id: 'R-04', title: 'Seleme bid abuse / predatory bidding', likelihood: 'LOW', impact: 'MEDIUM', owner: 'Compliance', mitigation: '15% cap; ≥12% auto-flag; atomic 50/50 split', status: 'Mitigated' },
    { id: 'R-05', title: 'High-value cycle defaults exceed guarantor capacity', likelihood: 'LOW', impact: 'HIGH', owner: 'CFO + Legal', mitigation: 'CPO/collateral mandatory > 1M ETB; Level 3 legal protocol', status: 'Active' },
    { id: 'R-06', title: 'Video conferencing quality undermines draw trust', likelihood: 'MEDIUM', impact: 'MEDIUM', owner: 'CTO', mitigation: 'Cryptographic proof independent of video quality', status: 'Mitigated' },
    { id: 'R-07', title: 'Principal Approver unavailability', likelihood: 'MEDIUM', impact: 'MEDIUM', owner: 'CEO + Board', mitigation: 'Backup Approvers + Board Override (max 2/year)', status: 'Mitigated' },
    { id: 'R-08', title: 'Mobile offline device-key compromise', likelihood: 'LOW', impact: 'MEDIUM', owner: 'Compliance', mitigation: 'Deferred to v1.1. Architecture preserved; risk re-activated when v1.1 ships', status: 'Reclassified to v1.1' },
    { id: 'R-09', title: 'Internet outage (national/regional)', likelihood: 'MEDIUM', impact: 'MEDIUM', owner: 'CTO + Ops', mitigation: 'Web platform degrades gracefully; Manual workflow continues offline-recoverable; no penalty matrix invocation during outage', status: 'Active (Failsafe Operational)' },
    { id: 'R-10', title: 'Currency devaluation / inflation > 25%/90d', likelihood: 'LOW', impact: 'HIGH', owner: 'CFO + Board', mitigation: 'Convene Board; re-baseline projections; NBE consultation', status: 'Active' },
    { id: 'R-11', title: 'Plugin memory leak', likelihood: 'LOW', impact: 'MEDIUM', owner: 'System Architect', mitigation: 'Deferred to Phase 3. Clean environment isolation sandbox architecture.', status: 'Reclassified to Phase 3' },
    { id: 'R-12', title: 'Loss of Principal Approver', likelihood: 'LOW', impact: 'HIGH', owner: 'CEO + Board', mitigation: 'Backup activation < 48h; FIDO2 revocation in Vault', status: 'Mitigated' },
    { id: 'R-13', title: 'KYC document fraud / synthetic identity', likelihood: 'MEDIUM', impact: 'HIGH', owner: 'Compliance', mitigation: 'Manual review by trained Compliance Officer; PEP screening; AML risk scoring; document tampering detection in checklist', status: 'Active (Failsafe Operational)' },
    { id: 'R-14', title: 'Regulatory shift mid-cycle (NBE policy)', likelihood: 'MEDIUM', impact: 'HIGH', owner: 'Compliance + Legal', mitigation: '5-business-day impact review; feature-flagged freezes', status: 'Active' },
    { id: 'R-15', title: 'Payment Reviewer burnout or unavailability', likelihood: 'MEDIUM', impact: 'HIGH', owner: 'COO', mitigation: 'Cross-training: every Branch Admin certified as backup Reviewer; staffing redundancy ≥1 FTE above demand; max 8h shifts', status: 'Mitigated' },
    { id: 'R-16', title: 'KYC Reviewer burnout or unavailability', likelihood: 'MEDIUM', impact: 'HIGH', owner: 'Compliance Officer', mitigation: 'Cross-training: all Compliance team certified; staffing redundancy; max 8h shifts; mandatory rotation for fatigue', status: 'Mitigated' },
    { id: 'R-17', title: 'Manual Payment Review SLA breach (members frustrated)', likelihood: 'MEDIUM', impact: 'MEDIUM', owner: 'COO + CSO', mitigation: '24h SLA target; escalation alerts at T-6h/T-2h; member status visibility in-app; CSO outbound communication on delays', status: 'Mitigated' },
    { id: 'R-18', title: 'Manual KYC Review SLA breach (onboarding delayed)', likelihood: 'MEDIUM', impact: 'MEDIUM', owner: 'Compliance Officer', mitigation: '48h SLA target; T-12h/T-2h alerts; member status visibility; CSO outreach', status: 'Mitigated' },
    { id: 'R-19', title: 'Fraudulent payment proof (forged FT/screenshot)', likelihood: 'LOW', impact: 'HIGH', owner: 'Compliance + Security', mitigation: 'Cross-verification with BoA statement reconciliation; OCR-extracted FT validated against bank-side check; auto-flag for senior review', status: 'Mitigated' },
    { id: 'R-20', title: 'Failsafe inadvertently disabled (Phase 2 misconfiguration)', likelihood: 'LOW', impact: 'CRITICAL', owner: 'CTO + Security', mitigation: 'Manual adapters are protected at IAM and feature-flag layers; disabling requires Board resolution; daily health check of Manual adapter', status: 'Mitigated' }
  ];

  // Custom dictionary translations
  const langDict: Record<string, Record<'EN' | 'AM', string>> = {
    'Risk Register': { EN: 'Risk Register', AM: 'የስጋት ማሻሻያ መዝገብ' },
    'Master Risk Assessment': { EN: 'Compliance Risk Assessment', AM: 'የተገዢነት እና አደጋዎች ምዘና ማውጫ' },
    'Active Risk Register': { EN: 'Audit Risk Matrix & Mitigations', AM: 'የኦዲት አደጋዎች መከታተያ እና መፍትሄዎች ክፍል' },
    'Heat Map': { EN: 'Interactive Heat Map', AM: 'በይነተገናኝ የስጋት ካርታ' },
    'Register Code': { EN: 'Register Code', AM: 'የአደጋው ኮድ' },
    'Mitigation Plan / Failsafe Strategy': { EN: 'Mitigation Plan / Failsafe Strategy', AM: 'የመፍትሄ እርምጃዎች / የአደጋ ጊዜ እቅድ' },
    'Likelihood': { EN: 'Likelihood', AM: 'ከባድነት / ሊከሰት የሚችልበት' },
    'Impact': { EN: 'Impact', AM: 'ተፅዕኖ መጠን' },
    'Mitigation Owner': { EN: 'Mitigation Owner', AM: 'የመፍትሄ ሃላፊ' },
    'Search risks or mitigations...': { EN: 'Search risks, mitigations or owners...', AM: 'ክስተቶችን፣ መፍትሄዎችን ወይም ባለቤቶችን ይፈልጉ...' }
  };

  const getL = (key: string) => {
    if (langDict[key] && langDict[key][language]) return langDict[key][language];
    return t(key, language);
  };

  const filteredRisks = risksData.filter(r => {
    const matchesSearch = r.title.toLowerCase().includes(search.toLowerCase()) || 
                          r.mitigation.toLowerCase().includes(search.toLowerCase()) ||
                          r.id.toLowerCase().includes(search.toLowerCase()) ||
                          r.owner.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || 
                          (statusFilter === 'active' && r.status.toLowerCase().includes('active')) ||
                          (statusFilter === 'mitigated' && r.status.toLowerCase() === 'mitigated') ||
                          (statusFilter === 'reclassified' && r.status.toLowerCase().includes('reclassified'));
    const matchesImpact = impactFilter === 'all' || r.impact.toUpperCase() === impactFilter.toUpperCase();
    return matchesSearch && matchesStatus && matchesImpact;
  });

  // Risk Heat Map coordinates
  const risksInCell = (l: string, imp: string) => {
    return risksData.filter(r => r.likelihood.toUpperCase() === l.toUpperCase() && r.impact.toUpperCase() === imp.toUpperCase());
  };

  return (
    <div className="lv-page">
      <PageHeader 
        eyebrow={getL('Risk Register')} 
        title={getL('Active Risk Register')} 
        lede={t('Operational compliance audit log displaying mitigation safeguards and permanent failsafe operations.', language)} 
      />

      <div className="lv-tabs">
        <button className={`lv-tab ${activeTab === 'register' ? 'active' : ''}`} onClick={() => setActiveTab('register')}>{t('Register', language)}</button>
        <button className={`lv-tab ${activeTab === 'heatmap' ? 'active' : ''}`} onClick={() => { setActiveTab('heatmap'); setExpandedId(null); }}>{getL('Heat Map')}</button>
      </div>

      {activeTab === 'heatmap' ? (
        <div className="lv-grid-1" style={{ gap: 24 }}>
          {/* Interactive Heat Map Matrix Grid Representation */}
          <div className="lv-card">
            <div className="lv-card-header">
              <h2 className="lv-card-title">{t('Risk Heat Map (Likelihood × Impact)', language)}</h2>
              <span className="lv-card-subtitle">{t('Derived from Lakeview PLC audit framework', language)}</span>
            </div>
            <div style={{ padding: '24px 20px' }}>
              <div style={{ overflowX: 'auto' }}>
                <table className="lv-table" style={{ borderCollapse: 'separate', borderSpacing: '8px', minWidth: 600 }}>
                  <thead>
                    <tr>
                      <th style={{ background: 'transparent', border: 'none', width: '140px' }} />
                      <th style={{ background: 'var(--ink-2)', border: '1px solid var(--line)', textAlign: 'center', padding: '10px' }} className="mono">MEDIUM Impact</th>
                      <th style={{ background: 'var(--ink-2)', border: '1px solid var(--line)', textAlign: 'center', padding: '10px' }} className="mono">HIGH Impact</th>
                      <th style={{ background: 'var(--ink-2)', border: '1px solid var(--line)', textAlign: 'center', padding: '10px' }} className="mono">CRITICAL Impact</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* MEDIUM LIKELIHOOD ROW */}
                    <tr>
                      <td style={{ background: 'var(--ink-2)', border: '1px solid var(--line)', fontWeight: 600, padding: '12px' }} className="mono">MEDIUM Likelihood</td>
                      {/* Medium, Medium */}
                      <td style={{ background: 'rgba(235, 126, 43, 0.1)', border: '1px solid rgba(235, 126, 43, 0.3)', verticalAlign: 'top', height: '110px', padding: '8px' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {risksInCell('MEDIUM', 'MEDIUM').map(r => (
                            <span 
                              key={r.id} 
                              className="lv-badge warn" 
                              style={{ cursor: 'pointer', padding: '4px 6px', fontSize: '11px' }}
                              onClick={() => { setActiveTab('register'); setSearch(r.id); }}
                              title={r.title}
                            >
                              {r.id}
                            </span>
                          ))}
                        </div>
                      </td>
                      {/* Medium, High */}
                      <td style={{ background: 'rgba(240, 68, 56, 0.15)', border: '1px solid rgba(240, 68, 56, 0.35)', verticalAlign: 'top', height: '110px', padding: '8px' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {risksInCell('MEDIUM', 'HIGH').map(r => (
                            <span 
                              key={r.id} 
                              className="lv-badge err" 
                              style={{ cursor: 'pointer', padding: '4px 6px', fontSize: '11px' }}
                              onClick={() => { setActiveTab('register'); setSearch(r.id); }}
                              title={r.title}
                            >
                              {r.id}
                            </span>
                          ))}
                        </div>
                      </td>
                      {/* Medium, Critical */}
                      <td style={{ background: 'rgba(240, 68, 56, 0.25)', border: '1px solid rgba(240, 68, 56, 0.5)', verticalAlign: 'top', height: '110px', padding: '8px' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {risksInCell('MEDIUM', 'CRITICAL').map(r => (
                            <span 
                              key={r.id} 
                              className="lv-badge err" 
                              style={{ cursor: 'pointer', padding: '4px 6px', fontSize: '11px' }}
                              onClick={() => { setActiveTab('register'); setSearch(r.id); }}
                              title={r.title}
                            >
                              {r.id}
                            </span>
                          ))}
                          {risksInCell('MEDIUM', 'CRITICAL').length === 0 && <span style={{ color: 'var(--text-3)', fontSize: '12px' }}>—</span>}
                        </div>
                      </td>
                    </tr>

                    {/* LOW LIKELIHOOD ROW */}
                    <tr>
                      <td style={{ background: 'var(--ink-2)', border: '1px solid var(--line)', fontWeight: 600, padding: '12px' }} className="mono">LOW Likelihood</td>
                      {/* Low, Medium */}
                      <td style={{ background: 'rgba(50, 150, 100, 0.1)', border: '1px solid rgba(50, 150, 100, 0.3)', verticalAlign: 'top', height: '110px', padding: '8px' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {risksInCell('LOW', 'MEDIUM').map(r => (
                            <span 
                              key={r.id} 
                              className="lv-badge info" 
                              style={{ cursor: 'pointer', padding: '4px 6px', fontSize: '11px' }}
                              onClick={() => { setActiveTab('register'); setSearch(r.id); }}
                              title={r.title}
                            >
                              {r.id}
                            </span>
                          ))}
                        </div>
                      </td>
                      {/* Low, High */}
                      <td style={{ background: 'rgba(235, 126, 43, 0.1)', border: '1px solid rgba(235, 126, 43, 0.3)', verticalAlign: 'top', height: '110px', padding: '8px' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {risksInCell('LOW', 'HIGH').map(r => (
                            <span 
                              key={r.id} 
                              className="lv-badge warn" 
                              style={{ cursor: 'pointer', padding: '4px 6px', fontSize: '11px' }}
                              onClick={() => { setActiveTab('register'); setSearch(r.id); }}
                              title={r.title}
                            >
                              {r.id}
                            </span>
                          ))}
                        </div>
                      </td>
                      {/* Low, Critical */}
                      <td style={{ background: 'rgba(240, 68, 56, 0.15)', border: '1px solid rgba(240, 68, 56, 0.35)', verticalAlign: 'top', height: '110px', padding: '8px' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {risksInCell('LOW', 'CRITICAL').map(r => (
                            <span 
                              key={r.id} 
                              className="lv-badge err" 
                              style={{ cursor: 'pointer', padding: '4px 6px', fontSize: '11px' }}
                              onClick={() => { setActiveTab('register'); setSearch(r.id); }}
                              title={r.title}
                            >
                              {r.id}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div style={{ marginTop: '16px', background: 'var(--ink-1)', padding: '12px 16px', borderRadius: '4px', fontSize: '12px', color: 'var(--text-2)' }}>
                ℹ️ <strong>{t('Interactive matrix Guide:', language)}</strong> {t('Click any of the risk code badges (e.g. R-01, R-13) in the Heat Map cell to filter the register table and view full mitigation actions directly.', language)}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Master Filters Toolbar Panel */}
          <div className="lv-card" style={{ padding: '16px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto', gap: '12px', alignItems: 'center' }}>
              <div className="lv-search-box" style={{ width: '100%', position: 'relative' }}>
                <input
                  type="text"
                  className="lv-input"
                  placeholder={getL('Search risks or mitigations...')}
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  style={{ width: '100%', height: '38px', paddingLeft: '12px' }}
                />
                {search && (
                  <button onClick={() => setSearch('')} style={{ position: 'absolute', right: '12px', top: '10px', background: 'none', border: 'none', color: 'var(--text-3)', cursor: 'pointer' }}>
                    <Icon name="x" size={14} />
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-2)' }}>{t('Status', language)}:</span>
                <select className="lv-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ height: '38px', minWidth: '110px' }}>
                  <option value="all">{t('All status', language)}</option>
                  <option value="active">{t('Active', language)}</option>
                  <option value="mitigated">{t('Mitigated', language)}</option>
                  <option value="reclassified">{t('Deferred', language)}</option>
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-2)' }}>{getL('Impact')}:</span>
                <select className="lv-select" value={impactFilter} onChange={e => setImpactFilter(e.target.value)} style={{ height: '38px', minWidth: '100px' }}>
                  <option value="all">{t('All impact', language)}</option>
                  <option value="critical">{t('CRITICAL', language)}</option>
                  <option value="high">{t('HIGH', language)}</option>
                  <option value="medium">{t('MEDIUM', language)}</option>
                </select>
              </div>

              { (search !== '' || statusFilter !== 'all' || impactFilter !== 'all') && (
                <button 
                  className="lv-btn secondary lv-btn-sm" 
                  onClick={() => { setSearch(''); setStatusFilter('all'); setImpactFilter('all'); }}
                  style={{ height: '38px', display: 'flex', alignItems: 'center', gap: '4px' }}
                >
                  <Icon name="x" size={14} /> {t('Reset', language)}
                </button>
              ) }
            </div>
          </div>

          {/* Core Register Table Board */}
          <div className="lv-card" style={{ padding: 0, overflowX: 'auto' }}>
            <table className="lv-table">
              <thead>
                <tr>
                  <th style={{ width: '80px' }}>{getL('Register Code')}</th>
                  <th style={{ minWidth: '220px' }}>{t('Risk Description', language)}</th>
                  <th style={{ width: '130px' }}>{getL('Likelihood')}</th>
                  <th style={{ width: '130px' }}>{getL('Impact')}</th>
                  <th style={{ width: '150px' }}>{getL('Mitigation Owner')}</th>
                  <th style={{ width: '120px' }}>{t('Status', language)}</th>
                  <th style={{ width: '40px' }} />
                </tr>
              </thead>
              <tbody>
                {filteredRisks.length === 0 ? (
                  <tr>
                    <td colSpan={7}>
                      <div className="lv-empty">
                        <div className="lv-empty-title">{t('No entry matched filters', language)}</div>
                        <div className="lv-empty-body">{t('Try resetting search inputs or toggling another tab.', language)}</div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredRisks.map(r => {
                    const isExpanded = expandedId === r.id;
                    const impClass = r.impact === 'CRITICAL' ? 'err' : r.impact === 'HIGH' ? 'warn' : 'info';
                    const lkhClass = r.likelihood === 'HIGH' ? 'err' : r.likelihood === 'MEDIUM' ? 'warn' : 'ok';
                    const activeStateClass = r.status.includes('Active') ? 'err' : r.status === 'Mitigated' ? 'ok' : 'neutral';

                    return (
                      <React.Fragment key={r.id}>
                        <tr 
                          onClick={() => setExpandedId(isExpanded ? null : r.id)}
                          style={{ cursor: 'pointer', background: isExpanded ? 'var(--ink-1)' : 'transparent' }}
                        >
                          <td className="mono" style={{ fontWeight: 600, color: 'var(--accent)' }}>{r.id}</td>
                          <td style={{ color: 'var(--text-0)', fontWeight: 500 }}>
                            {r.title}
                          </td>
                          <td>
                            <span className={`lv-badge ${lkhClass}`} style={{ fontSize: '11px', padding: '2px 6px' }}>{r.likelihood}</span>
                          </td>
                          <td>
                            <span className={`lv-badge ${impClass}`} style={{ fontSize: '11px', padding: '2px 6px' }}>{r.impact}</span>
                          </td>
                          <td style={{ fontFamily: 'var(--font-sans)', fontSize: '13px', color: 'var(--text-1)' }}>
                            {r.owner}
                          </td>
                          <td>
                            <span className={`lv-badge ${activeStateClass}`} style={{ fontSize: '11px', padding: '1px 6px' }}>{r.status}</span>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ transform: isExpanded ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s', display: 'inline-block' }}>
                              <Icon name="arrow" size={14} />
                            </div>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr>
                            <td colSpan={7} style={{ background: 'var(--ink-1)', borderBottom: '1px solid var(--line)', padding: '16px 24px' }}>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '20px' }}>
                                <div>
                                  <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--accent)', fontFamily: 'var(--font-mono)', marginBottom: '8px' }}>
                                    {getL('Mitigation Plan / Failsafe Strategy')}
                                  </div>
                                  <div style={{ fontSize: '13px', color: 'var(--text-0)', lineHeight: '1.6', fontFamily: 'var(--font-sans)', letterSpacing: '0.2px', whiteSpace: 'pre-wrap' }}>
                                    {r.mitigation}
                                  </div>
                                </div>
                                <div style={{ borderLeft: '1px solid var(--line-soft)', paddingLeft: '20px', minWidth: '150px' }}>
                                  <div style={{ fontSize: '11px', color: 'var(--text-3)', textTransform: 'uppercase', marginBottom: '4px' }}>{getL('Mitigation Owner')}</div>
                                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-0)', marginBottom: '12px' }}>{r.owner}</div>
                                  
                                  <div style={{ fontSize: '11px', color: 'var(--text-3)', textTransform: 'uppercase', marginBottom: '4px' }}>SLA Enforcement</div>
                                  <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-2)' }}>
                                    {r.id === 'R-17' ? '24h SLA' : r.id === 'R-18' ? '48h SLA' : 'Instant / Continuous'}
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
