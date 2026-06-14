import React, { useState, useContext } from 'react';
import { StateContext } from '../../App';
import { t } from '../../lib/translations';
import { PageHeader, Forbidden, Stat, StatusBadge, relTime } from '../shared/Primitives';
import { hasPermission } from '../shared/Primitives';
import { Icon } from '../Icon';
import type { InterestMethod, LoanScheduleEntry } from '../../types';

// ─── NBE Activation Gate (POPUP-12) ──────────────────────────────────────────
function MfiGateBanner({ action }: { action: string }) {
  return (
    <div style={{ background: 'var(--ink-1)', border: '1px solid var(--signal-warn)', borderRadius: 8, padding: 32, textAlign: 'center', marginBottom: 24 }}>
      <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(255,171,0,0.1)', color: 'var(--signal-warn)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: 24 }}>🏛️</div>
      <h3 style={{ color: 'var(--text-0)', fontSize: 18, marginBottom: 8 }}>NBE License Required</h3>
      <p style={{ color: 'var(--text-2)', fontSize: 13, maxWidth: 440, margin: '0 auto 16px' }}>
        <strong>{action}</strong> is gated on Microfinance Institution authorization from the National Bank of Ethiopia.
        This feature will become available once the System Administrator activates the NBE license flag in Platform Settings.
      </p>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-3)', background: 'var(--ink-2)', padding: '6px 12px', borderRadius: 4, display: 'inline-block' }}>
        FR-16.5 · ADR-030 · POPUP-12
      </div>
    </div>
  );
}

// ─── Interest Calculator ──────────────────────────────────────────────────────
function schedulePreview(amount: number, rate: number, term: number, method: InterestMethod) {
  const monthlyRate = rate / 100 / 12;
  let balance = amount;
  let totalInterest = 0;
  for (let i = 0; i < term; i++) {
    const principal = amount / term;
    const interest = method === 'FLAT' ? amount * monthlyRate : balance * monthlyRate;
    totalInterest += interest;
    balance -= principal;
  }
  return { totalInterest: parseFloat(totalInterest.toFixed(2)), totalPayable: amount + parseFloat(totalInterest.toFixed(2)), monthlyPayment: parseFloat(((amount / term) + totalInterest / term).toFixed(2)) };
}

