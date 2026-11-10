import { PracticeSession } from '../types';

const STORAGE_KEY = 'typing_tutor_sessions_v2';

const SEED_SESSIONS: PracticeSession[] = [
  {
    id: 'seed-1',
    lessonId: 1,
    levelNumber: 1,
    lessonTitle: 'J, F, and Space',
    wpm: 34,
    rawWpm: 36,
    accuracy: 96,
    errorCount: 3,
    elapsedSeconds: 92,
    timestamp: Date.now() - 86400000 * 2 - 3600000 * 4,
    xpEarned: 68
  },
  {
    id: 'seed-2',
    lessonId: 1,
    levelNumber: 2,
    lessonTitle: 'J, F, and Space',
    wpm: 38,
    rawWpm: 40,
    accuracy: 97,
    errorCount: 2,
    elapsedSeconds: 90,
    timestamp: Date.now() - 86400000 - 3600000 * 5,
    xpEarned: 74
  },
  {
    id: 'seed-3',
    lessonId: 2,
    levelNumber: 1,
    lessonTitle: 'U, R, and K Keys',
    wpm: 41,
    rawWpm: 43,
    accuracy: 98,
    errorCount: 1,
    elapsedSeconds: 94,
    timestamp: Date.now() - 3600000 * 3,
    xpEarned: 80
  }
];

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
    if (raw === null) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_SESSIONS));
      return SEED_SESSIONS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter(isValidPracticeSession);
    }
    return [];
  } catch {
    return [];
  }
}

export function saveSessionToStorage(session: PracticeSession): PracticeSession[] {
  try {
    const current = getStoredSessions();
    const updated = [session, ...current].slice(0, 100); // keep latest 100
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [session];
  }
}

export function clearStoredSessions(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
  } catch {
    // Ignore
  }
}
