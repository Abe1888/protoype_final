/**
 * localStore.ts
 * localStorage persistence layer for the Lakeview Prototype.
 * Replaces the PostgreSQL + Express backend entirely.
 */
import type { AppState } from '../types';
import { SEED_STATE } from '../data/seedData';

const STATE_KEY = 'lakeview_prototype_state_v3';
const SETUP_KEY = 'lakeview_prototype_setup';

// ── State ───────────────────────────────────────────────────────────────────

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      return {
        ...SEED_STATE,
        ...parsed,
        dataSubjectRequests: parsed.dataSubjectRequests ?? SEED_STATE.dataSubjectRequests ?? [],
        branchTransfers:     parsed.branchTransfers     ?? [],
        reviewReversals:     parsed.reviewReversals     ?? [],
        advanceCreditBalances: parsed.advanceCreditBalances ?? [],
        outageWindows:       parsed.outageWindows       ?? [],
        boardResolutions:    parsed.boardResolutions    ?? SEED_STATE.boardResolutions ?? [],
        legalHolds:          parsed.legalHolds          ?? [],
      };
    }
  } catch (e) {
    console.warn('[Prototype] Could not load state from localStorage, using seed.', e);
  }
  return SEED_STATE;
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('[Prototype] Could not save state to localStorage.', e);
  }
}

export function clearState(): void {
  localStorage.removeItem(STATE_KEY);
  localStorage.removeItem(SETUP_KEY);
}

// ── Setup wizard gate ────────────────────────────────────────────────────────

export interface SetupRecord {
  host: string;
  port: number;
  applicationDatabase: string;
  username: string;
  superAdminEmail: string;
  completedAt: string;
}

/** Returns true only after the wizard has been completed at least once. */
export function isSetupComplete(): boolean {
  try {
    return Boolean(localStorage.getItem(SETUP_KEY));
  } catch {
    return false;
  }
}

/** Called by InitialSetupWizard on successful finalization. */
export function markSetupComplete(record: SetupRecord): void {
  try {
    localStorage.setItem(SETUP_KEY, JSON.stringify(record));
  } catch (e) {
    console.warn('[Prototype] Could not persist setup record.', e);
  }
}

export function clearSetup(): void {
  try {
    localStorage.removeItem(SETUP_KEY);
  } catch (e) {
    console.warn('[Prototype] Could not clear setup record.', e);
  }
}

/** Read the original setup record (for Settings/About display). */
export function getSetupRecord(): SetupRecord | null {
  try {
    const raw = localStorage.getItem(SETUP_KEY);
    return raw ? (JSON.parse(raw) as SetupRecord) : null;
  } catch {
    return null;
  }
}
