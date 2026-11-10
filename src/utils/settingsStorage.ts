import {
  AppSettings,
  FontSizePreference,
  HandSkinTone,
  KeyboardStyle,
  SoundProfile
} from '../types';

const SETTINGS_STORAGE_KEY = 'typing_tutor_settings_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  showHands: true,
  handOpacity: 0.72,
  skinTone: 'medium-light',
  soundEnabled: true,
  soundVolume: 0.6,
  soundProfile: 'tactile',
  colorCodedKeys: false,
  stopOnError: true,
  showLiveHud: false,
  fontSize: 'extralarge',
  highContrast: false,
  dyslexicFont: false,
  showFingerGuideLine: false,
  keyboardStyle: 'glass'
};

const VALID_SKIN_TONES = new Set<HandSkinTone>([
  'medium-light',
  'fair',
  'golden',
  'deep',
  'cyber'
]);

const VALID_SOUND_PROFILES = new Set<SoundProfile>([
  'tactile',
  'clicky',
  'thock',
  'gentle',
  'soft'
]);

const VALID_FONT_SIZES = new Set<FontSizePreference>([
  'small',
  'standard',
  'large',
  'extralarge'
]);

const VALID_KEYBOARD_STYLES = new Set<KeyboardStyle>([
  'glass',
  'marble',
  'classic'
]);

function clampNumber(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

export function getStoredSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_SETTINGS };
    const obj = parsed as Record<string, unknown>;

    return {
      showHands: typeof obj.showHands === 'boolean' ? obj.showHands : DEFAULT_SETTINGS.showHands,
      handOpacity: clampNumber(obj.handOpacity, 0.2, 0.95, DEFAULT_SETTINGS.handOpacity),
      skinTone: VALID_SKIN_TONES.has(obj.skinTone as HandSkinTone)
        ? (obj.skinTone as HandSkinTone)
        : DEFAULT_SETTINGS.skinTone,
      soundEnabled: typeof obj.soundEnabled === 'boolean' ? obj.soundEnabled : DEFAULT_SETTINGS.soundEnabled,
      soundVolume: clampNumber(obj.soundVolume, 0.1, 1.0, DEFAULT_SETTINGS.soundVolume),
      soundProfile: VALID_SOUND_PROFILES.has(obj.soundProfile as SoundProfile)
        ? (obj.soundProfile as SoundProfile)
        : DEFAULT_SETTINGS.soundProfile,
      colorCodedKeys:
        typeof obj.colorCodedKeys === 'boolean' ? obj.colorCodedKeys : DEFAULT_SETTINGS.colorCodedKeys,
      stopOnError: typeof obj.stopOnError === 'boolean' ? obj.stopOnError : DEFAULT_SETTINGS.stopOnError,
      showLiveHud: typeof obj.showLiveHud === 'boolean' ? obj.showLiveHud : DEFAULT_SETTINGS.showLiveHud,
      fontSize: VALID_FONT_SIZES.has(obj.fontSize as FontSizePreference)
        ? (obj.fontSize as FontSizePreference)
        : DEFAULT_SETTINGS.fontSize,
      highContrast:
        typeof obj.highContrast === 'boolean' ? obj.highContrast : DEFAULT_SETTINGS.highContrast,
      dyslexicFont:
        typeof obj.dyslexicFont === 'boolean' ? obj.dyslexicFont : DEFAULT_SETTINGS.dyslexicFont,
      showFingerGuideLine:
        typeof obj.showFingerGuideLine === 'boolean'
          ? obj.showFingerGuideLine
          : DEFAULT_SETTINGS.showFingerGuideLine,
      keyboardStyle: VALID_KEYBOARD_STYLES.has(obj.keyboardStyle as KeyboardStyle)
        ? (obj.keyboardStyle as KeyboardStyle)
        : DEFAULT_SETTINGS.keyboardStyle
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettingsToStorage(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or private mode errors
  }
}
