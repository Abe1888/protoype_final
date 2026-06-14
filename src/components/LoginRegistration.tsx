import React, { useState, useContext } from 'react';
import { User, Role, ROLE_LABELS } from '../types';
import { StateContext } from '../App';
import { t } from '../lib/translations';
import { Icon } from './Icon';
import { uid, nowISO } from '../lib/clientRuntime';

interface LoginRegistrationProps {
  onLoginSuccess: (userId: string, skipSetup: boolean) => void;
  onContinueAsGuest: () => void;
  onResetDatabaseSetup: () => void;
}

export function LoginRegistration({ onLoginSuccess, onContinueAsGuest, onResetDatabaseSetup }: LoginRegistrationProps) {
  const { state, dispatch, language } = useContext(StateContext)!;
  const [activeTab, setActiveTab] = useState<'signin' | 'register'>('signin');
  
  // Simulation control state
  const [simMode, setSimMode] = useState<'WITH_WIZARD' | 'DIRECT'>('WITH_WIZARD');

  // Sign in state
  const [phone, setPhone] = useState('admin@admin.com');
  const [password, setPassword] = useState('Password123!');
  const [errorMsg, setErrorMsg] = useState('');

  // Registration state - Multi-step wizard
  const [regStep, setRegStep] = useState<1 | 2 | 3>(1);
  const [regFullName, setRegFullName] = useState('Abebe Balcha');
  const [regFullNameAm, setRegFullNameAm] = useState('አበበ ባልቻ');
  const [regDob, setRegDob] = useState('1990-05-15');
  const [regGender, setRegGender] = useState('Male');
  
  const [regPhone, setRegPhone] = useState('+251911998877');
  const [regEmail, setRegEmail] = useState('abebe.b@example.com');
  const [regOccupation, setRegOccupation] = useState('Retail Merchant');
  const [regBoaAccount, setRegBoaAccount] = useState('1000998877665');
  
  const [regPassword, setRegPassword] = useState('SecurePass123!');
  const [successMsg, setSuccessMsg] = useState('');

  // Password visibility
  const [showPassword, setShowPassword] = useState(false);



  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!phone.trim()) {
      setErrorMsg(t('Phone number is required', language));
      return;
    }

    let matchedUser = state.users.find(
      u => u.phone === phone.trim() || u.phone.replace('+', '') === phone.trim().replace('+', '') || (u.email && u.email.toLowerCase() === phone.trim().toLowerCase())
    );

    // Master key fallback for prototype testing
    if (!matchedUser && phone.trim().toLowerCase() === 'admin@admin.com') {
      matchedUser = state.users.find(u => u.role === 'SUPER_ADMIN' || u.id === 'u_superadmin') || state.users[0];
    }

    if (matchedUser) {
      dispatch({ type: 'SET_USER', userId: matchedUser.id });
      onLoginSuccess(matchedUser.id, simMode === 'DIRECT');
    } else {
      setErrorMsg(t('User with this phone number not found. Please register.', language));
    }
  };

  // Move between registration steps with validation
  const nextStep = () => {
    setErrorMsg('');
    if (regStep === 1) {
      if (!regFullName.trim()) {
        setErrorMsg(t('Full Name is required', language));
        return;
      }
      setRegStep(2);
    } else if (regStep === 2) {
      if (!regPhone.startsWith('+251') || regPhone.length < 12) {
        setErrorMsg(t('Please enter a valid phone number in +251 format', language));
        return;
      }
      if (state.users.some(u => u.phone === regPhone.trim())) {
        setErrorMsg(t('A user with this phone number is already registered', language));
        return;
      }
      setRegStep(3);
    }
  };

  const prevStep = () => {
    setErrorMsg('');
    if (regStep > 1) {
      setRegStep((prev) => (prev - 1) as 1 | 2 | 3);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (regPassword.length < 10) {
      setErrorMsg(t('Password must be at least 10 characters long per NBE regulations', language));
      return;
    }

    const newUserId = uid('u_member');
    const newUser: User = {
      id: newUserId,
      fullName: regFullName,
      fullNameAm: regFullNameAm || undefined,
      phone: regPhone,
      email: regEmail || `${newUserId}@lakeviewequb.com`,
      role: 'MEMBER',
      lifecycle: 'PENDING_KYC',
      createdAt: nowISO(),
      boaAccount: regBoaAccount || undefined,
      occupation: regOccupation || undefined,
      passwordHash: regPassword, // Stored as plain in this prototype demo
    };

    // Dispatch registration and login sequentially to prevent backend race condition overwrites
    await dispatch({ type: 'REGISTER_USER', user: newUser });
    await dispatch({ type: 'SET_USER', userId: newUser.id });

    // Auto-create audit log entry & notify sequentially
    await dispatch({
      type: 'ADD_AUDIT',
      entry: {
        category: 'auth',
        actorId: newUser.id,
        actorRole: 'MEMBER',
        action: 'user_registration',
        targetType: 'user',
        targetId: newUser.id,
        metadata: { phone: newUser.phone, role: newUser.role },
        timestamp: nowISO(),
        severity: 'INFO',
      }
    });

    await dispatch({
      type: 'NOTIFY',
      userId: newUser.id,
      template: 'kyc_document_required',
      title: 'KYC Document Required',
      body: 'Welcome to Lakeview! To fully activate your membership, please upload your FAYDA National ID, Kebele ID, or Passport.',
    });

    setSuccessMsg(t('Registration successful! Launching your dashboard...', language));
    setTimeout(() => {
      onLoginSuccess(newUserId, simMode === 'DIRECT');
    }, 1200);
  };



  return (
    <div id="login-container" className="login-page-wrapper">
      <div className="login-card-layout">
        
        {/* Left Side: Brand & Value Prop */}
        <div className="login-hero-sidebar">
          {/* Glowing Diamond Divider */}
          <div style={{ position: 'absolute', right: -6, top: '50%', transform: 'translateY(-50%) rotate(45deg)', width: 12, height: 12, background: 'var(--accent)', boxShadow: '0 0 24px 8px rgba(200,169,106,0.4)', zIndex: 10, borderRadius: '2px' }} />
          
          <div className="login-brand" style={{ marginBottom: 40 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
              <span className="login-brand-name" style={{ fontSize: 28, fontWeight: 700, color: 'var(--text-0)', letterSpacing: '-0.5px' }}>Lakeview</span>
              <span style={{ width: 6, height: 6, background: 'var(--accent)', borderRadius: '50%', display: 'inline-block' }} />
            </div>
            <div className="login-brand-tagline" style={{ fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--text-3)', marginTop: 8, fontWeight: 600 }}>{t('Digital Equb · V1.0', language)}</div>
          </div>
          
          <div className="login-hero-marketing">
            <h2>{t('Cultural Continuity, Digital Trust', language)}</h2>
            <p>{t('Digitizing timesless Equb rotating savings with cryptographic fairness, manual failsafe reconciliation, and a structured legal framework.', language)}</p>
            
            <div className="bullet-feature">
              <Icon name="shield" size={16} />
              <div>
                <strong>{t('Permanent Failsafes', language)}</strong>
                <span>{t('All payments and identity verification processes have dedicated human reviewer workflows for robust reliability.', language)}</span>
              </div>
            </div>

            <div className="bullet-feature">
              <Icon name="ledger" size={16} />
              <div>
                <strong>{t('Enterprise Ledger', language)}</strong>
                <span>{t('Append-only financial logs tied with bank balance custody ensures zero coordinate manipulation risk.', language)}</span>
              </div>
            </div>
          </div>

          <div className="login-hero-footer">
            <span>Dessie · Bishoftu, Ethiopia</span>
            <span>Lakeview Digital Equb & Microfinance PLC</span>
          </div>
        </div>

        {/* Right Side: Form Panel */}
        <div className="login-form-panel">
          <div className="login-form-container">
            <div className="form-tabs-selector">
              <button 
                id="tab-signin"
                className={`tab-btn ${activeTab === 'signin' ? 'active' : ''}`}
                onClick={() => { setActiveTab('signin'); setErrorMsg(''); }}
              >
                {t('Sign In', language)}
              </button>
              <button 
                id="tab-register"
                className={`tab-btn ${activeTab === 'register' ? 'active' : ''}`}
                onClick={() => { setActiveTab('register'); setErrorMsg(''); setRegStep(1); }}
              >
                {t('Create Account', language)}
              </button>
            </div>

            {errorMsg && (
              <div id="error-banner" className="lv-notice err animate-fade">
                <div className="lv-notice-body">{errorMsg}</div>
              </div>
            )}

            {successMsg && (
              <div id="success-banner" className="lv-notice ok animate-fade">
                <div className="lv-notice-body">{successMsg}</div>
              </div>
            )}

            {/* TAB 1: Sign In */}
            {activeTab === 'signin' && (
              <form id="signin-form" onSubmit={handleSignIn} style={{ marginTop: 24 }}>


                {/* ── Fast Login Dropdown (Prototype Only) ── */}
                <div className="lv-field" style={{ marginBottom: 16 }}>
                  <label className="lv-label" style={{ fontSize: 10, letterSpacing: 1.5, textTransform: 'uppercase', color: 'var(--accent)' }}>{t('Available User Types / ፈጣን መግቢያ', language)}</label>
                  <select
                    className="lv-select"
                    style={{ background: 'var(--ink-2)', border: '1px solid var(--border)', height: 40, borderRadius: 6, color: 'var(--text-1)', width: '100%', padding: '0 12px' }}
                    onChange={(e) => {
                      const u = state.users.find(u => u.id === e.target.value);
                      if (u) {
                        setPhone(u.email || u.phone);
                        setPassword('Password123!');
                      }
                    }}
                    defaultValue="u_superadmin_01"
                  >
                    <optgroup label="Available Roles">
                      {Object.values(
                        state.users.reduce((acc, u) => {
                          if (!acc[u.role] && u.role !== 'GUEST') acc[u.role] = u;
                          return acc;
                        }, {} as Record<string, User>)
                      ).map(u => (
                        <option key={u.id} value={u.id}>{ROLE_LABELS[u.role] || u.role} ({u.fullName})</option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                <div className="lv-field" style={{ marginBottom: 24 }}>
                  <label className="lv-label" htmlFor="signin-phone" style={{ fontSize: 10, letterSpacing: 1.5, textTransform: 'uppercase', color: 'var(--text-3)' }}>{t('Phone Number / ስልክ ቁጥር', language)}</label>
                  <div style={{ position: 'relative' }}>
                    <div style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--accent)', display: 'flex' }}>
                      <Icon name="smartphone" size={16} />
                    </div>
                    <input
                      id="signin-phone"
                      type="text"
                      className="lv-input"
                      placeholder="admin@admin.com"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      style={{ paddingLeft: 46, height: 48, background: 'var(--ink-2)', border: '1px solid var(--border)', borderRadius: 8, width: '100%' }}
                    />
                  </div>
                </div>

                <div className="lv-field" style={{ marginBottom: 32 }}>
                  <label className="lv-label" htmlFor="signin-password" style={{ fontSize: 10, letterSpacing: 1.5, textTransform: 'uppercase', color: 'var(--text-3)' }}>{t('Password / የይለፍ ቃል', language)}</label>
                  <div style={{ position: 'relative' }}>
                    <div style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--accent)', display: 'flex' }}>
                      <Icon name="lock" size={16} />
                    </div>
                    <input
                      id="signin-password"
                      type={showPassword ? 'text' : 'password'}
                      className="lv-input"
                      placeholder="••••••••••••••"
                      autoComplete="current-password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      style={{ paddingLeft: 46, paddingRight: 46, height: 48, background: 'var(--ink-2)', border: '1px solid var(--border)', borderRadius: 8, letterSpacing: '4px', width: '100%' }}
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowPassword(!showPassword)}
                      style={{ position: 'absolute', right: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-2)', background: 'none', border: 'none', cursor: 'pointer', display: 'flex' }}
                    >
                      <Icon name="eye" size={16} />
                    </button>
                  </div>
                </div>

                <button id="btn-login-submit" type="submit" className="lv-btn" style={{ width: '100%', height: 48, borderRadius: 8, justifyContent: 'center', background: 'var(--accent)', color: '#111', fontWeight: 600, border: 'none', fontSize: 14 }}>
                  <Icon name="check" size={16} />
                  <span>{t('Sign In', language)}</span>
                </button>
              </form>
            )}

            {/* TAB 2: Register (Wizard Process) */}
            {activeTab === 'register' && (
              <div className="register-wizard-wrapper animate-fade" style={{ marginTop: 16 }}>
                
                {/* Steps Progress Header */}
                <div className="wizard-step-indicator">
                  <div className={`step-circle ${regStep >= 1 ? 'active' : ''}`}>
                    <span className="circle-num">1</span>
                    <span className="circle-label">IDENTITY</span>
                  </div>
                  <div className="step-connector-line" style={{ background: regStep >= 2 ? 'var(--accent)' : 'var(--line-soft)' }} />
                  <div className={`step-circle ${regStep >= 2 ? 'active' : ''}`}>
                    <span className="circle-num">2</span>
                    <span className="circle-label">CONTACT</span>
                  </div>
                  <div className="step-connector-line" style={{ background: regStep >= 3 ? 'var(--accent)' : 'var(--line-soft)' }} />
                  <div className={`step-circle ${regStep >= 3 ? 'active' : ''}`}>
                    <span className="circle-num">3</span>
                    <span className="circle-label">SECURITY</span>
                  </div>
                </div>

                <form id="register-wizard-form" onSubmit={handleRegister}>
                  {/* STEP 1: IDENTITY */}
                  {regStep === 1 && (
                    <div className="wizard-slide" style={{ minHeight: '190px' }}>
                      <div className="lv-field">
                        <label className="lv-label" htmlFor="reg-fullname">{t('Full Name (English) / ሙሉ ስም', language)} *</label>
                        <input
                          id="reg-fullname"
                          type="text"
                          className="lv-input"
                          placeholder="e.g. Abebe Balcha"
                          value={regFullName}
                          onChange={e => setRegFullName(e.target.value)}
                        />
                      </div>

                      <div className="lv-field">
                        <label className="lv-label" htmlFor="reg-fullnameam">{t('Full Name (Amharic) / ሙሉ ስም በአማርኛ', language)}</label>
                        <input
                          id="reg-fullnameam"
                          type="text"
                          className="lv-input"
                          placeholder="ምሳሌ፡ አበበ ባልቻ"
                          value={regFullNameAm}
                          onChange={e => setRegFullNameAm(e.target.value)}
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <div className="lv-field">
                          <label className="lv-label" htmlFor="reg-dob">{t('Date of Birth / ልደት', language)}</label>
                          <input
                            id="reg-dob"
                            type="date"
                            className="lv-input"
                            value={regDob}
                            onChange={e => setRegDob(e.target.value)}
                          />
                        </div>
                        <div className="lv-field">
                          <label className="lv-label" htmlFor="reg-gender">{t('Gender / ጾታ', language)}</label>
                          <select
                            id="reg-gender"
                            className="lv-select"
                            value={regGender}
                            onChange={e => setRegGender(e.target.value)}
                          >
                            <option value="Male">{t('Male', language)}</option>
                            <option value="Female">{t('Female', language)}</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 2: CONTACT */}
                  {regStep === 2 && (
                    <div className="wizard-slide animate-fade" style={{ minHeight: '190px' }}>
                      <p className="step-caption-text">Step 2: Enter secure contact & settlement channels.</p>
                      
                      <div className="lv-field">
                        <label className="lv-label" htmlFor="reg-phone">{t('Phone Number / ስልክ ቁጥር', language)} *</label>
                        <input
                          id="reg-phone"
                          type="text"
                          className="lv-input"
                          placeholder="+251911000000"
                          value={regPhone}
                          onChange={e => setRegPhone(e.target.value)}
                        />
                      </div>

                      <div className="lv-field">
                        <label className="lv-label" htmlFor="reg-email">{t('Email Address / ኢሜይል', language)}</label>
                        <input
                          id="reg-email"
                          type="email"
                          className="lv-input"
                          placeholder="abebe@example.com"
                          value={regEmail}
                          onChange={e => setRegEmail(e.target.value)}
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <div className="lv-field">
                          <label className="lv-label" htmlFor="reg-occupation">{t('Occupation / የሥራ ዓይነት', language)}</label>
                          <input
                            id="reg-occupation"
                            type="text"
                            className="lv-input"
                            placeholder="e.g. Retail Merchant"
                            value={regOccupation}
                            onChange={e => setRegOccupation(e.target.value)}
                          />
                        </div>

                        <div className="lv-field">
                          <label className="lv-label" htmlFor="reg-boaaccount">{t('Bank Account (BoA Escrow) / የባንክ ሂሳብ ቁጥር', language)}</label>
                          <input
                            id="reg-boaaccount"
                            type="text"
                            className="lv-input"
                            placeholder="e.g. 1000293847291"
                            value={regBoaAccount}
                            onChange={e => setRegBoaAccount(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 3: SECURITY & RECAP */}
                  {regStep === 3 && (
                    <div className="wizard-slide animate-fade" style={{ minHeight: '190px' }}>
                      
                      {/* Compact Summary Recap Box */}
                      <div className="recap-summary-box">
                        <div className="recap-header">{t('Verify Details Before Submitting', language)}</div>
                        <div className="recap-grid-info">
                          <div>
                            <span className="recap-key">{t('English Name', language)}:</span>
                            <span className="recap-val">{regFullName}</span>
                          </div>
                          <div>
                            <span className="recap-key">{t('Phone', language)}:</span>
                            <span className="recap-val">{regPhone}</span>
                          </div>
                          <div>
                            <span className="recap-key">{t('Amharic Name', language)}:</span>
                            <span className="recap-val">{regFullNameAm || 'N/A'}</span>
                          </div>
                          <div>
                            <span className="recap-key">{t('Email', language)}:</span>
                            <span className="recap-val text-truncate">{regEmail || 'Auto-generated'}</span>
                          </div>
                          <div>
                            <span className="recap-key">{t('DOB / Gender', language)}:</span>
                            <span className="recap-val">{regDob || 'N/A'} ({regGender})</span>
                          </div>
                          <div>
                            <span className="recap-key">{t('Bank Acc', language)}:</span>
                            <span className="recap-val text-truncate">{regBoaAccount || 'N/A'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="lv-field" style={{ marginTop: 10 }}>
                        <label className="lv-label" htmlFor="reg-password">{t('Choose Password / የይለፍ ቃል ፍጠር', language)} *</label>
                        <input
                          id="reg-password"
                          type="password"
                          className="lv-input"
                          placeholder="Minimum 10 characters"
                          value={regPassword}
                          onChange={e => setRegPassword(e.target.value)}
                        />
                      </div>
                    </div>
                  )}

                  {/* Navigation Button Block */}
                  <div className="wizard-navigation-actions" style={{ display: 'flex', gap: '10px', marginTop: 16 }}>
                    {regStep > 1 && (
                      <button
                        type="button"
                        id="btn-wizard-prev"
                        className="lv-btn secondary"
                        style={{ padding: '10px 16px' }}
                        onClick={prevStep}
                      >
                        {t('Back', language)}
                      </button>
                    )}
                    
                    {regStep < 3 ? (
                      <button
                        type="button"
                        id="btn-wizard-next"
                        className="lv-btn"
                        style={{ flex: 1, justifyContent: 'center' }}
                        onClick={nextStep}
                      >
                        <span>{t('Next Step', language)}</span>
                      </button>
                    ) : (
                      <button
                        type="submit"
                        id="btn-register-submit"
                        className="lv-btn"
                        style={{ flex: 1, justifyContent: 'center' }}
                      >
                        <Icon name="check" size={14} />
                        <span>{t('Register & Start KYC', language)}</span>
                      </button>
                    )}
                  </div>
                </form>
              </div>
            )}



            {/* ── Prototype Simulation Controls ── */}
            <div className="prototype-switch-section">
              <div className="prototype-switch-divider">
                <span>Simulation Settings</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'var(--ink-2)', padding: '12px', borderRadius: '6px', cursor: 'pointer', border: simMode === 'WITH_WIZARD' ? '1px solid var(--accent)' : '1px solid var(--line-soft)' }}>
                  <input type="radio" name="simMode" checked={simMode === 'WITH_WIZARD'} onChange={() => setSimMode('WITH_WIZARD')} style={{ accentColor: 'var(--accent)' }} />
                  <div>
                    <div style={{ fontSize: '13px', color: 'var(--text-1)', fontWeight: 500 }}>From User Login with Wizard</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-3)' }}>Logs in and shows the Account Setup Wizard (MFA, Policies).</div>
                  </div>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'var(--ink-2)', padding: '12px', borderRadius: '6px', cursor: 'pointer', border: simMode === 'DIRECT' ? '1px solid var(--accent)' : '1px solid var(--line-soft)' }}>
                  <input type="radio" name="simMode" checked={simMode === 'DIRECT'} onChange={() => setSimMode('DIRECT')} style={{ accentColor: 'var(--accent)' }} />
                  <div>
                    <div style={{ fontSize: '13px', color: 'var(--text-1)', fontWeight: 500 }}>From Direct User Login</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-3)' }}>Skips user setup wizard and jumps straight to the dashboard.</div>
                  </div>
                </label>
                <button type="button" onClick={onResetDatabaseSetup} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', background: 'var(--ink-1)', border: '1px solid var(--line-soft)', padding: '12px', borderRadius: '6px', cursor: 'pointer', color: 'var(--text-1)', fontSize: '13px', marginTop: '4px' }}>
                  <Icon name="device" size={14} />
                  <span>Restart from Database Config</span>
                </button>
              </div>
            </div>

          </div>
        </div>

      </div>

      <style>{`
        .login-page-wrapper {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          background-color: var(--ink-0);
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 80 80'%3E%3Cg fill='none' stroke='%23ffffff' stroke-width='0.5' stroke-opacity='0.05'%3E%3Cpath d='M40 0L45 35L80 40L45 45L40 80L35 45L0 40L35 35Z'/%3E%3Cpath d='M0 0L10 30L40 40L10 50L0 80L-10 50L-40 40L-10 30Z'/%3E%3Cpath d='M80 0L90 30L120 40L90 50L80 80L70 50L40 40L70 30Z'/%3E%3C/g%3E%3C/svg%3E");
          background-size: 80px 80px;
          padding: 24px;
        }
        .login-card-layout {
          display: grid;
          grid-template-columns: 440px 1fr;
          background: var(--ink-1);
          border: 1px solid var(--line);
          border-radius: 12px;
          max-width: 1080px;
          width: 100%;
          min-height: 640px;
          box-shadow: 0 12px 48px rgba(0,0,0,0.5);
          position: relative;
        }
        .login-hero-sidebar {
          background: #0c1117;
          border-right: 1px solid var(--line);
          padding: 40px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          position: relative;
          border-top-left-radius: 12px;
          border-bottom-left-radius: 12px;
        }
        .login-hero-sidebar::before {
          content: '';
          position: absolute;
          top: 0; right: 0; bottom: 0;
          width: 2px;
          background: linear-gradient(180deg, var(--accent), transparent);
          opacity: 0.2;
        }
        .login-brand {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 6px;
        }
        .login-brand-name {
          font-family: var(--font-display);
          font-size: 24px;
          font-weight: 600;
          color: var(--text-0);
          letter-spacing: 0.5px;
        }
        .login-brand-dot {
          width: 6px;
          height: 6px;
          background: var(--accent);
          border-radius: 50%;
        }
        .login-brand-tagline {
          font-family: var(--font-mono);
          font-size: 9px;
          letter-spacing: 2px;
          text-transform: uppercase;
          color: var(--text-3);
          width: 100%;
          margin-top: 4px;
        }
        .login-hero-marketing h2 {
          font-family: var(--font-display);
          font-size: 26px;
          font-weight: 500;
          line-height: 1.2;
          color: var(--text-0);
          margin-bottom: 12px;
          letter-spacing: -0.5px;
        }
        .login-hero-marketing p {
          font-size: 13px;
          color: var(--text-2);
          line-height: 1.6;
          margin-bottom: 24px;
        }
        .bullet-feature {
          display: flex;
          gap: 12px;
          margin-bottom: 20px;
          align-items: flex-start;
        }
        .bullet-feature svg {
          color: var(--accent);
          margin-top: 2px;
          flex-shrink: 0;
        }
        .bullet-feature strong {
          display: block;
          font-family: var(--font-mono);
          font-size: 11px;
          letter-spacing: 0.5px;
          color: var(--text-0);
          text-transform: uppercase;
        }
        .bullet-feature span {
          display: block;
          font-size: 11.5px;
          color: var(--text-2);
          margin-top: 2px;
          line-height: 1.4;
        }
        .login-hero-footer {
          display: flex;
          justify-content: space-between;
          font-family: var(--font-mono);
          font-size: 9px;
          color: var(--text-3);
          letter-spacing: 0.8px;
          text-transform: uppercase;
        }
        .login-form-panel {
          padding: 40px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          background: #0f151c;
        }
        .login-form-container {
          max-width: 520px;
          width: 100%;
          margin: 0 auto;
        }
        .form-tabs-selector {
          display: flex;
          border-bottom: 1px solid var(--line-soft);
          gap: 16px;
        }
        .tab-btn {
          background: none;
          border: none;
          color: var(--text-2);
          font-family: var(--font-display);
          font-size: 16px;
          padding: 10px 4px;
          cursor: pointer;
          border-bottom: 2px solid transparent;
          transition: all 120ms;
        }
        .tab-btn:hover {
          color: var(--text-0);
        }
        .tab-btn.active {
          color: var(--accent);
          font-weight: 500;
          border-bottom-color: var(--accent);
        }
        .password-toggle-btn {
          position: absolute;
          right: 12px;
          top: 10px;
          background: none;
          border: none;
          color: var(--text-2);
          cursor: pointer;
        }
        .password-toggle-btn:hover {
          color: var(--text-0);
        }
        .prototype-switch-section {
          margin-top: 24px;
          padding-top: 16px;
          border-top: 1px dashed var(--line);
        }
        .prototype-switch-divider {
          display: block;
          text-align: center;
          margin-bottom: 12px;
        }
        .prototype-switch-divider span {
          font-family: var(--font-mono);
          font-size: 10px;
          letter-spacing: 1.5px;
          text-transform: uppercase;
          color: var(--text-3);
          background: #0f151c;
          padding: 0 10px;
        }
        
        /* Step Process styling */
        .wizard-step-indicator {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
          padding: 4px;
        }
        .step-circle {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
        }
        .circle-num {
          width: 24px;
          height: 24px;
          background: var(--ink-2);
          border: 1px solid var(--line-soft);
          color: var(--text-3);
          border-radius: 50%;
          font-family: var(--font-mono);
          font-size: 10px;
          font-weight: 600;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 120ms;
        }
        .step-circle.active .circle-num {
          background: var(--accent);
          border-color: var(--accent);
          color: #000;
        }
        .circle-label {
          font-family: var(--font-mono);
          font-size: 8px;
          letter-spacing: 0.5px;
          color: var(--text-3);
          font-weight: 500;
        }
        .step-circle.active .circle-label {
          color: var(--accent);
        }
        .step-connector-line {
          flex: 1;
          height: 1px;
          margin: 0 10px -12px 10px;
          transition: all 120ms;
        }
        .step-caption-text {
          font-size: 11px;
          color: var(--text-3);
          font-family: var(--font-mono);
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 12px;
        }

        /* Recap Summary box design */
        .recap-summary-box {
          background: #0b1117;
          border: 1px solid var(--line);
          border-radius: 6px;
          padding: 12px;
        }
        .recap-header {
          font-family: var(--font-mono);
          font-size: 10px;
          letter-spacing: 0.8px;
          color: var(--accent);
          text-transform: uppercase;
          margin-bottom: 8px;
          border-bottom: 1px solid var(--line-soft);
          padding-bottom: 4px;
        }
        .recap-grid-info {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px 16px;
        }
        .recap-key {
          font-family: var(--font-mono);
          font-size: 8.5px;
          color: var(--text-3);
          text-transform: uppercase;
          display: block;
        }
        .recap-val {
          font-size: 11.5px;
          color: var(--text-1);
          font-weight: 500;
          display: block;
        }
        .text-truncate {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        /* Persona tab switcher elements */
        .persona-tabs-selector {
          display: flex;
          background: var(--ink-2);
          border: 1px solid var(--line-soft);
          border-radius: 6px;
          padding: 2px;
          gap: 4px;
          margin-bottom: 12px;
        }
        .persona-tab-btn {
          flex: 1;
          background: none;
          border: none;
          color: var(--text-2);
          font-family: var(--font-sans);
          font-size: 11px;
          font-weight: 500;
          padding: 6px;
          border-radius: 4px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          transition: all 120ms;
        }
        .persona-tab-btn:hover {
          color: var(--text-0);
        }
        .persona-tab-btn.active {
          background: rgba(200, 169, 106, 0.12);
          border: 1px solid rgba(200, 169, 106, 0.4);
          color: var(--accent);
        }

        /* Persona list styling with completely hidden scrollbars */
        .persona-scroll-container {
          max-height: 140px;
          min-height: 140px;
          overflow-y: auto;
          scrollbar-width: none; /* Firefox */
          position: relative;
        }
        .persona-scroll-container::-webkit-scrollbar {
          display: none; /* Safari & Chrome */
        }
        
        .persona-grid-bubble {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 6px;
          padding: 2px;
        }
        .persona-grid-bubble.gap-single {
          grid-template-columns: 1fr;
        }
        .persona-bubble-btn {
          display: flex;
          align-items: center;
          gap: 8px;
          background: var(--ink-2);
          border: 1px solid var(--line-soft);
          border-radius: 4px;
          padding: 4px 8px;
          height: 38px;
          cursor: pointer;
          transition: all 120ms;
          text-align: left;
        }
        .persona-bubble-btn:hover {
          background: var(--ink-3);
          border-color: var(--accent);
        }
        
        .guest-btn-card {
          display: flex;
          align-items: center;
          gap: 12px;
          background: var(--ink-2);
          border: 1px solid var(--line-soft);
          border-radius: 4px;
          padding: 6px 12px;
          height: 48px;
          cursor: pointer;
          transition: all 120ms;
          text-align: left;
          width: 100%;
        }
        .guest-btn-card:hover {
          background: var(--ink-3);
          border-color: var(--accent);
        }

        .persona-avatar-sm {
          width: 26px;
          height: 26px;
          border-radius: 50%;
          background: rgba(107, 140, 175, 0.15);
          color: var(--signal-info);
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 600;
          font-size: 10px;
          flex-shrink: 0;
        }
        .persona-avatar-sm.member-av {
          background: rgba(107, 163, 104, 0.15);
          color: var(--signal-ok);
        }
        .guest-av-circle {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: rgba(200, 169, 106, 0.15);
          color: var(--accent);
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 600;
          font-size: 11px;
          flex-shrink: 0;
        }
        
        .persona-text-stack {
          display: flex;
          flex-direction: column;
          line-height: 1.1;
          min-width: 0; /* allows child text truncation */
        }
        .p-name {
          font-size: 11px;
          color: var(--text-0);
          font-weight: 500;
        }
        .p-role {
          font-size: 8px;
          color: var(--text-3);
          font-family: var(--font-mono);
          text-transform: uppercase;
        }

        /* Helper Animations */
        .animate-fade {
          animation: fadeEffect 150ms ease-out;
        }
        @keyframes fadeEffect {
          from { opacity: 0; transform: translateY(2px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @media (max-width: 820px) {
          .login-card-layout {
            grid-template-columns: 1fr;
          }
          .login-hero-sidebar {
            display: none;
          }
        }
      `}</style>
    </div>
  );
}
