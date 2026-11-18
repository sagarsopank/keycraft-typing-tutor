import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCumulativeXp,
  flushPendingSyncForUser,
  mergeSessions,
  recordAndSyncSessionForUser,
  resolveSettingsConflict,
  saveAndSyncSettingsForUser,
  syncOnAuthenticatedSession,
  toDbSettingsRow,
  SyncTransport
} from './syncService';
import {
  GUEST_SESSIONS_KEY,
  getUserSessionsCache,
  getPendingSyncQueue,
  getPendingSettingsSync,
  getUserSettingsCache
} from '../utils/cloudStorageCache';
import { DEFAULT_SETTINGS } from '../utils/settingsStorage';
import { PracticeSession } from '../types';
import type { Database } from '../lib/supabase/database.types';
import { setAnalyticsOptOut } from './analyticsService';

type DbPracticeRow = Database['public']['Tables']['practice_sessions']['Row'];
type DbSettingsRow = Database['public']['Tables']['user_settings']['Row'];

function installMemoryStorages() {
  const localMap = new Map<string, string>();
  const sessionMap = new Map<string, string>();
  const makeStorage = (m: Map<string, string>) => ({
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => m.set(k, String(v)),
    removeItem: (k: string) => m.delete(k),
    clear: () => m.clear(),
    key: (idx: number) => Array.from(m.keys())[idx] ?? null,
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
}

function createMockTransport(options?: { failNextUpload?: boolean }) {
  const cloudSessions = new Map<string, DbPracticeRow>();
  const cloudSettings = new Map<string, DbSettingsRow>();
  let failUpload = Boolean(options?.failNextUpload);

  const transport: SyncTransport = {
    async upsertPracticeSessions(userId, rows) {
      if (failUpload) {
        return { error: 'Simulated network failure' };
      }
      for (const r of rows) {
        const key = `${userId}::${r.client_session_id}`;
        cloudSessions.set(key, {
          id: `uuid-${r.client_session_id}`,
          user_id: userId,
          client_session_id: r.client_session_id,
          lesson_id: r.lesson_id,
          level_number: r.level_number ?? 1,
          lesson_title: r.lesson_title,
          wpm: r.wpm ?? 0,
          raw_wpm: r.raw_wpm ?? 0,
          accuracy: r.accuracy ?? 100,
          error_count: r.error_count ?? 0,
          elapsed_seconds: r.elapsed_seconds ?? 1,
          correct_chars: r.correct_chars ?? 0,
          total_keystrokes: r.total_keystrokes ?? 0,
          xp_earned: r.xp_earned ?? 0,
          completed_at: r.completed_at ?? new Date().toISOString(),
          created_at: new Date().toISOString()
        });
      }
      return { error: null };
    },
    async fetchPracticeSessions(userId, limit, offset = 0) {
      const rows = Array.from(cloudSessions.values())
        .filter((r) => r.user_id === userId)
        .sort((a, b) => Date.parse(b.completed_at) - Date.parse(a.completed_at))
        .slice(offset, offset + limit);
      return { rows, error: null };
    },
    async upsertUserSettings(row) {
      cloudSettings.set(row.user_id, {
        user_id: row.user_id,
        show_hands: row.show_hands ?? true,
        hand_opacity: row.hand_opacity ?? 0.72,
        skin_tone: row.skin_tone ?? 'medium-light',
        sound_enabled: row.sound_enabled ?? true,
        sound_volume: row.sound_volume ?? 0.6,
        sound_profile: row.sound_profile ?? 'tactile',
        color_coded_keys: row.color_coded_keys ?? false,
        stop_on_error: row.stop_on_error ?? true,
        show_live_hud: row.show_live_hud ?? false,
        font_size: row.font_size ?? 'extralarge',
        font_family: row.font_family ?? 'default',
        high_contrast: row.high_contrast ?? false,
        dyslexic_font: row.dyslexic_font ?? false,
        show_finger_guide_line: row.show_finger_guide_line ?? false,
        keyboard_style: row.keyboard_style ?? 'glass',
        analytics_opt_out: row.analytics_opt_out ?? false,
        updated_at: row.updated_at ?? new Date().toISOString()
      });
      return { error: null };
    },
    async fetchUserSettings(userId) {
      return { row: cloudSettings.get(userId) ?? null, error: null };
    }
  };

  return {
    transport,
    cloudSessions,
    cloudSettings,
    setFailUpload(v: boolean) {
      failUpload = v;
    }
  };
}

function makeSession(overrides: Partial<PracticeSession> = {}): PracticeSession {
  return {
    id: 'sess-real-1',
    lessonId: 1,
    levelNumber: 2,
    lessonTitle: 'J, F, and Space',
    wpm: 42,
    rawWpm: 44,
    accuracy: 96.5,
    errorCount: 2,
    elapsedSeconds: 90,
    correctChars: 180,
    totalKeystrokes: 182,
    timestamp: 1700000000000,
    xpEarned: 65,
    ...overrides
  };
}

test('syncOnAuthenticatedSession uploads genuine guest sessions, strictly excludes seed-* records, and prevents duplicates', async () => {
  installMemoryStorages();
  const mock = createMockTransport();

  const seedSession = makeSession({ id: 'seed-1', xpEarned: 500 });
  const realGuest1 = makeSession({ id: 'sess-guest-1', xpEarned: 45 });
  const realGuest2 = makeSession({ id: 'sess-guest-2', xpEarned: 55, timestamp: 1700000100000 });
  globalThis.localStorage.setItem(
    GUEST_SESSIONS_KEY,
    JSON.stringify([seedSession, realGuest1, realGuest2])
  );

  // First sync on signup/login for user-a
  const res1 = await syncOnAuthenticatedSession({
    transport: mock.transport,
    userId: 'user-a',
    isOnline: true
  });

  assert.equal(res1.syncedNowCount, 2);
  assert.equal(res1.sessions.length, 2);
  assert.equal(
    res1.sessions.some((s) => s.id.startsWith('seed-')),
    false
  );
  assert.equal(mock.cloudSessions.size, 2);
  assert.equal(mock.cloudSessions.has('user-a::seed-1'), false);

  // Verify cumulative XP ignores seed sessions
  assert.equal(calculateCumulativeXp(res1.sessions, 250), 350);

  // Second sync on another login does not duplicate cloud rows or migrate into user-b
  const res2 = await syncOnAuthenticatedSession({
    transport: mock.transport,
    userId: 'user-b',
    isOnline: true
  });
  assert.equal(res2.sessions.length, 0);
  assert.equal(mock.cloudSessions.size, 2);
});

test('offline settings keep their account privacy preference when another user changes the device preference', async () => {
  installMemoryStorages();
  const mock = createMockTransport();
  setAnalyticsOptOut(true);
  await saveAndSyncSettingsForUser({ transport: mock.transport, userId: 'private-user', settings: DEFAULT_SETTINGS, isOnline: false });
  setAnalyticsOptOut(false);
  await flushPendingSyncForUser({ transport: mock.transport, userId: 'private-user', isOnline: true });
  assert.equal(mock.cloudSettings.get('private-user')?.analytics_opt_out, true);
});

test('501 offline completions survive reload, upload in full, and retain lifetime XP on a fresh device', async () => {
  installMemoryStorages();
  const mock = createMockTransport();
  for (let i = 0; i < 501; i++) {
    await recordAndSyncSessionForUser({ transport: mock.transport, userId: 'bulk-user',
      session: makeSession({ id: `bulk-${i}`, xpEarned: 10, timestamp: 1700000000000 + i }), isOnline: false });
  }
  assert.equal(getPendingSyncQueue('bulk-user').length, 501);
  const flushed = await flushPendingSyncForUser({ transport: mock.transport, userId: 'bulk-user', isOnline: true });
  assert.equal(flushed.flushedSessions, 501);
  assert.equal(flushed.pendingCount, 0);
  // New browser storage must reconstruct the entire total, not just 500 rows.
  installMemoryStorages();
  const restored = await syncOnAuthenticatedSession({ transport: mock.transport, userId: 'bulk-user', isOnline: true });
  assert.equal(restored.sessions.length, 501);
  assert.equal(calculateCumulativeXp(restored.sessions), 5260);
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => { resolve = done; });
  return { promise, resolve };
}

test('a stale cloud snapshot does not hide a practice session completed during fetch', async () => {
  installMemoryStorages();
  const mock = createMockTransport();
  const started = deferred<void>();
  const release = deferred<void>();
  const transport: SyncTransport = { ...mock.transport, async fetchPracticeSessions(userId, limit, offset) {
    const snapshot = await mock.transport.fetchPracticeSessions(userId, limit, offset);
    started.resolve();
    await release.promise;
    return snapshot;
  }};
  const inFlight = syncOnAuthenticatedSession({ transport, userId: 'racing-user', isOnline: true });
  await started.promise;
  await recordAndSyncSessionForUser({ transport, userId: 'racing-user', session: makeSession(), isOnline: true });
  release.resolve();
  const result = await inFlight;
  assert.equal(result.sessions.length, 1);
  assert.equal(getUserSessionsCache('racing-user').length, 1);
});

test('acknowledging an old settings upload retains the newer offline revision for retry', async () => {
  installMemoryStorages();
  const mock = createMockTransport();
  const started = deferred<void>();
  const release = deferred<void>();
  const transport: SyncTransport = { ...mock.transport, async upsertUserSettings(row) {
    started.resolve(); await release.promise;
    return mock.transport.upsertUserSettings(row);
  }};
  await saveAndSyncSettingsForUser({ transport, userId: 'settings-user', settings: { ...DEFAULT_SETTINGS, soundVolume: 0.2 }, isOnline: false, updatedAt: 1000 });
  const flushing = flushPendingSyncForUser({ transport, userId: 'settings-user', isOnline: true });
  await started.promise;
  await saveAndSyncSettingsForUser({ transport, userId: 'settings-user', settings: { ...DEFAULT_SETTINGS, soundVolume: 0.8 }, isOnline: false, updatedAt: 2000 });
  release.resolve();
  await flushing;
  assert.equal(getPendingSettingsSync('settings-user')?.settings.soundVolume, 0.8);
  assert.equal(getUserSettingsCache('settings-user')?.settings.soundVolume, 0.8);
  await flushPendingSyncForUser({ transport, userId: 'settings-user', isOnline: true });
  assert.equal(getPendingSettingsSync('settings-user'), null);
  assert.equal(mock.cloudSettings.get('settings-user')?.sound_volume, 0.8);
});

test('online settings uploads run in account order and finish with the newest edit', async () => {
  installMemoryStorages();
  const mock = createMockTransport();
  const started = deferred<void>();
  const release = deferred<void>();
  const writes: number[] = [];
  const transport: SyncTransport = { ...mock.transport, async upsertUserSettings(row) {
    writes.push(row.sound_volume!);
    if (writes.length === 1) { started.resolve(); await release.promise; }
    return mock.transport.upsertUserSettings(row);
  }};
  const first = saveAndSyncSettingsForUser({ transport, userId: 'ordered-user', settings: { ...DEFAULT_SETTINGS, soundVolume: 0.2 }, isOnline: true, updatedAt: 1000 });
  await started.promise;
  const second = saveAndSyncSettingsForUser({ transport, userId: 'ordered-user', settings: { ...DEFAULT_SETTINGS, soundVolume: 0.8 }, isOnline: true, updatedAt: 2000 });
  assert.deepEqual(writes, [0.2]);
  release.resolve();
  await Promise.all([first, second]);
  assert.deepEqual(writes, [0.2, 0.8]);
  assert.equal(mock.cloudSettings.get('ordered-user')?.sound_volume, 0.8);
  assert.equal(getPendingSettingsSync('ordered-user'), null);
});

test('settings edited during a cloud read are not replaced by the older response', async () => {
  installMemoryStorages();
  const mock = createMockTransport();
  await mock.transport.upsertUserSettings(toDbSettingsRow('settings-race', { ...DEFAULT_SETTINGS, soundVolume: 0.2 }, 9000));
  const started = deferred<void>();
  const release = deferred<void>();
  const transport: SyncTransport = { ...mock.transport, async fetchUserSettings(uid) {
    const snapshot = await mock.transport.fetchUserSettings(uid);
    started.resolve(); await release.promise;
    return snapshot;
  }};
  const syncing = syncOnAuthenticatedSession({ transport, userId: 'settings-race', isOnline: true });
  await started.promise;
  // Even with clock skew, this unacknowledged edit happened after sync started.
  await saveAndSyncSettingsForUser({ transport, userId: 'settings-race', settings: { ...DEFAULT_SETTINGS, soundVolume: 0.8 }, isOnline: false, updatedAt: 2000 });
  release.resolve();
  const result = await syncing;
  assert.equal(result.settings?.soundVolume, 0.8);
  assert.equal(mock.cloudSettings.get('settings-race')?.sound_volume, 0.8);
});

test('a failed durable queue write retains result in memory and still uploads to cloud when online', async () => {
  installMemoryStorages();
  const mock = createMockTransport();
  const originalSet = localStorage.setItem.bind(localStorage);
  localStorage.setItem = (key, value) => {
    if (key.startsWith('keycraft_pending_sync_')) throw new Error('Storage quota exceeded');
    originalSet(key, value);
  };
  const session = makeSession({ id: 'quota-session-1' });
  const result = await recordAndSyncSessionForUser({
    transport: mock.transport,
    userId: 'quota-user',
    session,
    isOnline: true
  });
  // Cloud persistence succeeded independently despite local storage failure
  assert.equal(mock.cloudSessions.size, 1);
  assert.equal(result.status, 'synced');
  assert.match(result.storageWarning ?? '', /Storage quota exceeded/);
});

test('a failed durable queue write offline retains result in memory and syncs when online', async () => {
  installMemoryStorages();
  const mock = createMockTransport();
  const originalSet = localStorage.setItem.bind(localStorage);
  localStorage.setItem = (key, value) => {
    if (key.startsWith('keycraft_pending_sync_')) throw new Error('Storage quota exceeded');
    originalSet(key, value);
  };
  const session = makeSession({ id: 'offline-quota-1' });
  const offlineResult = await recordAndSyncSessionForUser({
    transport: mock.transport,
    userId: 'offline-quota-user',
    session,
    isOnline: false
  });
  assert.equal(offlineResult.status, 'offline');
  assert.equal(offlineResult.pendingCount, 1);
  assert.equal(mock.cloudSessions.size, 0);

  // When connection recovers, flushPendingSyncForUser syncs the in-memory session
  const flushed = await flushPendingSyncForUser({
    transport: mock.transport,
    userId: 'offline-quota-user',
    isOnline: true
  });
  assert.equal(flushed.flushedSessions, 1);
  assert.equal(mock.cloudSessions.size, 1);
  assert.equal(flushed.pendingCount, 0);
});

test('multi-account localStorage cache isolation keeps Account A and Account B completely separate', async () => {
  installMemoryStorages();
  const mock = createMockTransport();

  await recordAndSyncSessionForUser({
    transport: mock.transport,
    userId: 'user-a',
    session: makeSession({ id: 'sess-a-only' }),
    isOnline: true
  });
  await recordAndSyncSessionForUser({
    transport: mock.transport,
    userId: 'user-b',
    session: makeSession({ id: 'sess-b-only' }),
    isOnline: true
  });

  const cacheA = getUserSessionsCache('user-a');
  const cacheB = getUserSessionsCache('user-b');

  assert.deepEqual(
    cacheA.map((s) => s.id),
    ['sess-a-only']
  );
  assert.deepEqual(
    cacheB.map((s) => s.id),
    ['sess-b-only']
  );
});

test('offline practice queues pending sync and flushes cleanly once connection recovers', async () => {
  installMemoryStorages();
  const mock = createMockTransport({ failNextUpload: true });

  // Offline completion queues locally
  const offlineRes = await recordAndSyncSessionForUser({
    transport: mock.transport,
    userId: 'user-offline',
    session: makeSession({ id: 'sess-offline-1' }),
    isOnline: false
  });
  assert.equal(offlineRes.status, 'offline');
  assert.equal(offlineRes.pendingCount, 1);
  assert.equal(getPendingSyncQueue('user-offline').length, 1);

  // Online upload error keeps item queued safely
  const failedRetry = await flushPendingSyncForUser({
    transport: mock.transport,
    userId: 'user-offline',
    isOnline: true
  });
  assert.equal(failedRetry.pendingCount, 1);
  assert.ok(failedRetry.error);

  // Connection recovers -> flush succeeds and empties queue
  mock.setFailUpload(false);
  const okFlush = await flushPendingSyncForUser({
    transport: mock.transport,
    userId: 'user-offline',
    isOnline: true
  });
  assert.equal(okFlush.flushedSessions, 1);
  assert.equal(okFlush.pendingCount, 0);
  assert.equal(okFlush.error, null);
  assert.equal(mock.cloudSessions.has('user-offline::sess-offline-1'), true);
});

test('settings conflict resolution picks newest updatedAt and clamps hand_opacity to DB bounds', () => {
  const older = {
    settings: { ...DEFAULT_SETTINGS, keyboardStyle: 'marble' as const },
    updatedAt: 1000
  };
  const newer = {
    settings: { ...DEFAULT_SETTINGS, keyboardStyle: 'classic' as const },
    updatedAt: 2000
  };

  const cloudWins = resolveSettingsConflict(older, newer);
  assert.equal(cloudWins.winner, 'cloud');
  assert.equal(cloudWins.settings?.keyboardStyle, 'classic');

  const localWins = resolveSettingsConflict(newer, older);
  assert.equal(localWins.winner, 'local');
  assert.equal(localWins.settings?.keyboardStyle, 'classic');

  // Verify DB constraint compliance (hand_opacity >= 0.20 & font_family round-trip)
  const dbRow = toDbSettingsRow('user-1', {
    ...DEFAULT_SETTINGS,
    handOpacity: 0.15,
    fontFamily: 'ubuntu-mono'
  });
  assert.equal(dbRow.hand_opacity, 0.2);
  assert.equal(dbRow.font_family, 'ubuntu-mono');

  // Verify mergeSessions removes duplicates and filters seed-*
  const merged = mergeSessions(
    [makeSession({ id: 'sess-dup', wpm: 40 })],
    [makeSession({ id: 'seed-99' }), makeSession({ id: 'sess-dup', wpm: 45, correctChars: 200 })]
  );
  assert.equal(merged.length, 1);
  assert.equal(merged[0].id, 'sess-dup');
});

test('syncOnAuthenticatedSession propagates cloud analyticsOptOut and preserves char/keystroke counts', async () => {
  installMemoryStorages();
  const mock = createMockTransport();

  await mock.transport.upsertUserSettings({
    user_id: 'user-optout',
    show_hands: true,
    hand_opacity: 0.72,
    skin_tone: 'medium-light',
    sound_enabled: true,
    sound_volume: 0.6,
    sound_profile: 'tactile',
    color_coded_keys: false,
    stop_on_error: true,
    show_live_hud: false,
    font_size: 'extralarge',
    font_family: 'comfortaa',
    high_contrast: false,
    dyslexic_font: false,
    keyboard_style: 'glass',
    analytics_opt_out: true,
    updated_at: new Date(Date.now() + 60000).toISOString()
  });

  await recordAndSyncSessionForUser({
    transport: mock.transport,
    userId: 'user-optout',
    session: makeSession({
      id: 'sess-chars-1',
      correctChars: 185,
      totalKeystrokes: 190
    }),
    isOnline: true
  });

  const synced = await syncOnAuthenticatedSession({
    transport: mock.transport,
    userId: 'user-optout',
    isOnline: true
  });

  assert.equal(synced.analyticsOptOut, true);
  assert.equal(synced.settings?.fontFamily, 'comfortaa');
  assert.equal(synced.sessions.length, 1);
  assert.equal(synced.sessions[0].correctChars, 185);
  assert.equal(synced.sessions[0].totalKeystrokes, 190);
});
