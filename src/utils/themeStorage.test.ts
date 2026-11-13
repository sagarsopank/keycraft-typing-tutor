import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ColorMode } from '../types';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import {
  COLOR_MODE_COLORS,
  COLOR_MODE_STORAGE_KEY,
  LEGACY_THEME_STORAGE_KEY,
  applyDocumentColorMode,
  applyDocumentPage,
  getStoredColorMode,
  getSystemColorMode,
  normalizeColorMode,
  saveColorMode
} from './themeStorage';

function withGlobals(values: Record<string, unknown>, run: () => void) {
  const descriptors = new Map(Object.keys(values).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(values)) Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  try {
    run();
  } finally {
    for (const [key, descriptor] of descriptors) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as Record<string, unknown>)[key];
    }
  }
}

function storageFor(store: Map<string, string>) {
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value)
  };
}

function documentFixture() {
  const attributes = new Map<string, string>();
  const meta = new Map<string, string>();
  const classes = new Set<string>();
  const style: Record<string, unknown> = { setProperty() {} };
  return {
    attributes, meta, classes, style,
    document: {
      documentElement: {
        setAttribute: (key: string, value: string) => attributes.set(key, value),
        getAttribute: (key: string) => attributes.get(key) ?? null,
        style,
        classList: { toggle: (name: string, enabled: boolean) => enabled ? classes.add(name) : classes.delete(name) }
      },
      querySelector: () => ({ setAttribute: (key: string, value: string) => meta.set(key, value) }),
      head: {}
    }
  };
}

const bootstrap = readFileSync(new URL('../../public/theme-init.js', import.meta.url), 'utf8');
const legacyModes: Array<[string, ColorMode]> = [
  ['obsidian-gold', 'dark'], ['dark-neon', 'dark'], ['claymorphism', 'light'],
  ['porcelain-violet', 'light'], ['glass-light', 'light']
];

test('fresh appearance follows device preference without saving an explicit choice', () => {
  const store = new Map<string, string>();
  for (const systemDark of [false, true]) {
    withGlobals({ localStorage: storageFor(store), window: { matchMedia: () => ({ matches: systemDark }) } }, () => {
      assert.equal(getStoredColorMode(), null);
      assert.equal(getSystemColorMode(), systemDark ? 'dark' : 'light');
      const markup = renderToStaticMarkup(createElement(ThemeProvider, { children: createElement(ThemeSwitcher) }));
      assert.ok(markup.includes(systemDark ? 'Switch to light mode' : 'Switch to dark mode'));
      assert.equal(store.has(COLOR_MODE_STORAGE_KEY), false);
    });
  }
});

test('legacy appearance migrates by brightness without changing practice, settings, or legacy data', () => {
  for (const [legacy, expected] of legacyModes) {
    const store = new Map([
      [LEGACY_THEME_STORAGE_KEY, legacy],
      ['typing_tutor_settings_v1', '{"highContrast":true,"fontFamily":"opendyslexic"}'],
      ['typing_tutor_sessions_v2', '[{"id":"retained-session"}]']
    ]);
    const previous = new Map(store);
    withGlobals({ localStorage: storageFor(store) }, () => {
      assert.equal(getStoredColorMode(), expected);
      assert.equal(store.get(COLOR_MODE_STORAGE_KEY), expected);
      for (const [key, value] of previous) assert.equal(store.get(key), value);
    });
  }
});

test('explicit light or dark choice overrides legacy and system preferences', () => {
  const store = new Map([[LEGACY_THEME_STORAGE_KEY, 'obsidian-gold']]);
  withGlobals({ localStorage: storageFor(store), window: { matchMedia: () => ({ matches: true }) } }, () => {
    saveColorMode('light');
    assert.equal(getStoredColorMode(), 'light');
    saveColorMode('dark');
    assert.equal(getStoredColorMode(), 'dark');
    assert.equal(store.get(COLOR_MODE_STORAGE_KEY), 'dark');
  });
});

test('invalid values and restricted storage fall back safely without inventing a saved preference', () => {
  for (const value of [null, undefined, 123, 'system', 'unknown', 'toString', 'obsidian-gold']) {
    assert.equal(normalizeColorMode(value), null);
  }
  assert.equal(normalizeColorMode('light'), 'light');
  assert.equal(normalizeColorMode('dark'), 'dark');
  const store = new Map([[COLOR_MODE_STORAGE_KEY, 'bad'], [LEGACY_THEME_STORAGE_KEY, 'toString']]);
  withGlobals({ localStorage: storageFor(store), window: undefined }, () => {
    assert.equal(getStoredColorMode(), null);
    assert.equal(getSystemColorMode(), 'light');
  });
  withGlobals({ localStorage: { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } } }, () => {
    assert.equal(getStoredColorMode(), null);
    assert.doesNotThrow(() => saveColorMode('dark'));
  });
  withGlobals({ localStorage: { getItem: (key: string) => key === LEGACY_THEME_STORAGE_KEY ? 'dark-neon' : null, setItem() { throw new Error('quota'); } } }, () => {
    assert.equal(getStoredColorMode(), 'dark');
  });
});