// ─── Savings View ─────────────────────────────────────────────────────────────
export function SavingsView() {
  const { state, currentUser, dispatch, language } = useContext(StateContext)!;
  const [depositAmt, setDepositAmt] = useState('');
  const [withdrawAmt, setWithdrawAmt] = useState('');
  const [activeAction, setActiveAction] = useState<null | 'deposit' | 'withdraw'>(null);

  if (!hasPermission(currentUser, 'view_savings')) return <Forbidden />;

  const account = (state.savingsAccounts || []).find(a => a.memberId === currentUser.id);
  const txs = (state.savingsTransactions || []).filter(t => t.memberId === currentUser.id).reverse();

  const handleDeposit = () => {
    const amt = parseFloat(depositAmt);
    if (isNaN(amt) || amt <= 0) return;
    dispatch({ type: 'DEPOSIT_SAVINGS', memberId: currentUser.id, amount: amt, chapaRef: 'SIM-' + Date.now() });
    setDepositAmt('');
    setActiveAction(null);
  };

  const handleWithdraw = () => {
    const amt = parseFloat(withdrawAmt);
    if (isNaN(amt) || amt <= 0) return;
    dispatch({ type: 'WITHDRAW_SAVINGS', memberId: currentUser.id, amount: amt, chapaRef: 'SIM-' + Date.now() });
    setWithdrawAmt('');
    setActiveAction(null);
  };

  return (
    <div className="lv-page">
      <PageHeader
        eyebrow={t('Microfinance · Savings', language)}
        title={t('My Savings Account', language)}
        lede={t('Earn 5% per annum on your balance. Deposits and withdrawals are processed instantly via Chapa.', language)}
      />

      {!state.mfiActive && <MfiGateBanner action="Savings operations" />}

      {account ? (
        <>
          <div className="lv-stat-grid" style={{ marginBottom: 24 }}>
            <Stat label="Current Balance" value={`${account.balance.toLocaleString()} ETB`} meta={`Status: ${account.status}`} />
            <Stat label="Account Number" value={account.id.toUpperCase()} meta="Lakeview Savings" />
            <Stat label="Interest Rate" value="5.0% p.a." meta="Credited monthly" />
            <Stat label="Last Transaction" value={account.lastTransactionAt ? relTime(account.lastTransactionAt) : 'None'} meta="Via Chapa" />
          </div>

          {state.mfiActive && (
            <div className="lv-card" style={{ marginBottom: 24 }}>
              <div className="lv-card-header"><h2 className="lv-card-title">{t('Transactions', language)}</h2>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="lv-btn lv-btn-sm" onClick={() => setActiveAction(activeAction === 'deposit' ? null : 'deposit')} style={{ background: 'rgba(0,230,118,0.1)', color: '#00e676', border: '1px solid rgba(0,230,118,0.3)' }}>
                    <Icon name="check" size={12} /> {t('Deposit', language)}
                  </button>
                  <button className="lv-btn lv-btn-sm secondary" onClick={() => setActiveAction(activeAction === 'withdraw' ? null : 'withdraw')}>
                    <Icon name="arrow" size={12} /> {t('Withdraw', language)}
                  </button>
                </div>
              </div>

              {activeAction === 'deposit' && (
                <div className="lv-card-body" style={{ borderBottom: '1px solid var(--line-soft)', display: 'flex', gap: 12, alignItems: 'flex-end' }}>
                  <div className="lv-field" style={{ flex: 1 }}>
                    <label className="lv-label">{t('Deposit Amount (ETB)', language)}</label>
                    <input className="lv-input" type="number" min={100} placeholder="e.g. 5000" value={depositAmt} onChange={e => setDepositAmt(e.target.value)} />
                  </div>
                  <button className="lv-btn" onClick={handleDeposit} style={{ marginBottom: 1, background: '#00e676', color: '#000', borderColor: '#00e676' }}>
                    {t('Confirm Deposit via Chapa', language)}
                  </button>
                </div>
              )}

              {activeAction === 'withdraw' && (
                <div className="lv-card-body" style={{ borderBottom: '1px solid var(--line-soft)', display: 'flex', gap: 12, alignItems: 'flex-end' }}>
                  <div className="lv-field" style={{ flex: 1 }}>
                    <label className="lv-label">{t('Withdrawal Amount (ETB)', language)} — Max: {account.balance.toLocaleString()} ETB</label>
                    <input className="lv-input" type="number" min={100} max={account.balance} placeholder="e.g. 2000" value={withdrawAmt} onChange={e => setWithdrawAmt(e.target.value)} />
                  </div>
                  <button className="lv-btn secondary" onClick={handleWithdraw} style={{ marginBottom: 1 }}>
                    {t('Confirm Withdrawal via Chapa', language)}
                  </button>
                </div>
              )}

              <div style={{ padding: 0 }}>
                {txs.length === 0 ? (
                  <div className="lv-empty"><div className="lv-empty-title">{t('No transactions yet', language)}</div></div>
                ) : (
                  <table className="lv-table">
                    <thead><tr><th>{t('Date', language)}</th><th>{t('Type', language)}</th><th>{t('Amount', language)}</th><th>{t('Note', language)}</th></tr></thead>
                    <tbody>
                      {txs.map(tx => (
                        <tr key={tx.id}>
                          <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{new Date(tx.postedAt).toLocaleDateString()}</td>
                          <td>
                            <span className={`lv-badge ${tx.type === 'DEPOSIT' || tx.type === 'INTEREST_CREDIT' ? 'ok' : 'warn'}`}>
                              {tx.type.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: tx.type === 'WITHDRAWAL' ? 'var(--signal-err)' : 'var(--signal-ok)' }}>
                            {tx.type === 'WITHDRAWAL' ? '-' : '+'}{tx.amount.toLocaleString()} ETB
                          </td>
                          <td style={{ color: 'var(--text-2)', fontSize: 12 }}>{tx.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="lv-card">
          <div className="lv-card-body" style={{ textAlign: 'center', padding: 48 }}>
            <div style={{ fontSize: 40, marginBottom: 16 }}>💰</div>
            <h3 style={{ color: 'var(--text-0)', marginBottom: 8 }}>{t('No Savings Account Yet', language)}</h3>
            <p style={{ color: 'var(--text-2)', fontSize: 13 }}>{t('Your savings account will be created automatically upon first deposit when the NBE license is activated.', language)}</p>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Loans View ───────────────────────────────────────────────────────────────
export function LoansView() {
  const { state, currentUser, dispatch, language } = useContext(StateContext)!;
  const [showApply, setShowApply] = useState(false);
  const [form, setForm] = useState({ amount: 10000, rate: 18, method: 'DECLINING_BALANCE' as InterestMethod, term: 12, purpose: '' });
  const [expandedLoan, setExpandedLoan] = useState<string | null>(null);

  if (!hasPermission(currentUser, 'view_loans')) return <Forbidden />;

  const myLoans = (state.loans || []).filter(l => l.memberId === currentUser.id);
  const preview = schedulePreview(form.amount, form.rate, form.term, form.method);

  const handleApply = () => {
    if (!form.purpose.trim()) return;
    dispatch({ type: 'APPLY_LOAN', memberId: currentUser.id, amount: form.amount, interestRatePercent: form.rate, interestMethod: form.method, termMonths: form.term, purpose: form.purpose });
    setShowApply(false);
    setForm({ amount: 10000, rate: 18, method: 'DECLINING_BALANCE', term: 12, purpose: '' });
  };

  const handleRepay = (loanId: string, entry: LoanScheduleEntry) => {
    dispatch({ type: 'REPAY_LOAN', loanId, installmentNo: entry.installmentNo, amount: entry.totalDue, chapaRef: 'SIM-REPAY-' + Date.now() });
  };

  const statusColor: Record<string, string> = {
    PENDING_ASSESSMENT: 'warn', ASSESSED: 'info', APPROVED: 'info', ACTIVE: 'ok', REPAID: 'neutral', DEFAULTED: 'err', REJECTED: 'err'
  };

  return (
    <div className="lv-page">
      <PageHeader
        eyebrow={t('Microfinance · Loans', language)}
        title={t('My Loans', language)}
        lede={t('Apply for a loan with flat, declining balance, or EIR interest method. All disbursements are via Chapa.', language)}
      />

      {!state.mfiActive && <MfiGateBanner action="Loan applications and repayments" />}

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        {state.mfiActive && (
          <button className="lv-btn" onClick={() => setShowApply(!showApply)}>
            <Icon name="check" size={12} /> {t('Apply for a Loan', language)}
          </button>
        )}
      </div>

      {/* Loan Application Form */}
      {showApply && (
        <div className="lv-card" style={{ marginBottom: 24 }}>
          <div className="lv-card-header"><h2 className="lv-card-title">{t('Loan Application Wizard', language)}</h2></div>
          <div className="lv-card-body">
            <div className="lv-grid-2">
              <div>
                <div className="lv-grid-2">
                  <div className="lv-field">
                    <label className="lv-label">{t('Loan Amount (ETB)', language)}</label>
                    <input className="lv-input" type="number" min={1000} max={500000} value={form.amount} onChange={e => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} />
                  </div>
                  <div className="lv-field">
                    <label className="lv-label">{t('Interest Rate (% p.a.)', language)}</label>
                    <input className="lv-input" type="number" min={5} max={30} step={0.5} value={form.rate} onChange={e => setForm({ ...form, rate: parseFloat(e.target.value) || 0 })} />
                  </div>
                </div>
                <div className="lv-grid-2">
                  <div className="lv-field">
                    <label className="lv-label">{t('Interest Method', language)}</label>
                    <select className="lv-select" value={form.method} onChange={e => setForm({ ...form, method: e.target.value as InterestMethod })}>
                      <option value="FLAT">Flat Rate</option>
                      <option value="DECLINING_BALANCE">Declining Balance</option>
                      <option value="EIR">Effective Interest Rate (EIR)</option>
                    </select>
                  </div>
                  <div className="lv-field">
                    <label className="lv-label">{t('Term (months)', language)}</label>
                    <input className="lv-input" type="number" min={1} max={60} value={form.term} onChange={e => setForm({ ...form, term: parseInt(e.target.value) || 1 })} />
                  </div>
                </div>
                <div className="lv-field">
                  <label className="lv-label">{t('Purpose of Loan', language)}</label>
                  <input className="lv-input" placeholder={t('e.g. Business Working Capital, Education, Home Improvement', language)} value={form.purpose} onChange={e => setForm({ ...form, purpose: e.target.value })} />
                </div>
                <button className="lv-btn" onClick={handleApply} disabled={!form.purpose.trim()} style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>
                  {t('Submit Application', language)} <Icon name="arrow" size={12} />
                </button>
              </div>

              {/* Live Calculator */}
              <div style={{ background: 'var(--ink-2)', border: '1px solid var(--line)', borderRadius: 8, padding: 20 }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-3)', letterSpacing: 1.5, marginBottom: 16 }}>REPAYMENT PROJECTION</div>
                <dl className="lv-kv">
                  <dt>{t('Principal', language)}</dt><dd className="mono">{form.amount.toLocaleString()} ETB</dd>
                  <dt>{t('Total Interest', language)}</dt><dd className="mono" style={{ color: 'var(--signal-warn)' }}>{preview.totalInterest.toLocaleString()} ETB</dd>
                  <dt>{t('Total Payable', language)}</dt><dd className="mono" style={{ color: 'var(--text-0)', fontWeight: 600 }}>{preview.totalPayable.toLocaleString()} ETB</dd>
                  <dt>{t('Monthly Installment', language)}</dt><dd className="mono" style={{ color: 'var(--accent)' }}>{preview.monthlyPayment.toLocaleString()} ETB</dd>
                  <dt>{t('Term', language)}</dt><dd>{form.term} {t('months', language)}</dd>
                  <dt>{t('Method', language)}</dt><dd>{form.method.replace(/_/g, ' ')}</dd>
                </dl>
                <div style={{ marginTop: 12, padding: '8px 12px', background: 'var(--ink-1)', borderRadius: 4, fontSize: 11, color: 'var(--text-2)' }}>
                  ⚡ Disbursement via Chapa to your registered account once approved.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Existing Loans */}
      {myLoans.length === 0 ? (
        <div className="lv-card">
          <div className="lv-card-body" style={{ textAlign: 'center', padding: 48 }}>
            <div style={{ fontSize: 40, marginBottom: 16 }}>📋</div>
            <h3 style={{ color: 'var(--text-0)', marginBottom: 8 }}>{t('No Loans Yet', language)}</h3>
            <p style={{ color: 'var(--text-2)', fontSize: 13 }}>{t('Apply for a loan above to get started. All repayments processed via Chapa.', language)}</p>
          </div>
        </div>
      ) : (
        myLoans.map(loan => {
          const paid = loan.schedule.filter(s => s.status === 'PAID').length;
          const nextDue = loan.schedule.find(s => s.status === 'PENDING');
          const progress = loan.schedule.length > 0 ? (paid / loan.schedule.length) * 100 : 0;
          return (
            <div key={loan.id} className="lv-card" style={{ marginBottom: 16 }}>
              <div className="lv-card-header" style={{ cursor: 'pointer' }} onClick={() => setExpandedLoan(expandedLoan === loan.id ? null : loan.id)}>
                <div>
                  <h2 className="lv-card-title" style={{ marginBottom: 4 }}>{loan.purpose}</h2>
                  <div style={{ fontSize: 12, color: 'var(--text-2)' }}>{loan.amount.toLocaleString()} ETB · {loan.interestMethod.replace(/_/g, ' ')} · {loan.termMonths}mo · {loan.interestRatePercent}% p.a.</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className={`lv-badge ${statusColor[loan.status] ?? 'neutral'}`}>{loan.status.replace(/_/g, ' ')}</span>
                  <Icon name={expandedLoan === loan.id ? 'close' : 'arrow'} size={14} />
                </div>
              </div>

              <div className="lv-card-body">
                <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', marginBottom: 12 }}>
                  <div><div style={{ fontSize: 11, color: 'var(--text-3)' }}>TOTAL REPAID</div><div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--signal-ok)' }}>{loan.totalRepaid.toLocaleString()} ETB</div></div>
                  <div><div style={{ fontSize: 11, color: 'var(--text-3)' }}>OUTSTANDING</div><div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--signal-warn)' }}>{(loan.amount - loan.totalRepaid).toLocaleString()} ETB</div></div>
                  <div><div style={{ fontSize: 11, color: 'var(--text-3)' }}>CREDIT SCORE</div><div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: loan.creditScore >= 700 ? 'var(--signal-ok)' : 'var(--signal-warn)' }}>{loan.creditScore}</div></div>
                  {nextDue && <div><div style={{ fontSize: 11, color: 'var(--text-3)' }}>NEXT DUE</div><div style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{nextDue.totalDue.toLocaleString()} ETB · {relTime(nextDue.dueDate)}</div></div>}
                </div>

                {/* Progress bar */}
                <div style={{ background: 'var(--ink-2)', borderRadius: 4, height: 6, marginBottom: 16, overflow: 'hidden' }}>
                  <div style={{ background: 'var(--signal-ok)', height: '100%', width: `${progress}%`, transition: 'width 0.5s ease' }} />
                </div>

                {/* Repayment schedule */}
                {expandedLoan === loan.id && (
                  <table className="lv-table">
                    <thead>
                      <tr><th>#</th><th>{t('Due Date', language)}</th><th>{t('Principal', language)}</th><th>{t('Interest', language)}</th><th>{t('Total Due', language)}</th><th>{t('Status', language)}</th><th></th></tr>
                    </thead>
                    <tbody>
                      {loan.schedule.map(entry => (
                        <tr key={entry.installmentNo}>
                          <td className="mono">{entry.installmentNo}</td>
                          <td>{new Date(entry.dueDate).toLocaleDateString()}</td>
                          <td className="mono">{entry.principal.toLocaleString()} ETB</td>
                          <td className="mono" style={{ color: 'var(--signal-warn)' }}>{entry.interest.toLocaleString()} ETB</td>
                          <td className="mono" style={{ fontWeight: 600 }}>{entry.totalDue.toLocaleString()} ETB</td>
                          <td><span className={`lv-badge ${entry.status === 'PAID' ? 'ok' : entry.status === 'OVERDUE' ? 'err' : 'neutral'}`}>{entry.status}</span></td>
                          <td>
                            {entry.status === 'PENDING' && loan.status === 'ACTIVE' && state.mfiActive && (
                              <button className="lv-btn lv-btn-sm" onClick={() => handleRepay(loan.id, entry)} style={{ background: '#00e676', color: '#000', borderColor: '#00e676' }}>
                                Pay via Chapa
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

// ─── Admin: Loan Origination Queue ────────────────────────────────────────────
export function LoanOriginationQueue() {
  const { state, currentUser, dispatch, language } = useContext(StateContext)!;
  const [selectedLoanId, setSelectedLoanId] = useState<string | null>(null);
  const [notes, setNotes] = useState('');

  if (!hasPermission(currentUser, 'manage_loans')) return <Forbidden />;

  const pendingLoans = (state.loans || []).filter(l => l.status === 'PENDING_ASSESSMENT');
  const allLoans = (state.loans || []).sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime());

  const selectedLoan = allLoans.find(l => l.id === selectedLoanId);

  const decide = (decision: 'APPROVE' | 'REJECT') => {
    if (!selectedLoanId || !notes.trim()) return;
    dispatch({ type: 'ASSESS_LOAN', loanId: selectedLoanId, assessorId: currentUser.id, decision, notes });
    setSelectedLoanId(null);
    setNotes('');
  };

  const statusColor: Record<string, string> = {
    PENDING_ASSESSMENT: 'warn', ASSESSED: 'info', APPROVED: 'info', ACTIVE: 'ok', REPAID: 'neutral', DEFAULTED: 'err', REJECTED: 'err', RESTRUCTURED: 'warn'
  };

  return (
    <div className="lv-page">
      <PageHeader
        eyebrow={t('Finance · Microfinance', language)}
        title={t('Loan Origination Queue', language)}
        lede={t('Review and approve loan applications. Approved loans are disbursed automatically via Chapa Unified API.', language)}
      />

      <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
        <div className="lv-card" style={{ display: 'inline-flex', padding: '8px 20px', gap: 8, alignItems: 'center', minWidth: 120 }}>
          <span style={{ fontSize: 24, fontWeight: 700, color: pendingLoans.length > 0 ? 'var(--signal-warn)' : 'var(--text-0)' }}>{pendingLoans.length}</span>
          <span style={{ fontSize: 12, color: 'var(--text-2)' }}>Pending Review</span>
        </div>
        <div className="lv-card" style={{ display: 'inline-flex', padding: '8px 20px', gap: 8, alignItems: 'center', minWidth: 120 }}>
          <span style={{ fontSize: 24, fontWeight: 700, color: 'var(--signal-ok)' }}>{(state.loans || []).filter(l => l.status === 'ACTIVE').length}</span>
          <span style={{ fontSize: 12, color: 'var(--text-2)' }}>Active Loans</span>
        </div>
        <div className="lv-card" style={{ display: 'inline-flex', padding: '8px 20px', gap: 8, alignItems: 'center', minWidth: 120 }}>
          <span style={{ fontSize: 24, fontWeight: 700, color: 'var(--accent)' }}>
            {(state.loans || []).reduce((s, l) => s + l.amount, 0).toLocaleString()} ETB
          </span>
          <span style={{ fontSize: 12, color: 'var(--text-2)' }}>Total Portfolio</span>
        </div>
      </div>

      <div className="lv-grid-2" style={{ alignItems: 'start' }}>
        <div className="lv-card">
          <div className="lv-card-header"><h2 className="lv-card-title">{allLoans.length} {t('Applications', language)}</h2></div>
          <div style={{ padding: 0 }}>
            {allLoans.length === 0 ? (
              <div className="lv-empty"><div className="lv-empty-title">No loan applications yet</div></div>
            ) : (
              <table className="lv-table">
                <thead>
                  <tr><th>{t('Member', language)}</th><th>{t('Amount', language)}</th><th>{t('Purpose', language)}</th><th>{t('Score', language)}</th><th>{t('Status', language)}</th></tr>
                </thead>
                <tbody>
                  {allLoans.map(loan => {
                    const member = state.users.find(u => u.id === loan.memberId);
                    return (
                      <tr key={loan.id} style={{ cursor: 'pointer', background: selectedLoanId === loan.id ? 'var(--ink-2)' : 'transparent' }} onClick={() => setSelectedLoanId(selectedLoanId === loan.id ? null : loan.id)}>
                        <td>{member?.fullName ?? loan.memberId}</td>
                        <td className="mono" style={{ fontWeight: 600 }}>{loan.amount.toLocaleString()} ETB</td>
                        <td style={{ color: 'var(--text-2)', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{loan.purpose}</td>
                        <td style={{ fontFamily: 'var(--font-mono)', color: loan.creditScore >= 700 ? 'var(--signal-ok)' : 'var(--signal-warn)' }}>{loan.creditScore}</td>
                        <td><span className={`lv-badge ${statusColor[loan.status] ?? 'neutral'}`}>{loan.status.replace(/_/g, ' ')}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Decision Panel */}
        <div className="lv-card">
          <div className="lv-card-header"><h2 className="lv-card-title">{selectedLoan ? t('Assessment Panel', language) : t('Select an application', language)}</h2></div>
          <div className="lv-card-body">
            {!selectedLoan ? (
              <div className="lv-empty"><div className="lv-empty-body">Click a loan application to review it here.</div></div>
            ) : (
              <>
                <dl className="lv-kv">
                  <dt>{t('Applicant', language)}</dt><dd>{state.users.find(u => u.id === selectedLoan.memberId)?.fullName}</dd>
                  <dt>{t('Amount Requested', language)}</dt><dd className="mono" style={{ fontWeight: 600 }}>{selectedLoan.amount.toLocaleString()} ETB</dd>
                  <dt>{t('Purpose', language)}</dt><dd>{selectedLoan.purpose}</dd>
                  <dt>{t('Term', language)}</dt><dd>{selectedLoan.termMonths} months</dd>
                  <dt>{t('Rate', language)}</dt><dd className="mono">{selectedLoan.interestRatePercent}% p.a. ({selectedLoan.interestMethod.replace(/_/g, ' ')})</dd>
                  <dt>{t('Credit Score', language)}</dt><dd className="mono" style={{ color: selectedLoan.creditScore >= 700 ? 'var(--signal-ok)' : 'var(--signal-warn)' }}>{selectedLoan.creditScore} / 900 (cold-start: 600)</dd>
                  <dt>{t('Applied', language)}</dt><dd>{relTime(selectedLoan.appliedAt)}</dd>
                  <dt>{t('Status', language)}</dt><dd><span className={`lv-badge ${statusColor[selectedLoan.status]}`}>{selectedLoan.status.replace(/_/g, ' ')}</span></dd>
                </dl>

                {selectedLoan.status === 'PENDING_ASSESSMENT' && (
                  <>
                    <div className="lv-field" style={{ marginTop: 16 }}>
                      <label className="lv-label">{t('Assessment Notes (required)', language)}</label>
                      <textarea className="lv-input" rows={3} placeholder="e.g. KYC verified, income confirmed via bank statement..." value={notes} onChange={e => setNotes(e.target.value)} style={{ resize: 'vertical' }} />
                    </div>
                    <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
                      <button className="lv-btn" onClick={() => decide('APPROVE')} disabled={!notes.trim()} style={{ flex: 1, justifyContent: 'center', background: 'var(--signal-ok)', borderColor: 'var(--signal-ok)', color: '#fff' }}>
                        <Icon name="check" size={12} /> {t('Approve', language)}
                      </button>
                      <button className="lv-btn secondary" onClick={() => decide('REJECT')} disabled={!notes.trim()} style={{ flex: 1, justifyContent: 'center' }}>
                        <Icon name="close" size={12} /> {t('Reject', language)}
                      </button>
                    </div>
                  </>
                )}

                {selectedLoan.assessmentNotes && (
                  <div style={{ marginTop: 16, padding: 12, background: 'var(--ink-2)', borderRadius: 4, fontSize: 12, color: 'var(--text-2)' }}>
                    <strong style={{ color: 'var(--text-1)' }}>Assessment Notes:</strong> {selectedLoan.assessmentNotes}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
