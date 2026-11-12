import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import {
  DEFAULT_APP_THEME,
  THEME_OPTIONS,
  THEME_STORAGE_KEY,
  HOME_THEME_COLOR,
  applyDocumentPage,
  applyDocumentTheme,
  getNextTheme,
  getThemeOption,
  getStoredTheme,
  isProfessionalTheme,
  normalizeAppTheme,
  saveThemeToStorage
} from './themeStorage';

test('theme registry defines Obsidian Gold default and two distinct light themes', () => {
  assert.deepEqual(THEME_OPTIONS.map((option) => option.id), ['obsidian-gold', 'claymorphism', 'porcelain-violet']);
  assert.equal(getThemeOption('porcelain-violet').browserColor, '#F6F5FA');
  assert.equal(getThemeOption('porcelain-violet').colorScheme, 'light');
  assert.equal(getThemeOption('obsidian-gold').browserColor, '#111318');
  assert.equal(getThemeOption('obsidian-gold').colorScheme, 'dark');
  assert.equal(DEFAULT_APP_THEME, 'obsidian-gold');
});

test('theme cycling visits all four choices before returning to the default', () => {
  let theme = DEFAULT_APP_THEME;
  const visited = [];
  for (let index = 0; index < THEME_OPTIONS.length; index++) {
    visited.push(theme);
    theme = getNextTheme(theme);
  }
  assert.deepEqual(visited, THEME_OPTIONS.map((option) => option.id));
  assert.equal(theme, DEFAULT_APP_THEME);
});

test('normalizeAppTheme validates known themes and falls back safely', () => {
  assert.equal(normalizeAppTheme('dark-neon'), 'obsidian-gold');
  assert.equal(normalizeAppTheme('glass-light'), 'obsidian-gold');
  assert.equal(normalizeAppTheme('claymorphism'), 'claymorphism');
  assert.equal(normalizeAppTheme('porcelain-violet'), 'porcelain-violet');
  assert.equal(normalizeAppTheme('obsidian-gold'), 'obsidian-gold');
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
    assert.equal(getStoredTheme(), 'obsidian-gold');
    saveThemeToStorage('obsidian-gold');
    assert.equal(store.get(THEME_STORAGE_KEY), 'obsidian-gold');
    assert.equal(getStoredTheme(), 'obsidian-gold');

    saveThemeToStorage('claymorphism');
    assert.equal(store.get(THEME_STORAGE_KEY), 'claymorphism');
    assert.equal(getStoredTheme(), 'claymorphism');

    for (const option of THEME_OPTIONS) {
      saveThemeToStorage(option.id);
      assert.equal(getStoredTheme(), option.id);
      assert.equal(store.get(THEME_STORAGE_KEY), option.id);
    }

    store.set(THEME_STORAGE_KEY, 'glass-light');
    assert.equal(getStoredTheme(), 'obsidian-gold');
    assert.equal(store.get(THEME_STORAGE_KEY), 'obsidian-gold');

    store.set(THEME_STORAGE_KEY, 'dark-neon');
    assert.equal(getStoredTheme(), 'obsidian-gold');
    assert.equal(store.get(THEME_STORAGE_KEY), 'obsidian-gold');

    store.set(THEME_STORAGE_KEY, 'corrupt-value');
    assert.equal(getStoredTheme(), 'obsidian-gold');
  } finally {
    if (prevStorage === undefined) {
      delete (globalThis as Record<string, unknown>).localStorage;
    } else {
      (globalThis as Record<string, unknown>).localStorage = prevStorage;
    }
  }
});

