export const cssStyles = `
  :root {
    --ink-0: #0a0e13;
    --ink-1: #11161d;
    --ink-2: #1a212b;
    --ink-3: #232c38;
    --ink-4: #2e3947;
    --line: #2a3340;
    --line-soft: #1f2731;
    --text-0: #f4ede0;
    --text-1: #cdc4b4;
    --text-2: #8a8478;
    --text-3: #5a574e;
    --accent: #c8a96a;
    --accent-deep: #8c7340;
    --signal-ok: #6ba368;
    --signal-warn: #d4a24a;
    --signal-err: #c25c5c;
    --signal-info: #6b8caf;
    --parchment: #f4ede0;
    --font-display: 'Noto Sans', -apple-system, 'Helvetica Neue', system-ui, sans-serif;
    --font-sans: 'Noto Sans', -apple-system, 'Helvetica Neue', system-ui, sans-serif;
    --font-mono: 'JetBrains Mono', 'SF Mono', Menlo, monospace;
  }
  :root.lang-am, .lang-am {
    --font-sans: 'Noto Sans Ethiopic', 'Noto Sans', -apple-system, 'Helvetica Neue', system-ui, sans-serif;
    --font-display: 'Noto Sans Ethiopic', 'Noto Sans', -apple-system, 'Helvetica Neue', system-ui, sans-serif;
  }
  * { box-sizing: border-box; }
  
  /* Custom scrollbars for WebKit browsers (Chrome, Safari, Edge) */
  ::-webkit-scrollbar {
    width: 6px;
    height: 6px;
  }
  ::-webkit-scrollbar-track {
    background: var(--ink-0);
  }
  ::-webkit-scrollbar-thumb {
    background: var(--line);
    border-radius: 3px;
    transition: background 150ms ease-in-out;
  }
  ::-webkit-scrollbar-thumb:hover {
    background: var(--accent);
  }

  /* Custom scrollbars for Firefox */
  html, body, * {
    scrollbar-width: thin;
    scrollbar-color: var(--line) var(--ink-0);
  }

  body, html, #root { margin: 0; padding: 0; background: var(--ink-0); color: var(--text-0); font-family: var(--font-sans); font-size: 14px; line-height: 1.5; -webkit-font-smoothing: antialiased; }
  button { font-family: inherit; cursor: pointer; }
  input, textarea, select { font-family: inherit; font-size: 14px; }

  .lv-shell { display: grid; grid-template-columns: 260px 1fr; min-height: 100vh; }
  .lv-sidebar { background: var(--ink-1); border-right: 1px solid var(--line); padding: 24px 0 12px; position: sticky; top: 0; height: 100vh; display: flex; flex-direction: column; justify-content: space-between; overflow: hidden; }
  .lv-main { background: var(--ink-0); overflow-x: hidden; }

  .lv-brand { padding: 0 24px 24px; border-bottom: 1px solid var(--line-soft); margin-bottom: 16px; }
  .lv-brand-mark { display: flex; align-items: baseline; gap: 8px; }
  .lv-brand-name { font-family: var(--font-display); font-size: 22px; font-weight: 500; letter-spacing: 0.5px; color: var(--text-0); }
  .lv-brand-dot { width: 5px; height: 5px; background: var(--accent); border-radius: 50%; display: inline-block; }
  .lv-brand-sub { font-family: var(--font-mono); font-size: 9px; letter-spacing: 2px; text-transform: uppercase; color: var(--text-3); margin-top: 4px; }

  .lv-nav-section { padding: 16px 0 8px; }
  .lv-nav-section-title { font-family: var(--font-mono); font-size: 9px; letter-spacing: 2.5px; text-transform: uppercase; color: var(--text-3); padding: 0 24px 8px; }
  .lv-nav-item { display: flex; align-items: center; gap: 12px; padding: 9px 24px; color: var(--text-1); cursor: pointer; border-left: 2px solid transparent; transition: all 120ms; font-size: 13px; }
  .lv-nav-item:hover { background: var(--ink-2); color: var(--text-0); }
  .lv-nav-item.active { background: var(--ink-2); border-left-color: var(--accent); color: var(--text-0); }
  .lv-nav-item.disabled { opacity: 0.35; cursor: not-allowed; }
  .lv-nav-item.disabled:hover { background: transparent; color: var(--text-1); }
  .lv-nav-icon { width: 16px; height: 16px; opacity: 0.7; }
  .lv-nav-badge { margin-left: auto; font-family: var(--font-mono); font-size: 10px; background: var(--accent-deep); color: var(--ink-0); padding: 1px 6px; border-radius: 2px; font-weight: 600; }
  .lv-nav-badge.warn { background: var(--signal-warn); }
  .lv-nav-badge.err { background: var(--signal-err); color: white; }

  .lv-topbar { background: var(--ink-1); border-bottom: 1px solid var(--line); padding: 14px 32px; display: flex; align-items: center; justify-content: space-between; position: sticky; top: 0; z-index: 10; }
  .lv-breadcrumb { font-family: var(--font-mono); font-size: 11px; letter-spacing: 1.2px; text-transform: uppercase; color: var(--text-2); }
  .lv-topbar-right { display: flex; align-items: center; gap: 16px; }
  .lv-role-switcher { background: var(--ink-2); border: 1px solid var(--line); color: var(--text-0); padding: 6px 12px; border-radius: 4px; font-size: 12px; font-family: var(--font-mono); letter-spacing: 0.5px; }
  .lv-user-chip { display: flex; align-items: center; gap: 10px; padding: 6px 12px; background: var(--ink-2); border: 1px solid var(--line); border-radius: 4px; }
  .lv-user-avatar { width: 28px; height: 28px; border-radius: 50%; background: linear-gradient(135deg, var(--accent), var(--accent-deep)); display: flex; align-items: center; justify-content: center; font-weight: 600; color: var(--ink-0); font-size: 11px; }
  .lv-user-name { font-size: 12px; color: var(--text-0); }
  .lv-user-role { font-family: var(--font-mono); font-size: 9px; color: var(--text-2); letter-spacing: 1px; text-transform: uppercase; }

  .lv-page { padding: 32px 40px 64px; max-width: 1400px; margin: 0 auto; }
  .lv-page-header { margin-bottom: 32px; }
  .lv-page-eyebrow { font-family: var(--font-mono); font-size: 10px; letter-spacing: 2.5px; text-transform: uppercase; color: var(--accent); margin-bottom: 8px; }
  .lv-page-title { font-family: var(--font-display); font-size: 38px; font-weight: 500; letter-spacing: -0.5px; color: var(--text-0); margin: 0 0 6px; line-height: 1.1; }
  .lv-page-lede { color: var(--text-2); font-size: 15px; max-width: 720px; line-height: 1.6; }

  .lv-card { background: var(--ink-1); border: 1px solid var(--line); border-radius: 6px; }
  .lv-card-header { padding: 16px 20px; border-bottom: 1px solid var(--line-soft); display: flex; align-items: center; justify-content: space-between; }
  .lv-card-title { font-family: var(--font-display); font-size: 18px; font-weight: 500; color: var(--text-0); margin: 0; }
  .lv-card-subtitle { font-family: var(--font-mono); font-size: 10px; letter-spacing: 1.5px; text-transform: uppercase; color: var(--text-3); }
  .lv-card-body { padding: 20px; }

  .lv-stat-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 32px; }
  .lv-stat { background: var(--ink-1); border: 1px solid var(--line); border-radius: 6px; padding: 20px; position: relative; overflow: hidden; }
  .lv-stat::before { content: ''; position: absolute; top: 0; left: 0; width: 2px; height: 100%; background: var(--accent); opacity: 0.7; }
  .lv-stat-label { font-family: var(--font-mono); font-size: 10px; letter-spacing: 1.8px; text-transform: uppercase; color: var(--text-2); margin-bottom: 10px; }
  .lv-stat-value { font-family: var(--font-display); font-size: 30px; font-weight: 500; color: var(--text-0); line-height: 1; letter-spacing: -0.5px; }
  .lv-stat-meta { font-size: 11px; color: var(--text-2); margin-top: 8px; }
  .lv-stat-meta .delta-up { color: var(--signal-ok); font-weight: 600; }
  .lv-stat-meta .delta-down { color: var(--signal-err); font-weight: 600; }

  .lv-table { width: 100%; border-collapse: collapse; }
  .lv-table th { text-align: left; padding: 12px 16px; font-family: var(--font-mono); font-size: 10px; letter-spacing: 1.5px; text-transform: uppercase; color: var(--text-2); border-bottom: 1px solid var(--line); font-weight: 500; }
  .lv-table td { padding: 14px 16px; border-bottom: 1px solid var(--line-soft); color: var(--text-1); font-size: 13px; }
  .lv-table tr:hover td { background: var(--ink-2); }
  .lv-table tr:last-child td { border-bottom: none; }
  .lv-table .mono { font-family: var(--font-mono); font-size: 12px; }

  .lv-badge { display: inline-flex; align-items: center; gap: 6px; padding: 3px 9px; border-radius: 3px; font-family: var(--font-mono); font-size: 10px; letter-spacing: 1px; text-transform: uppercase; font-weight: 600; }
  .lv-badge::before { content: ''; width: 5px; height: 5px; border-radius: 50%; background: currentColor; }
  .lv-badge.ok { background: rgba(107, 163, 104, 0.12); color: var(--signal-ok); }
  .lv-badge.warn { background: rgba(212, 162, 74, 0.14); color: var(--signal-warn); }
  .lv-badge.err { background: rgba(194, 92, 92, 0.14); color: var(--signal-err); }
  .lv-badge.info { background: rgba(107, 140, 175, 0.14); color: var(--signal-info); }
  .lv-badge.neutral { background: var(--ink-3); color: var(--text-1); }

  .lv-btn { display: inline-flex; align-items: center; gap: 8px; padding: 9px 16px; background: var(--accent); border: 1px solid var(--accent); color: var(--ink-0); font-size: 12px; font-weight: 600; border-radius: 4px; letter-spacing: 0.5px; transition: all 120ms; font-family: var(--font-sans); }
  .lv-btn:hover { background: var(--accent-deep); border-color: var(--accent-deep); color: var(--parchment); }
  .lv-btn.secondary { background: transparent; color: var(--text-0); border-color: var(--line); }
  .lv-btn.secondary:hover { background: var(--ink-2); border-color: var(--accent); color: var(--accent); }
  .lv-btn.danger { background: var(--signal-err); border-color: var(--signal-err); color: white; }
  .lv-btn.danger:hover { opacity: 0.9; }
  .lv-btn.ok { background: var(--signal-ok); border-color: var(--signal-ok); color: white; }
  .lv-btn:disabled { opacity: 0.4; cursor: not-allowed; }
  .lv-btn-sm { padding: 5px 11px; font-size: 11px; }

  .lv-input, .lv-select, .lv-textarea { width: 100%; background: var(--ink-2); border: 1px solid var(--line); color: var(--text-0); padding: 10px 12px; border-radius: 4px; font-size: 13px; transition: border-color 120ms; }
  .lv-input:focus, .lv-select:focus, .lv-textarea:focus { outline: none; border-color: var(--accent); }
  .lv-label { display: block; font-family: var(--font-mono); font-size: 10px; letter-spacing: 1.5px; text-transform: uppercase; color: var(--text-2); margin-bottom: 6px; }
  .lv-field { margin-bottom: 18px; }

  .lv-modal-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.7); backdrop-filter: blur(4px); z-index: 100; display: flex; align-items: center; justify-content: center; padding: 24px; }
  .lv-modal { background: var(--ink-1); border: 1px solid var(--line); border-radius: 8px; max-width: 720px; width: 100%; max-height: 90vh; overflow-y: auto; }
  .lv-modal-header { padding: 20px 24px; border-bottom: 1px solid var(--line-soft); display: flex; justify-content: space-between; align-items: center; }
  .lv-modal-body { padding: 24px; }
  .lv-modal-footer { padding: 16px 24px; border-top: 1px solid var(--line-soft); display: flex; gap: 12px; justify-content: flex-end; }

  .lv-notice { padding: 14px 16px; background: rgba(200, 169, 106, 0.06); border-left: 3px solid var(--accent); border-radius: 0 4px 4px 0; margin-bottom: 20px; }
  .lv-notice.warn { background: rgba(212, 162, 74, 0.06); border-left-color: var(--signal-warn); }
  .lv-notice.err { background: rgba(194, 92, 92, 0.06); border-left-color: var(--signal-err); }
  .lv-notice.ok { background: rgba(107, 163, 104, 0.06); border-left-color: var(--signal-ok); }
  .lv-notice-title { font-family: var(--font-mono); font-size: 10px; letter-spacing: 1.8px; text-transform: uppercase; color: var(--accent); font-weight: 600; margin-bottom: 4px; }
  .lv-notice.warn .lv-notice-title { color: var(--signal-warn); }
  .lv-notice.err .lv-notice-title { color: var(--signal-err); }
  .lv-notice.ok .lv-notice-title { color: var(--signal-ok); }
  .lv-notice-body { font-size: 13px; color: var(--text-1); line-height: 1.5; }

  .lv-tabs { display: flex; border-bottom: 1px solid var(--line); margin-bottom: 24px; gap: 4px; }
  .lv-tab { padding: 12px 18px; color: var(--text-2); font-size: 12px; font-family: var(--font-mono); letter-spacing: 1.5px; text-transform: uppercase; cursor: pointer; border-bottom: 2px solid transparent; margin-bottom: -1px; transition: all 120ms; background: none; border-left: none; border-right: none; border-top: none; }
  .lv-tab:hover { color: var(--text-0); }
  .lv-tab.active { color: var(--accent); border-bottom-color: var(--accent); }

  .lv-empty { padding: 60px 20px; text-align: center; color: var(--text-2); }
  .lv-empty-title { font-family: var(--font-display); font-size: 20px; color: var(--text-1); margin-bottom: 8px; }
  .lv-empty-body { font-size: 13px; max-width: 380px; margin: 0 auto; line-height: 1.5; }

  .lv-divider-text { display: flex; align-items: center; gap: 12px; margin: 24px 0; }
  .lv-divider-text::before, .lv-divider-text::after { content: ''; flex: 1; height: 1px; background: var(--line-soft); }
  .lv-divider-text span { font-family: var(--font-mono); font-size: 9px; letter-spacing: 2px; text-transform: uppercase; color: var(--text-3); }

  .lv-doc-preview { background: var(--ink-2); border: 1px dashed var(--line); border-radius: 4px; padding: 32px; text-align: center; color: var(--text-2); font-size: 12px; }

  .lv-kv { display: grid; grid-template-columns: 180px 1fr; gap: 8px 16px; }
  .lv-kv dt { font-family: var(--font-mono); font-size: 10px; letter-spacing: 1.5px; text-transform: uppercase; color: var(--text-2); }
  .lv-kv dd { margin: 0; color: var(--text-0); font-size: 13px; }

  .lv-sla-bar { height: 4px; background: var(--ink-3); border-radius: 2px; overflow: hidden; margin-top: 6px; }
  .lv-sla-bar-fill { height: 100%; background: var(--signal-ok); transition: width 200ms; }
  .lv-sla-bar-fill.amber { background: var(--signal-warn); }
  .lv-sla-bar-fill.red { background: var(--signal-err); }

  .lv-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .lv-grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }

  .lv-failsafe-banner { background: linear-gradient(90deg, rgba(200,169,106,0.08), transparent); border: 1px solid var(--line); border-left: 3px solid var(--accent); padding: 14px 20px; margin-bottom: 24px; border-radius: 0 4px 4px 0; display: flex; align-items: center; gap: 16px; }
  .lv-failsafe-banner-icon { width: 32px; height: 32px; border-radius: 4px; background: rgba(200,169,106,0.1); display: flex; align-items: center; justify-content: center; color: var(--accent); flex-shrink: 0; }
  .lv-failsafe-banner-text { flex: 1; }
  .lv-failsafe-banner-title { font-family: var(--font-mono); font-size: 10px; letter-spacing: 2px; text-transform: uppercase; color: var(--accent); font-weight: 600; }
  .lv-failsafe-banner-body { font-size: 12px; color: var(--text-1); margin-top: 2px; }

  .lv-step { display: flex; gap: 16px; padding: 16px 0; border-bottom: 1px solid var(--line-soft); }
  .lv-step:last-child { border-bottom: none; }
  .lv-step-num { width: 28px; height: 28px; border-radius: 50%; background: var(--ink-3); border: 1px solid var(--line); display: flex; align-items: center; justify-content: center; font-family: var(--font-mono); font-size: 11px; color: var(--text-1); font-weight: 600; flex-shrink: 0; }
  .lv-step.done .lv-step-num { background: var(--signal-ok); border-color: var(--signal-ok); color: white; }
  .lv-step.current .lv-step-num { background: var(--accent); border-color: var(--accent); color: var(--ink-0); }
  .lv-step-content { flex: 1; }
  .lv-step-title { font-size: 13px; color: var(--text-0); font-weight: 500; }
  .lv-step-desc { font-size: 12px; color: var(--text-2); margin-top: 3px; }
  .lv-step-time { font-family: var(--font-mono); font-size: 10px; color: var(--text-3); margin-top: 4px; letter-spacing: 1px; }

  .lv-toast-stack { position: fixed; bottom: 24px; right: 24px; z-index: 200; display: flex; flex-direction: column; gap: 8px; }
  .lv-toast { background: var(--ink-1); border: 1px solid var(--line); border-left: 3px solid var(--signal-ok); padding: 12px 16px; border-radius: 4px; min-width: 280px; max-width: 380px; box-shadow: 0 8px 24px rgba(0,0,0,0.4); animation: slideIn 200ms ease-out; }
  .lv-toast.err { border-left-color: var(--signal-err); }
  .lv-toast.warn { border-left-color: var(--signal-warn); }
  .lv-toast-title { font-size: 12px; font-weight: 600; color: var(--text-0); }
  .lv-toast-body { font-size: 11px; color: var(--text-2); margin-top: 3px; }
  @keyframes slideIn { from { opacity: 0; transform: translateX(40px); } to { opacity: 1; transform: translateX(0); } }

  .lv-adapter-row { padding: 14px 16px; border-bottom: 1px solid var(--line-soft); display: grid; grid-template-columns: 32px 1fr auto auto auto; gap: 16px; align-items: center; }
  .lv-adapter-row:last-child { border-bottom: none; }
  .lv-adapter-dot { width: 8px; height: 8px; border-radius: 50%; }
  .lv-adapter-dot.ok { background: var(--signal-ok); box-shadow: 0 0 0 3px rgba(107, 163, 104, 0.15); }
  .lv-adapter-dot.disabled { background: var(--text-3); }
  .lv-adapter-name { font-family: var(--font-mono); font-size: 12px; color: var(--text-0); }
  .lv-adapter-class { font-size: 11px; color: var(--text-3); }
  .lv-adapter-perm { font-family: var(--font-mono); font-size: 9px; letter-spacing: 1.5px; color: var(--accent); text-transform: uppercase; }

  .setup-shell { min-height: 100vh; display: grid; place-items: center; padding: 28px; background: radial-gradient(circle at top left, rgba(200,169,106,0.08), transparent 34%), var(--ink-0); }
  .setup-frame { width: min(100%, 1040px); min-height: 680px; display: grid; grid-template-columns: 330px minmax(0, 1fr); background: var(--ink-1); border: 1px solid var(--line); border-radius: 8px; overflow: hidden; box-shadow: 0 24px 70px rgba(0,0,0,0.42); }
  .setup-frame-wide { width: min(100%, 1120px); }
  .setup-rail { display: flex; flex-direction: column; gap: 28px; padding: 34px; background: linear-gradient(180deg, #0c1117, #10161d); border-right: 1px solid var(--line); }
  .setup-brand-name { font-family: var(--font-display); font-size: 25px; font-weight: 600; color: var(--text-0); line-height: 1; }
  .setup-brand-sub { margin-top: 8px; font-family: var(--font-mono); font-size: 9px; letter-spacing: 2px; text-transform: uppercase; color: var(--text-3); }
  .setup-callout { display: grid; grid-template-columns: 22px 1fr; gap: 12px; align-items: start; padding: 14px; border: 1px solid var(--line-soft); border-radius: 6px; background: rgba(255,255,255,0.02); color: var(--text-1); }
  .setup-callout svg { color: var(--accent); margin-top: 2px; }
  .setup-callout strong { display: block; color: var(--text-0); font-size: 12px; margin-bottom: 4px; }
  .setup-callout span { display: block; color: var(--text-2); font-size: 12px; line-height: 1.55; }
  .setup-callout-warning { border-color: rgba(212,162,74,0.26); background: rgba(212,162,74,0.08); margin-top: 18px; }
  .setup-progress { padding: 14px; border: 1px solid var(--line-soft); border-radius: 6px; background: rgba(255,255,255,0.02); }
  .setup-progress-head { display: flex; justify-content: space-between; align-items: center; font-family: var(--font-mono); font-size: 10px; letter-spacing: 1.4px; text-transform: uppercase; color: var(--text-2); }
  .setup-progress-head strong { color: var(--accent); }
  .setup-meter { height: 6px; margin-top: 12px; border-radius: 999px; overflow: hidden; background: var(--ink-3); }
  .setup-meter span { display: block; height: 100%; background: var(--accent); transition: width 160ms ease; }
  .setup-step-list { display: grid; gap: 10px; }
  .setup-step { display: grid; grid-template-columns: 30px 1fr; gap: 12px; align-items: center; padding: 12px; border: 1px solid transparent; border-radius: 6px; color: var(--text-2); }
  .setup-step > span { width: 30px; height: 30px; display: grid; place-items: center; border-radius: 50%; border: 1px solid var(--line); background: var(--ink-2); font-family: var(--font-mono); font-size: 11px; color: var(--text-2); }
  .setup-step strong { display: block; color: var(--text-1); font-size: 12px; text-transform: capitalize; }
  .setup-step small { display: block; margin-top: 3px; color: var(--text-3); font-size: 11px; }
  .setup-step.current { border-color: rgba(200,169,106,0.34); background: rgba(200,169,106,0.06); }
  .setup-step.current > span { background: var(--accent); border-color: var(--accent); color: var(--ink-0); font-weight: 700; }
  .setup-step.done > span { background: var(--signal-ok); border-color: var(--signal-ok); color: white; }
  .setup-main { padding: 46px; display: flex; flex-direction: column; justify-content: center; min-width: 0; }
  .setup-topline { font-family: var(--font-mono); font-size: 10px; letter-spacing: 2.2px; color: var(--accent); text-transform: uppercase; margin-bottom: 12px; }
  .setup-main h1 { margin: 0; font-family: var(--font-display); font-size: 34px; line-height: 1.08; color: var(--text-0); font-weight: 600; }
  .setup-copy { max-width: 650px; margin: 14px 0 26px; color: var(--text-2); line-height: 1.65; font-size: 14px; }
  .setup-panel { border: 1px solid var(--line); border-radius: 8px; background: rgba(255,255,255,0.02); padding: 22px; }
  .setup-panel-title { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-bottom: 16px; margin-bottom: 18px; border-bottom: 1px solid var(--line-soft); }
  .setup-panel-title span { font-family: var(--font-mono); font-size: 10px; letter-spacing: 1.8px; color: var(--text-2); text-transform: uppercase; }
  .setup-panel-title strong { font-family: var(--font-mono); font-size: 10px; letter-spacing: 1px; color: var(--accent); text-transform: uppercase; word-break: break-word; text-align: right; }
  .setup-form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
  .setup-span-2 { grid-column: 1 / -1; }
  .setup-field { display: grid; gap: 7px; font-family: var(--font-mono); font-size: 10px; letter-spacing: 1.4px; color: var(--text-2); text-transform: uppercase; }
  .setup-field input { width: 100%; min-width: 0; height: 42px; background: var(--ink-2); border: 1px solid var(--line); border-radius: 4px; color: var(--text-0); padding: 0 12px; font-family: var(--font-sans); letter-spacing: 0; text-transform: none; }
  .setup-field input:focus { outline: none; border-color: var(--accent); }
  .setup-check { display: grid; grid-template-columns: 18px 1fr; gap: 10px; align-items: start; color: var(--text-1); font-size: 13px; line-height: 1.5; }
  .setup-check input { margin-top: 2px; accent-color: var(--accent); }
  .setup-input-action { position: relative; }
  .setup-input-action input { padding-right: 44px; }
  .setup-input-action button { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); width: 30px; height: 30px; display: grid; place-items: center; border: 1px solid var(--line); border-radius: 4px; background: var(--ink-1); color: var(--text-2); }
  .setup-actions { display: flex; justify-content: flex-end; gap: 12px; margin-top: 22px; }
  .setup-actions-split { justify-content: space-between; }
  .setup-primary, .setup-secondary { min-height: 42px; display: inline-flex; align-items: center; justify-content: center; gap: 8px; border-radius: 4px; padding: 0 18px; font-weight: 700; font-size: 12px; border: 1px solid var(--accent); }
  .setup-primary { background: var(--accent); color: var(--ink-0); }
  .setup-primary:hover { background: var(--accent-deep); border-color: var(--accent-deep); color: var(--parchment); }
  .setup-secondary { background: transparent; color: var(--text-0); border-color: var(--line); }
  .setup-secondary:hover { border-color: var(--accent); color: var(--accent); }
  .setup-primary:disabled, .setup-secondary:disabled { opacity: 0.45; cursor: not-allowed; }
  .setup-message { margin: 0 0 18px; padding: 12px 14px; border-radius: 6px; border: 1px solid var(--line); color: var(--text-1); font-size: 13px; line-height: 1.45; }
  .setup-message-error { border-color: rgba(194,92,92,0.38); background: rgba(194,92,92,0.08); color: #f0b7b7; }
  .setup-message-ok { border-color: rgba(107,163,104,0.38); background: rgba(107,163,104,0.08); color: #bfe6bd; }
  .setup-summary { display: grid; grid-template-columns: 150px 1fr; gap: 10px 18px; margin: 0; }
  .setup-summary dt { font-family: var(--font-mono); font-size: 10px; letter-spacing: 1.4px; text-transform: uppercase; color: var(--text-2); }
  .setup-summary dd { margin: 0; color: var(--text-0); min-width: 0; word-break: break-word; }

  @media (max-width: 900px) {
    .setup-shell { padding: 16px; align-items: start; }
    .setup-frame { min-height: auto; grid-template-columns: 1fr; }
    .setup-rail { border-right: none; border-bottom: 1px solid var(--line); padding: 24px; }
    .setup-main { padding: 28px 24px; }
    .setup-main h1 { font-size: 28px; }
  }

  @media (max-width: 620px) {
    .setup-shell { padding: 0; }
    .setup-frame { border-left: none; border-right: none; border-radius: 0; }
    .setup-form-grid { grid-template-columns: 1fr; }
    .setup-span-2 { grid-column: auto; }
    .setup-panel-title { align-items: flex-start; flex-direction: column; }
    .setup-panel-title strong { text-align: left; }
    .setup-actions, .setup-actions-split { flex-direction: column-reverse; }
    .setup-primary, .setup-secondary { width: 100%; }
    .setup-summary { grid-template-columns: 1fr; gap: 4px 0; }
  }
`;

