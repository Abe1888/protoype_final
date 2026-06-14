import React, { useContext } from 'react';
import { StateContext } from '../../App';
import { t } from '../../lib/translations';
import { PageHeader, Forbidden } from '../shared/Primitives';
import { hasPermission } from '../shared/Primitives';
import { Icon } from '../Icon';

export function ChapaTransactionsView() {
  const { state, currentUser, language } = useContext(StateContext)!;
  
  if (!hasPermission(currentUser, 'view_manual_ops_dashboard')) {
    return <Forbidden />;
  }

  const txs = [...(state.chapaTransactions || [])].reverse();

  return (
    <div className="lv-page">
      <PageHeader 
        eyebrow={t('Finance · Chapa API', language)} 
        title={t('Chapa Transactions', language)} 
        lede={t('All automated financial transactions processed via the Unified API rail.', language)} 
      />
      <div className="lv-card">
        <div className="lv-card-header">
          <h2 className="lv-card-title">{txs.length} {t('transactions recorded', language)}</h2>
        </div>
        <div className="lv-card-body" style={{ padding: 0 }}>
          {txs.length === 0 ? (
            <div className="lv-empty">
              <div className="lv-empty-title">{t('No transactions yet', language)}</div>
              <div className="lv-empty-body">{t('Initiate a payment via Chapa to see it here.', language)}</div>
            </div>
          ) : (
            <table className="lv-table">
              <thead>
                <tr>
                  <th>{t('Timestamp', language)}</th>
                  <th>{t('Reference (tx_ref)', language)}</th>
                  <th>{t('Amount', language)}</th>
                  <th>{t('Status', language)}</th>
                  <th>{t('Method', language)}</th>
                </tr>
              </thead>
              <tbody>
                {txs.map(tx => (
                  <tr key={tx.id}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{new Date(tx.created_at).toLocaleString()}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{tx.tx_ref}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 600 }}>{tx.verified_amount > 0 ? `${tx.verified_amount.toLocaleString()} ETB` : '-'}</td>
                    <td>
                      <span className="lv-badge" style={{
                        background: tx.chapa_status === 'success' ? 'rgba(0,230,118,0.1)' : tx.chapa_status === 'pending' ? 'rgba(255,171,0,0.1)' : 'rgba(239,68,68,0.1)',
                        color: tx.chapa_status === 'success' ? '#00e676' : tx.chapa_status === 'pending' ? '#ffab00' : '#ef4444'
                      }}>
                        {tx.chapa_status.toUpperCase()}
                      </span>
                    </td>
                    <td>{tx.payment_method || 'N/A'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

export function WebhookEventsQueue() {
  const { state, currentUser, language } = useContext(StateContext)!;
  
  if (!hasPermission(currentUser, 'view_manual_ops_dashboard')) {
    return <Forbidden />;
  }

  const hooks = [...(state.webhookEvents || [])].reverse();

  return (
    <div className="lv-page">
      <PageHeader 
        eyebrow={t('System · Chapa API', language)} 
        title={t('Webhook Event Queue', language)} 
        lede={t('Log of asynchronous notifications from Chapa. Unverified webhooks are quarantined.', language)} 
      />
      <div className="lv-card">
        <div className="lv-card-header">
          <h2 className="lv-card-title">{hooks.length} {t('events received', language)}</h2>
        </div>
        <div className="lv-card-body" style={{ padding: 0 }}>
          {hooks.length === 0 ? (
            <div className="lv-empty">
              <div className="lv-empty-title">{t('No webhooks received', language)}</div>
              <div className="lv-empty-body">{t('Events will appear here when pushed from Chapa.', language)}</div>
            </div>
          ) : (
            <table className="lv-table">
              <thead>
                <tr>
                  <th>{t('Timestamp', language)}</th>
                  <th>{t('Event Type', language)}</th>
                  <th>{t('Transaction Ref', language)}</th>
                  <th>{t('Validation', language)}</th>
                  <th>{t('Status', language)}</th>
                </tr>
              </thead>
              <tbody>
                {hooks.map(hook => (
                  <tr key={hook.id} style={{ opacity: hook.quarantined ? 0.6 : 1 }}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{new Date(hook.received_at).toLocaleString()}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{hook.event_type}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{hook.tx_ref}</td>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: hook.signature_valid ? '#00e676' : '#ef4444', fontSize: 12, fontWeight: 500 }}>
                        <Icon name={hook.signature_valid ? 'check' : 'close'} size={14} />
                        {hook.signature_valid ? 'HMAC OK' : 'INVALID'}
                      </span>
                    </td>
                    <td>
                      {hook.quarantined ? (
                        <span className="lv-badge warn">QUARANTINED: {hook.quarantine_reason}</span>
                      ) : (
                        <span className="lv-badge ok">PROCESSED</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