test('pre-paint bootstrap migrates retired preferences and applies each supported scheme', () => {
  const bootstrap = readFileSync(new URL('../../public/theme-init.js', import.meta.url), 'utf8');
  for (const [stored, expected] of [
    ['glass-light', 'obsidian-gold'],
    ['dark-neon', 'obsidian-gold'],
    ...THEME_OPTIONS.map((option) => [option.id, option.id])
  ]) {
    const option = getThemeOption(normalizeAppTheme(expected));
    const storage = new Map([[THEME_STORAGE_KEY, stored]]);
    const attributes = new Map<string, string>();
    const meta = new Map<string, string>();
    const style: Record<string, unknown> = { setProperty() {} };
    const classes = new Set<string>();
    runInNewContext(bootstrap, {
      localStorage: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value)
      },
      document: {
        documentElement: { setAttribute: (key: string, value: string) => attributes.set(key, value), style, classList: { toggle: (name: string, enabled: boolean) => enabled ? classes.add(name) : classes.delete(name) } },
        querySelector: () => ({ setAttribute: (key: string, value: string) => meta.set(key, value) }),
        head: {}
      }
    });
    assert.equal(attributes.get('data-theme'), expected);
    assert.equal(style.colorScheme, option.colorScheme);
    assert.equal(classes.has('dark'), option.colorScheme === 'dark');
    assert.equal(attributes.get('data-professional-theme'), String(isProfessionalTheme(option.id)));
    assert.equal(meta.get('content'), option.browserColor);
    assert.equal(storage.get(THEME_STORAGE_KEY), expected);
  }
});

test('homepage bootstrap isolates marketing scheme while retaining every saved app theme', () => {
  const bootstrap = readFileSync(new URL('../../public/theme-init.js', import.meta.url), 'utf8');
  const routes = [
    ['/', '', '', true], ['/index.html', '', '', true], ['/', '#features', '', true],
    ['/practice', '', '', false], ['/', '#practice', '', false],
    ['/', '#reset-password', '', false], ['/', '#access_token=test&type=recovery', '', false],
    ['/', '', '?type=recovery', false]
  ] as const;
  for (const option of THEME_OPTIONS) {
    const theme = option.id;
    for (const [pathname, hash, search, home] of routes) {
      const storage = new Map<string, string>([[THEME_STORAGE_KEY, theme]]);
      const attributes = new Map<string, string>();
      const meta = new Map<string, string>();
      const classes = new Set<string>();
      const style: Record<string, unknown> = { setProperty() {} };
      runInNewContext(bootstrap, {
        location: { pathname, hash, search },
        localStorage: {
          getItem: (key: string) => storage.get(key) ?? null,
          setItem: (key: string, value: string) => storage.set(key, value)
        },
        document: {
          documentElement: { setAttribute: (key: string, value: string) => attributes.set(key, value), style, classList: { toggle: (name: string, enabled: boolean) => enabled ? classes.add(name) : classes.delete(name) } },
          querySelector: () => ({ setAttribute: (key: string, value: string) => meta.set(key, value) }), head: {}
        }
      });
      assert.equal(attributes.get('data-page'), home ? 'home' : 'app');
      assert.equal(attributes.get('data-theme'), theme);
      assert.equal(meta.get('content'), home ? HOME_THEME_COLOR : option.browserColor);
      assert.equal(style.colorScheme, home ? 'light' : option.colorScheme);
      assert.equal(classes.has('dark'), !home && option.colorScheme === 'dark');
      assert.equal(attributes.get('data-professional-theme'), String(isProfessionalTheme(theme)));
      assert.equal(storage.get(THEME_STORAGE_KEY), theme);
    }
  }
});

test('navigation and high contrast restore native scheme without replacing the selected theme', () => {
  const previous = (globalThis as Record<string, unknown>).document;
  const attributes = new Map<string, string>();
  const meta = new Map<string, string>();
  const classes = new Set<string>();
  const style: Record<string, unknown> = {};
  (globalThis as Record<string, unknown>).document = {
    documentElement: {
      setAttribute: (key: string, value: string) => attributes.set(key, value),
      getAttribute: (key: string) => attributes.get(key) ?? null,
      style,
      classList: { toggle: (name: string, enabled: boolean) => enabled ? classes.add(name) : classes.delete(name) }
    },
    querySelector: () => ({ setAttribute: (key: string, value: string) => meta.set(key, value) })
  };
  try {
    for (const option of THEME_OPTIONS) {
      const theme = option.id;
      applyDocumentTheme(theme);
      applyDocumentPage('home');
      applyDocumentTheme(theme);
      assert.equal(attributes.get('data-theme'), theme);
      assert.equal(meta.get('content'), HOME_THEME_COLOR);
      assert.equal(style.colorScheme, 'light');
      assert.equal(classes.has('dark'), false);
      assert.equal(attributes.get('data-professional-theme'), String(isProfessionalTheme(theme)));
      applyDocumentPage('practice');
      assert.equal(meta.get('content'), option.browserColor);
      assert.equal(style.colorScheme, option.colorScheme);
      assert.equal(classes.has('dark'), option.colorScheme === 'dark');
    }
    attributes.set('data-high-contrast', 'true');
    applyDocumentTheme('obsidian-gold');
    applyDocumentPage('practice');
    assert.equal(attributes.get('data-theme'), 'obsidian-gold');
    assert.equal(style.colorScheme, 'light');
    assert.equal(classes.has('dark'), false);
    assert.equal(meta.get('content'), '#FFFFFF');
    applyDocumentPage('home');
    assert.equal(meta.get('content'), HOME_THEME_COLOR);
    assert.equal(style.colorScheme, 'light');
    attributes.set('data-high-contrast', 'false');
    applyDocumentPage('practice');
    assert.equal(attributes.get('data-theme'), 'obsidian-gold');
    assert.equal(style.colorScheme, 'dark');
    assert.equal(classes.has('dark'), true);
    assert.equal(meta.get('content'), getThemeOption('obsidian-gold').browserColor);
  } finally {
    if (previous === undefined) delete (globalThis as Record<string, unknown>).document;
    else (globalThis as Record<string, unknown>).document = previous;
  }
});

