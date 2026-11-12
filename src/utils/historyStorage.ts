import { PracticeSession } from '../types';
import { deduplicateAndSortSessions } from './cloudStorageCache';

const STORAGE_KEY = 'typing_tutor_sessions_v2';

function isValidPracticeSession(item: unknown): item is PracticeSession {
  if (!item || typeof item !== 'object') return false;
  const s = item as Record<string, unknown>;
  const hasValidLevel =
    s.levelNumber === undefined ||
    (typeof s.levelNumber === 'number' && Number.isFinite(s.levelNumber) && s.levelNumber >= 1);
  return (
    hasValidLevel &&
    typeof s.id === 'string' &&
    s.id.length > 0 &&
    typeof s.lessonId === 'number' &&
    Number.isFinite(s.lessonId) &&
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
    Number.isFinite(s.xpEarned) &&
    s.xpEarned >= 0
  );
}

export function getStoredSessions(): PracticeSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return deduplicateAndSortSessions(parsed.filter(isValidPracticeSession));
    }
    return [];
  } catch {
    return [];
  }
}

export function saveSessionToStorage(session: PracticeSession): PracticeSession[] {
  const updated = deduplicateAndSortSessions([session, ...getStoredSessions()]);
  // History is also the source of lifetime XP. Only the visible log is bounded.
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function clearStoredSessions(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
  } catch {
    // Ignore
  }
}
