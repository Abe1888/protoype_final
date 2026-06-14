import React, { useMemo, useState } from 'react';
import QRCode from 'react-qr-code';
import { Icon } from './Icon';

interface WizardStep {
  id: string;
  step_key: string;
  step_order: number;
  title: string;
  description: string;
  validation_type: string;
  validation_source: string;
}

interface AccountSetupWizardProps {
  role: string;
  onCompleted: () => void;
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

export function AccountSetupWizard({ role, onCompleted }: AccountSetupWizardProps) {
  // Define simulated steps based on role
  const steps: WizardStep[] = useMemo(() => {
    if (role === 'SUPER_ADMIN') {
      return [
        { id: '1', step_key: 'PROFILE_COMPLETION', step_order: 1, title: 'Complete Profile', description: 'Ensure your legal name and contact details are correct.', validation_type: 'FORM', validation_source: 'User Input' },
        { id: '2', step_key: 'PHONE_OTP_VERIFY', step_order: 2, title: 'Verify Phone', description: 'Verify your phone number via SMS OTP.', validation_type: 'OTP', validation_source: 'SMS Gateway' },
        { id: '3', step_key: 'TOTP_ENROLL', step_order: 3, title: 'Enroll Authenticator', description: 'Set up an authenticator app for MFA.', validation_type: 'TOTP', validation_source: 'Authenticator App' },
        { id: '4', step_key: 'SYSTEM_CONFIG_BOOTSTRAP', step_order: 4, title: 'Bootstrap Settings', description: 'Acknowledge system bootstrap and policy.', validation_type: 'POLICY', validation_source: 'Legal Acknowledgment' },
      ];
    } else {
      return [
        { id: '1', step_key: 'PROFILE_COMPLETION', step_order: 1, title: 'Complete Profile', description: 'Ensure your legal name and contact details are correct.', validation_type: 'FORM', validation_source: 'User Input' },
        { id: '2', step_key: 'IDENTITY_DOC_UPLOAD', step_order: 2, title: 'Upload ID Document', description: 'Upload your National ID or Passport for KYC verification.', validation_type: 'DOC_UPLOAD', validation_source: 'Fayda Registry' },
        { id: '3', step_key: 'CONSENT_DATA_POLICY', step_order: 3, title: 'Data Consent', description: 'Agree to our data processing and storage policies.', validation_type: 'POLICY', validation_source: 'Legal Acknowledgment' },
      ];
    }
  }, [role]);

  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const step = steps[currentStepIndex];
  const completedSteps = steps.slice(0, currentStepIndex).map(s => s.step_key);

  const [code,         setCode]         = useState(step?.validation_type === 'OTP' || step?.validation_type === 'TOTP' ? '123456' : '');
  const [reference,    setReference]    = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [busy,         setBusy]         = useState(false);
  const [message,      setMessage]      = useState('');

  // Form states (auto-filled for prototype)
  const [profileName, setProfileName] = useState(role === 'SUPER_ADMIN' ? 'Abebaw Tadesse' : 'Abebe Balcha');
  const [profileDob, setProfileDob] = useState('1990-01-01');
  const [profilePhone, setProfilePhone] = useState(role === 'SUPER_ADMIN' ? '+251911000001' : '+251911998877');
  const [profileBranch, setProfileBranch] = useState('Dessie');
  
  const [kycDocType, setKycDocType] = useState('NATIONAL_ID');
  const [faydaId, setFaydaId] = useState('123456789012');
  const [faydaVerified, setFaydaVerified] = useState(true);

  const totalSteps = steps.length;
  const progressPct = Math.min(100, (completedSteps.length / Math.max(totalSteps, 1)) * 100);

  const submit = async () => {
    if (!step) return;
    setBusy(true);
    setMessage('');
    try {
      // Simulate network verification
      await sleep(1000);
      
      if (currentStepIndex < steps.length - 1) {
        setCurrentStepIndex(currentStepIndex + 1);
        // Pre-fill next step
        const nextType = steps[currentStepIndex + 1].validation_type;
        setCode(nextType === 'OTP' || nextType === 'TOTP' ? '123456' : '');
        setReference(nextType === 'DOC_UPLOAD' ? 'DOC_FRONT_abc123' : '');
        setAcknowledged(nextType === 'POLICY' || nextType === 'ACK' ? true : false);
      } else {
        setCurrentStepIndex(steps.length); // complete
      }
    } finally {
      setBusy(false);
    }
  };

  // ── All steps complete ─────────────────────────────────────────────────────
  if (currentStepIndex >= steps.length) {
    return (
      <div className="setup-shell">
        <div className="setup-frame">
          <aside className="setup-rail">
            <div className="setup-brand">
              <div className="setup-brand-name">Lakeview</div>
              <div className="setup-brand-sub">Mandatory first-login setup</div>
            </div>
            <div className="setup-progress">
              <div className="setup-progress-head">
                <span>Progress</span>
                <strong>{completedSteps.length}/{totalSteps}</strong>
              </div>
              <div className="setup-meter"><span style={{ width: '100%' }} /></div>
            </div>
            <div className="setup-step-list">
              {completedSteps.map((key: string) => (
                <div className="setup-step done" key={key}>
                  <span>✓</span>
                  <div>
                    <strong>{formatKey(key)}</strong>
                    <small>Verified</small>
                  </div>
                </div>
              ))}
            </div>
          </aside>
          <main className="setup-main">
            <div className="setup-topline" style={{ color: 'var(--lv-success, #4caf50)' }}>Setup complete — access granted</div>
            <h1>Account setup complete</h1>
            <p className="setup-copy">All mandatory setup steps have been verified. Redirecting you to your dashboard…</p>
            <button className="setup-primary" onClick={onCompleted}>Continue to Dashboard</button>
          </main>
        </div>
      </div>
    );
  }

  // Check validity for standard submissions based on validation_type and internal states
  const isSubmitDisabled = () => {
    if (busy) return true;
    if (!step) return true;
    
    if (step.step_key === 'PROFILE_COMPLETION' || step.step_key === 'ACCOUNT_SECURITY') {
      return !(profileName.length > 2 && profileDob && profilePhone);
    }
    
    if (step.validation_type === 'OTP' || step.validation_type === 'TOTP') {
      return !/^\d{4,8}$/.test(code.trim());
    }
    
    if (step.validation_type === 'DOC_UPLOAD') {
      if (kycDocType === 'FAYDA' && !faydaVerified) return true;
      return reference.trim().length < 6;
    }
    
    if (['FORM', 'EMAIL', 'ACK', 'POLICY'].includes(step.validation_type)) {
      return !acknowledged;
    }
    
    return false;
  };

  // ── Wizard in progress ─────────────────────────────────────────────────────
  return (
    <div className="setup-shell">
      <div className="setup-frame">
        <aside className="setup-rail">
          <div className="setup-brand">
            <div className="setup-brand-name">Lakeview</div>
            <div className="setup-brand-sub">Mandatory first-login setup</div>
          </div>

          <div className="setup-progress">
            <div className="setup-progress-head">
              <span>Progress</span>
              <strong>{completedSteps.length}/{totalSteps}</strong>
            </div>
            <div className="setup-meter">
              <span style={{ width: `${progressPct}%` }} />
            </div>
          </div>

          <div className="setup-step-list">
            {completedSteps.map((key: string, index: number) => (
              <div className="setup-step done" key={key}>
                <span>{index + 1}</span>
                <div>
                  <strong>{formatKey(key)}</strong>
                  <small>Verified</small>
                </div>
              </div>
            ))}
            {step && (
              <div className="setup-step current">
                <span>{completedSteps.length + 1}</span>
                <div>
                  <strong>{step.title}</strong>
                  <small>Current step</small>
                </div>
              </div>
            )}
          </div>
        </aside>

        <main className="setup-main">
          <div className="setup-topline">Access locked until setup is complete</div>
          <h1>{step?.title ?? 'Account setup'}</h1>
          <p className="setup-copy">{step?.description ?? 'Complete the following verification steps.'}</p>

          {step && (
            <div className="setup-panel">
              <div className="setup-panel-title">
                <span>{step.validation_type}</span>
                <strong>{step.validation_source}</strong>
              </div>

              {/* 1. PROFILE COMPLETION */}
              {(step.step_key === 'PROFILE_COMPLETION' || step.step_key === 'ACCOUNT_SECURITY') && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
                  <label className="setup-field">
                    Full Legal Name
                    <input 
                      value={profileName} 
                      onChange={e => setProfileName(e.target.value)} 
                    />
                  </label>
                  <label className="setup-field">
                    Date of Birth
                    <input 
                      type="date" 
                      value={profileDob} 
                      onChange={e => setProfileDob(e.target.value)} 
                    />
                  </label>
                  <label className="setup-field">
                    Phone Number
                    <input 
                      value={profilePhone} 
                      onChange={e => setProfilePhone(e.target.value)} 
                    />
                  </label>
                  <label className="setup-check">
                    <input type="checkbox" checked={acknowledged} onChange={e => setAcknowledged(e.target.checked)} />
                    I confirm this information is accurate and matches my legal identity.
                  </label>
                </div>
              )}

              {/* 2. PHONE OTP VERIFICATION */}
              {step.step_key === 'PHONE_OTP_VERIFY' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
                  <div className="setup-callout setup-callout-warning" style={{ background: 'var(--ink-2)' }}>
                    <Icon name="device" size={18} />
                    <div>
                      <strong>SMS Sent</strong>
                      <span>A verification code has been sent to your registered phone number.</span>
                    </div>
                  </div>
                  <label className="setup-field">
                    Verification code
                    <input
                      value={code}
                      onChange={e => setCode(e.target.value)}
                      inputMode="numeric"
                      style={{ letterSpacing: '4px', textAlign: 'center', fontSize: '18px' }}
                    />
                  </label>
                </div>
              )}

              {/* 3. TOTP ENROLLMENT */}
              {(step.step_key === 'MFA_TOTP_ENROLL' || step.step_key === 'TOTP_ENROLL') && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'center', padding: '24px', background: 'var(--ink-2)', borderRadius: '8px', border: '1px solid var(--line)' }}>
                    <div style={{ padding: '16px', background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <QRCode value="otpauth://totp/Lakeview%20Digital%20Equb:MEMBER?secret=ABCDEFGHIJKLMNOP&issuer=Lakeview" size={130} />
                    </div>
                  </div>
                  <label className="setup-field">
                    Authenticator Code
                    <input
                      value={code}
                      onChange={e => setCode(e.target.value)}
                      inputMode="numeric"
                      style={{ letterSpacing: '4px', textAlign: 'center', fontSize: '18px' }}
                    />
                  </label>
                </div>
              )}

              {/* 4. IDENTITY DOC UPLOAD (KYC) */}
              {step.step_key === 'IDENTITY_DOC_UPLOAD' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
                  <label className="setup-field">
                    Document Type
                    <select 
                      value={kycDocType} 
                      onChange={e => setKycDocType(e.target.value)} 
                      style={{ padding: '10px', borderRadius: '4px', border: '1px solid var(--line)', background: 'var(--ink-0)', color: 'var(--text-1)' }}
                    >
                      <option value="FAYDA">Fayda ID</option>
                      <option value="NATIONAL_ID">National ID / Kebele ID</option>
                      <option value="PASSPORT">Passport</option>
                    </select>
                  </label>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '16px', border: '1px solid var(--line)', borderRadius: '6px', background: 'var(--ink-0)' }}>
                    <label className="setup-field" style={{ margin: 0 }}>
                      Enter 12-digit Fayda ID
                      <input value={faydaId} onChange={e => setFaydaId(e.target.value)} />
                    </label>
                    <div className="setup-callout" style={{ background: 'var(--ink-2)', color: 'var(--lv-success, #4caf50)', margin: 0, padding: '12px' }}>
                      <Icon name="shield" size={18} />
                      <div>
                        <strong>Verified</strong>
                        <span>Fayda ID has been verified successfully.</span>
                      </div>
                    </div>
                  </div>

