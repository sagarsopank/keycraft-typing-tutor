import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCumulativeXp,
  flushPendingSyncForUser,
  mergeSessions,
  recordAndSyncSessionForUser,
  resolveSettingsConflict,
  syncOnAuthenticatedSession,
  toDbSettingsRow,
  SyncTransport
} from './syncService';
import {
  GUEST_SESSIONS_KEY,
  getUserSessionsCache,
  getPendingSyncQueue
} from '../utils/cloudStorageCache';
import { DEFAULT_SETTINGS } from '../utils/settingsStorage';
import { PracticeSession } from '../types';
import type { Database } from '../lib/supabase/database.types';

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
    async fetchPracticeSessions(userId, limit) {
      const rows = Array.from(cloudSessions.values())
        .filter((r) => r.user_id === userId)
        .slice(0, limit);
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

  // Verify DB constraint compliance (hand_opacity >= 0.20)
  const dbRow = toDbSettingsRow('user-1', { ...DEFAULT_SETTINGS, handOpacity: 0.15 });
  assert.equal(dbRow.hand_opacity, 0.2);

  // Verify mergeSessions removes duplicates and filters seed-*
  const merged = mergeSessions(
    [makeSession({ id: 'sess-dup', wpm: 40 })],
    [makeSession({ id: 'seed-99' }), makeSession({ id: 'sess-dup', wpm: 45, correctChars: 200 })]
  );
  assert.equal(merged.length, 1);
  assert.equal(merged[0].id, 'sess-dup');
});
