import { CompletedLevelRecord, PracticeSession } from '../types';
import { GUEST_SESSIONS_KEY, isGenuinePracticeSession, isSeedSession } from './cloudStorageCache';

export const TROUBLED_KEYS_STORAGE_KEY = 'keycraft_troubled_keys_v1';
export const COMPLETED_LEVELS_STORAGE_KEY = 'keycraft_completed_levels_v1';
export const PASSING_ACCURACY_THRESHOLD = 80;
export const MINIMUM_PASSING_KEYSTROKES = 15;
export const MINIMUM_PASSING_WPM = 5;

function getTroubledStorageKey(scopeId?: string | null): string {
  return scopeId ? `keycraft_troubled_keys_${scopeId}` : TROUBLED_KEYS_STORAGE_KEY;
}

function getCompletedStorageKey(scopeId?: string | null): string {
  return scopeId ? `keycraft_completed_levels_${scopeId}` : COMPLETED_LEVELS_STORAGE_KEY;
}

export function getLevelProgressKey(lessonId: number, levelNumber: number): string {
  return `${lessonId}-${levelNumber}`;
}

export function getStoredTroubledKeys(scopeId?: string | null): Record<string, number> {
  try {
    const raw = localStorage.getItem(getTroubledStorageKey(scopeId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: Record<string, number> = {};
    for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (key.length > 0 && key.length <= 8 && typeof val === 'number' && Number.isFinite(val) && val > 0) {
        result[key] = Math.min(99999, Math.round(val));
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function saveTroubledKeys(keys: Record<string, number>, scopeId?: string | null): void {
  try {
    localStorage.setItem(getTroubledStorageKey(scopeId), JSON.stringify(keys));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function clearStoredTroubledKeys(scopeId?: string | null): void {
  try {
    localStorage.setItem(getTroubledStorageKey(scopeId), JSON.stringify({}));
  } catch {
    // Ignore
  }
}

function isValidCompletedRecord(raw: unknown): raw is CompletedLevelRecord {
  if (!raw || typeof raw !== 'object') return false;
  const r = raw as Record<string, unknown>;
  return (
    typeof r.lessonId === 'number' &&
    Number.isFinite(r.lessonId) &&
    r.lessonId >= 1 &&
    typeof r.levelNumber === 'number' &&
    Number.isFinite(r.levelNumber) &&
    r.levelNumber >= 1 &&
    typeof r.bestWpm === 'number' &&
    Number.isFinite(r.bestWpm) &&
    r.bestWpm >= 0 &&
    typeof r.bestAccuracy === 'number' &&
    Number.isFinite(r.bestAccuracy) &&
    r.bestAccuracy >= 0 &&
    r.bestAccuracy <= 100 &&
    typeof r.completedAt === 'number' &&
    Number.isFinite(r.completedAt)
  );
}

export function getStoredCompletedLevels(
  scopeId?: string | null
): Record<string, CompletedLevelRecord> {
  try {
    const raw = localStorage.getItem(getCompletedStorageKey(scopeId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: Record<string, CompletedLevelRecord> = {};
    // Older versions merged demo history into the guest completion map. Remove
    // exact seed-only records, while preserving levels with real passing attempts.
    let oldSessions: PracticeSession[] = [];
    let removedSeedRecord = false;
    if (!scopeId) {
      try {
        const stored = JSON.parse(localStorage.getItem(GUEST_SESSIONS_KEY) || '[]');
        if (Array.isArray(stored)) oldSessions = stored;
      } catch { /* Malformed history must not erase independent completion records. */ }
    }
    for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (isValidCompletedRecord(val)) {
        const hasRealPass = oldSessions.some((s) => isGenuinePracticeSession(s) &&
          s.lessonId === val.lessonId && s.levelNumber === val.levelNumber &&
          s.accuracy >= PASSING_ACCURACY_THRESHOLD);
        const isSeedOnly = !hasRealPass && oldSessions.some((s) => s && isSeedSession(s) &&
          s.lessonId === val.lessonId && s.levelNumber === val.levelNumber &&
          s.timestamp === val.completedAt && s.wpm === val.bestWpm && s.accuracy === val.bestAccuracy);
        if (isSeedOnly) {
          removedSeedRecord = true;
          continue;
        }
        result[key] = val;
      }
    }
    if (removedSeedRecord) saveCompletedLevels(result, scopeId);
    return result;
  } catch {
    return {};
  }
}

export function saveCompletedLevels(
  map: Record<string, CompletedLevelRecord>,
  scopeId?: string | null
): void {
  try {
    localStorage.setItem(getCompletedStorageKey(scopeId), JSON.stringify(map));
  } catch {
    // Ignore
  }
}

/**
 * Record passing level completions independently of the visible recent-session log.
 * Enforces accuracy and minimum keystroke/speed coverage to distinguish real mastery from 1-char timeouts.
 */
export function recordCompletedLevel(
  currentMap: Record<string, CompletedLevelRecord>,
  params: {
    lessonId: number;
    levelNumber: number;
    wpm: number;
    accuracy: number;
    totalKeystrokes?: number;
    isFinishedDrill?: boolean;
    completedAt?: number;
  },
  scopeId?: string | null
): Record<string, CompletedLevelRecord> {
  if (
    params.lessonId >= 999 ||
    params.accuracy < PASSING_ACCURACY_THRESHOLD ||
    params.wpm < MINIMUM_PASSING_WPM ||
    (params.totalKeystrokes !== undefined && params.totalKeystrokes < MINIMUM_PASSING_KEYSTROKES) ||
    params.isFinishedDrill === false
  ) {
    return currentMap;
  }
  const key = getLevelProgressKey(params.lessonId, params.levelNumber);
  const existing = currentMap[key];
  const nextRecord: CompletedLevelRecord = {
    lessonId: params.lessonId,
    levelNumber: params.levelNumber,
    bestWpm: existing ? Math.max(existing.bestWpm, params.wpm) : params.wpm,
    bestAccuracy: existing ? Math.max(existing.bestAccuracy, params.accuracy) : params.accuracy,
    completedAt: params.completedAt ?? Date.now()
  };
  const updated = { ...currentMap, [key]: nextRecord };
  saveCompletedLevels(updated, scopeId);
  return updated;
}

/**
 * Merge historical/cloud practice sessions into the persistent level completion map.
 * Enforces accuracy and keystroke/speed coverage rules to reject abandoned/single-character runs.
 */
export function mergeSessionsIntoCompletedLevels(
  sessions: PracticeSession[],
  currentMap: Record<string, CompletedLevelRecord>,
  scopeId?: string | null
): Record<string, CompletedLevelRecord> {
  let changed = false;
  const next = { ...currentMap };
  for (const s of sessions) {
    const keystrokes = s.totalKeystrokes ?? s.correctChars ?? 0;
    if (
      !isGenuinePracticeSession(s) ||
      s.lessonId >= 999 ||
      typeof s.levelNumber !== 'number' ||
      s.levelNumber < 1 ||
      s.accuracy < PASSING_ACCURACY_THRESHOLD ||
      s.wpm < MINIMUM_PASSING_WPM ||
      keystrokes < MINIMUM_PASSING_KEYSTROKES
    ) {
      continue;
    }
    const key = getLevelProgressKey(s.lessonId, s.levelNumber);
    const existing = next[key];
    if (
      !existing ||
      s.wpm > existing.bestWpm ||
      s.accuracy > existing.bestAccuracy
    ) {
      changed = true;
      next[key] = {
        lessonId: s.lessonId,
        levelNumber: s.levelNumber,
        bestWpm: existing ? Math.max(existing.bestWpm, s.wpm) : s.wpm,
        bestAccuracy: existing ? Math.max(existing.bestAccuracy, s.accuracy) : s.accuracy,
        completedAt: existing ? Math.min(existing.completedAt, s.timestamp) : s.timestamp
      };
    }
  }
  if (changed) {
    saveCompletedLevels(next, scopeId);
  }
  return changed ? next : currentMap;
}

export function clearStoredCompletedLevels(scopeId?: string | null): void {
  try {
    localStorage.setItem(getCompletedStorageKey(scopeId), JSON.stringify({}));
  } catch {
    // Ignore
  }
}
