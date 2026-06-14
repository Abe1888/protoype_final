import React, { useState, useEffect, useContext } from 'react';
import { StateContext } from '../../App';
import { t } from '../../lib/translations';
import { generateChecksum } from '../../lib/clientRuntime';
import { Icon } from '../Icon';

interface ChapaCheckoutFlowProps {
  intentId: string;
  txRef: string;
  amount: number;
  onClose: () => void;
}

export function ChapaCheckoutFlow({ intentId, txRef, amount, onClose }: ChapaCheckoutFlowProps) {
  const { dispatch, language, currentUser } = useContext(StateContext)!;
  
  // States: 'redirecting' -> 'checkout' -> 'processing' -> 'success' | 'failed'
  const [step, setStep] = useState<'redirecting' | 'checkout' | 'processing' | 'success' | 'failed'>('redirecting');
  const [paymentMethod, setPaymentMethod] = useState<string>('telebirr');
  const [phone, setPhone] = useState(currentUser.phone || '');

  const PAYMENT_METHODS = [
    { id: 'telebirr', name: 'Telebirr', type: 'mobile' },
    { id: 'cbebirr', name: 'CBE Birr', type: 'mobile' },
    { id: 'mpesa', name: 'Safaricom M-Pesa', type: 'mobile' },
    { id: 'boa', name: 'Bank of Abyssinia', type: 'bank' },
    { id: 'cbe', name: 'Commercial Bank', type: 'bank' },
    { id: 'awash', name: 'Awash Bank', type: 'bank' },
    { id: 'dashen', name: 'Dashen Bank', type: 'bank' },
    { id: 'coop', name: 'Coop Bank of Oromia', type: 'bank' },
    { id: 'amhara', name: 'Amhara Bank', type: 'bank' },
    { id: 'wegagen', name: 'Wegagen Bank', type: 'bank' },
    { id: 'card', name: 'Debit / Credit Card', type: 'card' },
  ];

  // Simulate redirect
  useEffect(() => {
    if (step === 'redirecting') {
      const timer = setTimeout(() => setStep('checkout'), 1500);
      return () => clearTimeout(timer);
    }
  }, [step]);

  const handlePay = () => {
    setStep('processing');
    
    // Simulate backend verification & webhook loop after a delay
    setTimeout(() => {
      // 1. Simulate the webhook arriving first (non-authoritative)
      dispatch({
        type: 'SIMULATE_CHAPA_WEBHOOK',
        payload: {
          event: 'charge.success',
          tx_ref: txRef,
          status: 'success',
          amount: amount.toString(),
          currency: 'ETB'
        },
        isValidSignature: true
      });

      // 2. Simulate the server polling /transaction/verify/{tx_ref} (Authoritative)
      dispatch({
        type: 'VERIFY_CHAPA_TX',
        tx_ref: txRef,
        payload: {
          status: 'success',
          amount: amount.toString(),
          currency: 'ETB',
          charge: (amount * 0.015).toFixed(2), // Mock 1.5% charge
          reference: 'CHAPA-REF-' + generateChecksum().substring(0, 8).toUpperCase(),
          tx_ref: txRef,
          payment_method: paymentMethod,
          created_at: new Date().toISOString()
        }
      });

      setStep('success');
    }, 3000);
  };

  const handleFail = () => {
    setStep('processing');
    setTimeout(() => {
      dispatch({
        type: 'VERIFY_CHAPA_TX',
        tx_ref: txRef,
        payload: {
          status: 'failed',
          amount: '0',
          currency: 'ETB',
          tx_ref: txRef
        }
      });
      setStep('failed');
    }, 2000);
  };

  return (
    <div className="lv-modal-backdrop" style={{ zIndex: 9999 }}>
      <div className="lv-modal" style={{ maxWidth: 420, padding: 0, overflow: 'hidden' }}>
        
        {/* Chapa Header */}
        <div style={{ background: '#0a101d', padding: '24px 32px', borderBottom: '1px solid #1a2235', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ color: '#00e676', fontWeight: 700, fontSize: 18, letterSpacing: 1 }}>CHAPA</div>
            <div style={{ color: '#8892b0', fontSize: 11, marginTop: 4 }}>SECURE CHECKOUT</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ color: '#8892b0', fontSize: 11 }}>Payable Amount</div>
            <div style={{ color: '#fff', fontSize: 20, fontWeight: 600 }}>{amount.toLocaleString()} ETB</div>
          </div>
        </div>

        <div style={{ padding: 32, background: '#111827', color: '#e2e8f0', minHeight: 350 }}>
          
          {step === 'redirecting' && (
            <div style={{ textAlign: 'center', paddingTop: 40 }}>
              <div className="lv-spinner" style={{ borderColor: '#00e676', borderRightColor: 'transparent', width: 32, height: 32, margin: '0 auto' }}></div>
              <p style={{ marginTop: 24, fontSize: 14, color: '#9ca3af' }}>Connecting to Chapa Unified API...</p>
            </div>
          )}

          {step === 'checkout' && (
            <div className="animate-fade">
              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', fontSize: 12, color: '#9ca3af', marginBottom: 8 }}>Select Payment Method</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {PAYMENT_METHODS.map(method => (
                    <label key={method.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 10px', background: paymentMethod === method.id ? '#1f2937' : '#111827', border: paymentMethod === method.id ? '1px solid #00e676' : '1px solid #374151', borderRadius: 8, cursor: 'pointer' }}>
                      <input type="radio" checked={paymentMethod === method.id} onChange={() => setPaymentMethod(method.id)} style={{ accentColor: '#00e676', flexShrink: 0 }} />
                      <span style={{ fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{method.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              {PAYMENT_METHODS.find(m => m.id === paymentMethod)?.type === 'mobile' && (
                <div style={{ marginBottom: 24 }}>
                  <label style={{ display: 'block', fontSize: 12, color: '#9ca3af', marginBottom: 8 }}>Mobile Phone Number</label>
                  <input type="text" value={phone} onChange={e => setPhone(e.target.value)} style={{ width: '100%', background: '#1f2937', border: '1px solid #374151', padding: 12, borderRadius: 8, color: '#fff' }} />
                </div>
              )}
              {PAYMENT_METHODS.find(m => m.id === paymentMethod)?.type === 'card' && (
                <div style={{ marginBottom: 24, display: 'grid', gap: 12 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, color: '#9ca3af', marginBottom: 8 }}>Card Number</label>
                    <input type="text" placeholder="0000 0000 0000 0000" style={{ width: '100%', background: '#1f2937', border: '1px solid #374151', padding: 12, borderRadius: 8, color: '#fff' }} />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: 12, color: '#9ca3af', marginBottom: 8 }}>Expiry</label>
                      <input type="text" placeholder="MM/YY" style={{ width: '100%', background: '#1f2937', border: '1px solid #374151', padding: 12, borderRadius: 8, color: '#fff' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: 12, color: '#9ca3af', marginBottom: 8 }}>CVV</label>
                      <input type="text" placeholder="123" style={{ width: '100%', background: '#1f2937', border: '1px solid #374151', padding: 12, borderRadius: 8, color: '#fff' }} />
                    </div>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: 12, marginTop: 32 }}>
                <button onClick={onClose} style={{ flex: 1, padding: 14, background: 'transparent', border: '1px solid #374151', color: '#fff', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}>Cancel</button>
                <button onClick={handlePay} style={{ flex: 2, padding: 14, background: '#00e676', border: 'none', color: '#000', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}>Pay {amount.toLocaleString()} ETB</button>
              </div>

              {/* Dev tool to simulate failure */}
              <div style={{ marginTop: 24, textAlign: 'center' }}>
                <button onClick={handleFail} style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: 12, cursor: 'pointer', textDecoration: 'underline' }}>Simulate Network Failure</button>
              </div>
            </div>
          )}

          {step === 'processing' && (
            <div style={{ textAlign: 'center', paddingTop: 40 }}>
              <div className="lv-spinner" style={{ borderColor: '#00e676', borderRightColor: 'transparent', width: 32, height: 32, margin: '0 auto' }}></div>
              <p style={{ marginTop: 24, fontSize: 14, color: '#9ca3af' }}>Processing payment with bank...</p>
              <p style={{ marginTop: 8, fontSize: 11, color: '#6b7280' }}>Do not close this window</p>
            </div>
          )}

          {step === 'success' && (
            <div className="animate-fade" style={{ textAlign: 'center', paddingTop: 20 }}>
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(0, 230, 118, 0.1)', color: '#00e676', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto', marginBottom: 24 }}>
                <Icon name="check" size={32} />
              </div>
              <h3 style={{ fontSize: 20, marginBottom: 8, color: '#fff' }}>Payment Successful</h3>
              <p style={{ color: '#9ca3af', fontSize: 14, marginBottom: 32 }}>Your transaction has been verified by Lakeview servers.</p>
              <button onClick={onClose} style={{ width: '100%', padding: 14, background: '#374151', border: 'none', color: '#fff', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}>Return to Dashboard</button>
            </div>
          )}

          {step === 'failed' && (
            <div className="animate-fade" style={{ textAlign: 'center', paddingTop: 20 }}>
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto', marginBottom: 24 }}>
                <Icon name="close" size={32} />
              </div>
              <h3 style={{ fontSize: 20, marginBottom: 8, color: '#fff' }}>Payment Failed</h3>
              <p style={{ color: '#9ca3af', fontSize: 14, marginBottom: 32 }}>We could not verify your transaction. Your account was not charged.</p>
              <button onClick={onClose} style={{ width: '100%', padding: 14, background: '#374151', border: 'none', color: '#fff', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}>Return to Dashboard</button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
