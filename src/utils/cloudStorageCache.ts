import { AppSettings, PracticeSession } from '../types';
import { DEFAULT_SETTINGS } from './settingsStorage';
import { normalizeFontFamily } from './fontRegistry';

export const GUEST_SESSIONS_KEY = 'typing_tutor_sessions_v2';
export const GUEST_SETTINGS_KEY = 'typing_tutor_settings_v1';
export const GUEST_SETTINGS_UPDATED_AT_KEY = 'typing_tutor_settings_updated_at_v1';

export interface StoredSettingsEntry {
  settings: AppSettings;
  updatedAt: number;
  analyticsOptOut?: boolean;
}

const VALID_SKIN_TONES = new Set(['medium-light', 'fair', 'golden', 'deep', 'cyber']);
const VALID_SOUND_PROFILES = new Set(['tactile', 'clicky', 'thock', 'gentle', 'soft']);
const VALID_FONT_SIZES = new Set(['small', 'standard', 'large', 'extralarge']);
const VALID_KEYBOARD_STYLES = new Set(['glass', 'marble', 'classic']);

function getStorage(): Storage | null {
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {
    // Storage access disabled
  }
  return null;
}

export function getUserSessionsCacheKey(userId: string): string {
  return `keycraft_sessions_${userId}`;
}

export function getPendingSyncQueueKey(userId: string): string {
  return `keycraft_pending_sync_${userId}`;
}

export function getUserSettingsCacheKey(userId: string): string {
  return `keycraft_settings_${userId}`;
}

export function getPendingSettingsKey(userId: string): string {
  return `keycraft_pending_settings_${userId}`;
}

export function isSeedSession(sessionOrId: Pick<PracticeSession, 'id'> | string): boolean {
  const id = typeof sessionOrId === 'string' ? sessionOrId : sessionOrId?.id;
  return typeof id === 'string' && id.startsWith('seed-');
}

export function validatePracticeSession(raw: unknown): raw is PracticeSession {
  if (!raw || typeof raw !== 'object') return false;
  const s = raw as Record<string, unknown>;
  const levelNumValid =
    s.levelNumber === undefined ||
    (typeof s.levelNumber === 'number' && Number.isFinite(s.levelNumber));
  const correctCharsValid =
    s.correctChars === undefined ||
    (typeof s.correctChars === 'number' && Number.isFinite(s.correctChars) && s.correctChars >= 0);
  const totalKeystrokesValid =
    s.totalKeystrokes === undefined ||
    (typeof s.totalKeystrokes === 'number' &&
      Number.isFinite(s.totalKeystrokes) &&
      s.totalKeystrokes >= 0);

  return (
    typeof s.id === 'string' &&
    s.id.length > 0 &&
    typeof s.lessonId === 'number' &&
    Number.isFinite(s.lessonId) &&
    levelNumValid &&
    correctCharsValid &&
    totalKeystrokesValid &&
    typeof s.lessonTitle === 'string' &&
    typeof s.wpm === 'number' &&
    Number.isFinite(s.wpm) &&
    s.wpm >= 0 &&
    typeof s.rawWpm === 'number' &&
    Number.isFinite(s.rawWpm) &&
    s.rawWpm >= 0 &&
    typeof s.accuracy === 'number' &&
    Number.isFinite(s.accuracy) &&
    s.accuracy >= 0 &&
    s.accuracy <= 100 &&
    typeof s.errorCount === 'number' &&
    Number.isFinite(s.errorCount) &&
    s.errorCount >= 0 &&
    typeof s.elapsedSeconds === 'number' &&
    Number.isFinite(s.elapsedSeconds) &&
    s.elapsedSeconds >= 0 &&
    typeof s.timestamp === 'number' &&
    Number.isFinite(s.timestamp) &&
    typeof s.xpEarned === 'number' &&
    Number.isFinite(s.xpEarned)
  );
}

export function isGenuinePracticeSession(raw: unknown): raw is PracticeSession {
  return validatePracticeSession(raw) && !isSeedSession(raw as PracticeSession);
}

export function deduplicateAndSortSessions(
  sessions: PracticeSession[],
  maxCount = Number.POSITIVE_INFINITY
): PracticeSession[] {
  const map = new Map<string, PracticeSession>();
  for (const s of sessions) {
    if (!isGenuinePracticeSession(s)) continue;
    const existing = map.get(s.id);
    if (!existing) {
      map.set(s.id, s);
      continue;
    }
    // Prefer whichever entry carries richer char/keystroke metrics
    const existingRichness =
      (existing.correctChars !== undefined ? 1 : 0) +
      (existing.totalKeystrokes !== undefined ? 1 : 0);
    const nextRichness =
      (s.correctChars !== undefined ? 1 : 0) + (s.totalKeystrokes !== undefined ? 1 : 0);
    if (nextRichness > existingRichness) {
      map.set(s.id, s);
    }
  }
  return Array.from(map.values())
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, maxCount);
}

