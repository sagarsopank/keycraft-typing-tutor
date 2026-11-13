import type { ColorMode, NavTab } from '../types';

export const COLOR_MODE_STORAGE_KEY = 'keycraft_color_mode_v1';
export const LEGACY_THEME_STORAGE_KEY = 'keycraft_ui_theme_v1';
export const COLOR_MODE_COLORS: Record<ColorMode, string> = { light: '#FAFAFA', dark: '#111113' };

const LEGACY_COLOR_MODES: Record<string, ColorMode> = {
  'obsidian-gold': 'dark',
  'dark-neon': 'dark',
  claymorphism: 'light',
  'porcelain-violet': 'light',
  'glass-light': 'light'
};

export function normalizeColorMode(value: unknown): ColorMode | null {
  return value === 'light' || value === 'dark' ? value : null;
}

export function getSystemColorMode(): ColorMode {
  try {
    return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  } catch {
    return 'light';
  }
}

/** Null means that this browser still follows the device's appearance. */
export function getStoredColorMode(): ColorMode | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const stored = normalizeColorMode(localStorage.getItem(COLOR_MODE_STORAGE_KEY));
    if (stored) return stored;
    const legacy = localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
    const migrated = legacy && Object.prototype.hasOwnProperty.call(LEGACY_COLOR_MODES, legacy)
      ? LEGACY_COLOR_MODES[legacy]
      : null;
    if (migrated) saveColorMode(migrated);
    return migrated;
  } catch {
    return null;
  }
}

export function saveColorMode(mode: ColorMode): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(COLOR_MODE_STORAGE_KEY, mode);
  } catch {
    // The current tab still keeps the explicit choice when browser storage is unavailable.
  }
}

export function applyDocumentColorMode(mode: ColorMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const highContrast = root.getAttribute('data-high-contrast') === 'true';
  root.setAttribute('data-color-mode', mode);
  root.style.colorScheme = mode;
  root.classList.toggle('dark', mode === 'dark');
  document.querySelector('meta[name="theme-color"]')?.setAttribute(
    'content',
    highContrast ? (mode === 'dark' ? '#000000' : '#FFFFFF') : COLOR_MODE_COLORS[mode]
  );
}

export function applyDocumentPage(tab: NavTab): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-page', tab);
  applyDocumentColorMode(
    normalizeColorMode(document.documentElement.getAttribute('data-color-mode')) ?? getSystemColorMode()
  );
}
