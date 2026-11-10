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

test('historyStorage seeds once, stays empty after clear, and filters malformed entries', () => {
  const mem = createMemoryStorage();
  (globalThis as unknown as { localStorage: typeof mem }).localStorage = mem;

  // Initial load seeds 3 sessions for Learn the Keys 1
  const initial = getStoredSessions();
  assert.equal(initial.length, 3);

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
    soundVolume: 0.35
  });

  const loaded = getStoredSettings();
  assert.equal(loaded.keyboardStyle, 'marble');
  assert.equal(loaded.showHands, false);
  assert.equal(loaded.soundVolume, 0.35);

  // Corrupt values should clamp or fall back safely
  mem.setItem(
    'typing_tutor_settings_v1',
    JSON.stringify({
      keyboardStyle: 'invalid-style',
      handOpacity: 99,
      soundVolume: -5,
      fontSize: 'giant'
    })
  );
  const sanitized = getStoredSettings();
  assert.equal(sanitized.keyboardStyle, DEFAULT_SETTINGS.keyboardStyle);
  assert.equal(sanitized.handOpacity, 0.95);
  assert.equal(sanitized.soundVolume, 0.1);
  assert.equal(sanitized.fontSize, DEFAULT_SETTINGS.fontSize);
});