test('pre-paint bootstrap matches runtime preference resolution for migrated, explicit, and fresh browsers', () => {
  const cases: Array<{ values: Array<[string, string]>; systemDark: boolean; expected: ColorMode; saved: boolean }> = [
    ...legacyModes.map(([legacy, expected]) => ({ values: [[LEGACY_THEME_STORAGE_KEY, legacy]] as Array<[string, string]>, systemDark: expected !== 'dark', expected, saved: true })),
    { values: [[COLOR_MODE_STORAGE_KEY, 'light'], [LEGACY_THEME_STORAGE_KEY, 'obsidian-gold']], systemDark: true, expected: 'light', saved: true },
    { values: [[COLOR_MODE_STORAGE_KEY, 'dark']], systemDark: false, expected: 'dark', saved: true },
    { values: [], systemDark: true, expected: 'dark', saved: false },
    { values: [], systemDark: false, expected: 'light', saved: false },
    { values: [[COLOR_MODE_STORAGE_KEY, 'corrupt']], systemDark: true, expected: 'dark', saved: false }
  ];
  for (const { values, systemDark, expected, saved } of cases) {
    const store = new Map(values);
    const fixture = documentFixture();
    const window = { matchMedia: () => ({ matches: systemDark }) };
    runInNewContext(bootstrap, { localStorage: storageFor(store), window, document: fixture.document });
    assert.equal(fixture.attributes.get('data-color-mode'), expected);
    assert.equal(fixture.style.colorScheme, expected);
    assert.equal(fixture.classes.has('dark'), expected === 'dark');
    assert.equal(fixture.meta.get('content'), COLOR_MODE_COLORS[expected]);
    if (saved) assert.equal(store.get(COLOR_MODE_STORAGE_KEY), expected);
    else assert.equal(normalizeColorMode(store.get(COLOR_MODE_STORAGE_KEY)), null);
    withGlobals({ localStorage: storageFor(store), window }, () => {
      assert.equal(getStoredColorMode() ?? getSystemColorMode(), expected);
    });
  }
});

test('Home, direct routes, and legacy links share the selected mode including high contrast', () => {
  const routes = [
    ['/', '', '', true], ['/index.html', '', '', true], ['/', '#features', '', true],
    ['/practice', '', '', false], ['/', '#practice', '', false], ['/', '#passages', '', false],
    ['/', '#typing-test', '', false], ['/admin', '', '', false],
    ['/', '#access_token=test&type=recovery', '', false], ['/', '', '?type=recovery', false]
  ] as const;
  for (const mode of ['light', 'dark'] as const) {
    for (const highContrast of [false, true]) {
      for (const [pathname, hash, search, home] of routes) {
        const settings = JSON.stringify({ highContrast, fontFamily: 'raleway' });
        const store = new Map([[COLOR_MODE_STORAGE_KEY, mode], ['typing_tutor_settings_v1', settings]]);
        const fixture = documentFixture();
        runInNewContext(bootstrap, { localStorage: storageFor(store), document: fixture.document, location: { pathname, hash, search } });
        assert.equal(fixture.attributes.get('data-page'), home ? 'home' : 'app');
        assert.equal(fixture.attributes.get('data-color-mode'), mode);
        assert.equal(fixture.attributes.get('data-high-contrast'), String(highContrast));
        assert.equal(fixture.style.colorScheme, mode);
        assert.equal(fixture.classes.has('dark'), mode === 'dark');
        assert.equal(fixture.meta.get('content'), highContrast ? (mode === 'dark' ? '#000000' : '#FFFFFF') : COLOR_MODE_COLORS[mode]);
        assert.equal(store.get('typing_tutor_settings_v1'), settings);
        withGlobals({ document: fixture.document }, () => {
          for (const page of ['home', 'practice', 'admin', 'settings'] as const) {
            applyDocumentColorMode(mode);
            applyDocumentPage(page);
            assert.equal(fixture.style.colorScheme, mode);
            assert.equal(fixture.attributes.get('data-color-mode'), mode);
            assert.equal(fixture.classes.has('dark'), mode === 'dark');
          }
        });
      }
    }
  }
});

test('bootstrap remains usable when storage is blocked and follows device color scheme', () => {
  const fixture = documentFixture();
  runInNewContext(bootstrap, {
    document: fixture.document,
    window: { matchMedia: () => ({ matches: true }) },
    localStorage: { getItem() { throw new Error('blocked'); } }
  });
  assert.equal(fixture.attributes.get('data-color-mode'), 'dark');
  assert.equal(fixture.style.colorScheme, 'dark');
});

test('appearance control exposes a named button for the next mode and no theme menu', () => {
  const Probe = () => {
    const { mode, isDark } = useTheme();
    return createElement('output', { 'data-mode': mode, 'data-dark': isDark });
  };
  for (const mode of ['light', 'dark'] as const) {
    const store = new Map([[COLOR_MODE_STORAGE_KEY, mode]]);
    withGlobals({ localStorage: storageFor(store) }, () => {
      const markup = renderToStaticMarkup(createElement(ThemeProvider, {
        children: [createElement(ThemeSwitcher, { key: 'switcher' }), createElement(Probe, { key: 'probe' })]
      }));
      assert.ok(markup.includes(`aria-label="Switch to ${mode === 'dark' ? 'light' : 'dark'} mode"`));
      assert.ok(markup.includes(`data-mode="${mode}" data-dark="${mode === 'dark'}"`));
      assert.equal(markup.includes('aria-haspopup'), false);
      assert.equal(/Themes|Obsidian|Porcelain|Clay/.test(markup), false);
    });
  }
});
