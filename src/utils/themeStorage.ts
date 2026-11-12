import { AppTheme, NavTab, ThemeOption } from '../types';

export const THEME_STORAGE_KEY = 'keycraft_ui_theme_v1';
export const DEFAULT_APP_THEME: AppTheme = 'obsidian-gold';

export const THEME_OPTIONS: ReadonlyArray<ThemeOption> = [
  {
    id: 'obsidian-gold',
    name: 'Obsidian Gold',
    subtitle: 'Matte charcoal with warm, understated gold',
    badge: 'Default',
    previewBg: '#111318',
    previewAccent: 'linear-gradient(135deg, #F0D5A4, #E3B66F)',
    colorScheme: 'dark',
    browserColor: '#111318'
  },
  {
    id: 'claymorphism',
    name: 'Soft Clay',
    subtitle: 'Playful 3D pastel clay & puffy pills',
    badge: 'Light',
    previewBg: '#FFFFFF',
    previewAccent: 'linear-gradient(135deg, #FDBCB4 0%, #FFD1DC 55%, #EC4899 100%)',
    colorScheme: 'light',
    browserColor: '#FFFFFF'
  },
  {
    id: 'porcelain-violet',
    name: 'Porcelain Violet',
    subtitle: 'Crisp porcelain surfaces with a precise violet accent',
    badge: 'Light',
    previewBg: '#F6F5FA',
    previewAccent: 'linear-gradient(135deg, #8B5CF6, #6D28D9)',
    colorScheme: 'light',
    browserColor: '#F6F5FA'
  }
];

const VALID_THEMES = new Set<AppTheme>(THEME_OPTIONS.map((option) => option.id));

export function getThemeOption(theme: AppTheme): ThemeOption {
  return THEME_OPTIONS.find((option) => option.id === theme) ?? THEME_OPTIONS[0];
}

export function isProfessionalTheme(theme: AppTheme): boolean {
  return theme === 'porcelain-violet' || theme === 'obsidian-gold';
}

export function getNextTheme(theme: AppTheme): AppTheme {
  const index = THEME_OPTIONS.findIndex((option) => option.id === theme);
  return THEME_OPTIONS[(index + 1) % THEME_OPTIONS.length].id;
}

export function normalizeAppTheme(value: unknown): AppTheme {
  if (typeof value === 'string' && VALID_THEMES.has(value as AppTheme)) {
    return value as AppTheme;
  }
  return DEFAULT_APP_THEME;
}

export function getStoredTheme(): AppTheme {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_APP_THEME;
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    const resolved = normalizeAppTheme(stored);
    if (stored !== null && stored !== resolved) saveThemeToStorage(resolved);
    return resolved;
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

export const HOME_THEME_COLOR = '#1746D1';

function applyDocumentAppearance(theme: AppTheme): void {
  const root = document.documentElement;
  const isHome = root.getAttribute('data-page') === 'home';
  const highContrast = root.getAttribute('data-high-contrast') === 'true';
  const option = getThemeOption(theme);
  const dark = !isHome && !highContrast && option.colorScheme === 'dark';
  root.style.colorScheme = dark ? 'dark' : 'light';
  root.classList.toggle('dark', dark);
  root.setAttribute('data-professional-theme', String(isProfessionalTheme(theme)));
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isHome ? HOME_THEME_COLOR : highContrast ? '#FFFFFF' : option.browserColor);
}

export function applyDocumentPage(tab: NavTab): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-page', tab);
  applyDocumentAppearance(normalizeAppTheme(document.documentElement.getAttribute('data-theme')));
}

export function applyDocumentTheme(theme: AppTheme): void {
  if (typeof document === 'undefined') return;
  const resolved = normalizeAppTheme(theme);
  document.documentElement.setAttribute('data-theme', resolved);
  applyDocumentAppearance(resolved);
}
