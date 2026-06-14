import React from 'react';

interface IconProps {
  name: string;
  size?: number;
  style?: React.CSSProperties;
}

export const Icon = ({ name, size = 16, style }: IconProps) => {
  const paths: Record<string, React.ReactNode> = {
    home: <><path d="M3 11L12 4l9 7M5 10v10h4v-6h6v6h4V10" /></>,
    members: <><circle cx="9" cy="8" r="3.5" /><circle cx="17" cy="10" r="2.5" /><path d="M3 19c0-3 2.7-5 6-5s6 2 6 5M15 19c0-2 1.5-3.5 4-3.5s4 1.5 4 3.5" /></>,
    equb: <><circle cx="12" cy="12" r="8" /><path d="M4 12h16M12 4c2 3 2 13 0 16M12 4c-2 3-2 13 0 16" /></>,
    seleme: <><path d="M5 12l3-7h8l3 7M5 12v7h14v-7M5 12h14M9 16h6" /></>,
    ledger: <><path d="M5 4h14v16H5z M5 4v16 M9 8h6 M9 12h6 M9 16h4" /></>,
    payment: <><path d="M3 8h18v10H3z M3 12h18 M7 16h2 M12 16h2" /></>,
    review: <><path d="M5 4h11l4 4v12H5z M16 4v4h4 M9 13l2 2 4-4" /></>,
    draw: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3" /></>,
    capital: <><path d="M4 21V8l8-5 8 5v13 M9 21v-7h6v7" /></>,
    notif: <><path d="M6 9a6 6 0 1112 0v5l2 3H4l2-3V9z M10 19a2 2 0 004 0" /></>,
    audit: <><path d="M5 4h11l3 3v13H5z M5 4v16 M9 10h7 M9 14h7 M9 18h4" /></>,
    reports: <><path d="M4 20V8M10 20V4M16 20v-8M22 20H2" /></>,
    admin: <><circle cx="12" cy="12" r="3" /><path d="M12 1v3M12 20v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M1 12h3M20 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 008.06 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H2a2 2 0 110-4h.09a1.65 1.65 0 001.51-1A1.65 1.65 0 003.27 8.06l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H8a1.65 1.65 0 001-1.51V2a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V8a1.65 1.65 0 001.51 1H22a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z" /></>,
    dispute: <><circle cx="12" cy="12" r="9" /><path d="M12 8v4M12 16h.01" /></>,
    adapter: <><path d="M9 3v6 M15 3v6 M5 9h14v4a7 7 0 01-14 0V9z M12 16v5" /></>,
    legal: <><path d="M12 2v20 M5 10l7-8 7 8 M5 10h14 M5 10l-2 6h6l-2-6 M19 10l2 6h-6l2-6" /></>,
    shield: <><path d="M12 2l9 4v6c0 6-4 10-9 12-5-2-9-6-9-12V6l9-4z" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    check: <><path d="M5 12l4 4 10-10" /></>,
    x: <><path d="M6 6l12 12M18 6L6 18" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    eye: <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></>,
    lock: <><rect x="5" y="11" width="14" height="10" rx="1" /><path d="M8 11V7a4 4 0 018 0v4" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    upload: <><path d="M12 16V4M5 11l7-7 7 7M5 20h14" /></>,
    logout: <><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4 M16 17l5-5-5-5 M21 12H9" /></>,
  };
  return (
    <svg style={style} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {paths[name] ?? paths.home}
    </svg>
  );
};