export function getGuestGenuineSessions(): PracticeSession[] {
  const storage = getStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(GUEST_SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return deduplicateAndSortSessions(parsed.filter(isGenuinePracticeSession));
  } catch {
    return [];
  }
}

export function removeGuestSessionsByIds(idsToRemove: string[]): void {
  const storage = getStorage();
  if (!storage || idsToRemove.length === 0) return;
  try {
    const raw = storage.getItem(GUEST_SESSIONS_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;
    const removeSet = new Set(idsToRemove);
    const remaining = parsed.filter(
      (item) => validatePracticeSession(item) && !removeSet.has(item.id)
    );
    storage.setItem(GUEST_SESSIONS_KEY, JSON.stringify(remaining));
  } catch {
    // Ignore storage error
  }
}

export function getUserSessionsCache(userId: string): PracticeSession[] {
  const storage = getStorage();
  if (!storage || !userId) return [];
  try {
    const raw = storage.getItem(getUserSessionsCacheKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return deduplicateAndSortSessions(parsed.filter(isGenuinePracticeSession));
  } catch {
    return [];
  }
}

export function setUserSessionsCache(userId: string, sessions: PracticeSession[]): PracticeSession[] {
  const clean = deduplicateAndSortSessions(sessions);
  const storage = getStorage();
  if (storage && userId) {
    try {
      storage.setItem(getUserSessionsCacheKey(userId), JSON.stringify(clean));
    } catch {
      // Ignore quota error
    }
  }
  return clean;
}

export function addSessionToUserCache(userId: string, session: PracticeSession): PracticeSession[] {
  const existing = getUserSessionsCache(userId);
  return setUserSessionsCache(userId, [session, ...existing]);
}

export function clearUserSessionsCache(userId: string): void {
  const storage = getStorage();
  if (!storage || !userId) return;
  try {
    storage.setItem(getUserSessionsCacheKey(userId), JSON.stringify([]));
  } catch {
    // Ignore
  }
}

export function getPendingSyncQueue(userId: string): PracticeSession[] {
  const storage = getStorage();
  if (!storage || !userId) return [];
  try {
    const raw = storage.getItem(getPendingSyncQueueKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return deduplicateAndSortSessions(parsed.filter(isGenuinePracticeSession));
  } catch {
    return [];
  }
}

export function setPendingSyncQueue(userId: string, sessions: PracticeSession[]): void {
  const storage = getStorage();
  if (!storage || !userId) throw new Error('Practice cannot be saved on this device. Browser storage is unavailable.');
  const clean = deduplicateAndSortSessions(sessions);
  // Pending records are durable work, not a disposable display cache. Never trim them.
  storage.setItem(getPendingSyncQueueKey(userId), JSON.stringify(clean));
}

export function enqueuePendingSyncSession(
  userId: string,
  session: PracticeSession
): PracticeSession[] {
  if (!isGenuinePracticeSession(session)) return getPendingSyncQueue(userId);
  const existing = getPendingSyncQueue(userId);
  const next = deduplicateAndSortSessions([session, ...existing]);
  setPendingSyncQueue(userId, next);
  return next;
}

export function removePendingSyncIds(userId: string, syncedIds: string[]): PracticeSession[] {
  const existing = getPendingSyncQueue(userId);
  if (syncedIds.length === 0) return existing;
  const syncedSet = new Set(syncedIds);
  const remaining = existing.filter((s) => !syncedSet.has(s.id));
  setPendingSyncQueue(userId, remaining);
  return remaining;
}

function clamp(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

export function sanitizeAppSettings(raw: unknown): AppSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SETTINGS };
  }
  const s = raw as Record<string, unknown>;
  return {
    showHands: typeof s.showHands === 'boolean' ? s.showHands : DEFAULT_SETTINGS.showHands,
    handOpacity: clamp(s.handOpacity, 0.15, 0.95, DEFAULT_SETTINGS.handOpacity),
    skinTone: VALID_SKIN_TONES.has(s.skinTone as string)
      ? (s.skinTone as AppSettings['skinTone'])
      : DEFAULT_SETTINGS.skinTone,
    soundEnabled:
      typeof s.soundEnabled === 'boolean' ? s.soundEnabled : DEFAULT_SETTINGS.soundEnabled,
    soundVolume: clamp(s.soundVolume, 0, 1.0, DEFAULT_SETTINGS.soundVolume),
    soundProfile: VALID_SOUND_PROFILES.has(s.soundProfile as string)
      ? (s.soundProfile as AppSettings['soundProfile'])
      : DEFAULT_SETTINGS.soundProfile,
    colorCodedKeys:
      typeof s.colorCodedKeys === 'boolean'
        ? s.colorCodedKeys
        : DEFAULT_SETTINGS.colorCodedKeys,
    stopOnError:
      typeof s.stopOnError === 'boolean' ? s.stopOnError : DEFAULT_SETTINGS.stopOnError,
    showLiveHud:
      typeof s.showLiveHud === 'boolean' ? s.showLiveHud : DEFAULT_SETTINGS.showLiveHud,
    fontSize: VALID_FONT_SIZES.has(s.fontSize as string)
      ? (s.fontSize as AppSettings['fontSize'])
      : DEFAULT_SETTINGS.fontSize,
    fontFamily: normalizeFontFamily(s.fontFamily),
    highContrast:
      typeof s.highContrast === 'boolean' ? s.highContrast : DEFAULT_SETTINGS.highContrast,
    dyslexicFont:
      typeof s.dyslexicFont === 'boolean' ? s.dyslexicFont : DEFAULT_SETTINGS.dyslexicFont,
    keyboardStyle: VALID_KEYBOARD_STYLES.has(s.keyboardStyle as string)
      ? (s.keyboardStyle as AppSettings['keyboardStyle'])
      : DEFAULT_SETTINGS.keyboardStyle
  };
}

export function saveGuestSettingsTimestamp(updatedAt: number): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(GUEST_SETTINGS_UPDATED_AT_KEY, String(updatedAt));
  } catch {
    // Ignore
  }
}

