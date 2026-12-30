import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEMO_ACCESS_WINDOW_MS,
  getDemoRemainingMs,
  isDemoAccessAllowed,
  markDemoStarted,
  readDemoFirstStartedAt,
  type DemoGateStorageAdapter,
} from './demoGate';

function createMemoryAdapter(): DemoGateStorageAdapter & {
  store: Map<string, string>;
  cookies: Map<string, string>;
} {
  const store = new Map<string, string>();
  const cookies = new Map<string, string>();
  return {
    store,
    cookies,
    getStorageItem: (k) => store.get(k) ?? null,
    setStorageItem: (k, v) => {
      store.set(k, v);
    },
    getCookieString: () =>
      Array.from(cookies.entries())
        .map(([k, v]) => `${k}=${v}`)
        .join('; '),
    setCookieString: (assignment) => {
      const firstPair = assignment.split(';')[0] ?? '';
      const eq = firstPair.indexOf('=');
      if (eq !== -1) {
        cookies.set(firstPair.slice(0, eq).trim(), firstPair.slice(eq + 1).trim());
      }
    },
  };
}

test('demoGate allows initial access, locks in original start timestamp, and expires silently at 24h', () => {
  const adapter = createMemoryAdapter();
  const t0 = 1_798_560_000_000;

  // Before first launch
  assert.equal(readDemoFirstStartedAt(t0, adapter), null);
  assert.equal(isDemoAccessAllowed(t0, adapter), true);
  assert.equal(getDemoRemainingMs(t0, adapter), DEMO_ACCESS_WINDOW_MS);

  // First launch records t0
  const recorded = markDemoStarted(t0, adapter);
  assert.equal(recorded, t0);
  assert.equal(isDemoAccessAllowed(t0, adapter), true);

  // Re-clicking demo 6 hours later keeps original t0 (cannot reset clock)
  const sixHoursLater = t0 + 6 * 60 * 60 * 1000;
  assert.equal(markDemoStarted(sixHoursLater, adapter), t0);
  assert.equal(isDemoAccessAllowed(sixHoursLater, adapter), true);
  assert.equal(getDemoRemainingMs(sixHoursLater, adapter), 18 * 60 * 60 * 1000);

  // 1 ms before 24h mark -> still allowed
  assert.equal(isDemoAccessAllowed(t0 + DEMO_ACCESS_WINDOW_MS - 1, adapter), true);
  assert.equal(getDemoRemainingMs(t0 + DEMO_ACCESS_WINDOW_MS - 1, adapter), 1);

  // Exactly at 24h mark and beyond -> blocked
  assert.equal(isDemoAccessAllowed(t0 + DEMO_ACCESS_WINDOW_MS, adapter), false);
  assert.equal(getDemoRemainingMs(t0 + DEMO_ACCESS_WINDOW_MS, adapter), 0);
  assert.equal(isDemoAccessAllowed(t0 + 3 * DEMO_ACCESS_WINDOW_MS, adapter), false);
});

test('demoGate heals cleared localStorage from first-party cookie and resists newer timestamps', () => {
  const adapter = createMemoryAdapter();
  const t0 = 1_798_560_000_000;
  markDemoStarted(t0, adapter);

  // Clear localStorage only — cookie still enforces original 24h mark
  adapter.store.clear();
  assert.equal(readDemoFirstStartedAt(t0 + DEMO_ACCESS_WINDOW_MS, adapter), t0);
  assert.equal(isDemoAccessAllowed(t0 + DEMO_ACCESS_WINDOW_MS, adapter), false);
  assert.equal(adapter.store.get('finflow_demo_ts_v1'), String(t0));
});
