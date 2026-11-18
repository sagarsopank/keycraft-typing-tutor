import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getStoredSessions,
  saveSessionToStorage,
  clearStoredSessions
} from './historyStorage';
import {
  DEFAULT_SETTINGS,
  getStoredSettings,
  saveSettingsToStorage
} from './settingsStorage';
import {
  getStoredCompletedLevels,
  getStoredTroubledKeys,
  mergeSessionsIntoCompletedLevels,
  recordCompletedLevel,
  saveTroubledKeys
} from './progressStorage';
import { calculateCumulativeXp } from '../services/syncService';
import { PracticeSession } from '../types';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
    removeItem(key: string) {
      store.delete(key);
    },
    clear() {
      store.clear();
    }
  };
}

test('historyStorage starts empty, stays empty after clear, and filters malformed entries', () => {
  const mem = createMemoryStorage();
  (globalThis as unknown as { localStorage: typeof mem }).localStorage = mem;

  // New learners have no demo records mixed into their personal history.
  const initial = getStoredSessions();
  assert.equal(initial.length, 0);

  // Clearing writes [] and stays empty on reload & after saving one new session
  clearStoredSessions();
  assert.deepEqual(getStoredSessions(), []);

  const saved = saveSessionToStorage({
    id: 'test-1',
    lessonId: 1,
    levelNumber: 1,
    lessonTitle: 'J, F, and Space',
    wpm: 55,
    rawWpm: 57,
    accuracy: 98,
    errorCount: 1,
    elapsedSeconds: 90,
    timestamp: Date.now(),
    xpEarned: 60
  });
  assert.equal(saved.length, 1);
  assert.equal(saved[0].id, 'test-1');
  assert.equal(saved[0].levelNumber, 1);

  // Inject malformed records and verify filtering
  mem.setItem(
    'typing_tutor_sessions_v2',
    JSON.stringify([
      { id: 'bad-nan', lessonId: 1, lessonTitle: 'Bad', wpm: 'NaN' },
      { id: '', lessonId: 1 },
      saved[0]
    ])
  );
  const filtered = getStoredSessions();
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 'test-1');
});

test('settingsStorage persists valid settings and clamps/falls back invalid values', () => {
  const mem = createMemoryStorage();
  (globalThis as unknown as { localStorage: typeof mem }).localStorage = mem;

  assert.deepEqual(getStoredSettings(), DEFAULT_SETTINGS);

  saveSettingsToStorage({
    ...DEFAULT_SETTINGS,
    keyboardStyle: 'marble',
    showHands: false,
    soundVolume: 0.35,
    fontFamily: 'space-mono'
  });

  const loaded = getStoredSettings();
  assert.equal(loaded.keyboardStyle, 'marble');
  assert.equal(loaded.showHands, false);
  assert.equal(loaded.soundVolume, 0.35);
  assert.equal(loaded.fontFamily, 'space-mono');

  // Corrupt values should clamp or fall back safely
  mem.setItem(
    'typing_tutor_settings_v1',
    JSON.stringify({
      keyboardStyle: 'invalid-style',
      handOpacity: 99,
      soundVolume: -5,
      fontSize: 'giant',
      fontFamily: 'non-existent-font'
    })
  );
  const sanitized = getStoredSettings();
  assert.equal(sanitized.keyboardStyle, DEFAULT_SETTINGS.keyboardStyle);
  assert.equal(sanitized.handOpacity, 0.95);
  assert.equal(sanitized.soundVolume, 0);
  assert.equal(sanitized.fontSize, DEFAULT_SETTINGS.fontSize);
  assert.equal(sanitized.fontFamily, 'raleway');
});