export function getGuestSettingsTimestamp(): number {
  const storage = getStorage();
  if (!storage) return 0;
  try {
    const raw = storage.getItem(GUEST_SETTINGS_UPDATED_AT_KEY);
    if (!raw) return 0;
    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? num : 0;
  } catch {
    return 0;
  }
}

export function getGuestSettingsRawIfStored(): AppSettings | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(GUEST_SETTINGS_KEY);
    if (!raw) return null;
    return sanitizeAppSettings(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function getUserSettingsCache(
  userId: string
): StoredSettingsEntry | null {
  const storage = getStorage();
  if (!storage || !userId) return null;
  try {
    const raw = storage.getItem(getUserSettingsCacheKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { settings?: unknown; updatedAt?: unknown; analyticsOptOut?: unknown };
    if (!parsed || typeof parsed !== 'object' || !parsed.settings) return null;
    const updatedAt =
      typeof parsed.updatedAt === 'number' && Number.isFinite(parsed.updatedAt)
        ? parsed.updatedAt
        : 0;
    return {
      settings: sanitizeAppSettings(parsed.settings),
      analyticsOptOut: typeof parsed.analyticsOptOut === 'boolean' ? parsed.analyticsOptOut : undefined,
      updatedAt
    };
  } catch {
    return null;
  }
}

export function saveUserSettingsCache(
  userId: string,
  settings: AppSettings,
  updatedAt = Date.now(),
  analyticsOptOut?: boolean
): void {
  const storage = getStorage();
  if (!storage || !userId) throw new Error('Settings cannot be saved on this device.');
  storage.setItem(getUserSettingsCacheKey(userId), JSON.stringify({
    settings: sanitizeAppSettings(settings), analyticsOptOut, updatedAt
  }));
}

export function getPendingSettingsSync(
  userId: string
): StoredSettingsEntry | null {
  const storage = getStorage();
  if (!storage || !userId) return null;
  try {
    const raw = storage.getItem(getPendingSettingsKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { settings?: unknown; updatedAt?: unknown; analyticsOptOut?: unknown };
    if (!parsed || !parsed.settings) return null;
    const updatedAt =
      typeof parsed.updatedAt === 'number' && Number.isFinite(parsed.updatedAt)
        ? parsed.updatedAt
        : Date.now();
    return {
      settings: sanitizeAppSettings(parsed.settings),
      analyticsOptOut: typeof parsed.analyticsOptOut === 'boolean' ? parsed.analyticsOptOut : undefined,
      updatedAt
    };
  } catch {
    return null;
  }
}

export function setPendingSettingsSync(
  userId: string,
  value: StoredSettingsEntry | null
): void {
  const storage = getStorage();
  if (!storage || !userId) throw new Error('Settings cannot be queued on this device.');
  if (!value) {
    storage.removeItem(getPendingSettingsKey(userId));
  } else {
    storage.setItem(getPendingSettingsKey(userId), JSON.stringify({
      settings: sanitizeAppSettings(value.settings),
      analyticsOptOut: value.analyticsOptOut,
      updatedAt: value.updatedAt
    }));
  }
}

/** A successful upload may only acknowledge the exact revision it sent. */
export function clearPendingSettingsIfMatches(
  userId: string,
  entry: StoredSettingsEntry
): boolean {
  const current = getPendingSettingsSync(userId);
  if (!current || current.updatedAt !== entry.updatedAt || current.analyticsOptOut !== entry.analyticsOptOut ||
      JSON.stringify(current.settings) !== JSON.stringify(sanitizeAppSettings(entry.settings))) return false;
  setPendingSettingsSync(userId, null);
  return true;
}