                  <label className="setup-field" style={{ marginTop: '12px' }}>
                    Document evidence reference
                    <input
                      value={reference}
                      onChange={e => setReference(e.target.value)}
                      readOnly
                      style={{ background: 'var(--ink-2)' }}
                    />
                  </label>
                </div>
              )}

              {/* 5. LEGAL ACKNOWLEDGMENTS */}
              {['CONSENT_DATA_POLICY', 'SYSTEM_CONFIG_BOOTSTRAP'].includes(step.step_key) && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
                  <div className="setup-callout" style={{ background: 'var(--ink-2)' }}>
                    <Icon name="shield" size={18} />
                    <div>
                      <strong>Mandatory Acknowledgment</strong>
                      <span>By proceeding, you legally bind yourself to the policies stated above.</span>
                    </div>
                  </div>
                  <label className="setup-check" style={{ marginTop: '8px', padding: '16px', border: '1px solid var(--line)', borderRadius: '6px', background: 'var(--ink-1)' }}>
                    <input
                      type="checkbox"
                      checked={acknowledged}
                      onChange={e => setAcknowledged(e.target.checked)}
                    />
                    <span style={{ fontWeight: 500, color: 'var(--text-1)' }}>
                      I have read, understood, and accept the terms outlined for {formatKey(step.step_key)}.
                    </span>
                  </label>
                </div>
              )}

              <button
                className="setup-primary"
                disabled={isSubmitDisabled()}
                onClick={submit}
                style={{ width: '100%', marginTop: '12px' }}
              >
                {busy ? 'Verifying…' : 'Verify & Continue'}
              </button>

              {message && (
                <div className="setup-message" role="alert">{message}</div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function formatKey(key: string): string {
  return key.replace(/_/g, ' ').toLowerCase().replace(/^\w/, c => c.toUpperCase());
}