test('pre-paint high contrast overrides Obsidian native controls while retaining Home cobalt and preferences', () => {
  const bootstrap = readFileSync(new URL('../../public/theme-init.js', import.meta.url), 'utf8');
  const savedSettings = JSON.stringify({ highContrast: true, fontFamily: 'raleway' });
  for (const [pathname, hash, home] of [['/practice', '', false], ['/', '#practice', false], ['/', '', true]] as const) {
    const storage = new Map([[THEME_STORAGE_KEY, 'obsidian-gold'], ['typing_tutor_settings_v1', savedSettings]]);
    const attributes = new Map<string, string>();
    const meta = new Map<string, string>();
    const classes = new Set<string>();
    const style: Record<string, unknown> = { setProperty() {} };
    runInNewContext(bootstrap, {
      location: { pathname, hash, search: '' },
      localStorage: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value)
      },
      document: {
        documentElement: {
          setAttribute: (key: string, value: string) => attributes.set(key, value), style,
          classList: { toggle: (name: string, enabled: boolean) => enabled ? classes.add(name) : classes.delete(name) }
        },
        querySelector: () => ({ setAttribute: (key: string, value: string) => meta.set(key, value) }), head: {}
      }
    });
    assert.equal(attributes.get('data-theme'), 'obsidian-gold');
    assert.equal(attributes.get('data-high-contrast'), 'true');
    assert.equal(attributes.get('data-professional-theme'), 'true');
    assert.equal(style.colorScheme, 'light');
    assert.equal(classes.has('dark'), false);
    assert.equal(meta.get('content'), home ? HOME_THEME_COLOR : '#FFFFFF');
    assert.equal(storage.get(THEME_STORAGE_KEY), 'obsidian-gold');
    assert.equal(storage.get('typing_tutor_settings_v1'), savedSettings);
  }
});

test('all three themes render the accessible theme control through the real provider', () => {
  const previous = (globalThis as Record<string, unknown>).localStorage;
  const ThemeProbe = () => {
    const { theme, isProfessional, isDark } = useTheme();
    return createElement('output', { 'data-theme': theme, 'data-professional': isProfessional, 'data-dark': isDark });
  };
  try {
    for (const { id: theme } of THEME_OPTIONS) {
      (globalThis as Record<string, unknown>).localStorage = {
        getItem: (key: string) => key === THEME_STORAGE_KEY ? theme : null,
        setItem() {}
      };
      const markup = renderToStaticMarkup(createElement(ThemeProvider, {
        children: [createElement(ThemeSwitcher, { key: 'switcher' }), createElement(ThemeProbe, { key: 'probe' })]
      }));
      assert.ok(markup.includes('Themes'));
      assert.ok(markup.includes('aria-haspopup="menu"'));
      assert.ok(markup.includes(`data-theme="${theme}" data-professional="${isProfessionalTheme(theme)}" data-dark="${getThemeOption(theme).colorScheme === 'dark'}"`));
      assert.equal(/dark.neon|kc-neon/i.test(markup), false);
    }
  } finally {
    if (previous === undefined) delete (globalThis as Record<string, unknown>).localStorage;
    else (globalThis as Record<string, unknown>).localStorage = previous;
  }
});