test('history and progress retain real lifetime records beyond 100 sessions', () => {
  const mem = createMemoryStorage();
  (globalThis as unknown as { localStorage: typeof mem }).localStorage = mem;

  assert.deepEqual(getStoredSessions(), []);

  // Save passing level completion & low-accuracy attempt (<80%)
  let map = getStoredCompletedLevels();
  map = recordCompletedLevel(map, { lessonId: 1, levelNumber: 1, wpm: 45, accuracy: 95 });
  map = recordCompletedLevel(map, { lessonId: 1, levelNumber: 2, wpm: 20, accuracy: 65 });
  map = recordCompletedLevel(map, { lessonId: 999, levelNumber: 1, wpm: 50, accuracy: 99 });
  // One correct character with 90s timer expiration (100% accuracy, 0 WPM, 1 keystroke) must not earn mastery
  map = recordCompletedLevel(map, { lessonId: 1, levelNumber: 3, wpm: 0, accuracy: 100, totalKeystrokes: 1 });
  // Incomplete drill attempt must not earn mastery
  map = recordCompletedLevel(map, { lessonId: 1, levelNumber: 4, wpm: 30, accuracy: 90, isFinishedDrill: false });

  const reloadedMap = getStoredCompletedLevels();
  assert.ok(reloadedMap['1-1']);
  assert.equal(reloadedMap['1-1'].bestWpm, 45);
  assert.equal(reloadedMap['1-2'], undefined);
  assert.equal(reloadedMap['999-1'], undefined);
  assert.equal(reloadedMap['1-3'], undefined);
  assert.equal(reloadedMap['1-4'], undefined);

  // Display limits must not trim the history used for lifetime XP.
  clearStoredSessions();
  for (let i = 0; i < 105; i++) {
    saveSessionToStorage({
      id: `bulk-${i}`,
      lessonId: 2,
      levelNumber: 3,
      lessonTitle: 'U, R, and K Keys',
      wpm: 40 + (i % 10),
      rawWpm: 45,
      accuracy: 92,
      errorCount: 1,
      elapsedSeconds: 90,
      correctChars: 150,
      totalKeystrokes: 151,
      timestamp: Date.now() + i,
      xpEarned: 60
    });
  }
  const latestLog = getStoredSessions();
  assert.equal(latestLog.length, 105);
  assert.equal(calculateCumulativeXp(latestLog), 6550);
  const merged = mergeSessionsIntoCompletedLevels(latestLog, getStoredCompletedLevels());
  assert.ok(merged['1-1']);
  assert.ok(merged['2-3']);

  // Troubled keys persistence across reloads
  saveTroubledKeys({ f: 4, ';': 2 });
  assert.deepEqual(getStoredTroubledKeys(), { f: 4, ';': 2 });
});

test('legacy demo history grants no new progress and exact seed-only checkmarks are removed', () => {
  const mem = createMemoryStorage();
  (globalThis as unknown as { localStorage: typeof mem }).localStorage = mem;
  const seed: PracticeSession = {
    id: 'seed-1', lessonId: 1, levelNumber: 1, lessonTitle: 'Demo', wpm: 34, rawWpm: 36,
    accuracy: 96, errorCount: 3, elapsedSeconds: 92, timestamp: 1000, xpEarned: 68
  };
  mem.setItem('typing_tutor_sessions_v2', JSON.stringify([seed]));
  mem.setItem('keycraft_completed_levels_v1', JSON.stringify({
    '1-1': { lessonId: 1, levelNumber: 1, bestWpm: 34, bestAccuracy: 96, completedAt: 1000 }
  }));
  assert.deepEqual(getStoredSessions(), []);
  assert.deepEqual(getStoredCompletedLevels(), {});
  assert.deepEqual(mergeSessionsIntoCompletedLevels([seed], {}), {});
  // A real pass must survive legacy clean-up, including a result worse than the demo.
  mem.setItem('keycraft_completed_levels_v1', JSON.stringify({
    '1-1': { lessonId: 1, levelNumber: 1, bestWpm: 34, bestAccuracy: 96, completedAt: 1000 }
  }));
  mem.setItem('typing_tutor_sessions_v2', JSON.stringify([seed, { ...seed, id: 'real-pass', wpm: 30, accuracy: 90, timestamp: 2000 }]));
  assert.ok(getStoredCompletedLevels()['1-1']);
});
