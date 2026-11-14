import type { CompletedLevelRecord, Lesson, PracticeSession } from '../types';
import { getLevelProgressKey, PASSING_ACCURACY_THRESHOLD } from './progressStorage';

export function summarizeLessons(lessons: Lesson[], history: PracticeSession[], records: Record<string, CompletedLevelRecord>) {
  const attempts = new Map<number, PracticeSession[]>();
  for (const session of history) {
    if (session.id.startsWith('seed-')) continue;
    const group = attempts.get(session.lessonId) ?? [];
    group.push(session);
    attempts.set(session.lessonId, group);
  }
  return lessons.map((lesson, index) => {
    const sessions = attempts.get(lesson.id) ?? [];
    const passed = new Set<number>();
    let latest = 0, speed = 0, accuracy = 0, seconds = 0;
    for (const session of sessions) {
      latest = Math.max(latest, session.timestamp);
      speed += session.wpm;
      accuracy += session.accuracy;
      seconds += session.elapsedSeconds;
      if (session.levelNumber !== undefined && session.accuracy >= PASSING_ACCURACY_THRESHOLD)
        passed.add(session.levelNumber);
    }
    const completed = lesson.levels.map(level => {
      const record = records[getLevelProgressKey(lesson.id, level.levelNumber)];
      if (record) latest = Math.max(latest, record.completedAt);
      return Boolean(record) || passed.has(level.levelNumber);
    });
    const count = completed.filter(Boolean).length;
    const next = completed.indexOf(false);
    return { lesson, index, count, completed, next: Math.max(0, next), latest,
      state: next === -1 ? 'Review' : sessions.length || count ? 'Resume' : 'Start',
      attempts: sessions.length, speed: sessions.length ? Math.round(speed / sessions.length) : 0,
      accuracy: sessions.length ? Math.round(accuracy / sessions.length) : 0, seconds };
  });
}
export type LessonSummary = ReturnType<typeof summarizeLessons>[number];
