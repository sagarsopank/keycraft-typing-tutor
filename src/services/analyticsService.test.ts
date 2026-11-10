import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getOrCreateClientVisitId,
  getOrCreateVisitorId,
  isAnalyticsOptedOut,
  sendAnalyticsEvent,
  setAnalyticsOptOut
} from './analyticsService';

function setupMockEnv(doNotTrack?: string) {
  const localMap = new Map<string, string>();
  const sessionMap = new Map<string, string>();
  const makeStorage = (m: Map<string, string>) => ({
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => m.set(k, String(v)),
    removeItem: (k: string) => m.delete(k),
    clear: () => m.clear(),
    key: (i: number) => Array.from(m.keys())[i] ?? null,
    get length() {
      return m.size;
    }
  });
  (globalThis as unknown as { localStorage: Storage }).localStorage = makeStorage(
    localMap
  ) as unknown as Storage;
  (globalThis as unknown as { sessionStorage: Storage }).sessionStorage = makeStorage(
    sessionMap
  ) as unknown as Storage;
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { doNotTrack }
  });
}

test('visitor analytics generates stable non-PII IDs per storage scope', () => {
  setupMockEnv();
  const v1 = getOrCreateVisitorId();
  const v2 = getOrCreateVisitorId();
  assert.equal(v1, v2);
  assert.match(v1, /^[a-zA-Z0-9_-]{8,120}$/);

  const s1 = getOrCreateClientVisitId();
  const s2 = getOrCreateClientVisitId();
  assert.equal(s1, s2);
  assert.match(s1, /^[a-zA-Z0-9_-]{8,120}$/);
});

test('analytics honors opt-out preference and Do Not Track header without calling fetch', async () => {
  setupMockEnv(undefined);
  let fetchCalled = false;
  (globalThis as unknown as { fetch: typeof fetch }).fetch = (async () => {
    fetchCalled = true;
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }) as typeof fetch;

  setAnalyticsOptOut(true);
  assert.equal(isAnalyticsOptedOut(), true);
  const sentOptOut = await sendAnalyticsEvent({
    eventType: 'page_view',
    pagePath: 'practice'
  });
  assert.equal(sentOptOut, false);
  assert.equal(fetchCalled, false);

  // Also test Do Not Track = '1'
  setupMockEnv('1');
  assert.equal(isAnalyticsOptedOut(), true);
});
