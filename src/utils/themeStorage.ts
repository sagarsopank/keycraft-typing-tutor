import { AppTheme, ThemeOption } from '../types';

export const THEME_STORAGE_KEY = 'keycraft_ui_theme_v1';
export const DEFAULT_APP_THEME: AppTheme = 'dark-neon';

export const THEME_OPTIONS: ReadonlyArray<ThemeOption> = [
  {
    id: 'dark-neon',
    name: 'Dark Neon',
    subtitle: 'Futuristic navy & glowing cyan',
    badge: 'Theme 1',
    previewBg: '#030817',
    previewAccent: 'linear-gradient(135deg, #00F0FF 0%, #087BFF 55%, #8B35FF 100%)'
  },
  {
    id: 'glass-light',
    name: 'Glass Sky',
    subtitle: 'Bright frosted ice glass workspace',
    badge: 'Theme 2',
    previewBg: '#EAF4FF',
    previewAccent: 'linear-gradient(135deg, #38bdf8 0%, #168bff 60%, #087bee 100%)'
  },
  {
    id: 'claymorphism',
    name: 'Soft Clay',
    subtitle: 'Playful 3D pastel clay & puffy pills',
    badge: 'Theme 3',
    previewBg: '#F0E6FA',
    previewAccent: 'linear-gradient(135deg, #FDBCB4 0%, #FFD1DC 55%, #EC4899 100%)'
  }
];

const VALID_THEMES = new Set<AppTheme>(['dark-neon', 'glass-light', 'claymorphism']);

export function normalizeAppTheme(value: unknown): AppTheme {
  if (typeof value === 'string' && VALID_THEMES.has(value as AppTheme)) {
    return value as AppTheme;
  }
  return DEFAULT_APP_THEME;
}

export function getStoredTheme(): AppTheme {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_APP_THEME;
    return normalizeAppTheme(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return DEFAULT_APP_THEME;
  }
}

export function saveThemeToStorage(theme: AppTheme): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(THEME_STORAGE_KEY, normalizeAppTheme(theme));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function applyDocumentTheme(theme: AppTheme): void {
  if (typeof document === 'undefined') return;
  const resolved = normalizeAppTheme(theme);
  document.documentElement.setAttribute('data-theme', resolved);
  document.documentElement.style.colorScheme = resolved === 'dark-neon' ? 'dark' : 'light';
}
