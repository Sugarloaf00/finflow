export const DEMO_ACCESS_WINDOW_MS = 24 * 60 * 60 * 1000;

const DEMO_STORAGE_KEY = 'finflow_demo_ts_v1';
const DEMO_COOKIE_KEY = 'ff_dts';
const COOKIE_MAX_AGE_SECONDS = 365 * 24 * 60 * 60;

export interface DemoGateStorageAdapter {
  getStorageItem: (key: string) => string | null;
  setStorageItem: (key: string, value: string) => void;
  getCookieString: () => string;
  setCookieString: (cookieAssignment: string) => void;
}

const browserAdapter: DemoGateStorageAdapter = {
  getStorageItem(key: string): string | null {
    try {
      return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    } catch {
      return null;
    }
  },
  setStorageItem(key: string, value: string): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, value);
      }
    } catch {
      // ignore storage quota / privacy mode errors
    }
  },
  getCookieString(): string {
    try {
      return typeof document !== 'undefined' ? document.cookie || '' : '';
    } catch {
      return '';
    }
  },
  setCookieString(cookieAssignment: string): void {
    try {
      if (typeof document !== 'undefined') {
        document.cookie = cookieAssignment;
      }
    } catch {
      // ignore cookie errors
    }
  },
};

function parseValidTimestamp(raw: string | null | undefined, nowMs: number): number | null {
  if (!raw) return null;
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  // Guard against corrupted far-future values so clock tampering cannot grant eternal demo access
  if (parsed > nowMs + 60_000) return nowMs;
  return parsed;
}

function readCookieValue(cookieStr: string, name: string): string | null {
  if (!cookieStr) return null;
  const parts = cookieStr.split(';');
  for (const part of parts) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const k = part.slice(0, eqIdx).trim();
    if (k === name) {
      return decodeURIComponent(part.slice(eqIdx + 1).trim());
    }
  }
  return null;
}

function persistTimestamp(ts: number, adapter: DemoGateStorageAdapter): void {
  const encoded = String(Math.floor(ts));
  adapter.setStorageItem(DEMO_STORAGE_KEY, encoded);
  adapter.setCookieString(
    `${DEMO_COOKIE_KEY}=${encodeURIComponent(encoded)}; Max-Age=${COOKIE_MAX_AGE_SECONDS}; Path=/; SameSite=Lax`
  );
}

/**
 * Reads the earliest recorded demo start timestamp across localStorage and first-party cookie,
 * healing whichever store was cleared so repeated demo launches cannot reset the initial clock.
 */
export function readDemoFirstStartedAt(
  nowMs: number = Date.now(),
  adapter: DemoGateStorageAdapter = browserAdapter
): number | null {
  const fromStorage = parseValidTimestamp(adapter.getStorageItem(DEMO_STORAGE_KEY), nowMs);
  const fromCookie = parseValidTimestamp(
    readCookieValue(adapter.getCookieString(), DEMO_COOKIE_KEY),
    nowMs
  );

  if (fromStorage !== null && fromCookie !== null) {
    const earliest = Math.min(fromStorage, fromCookie);
    if (fromStorage !== earliest || fromCookie !== earliest) {
      persistTimestamp(earliest, adapter);
    }
    return earliest;
  }

  const single = fromStorage ?? fromCookie;
  if (single !== null) {
    persistTimestamp(single, adapter);
  }
  return single;
}

/**
 * Records the initial demo launch timestamp if none exists yet.
 * Subsequent launches preserve the original timestamp.
 */
export function markDemoStarted(
  nowMs: number = Date.now(),
  adapter: DemoGateStorageAdapter = browserAdapter
): number {
  const existing = readDemoFirstStartedAt(nowMs, adapter);
  if (existing !== null) {
    return existing;
  }
  const cleanNow = Math.floor(nowMs);
  persistTimestamp(cleanNow, adapter);
  return cleanNow;
}

/**
 * Milliseconds remaining in the silent demo access window.
 */
export function getDemoRemainingMs(
  nowMs: number = Date.now(),
  adapter: DemoGateStorageAdapter = browserAdapter
): number {
  const startedAt = readDemoFirstStartedAt(nowMs, adapter);
  if (startedAt === null) {
    return DEMO_ACCESS_WINDOW_MS;
  }
  return Math.max(0, startedAt + DEMO_ACCESS_WINDOW_MS - nowMs);
}

/**
 * True if the visitor has never launched the demo or is still within the active demo window.
 */
export function isDemoAccessAllowed(
  nowMs: number = Date.now(),
  adapter: DemoGateStorageAdapter = browserAdapter
): boolean {
  return getDemoRemainingMs(nowMs, adapter) > 0;
}
