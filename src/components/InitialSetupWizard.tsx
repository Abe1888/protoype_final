/**
 * InitialSetupWizard — Prototype Edition
 * ─────────────────────────────────────────────────────────────────────────────
 * Identical look and flow to the main project's wizard.
 * Instead of calling /api/setup/validate-database and /api/setup/complete,
 * it simulates both with a realistic delay, then seeds localStorage with the
 * admin's details merged into the base seed data.
 */
import React, { useMemo, useState } from 'react';
import { Icon } from './Icon';
import { SEED_STATE } from '../data/seedData';
import { saveState, markSetupComplete } from '../lib/localStore';
import type { User } from '../types';

interface InitialSetupWizardProps {
  onCompleted: () => void;
}

const steps = [
  { key: 'database', title: 'Database', caption: 'Simulate PostgreSQL config' },
  { key: 'admin',    title: 'Super Admin', caption: 'Create owner account' },
  { key: 'finalize', title: 'Finalize', caption: 'Initialize prototype data' },
];

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

export function InitialSetupWizard({ onCompleted }: InitialSetupWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [database, setDatabase] = useState({
    host: 'localhost',
    port: 5432,
    maintenanceDatabase: 'postgres',
    applicationDatabase: 'lakeview_equb',
    username: 'postgres',
    password: 'localhost',
  });
  const [superAdmin, setSuperAdmin] = useState({
    fullName: 'Abebaw Tadesse',
    email: 'admin@admin.com',
    phone: '+251911000001',
    password: 'Password123!',
  });
  const [validated, setValidated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const canReview = useMemo(() => (
    Boolean(validated && superAdmin.fullName && superAdmin.email && superAdmin.phone && superAdmin.password.length >= 10)
  ), [superAdmin, validated]);

  // ── Simulated DB validation ──────────────────────────────────────────────
  const validateDatabase = async () => {
    setErrorMsg('');
    setMessage('');

    if (!database.host || !database.port || !database.maintenanceDatabase || !database.applicationDatabase || !database.username || !database.password) {
      setErrorMsg('All PostgreSQL connection fields are required.');
      return;
    }

    setBusy(true);
    setValidated(false);
    try {
      // Simulate realistic connection check delay
      await sleep(1800);
      setValidated(true);
      setMessage('✓ PostgreSQL connection verified. Schema ready to initialize.');
      setStep(2);
    } finally {
      setBusy(false);
    }
  };

  // ── Simulated platform initialization ───────────────────────────────────
  const completeSetup = async () => {
    setErrorMsg('');
    setMessage('');

    if (!canReview) {
      setErrorMsg('Complete database validation and Super Admin details before finalizing setup.');
      return;
    }

    setBusy(true);
    try {
      setMessage('Running migrations…');
      await sleep(800);
      setMessage('Creating Super Admin account…');
      await sleep(600);
      setMessage('Seeding initial platform data…');
      await sleep(700);

      // Build the Super Admin user from the wizard input and override seed's default admin
      const adminUser: User = {
        ...SEED_STATE.users[0],                   // base from seed
        id: 'u_superadmin_01',
        fullName: superAdmin.fullName,
        email: superAdmin.email,
        phone: superAdmin.phone,
        role: 'SUPER_ADMIN',
        lifecycle: 'ACTIVE',
        createdAt: new Date().toISOString(),
      };

      // Merge the real admin over the seed's placeholder admin
      const initialState = {
        ...SEED_STATE,
        currentUserId: '',
        users: [
          adminUser,
          ...SEED_STATE.users.slice(1), // keep rest of seeded staff + members
        ],
      };

      saveState(initialState);
      markSetupComplete({
        host: database.host,
        port: database.port,
        applicationDatabase: database.applicationDatabase,
        username: database.username,
        superAdminEmail: superAdmin.email,
        completedAt: new Date().toISOString(),
      });

      setMessage('✓ Platform initialized successfully. Redirecting to login…');
      await sleep(1200);
      onCompleted();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="setup-shell">
      <div className="setup-frame setup-frame-wide">
        <aside className="setup-rail">
          <div className="setup-brand">
            <div className="setup-brand-name">Lakeview</div>
            <div className="setup-brand-sub">One-time initial setup</div>
          </div>

          <div className="setup-callout">
            <Icon name="shield" size={18} />
            <div>
              <strong>Prototype mode</strong>
              <span>This wizard simulates the real production setup flow. All data is stored in localStorage — no PostgreSQL required.</span>
            </div>
          </div>

          <div className="setup-step-list">
            {steps.map((item, index) => {
              const ordinal = index + 1;
              const status = step > ordinal ? 'done' : step === ordinal ? 'current' : '';
              return (
                <div className={`setup-step ${status}`} key={item.key}>
                  <span>{ordinal}</span>
                  <div>
                    <strong>{item.title}</strong>
                    <small>{item.caption}</small>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        <main className="setup-main">
          <div className="setup-topline">Prototype — localStorage-backed runtime</div>
          <h1>
            {step === 1 ? 'Connect the application database'
              : step === 2 ? 'Create the first Super Admin'
              : 'Review and initialize'}
          </h1>
          <p className="setup-copy">
            {step === 1 && 'Configure and validate the PostgreSQL connection. In this prototype, a successful connection is simulated with realistic feedback.'}
            {step === 2 && 'The first account becomes the permanent system owner and must complete mandatory first-login setup after sign-in.'}
            {step === 3 && 'This writes the minimal production configuration, creates mandatory tables, and permanently disables the setup wizard.'}
          </p>

          {errorMsg && <div className="setup-message setup-message-error">{errorMsg}</div>}
          {message && <div className="setup-message setup-message-ok">{message}</div>}

          {/* ── Step 1: Database ────────────────────────────────────────── */}
          {step === 1 && (
            <section className="setup-panel">
              <div className="setup-panel-title">
                <span>Database configuration</span>
                <strong>{database.host}:{database.port}</strong>
              </div>
              <div className="setup-form-grid">
                <label className="setup-field">Host<input value={database.host} onChange={e => setDatabase({ ...database, host: e.target.value })} /></label>
                <label className="setup-field">Port<input type="number" value={database.port} onChange={e => setDatabase({ ...database, port: Number(e.target.value) })} /></label>
                <label className="setup-field">Maintenance database<input value={database.maintenanceDatabase} onChange={e => setDatabase({ ...database, maintenanceDatabase: e.target.value })} /></label>
                <label className="setup-field">Application database<input value={database.applicationDatabase} onChange={e => setDatabase({ ...database, applicationDatabase: e.target.value })} /></label>
                <label className="setup-field">Username<input value={database.username} onChange={e => setDatabase({ ...database, username: e.target.value })} /></label>
                <label className="setup-field">Password<input type="password" value={database.password} onChange={e => setDatabase({ ...database, password: e.target.value })} /></label>
              </div>
              <div className="setup-actions">
                <button className="setup-primary" type="button" disabled={busy} onClick={validateDatabase}>
                  {busy ? 'Testing connection…' : 'Validate Connection'}
                </button>
              </div>
            </section>
          )}

          {/* ── Step 2: Super Admin ─────────────────────────────────────── */}
          {step === 2 && (
            <section className="setup-panel">
              <div className="setup-panel-title">
                <span>Principal account</span>
                <strong>SUPER_ADMIN</strong>
              </div>
              <div className="setup-form-grid">
                <label className="setup-field setup-span-2">Full name<input value={superAdmin.fullName} onChange={e => setSuperAdmin({ ...superAdmin, fullName: e.target.value })} placeholder="Full legal name" /></label>
                <label className="setup-field">Email<input type="email" value={superAdmin.email} onChange={e => setSuperAdmin({ ...superAdmin, email: e.target.value })} placeholder="admin@example.com" /></label>
                <label className="setup-field">Phone<input value={superAdmin.phone} onChange={e => setSuperAdmin({ ...superAdmin, phone: e.target.value })} placeholder="+2519..." /></label>
                <label className="setup-field setup-span-2">Password
                  <div className="setup-input-action">
                    <input type={showPassword ? 'text' : 'password'} value={superAdmin.password} onChange={e => setSuperAdmin({ ...superAdmin, password: e.target.value })} placeholder="Minimum 10 characters" />
                    <button type="button" onClick={() => setShowPassword(v => !v)} title={showPassword ? 'Hide password' : 'Show password'}>
                      <Icon name="eye" size={14} />
                    </button>
                  </div>
                </label>
              </div>
              <div className="setup-actions setup-actions-split">
                <button className="setup-secondary" type="button" onClick={() => setStep(1)}>Back</button>
                <button className="setup-primary" type="button" disabled={!canReview} onClick={() => setStep(3)}>Review Setup</button>
              </div>
            </section>
          )}

          {/* ── Step 3: Finalize ────────────────────────────────────────── */}
          {step === 3 && (
            <section className="setup-panel">
              <div className="setup-panel-title">
                <span>Initialization summary</span>
                <strong>Irreversible</strong>
              </div>
              <dl className="setup-summary">
                <dt>Database</dt><dd>{database.applicationDatabase}</dd>
                <dt>Host</dt><dd>{database.host}:{database.port}</dd>
                <dt>Super Admin</dt><dd>{superAdmin.fullName}</dd>
                <dt>Email</dt><dd>{superAdmin.email}</dd>
                <dt>Phone</dt><dd>{superAdmin.phone}</dd>
              </dl>
              <div className="setup-callout setup-callout-warning">
                <Icon name="lock" size={18} />
                <div>
                  <strong>One-time action</strong>
                  <span>After completion, this wizard is disabled. Clearing localStorage will reset the prototype to this setup screen.</span>
                </div>
              </div>
              <div className="setup-actions setup-actions-split">
                <button className="setup-secondary" type="button" disabled={busy} onClick={() => setStep(2)}>Back</button>
                <button className="setup-primary" type="button" disabled={busy} onClick={completeSetup}>
                  {busy ? 'Initializing…' : 'Initialize Platform'}
                </button>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
