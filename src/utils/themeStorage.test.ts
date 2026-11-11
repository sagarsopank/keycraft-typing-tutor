import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_APP_THEME,
  THEME_OPTIONS,
  THEME_STORAGE_KEY,
  getStoredTheme,
  normalizeAppTheme,
  saveThemeToStorage
} from './themeStorage';

test('THEME_OPTIONS registers Dark Neon first, Glass Sky second, and Soft Clay third', () => {
  assert.equal(THEME_OPTIONS.length, 3);
  assert.equal(THEME_OPTIONS[0].id, 'dark-neon');
  assert.equal(THEME_OPTIONS[1].id, 'glass-light');
  assert.equal(THEME_OPTIONS[2].id, 'claymorphism');
  assert.equal(DEFAULT_APP_THEME, 'dark-neon');
});

test('normalizeAppTheme validates known themes and falls back safely', () => {
  assert.equal(normalizeAppTheme('dark-neon'), 'dark-neon');
  assert.equal(normalizeAppTheme('glass-light'), 'glass-light');
  assert.equal(normalizeAppTheme('claymorphism'), 'claymorphism');
  assert.equal(normalizeAppTheme('unknown-theme'), DEFAULT_APP_THEME);
  assert.equal(normalizeAppTheme(null), DEFAULT_APP_THEME);
  assert.equal(normalizeAppTheme(123), DEFAULT_APP_THEME);
});

test('getStoredTheme and saveThemeToStorage persist cleanly when localStorage exists', () => {
  const store = new Map<string, string>();
  const prevStorage = (globalThis as Record<string, unknown>).localStorage;
  (globalThis as Record<string, unknown>).localStorage = {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => store.set(k, v)
  };

  try {
    assert.equal(getStoredTheme(), 'dark-neon');
    saveThemeToStorage('glass-light');
    assert.equal(store.get(THEME_STORAGE_KEY), 'glass-light');
    assert.equal(getStoredTheme(), 'glass-light');

    saveThemeToStorage('claymorphism');
    assert.equal(store.get(THEME_STORAGE_KEY), 'claymorphism');
    assert.equal(getStoredTheme(), 'claymorphism');

    store.set(THEME_STORAGE_KEY, 'corrupt-value');
    assert.equal(getStoredTheme(), 'dark-neon');
  } finally {
    if (prevStorage === undefined) {
      delete (globalThis as Record<string, unknown>).localStorage;
    } else {
      (globalThis as Record<string, unknown>).localStorage = prevStorage;
    }
  }
});
