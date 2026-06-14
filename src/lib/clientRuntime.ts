// ─── Client-side runtime utilities ───────────────────────────────────────────
//
// uid() generates a true UUID (RFC 4122) using crypto.randomUUID().
// crypto.randomUUID() is available in all modern browsers and Node.js ≥14.17.

export const uid = (_prefix?: string): string => crypto.randomUUID();

export const nowISO = () => new Date().toISOString();
export const hoursFromNow = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();
export const hoursAgo     = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

/** Generates a cryptographically secure 32-byte random hex string for checksums. */
export const generateChecksum = (): string => {
  const bytes = new Uint8Array(32);
  globalThis.crypto?.getRandomValues(bytes);
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
};

/** @deprecated Use generateChecksum() instead */
export const fakeHash = generateChecksum;
