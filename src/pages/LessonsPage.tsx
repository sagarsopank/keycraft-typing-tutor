import React from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Play,
  Sparkles
} from 'lucide-react';
import { CompletedLevelRecord, CurriculumSection, Lesson, PracticeSession } from '../types';
import { CURRICULUM_SECTIONS } from '../data/lessons';
import { getLevelProgressKey, PASSING_ACCURACY_THRESHOLD } from '../utils/progressStorage';

interface LessonsPageProps {
  lessons: Lesson[];
  currentLessonIdx: number;
  currentLevelIdx: number;
  troubledKeys?: Record<string, number>;
  practiceHistory?: PracticeSession[];
  completedLevels?: Record<string, CompletedLevelRecord>;
  onSelectScreen: (lessonIdx: number, levelIdx?: number) => void;
  onSelectWeakKeysDrill?: () => void;
  onNavigateToPractice: () => void;
}

export const LessonsPage: React.FC<LessonsPageProps> = ({
  lessons,
  currentLessonIdx,
  currentLevelIdx,
  troubledKeys = {},
  practiceHistory = [],
  completedLevels = {},
  onSelectScreen,
  onSelectWeakKeysDrill,
  onNavigateToPractice
}) => {
  
  // Persistent level pass tracking (>= 80% accuracy), combined with legacy history entries
  const completedLevelKeys = new Set<string>(Object.keys(completedLevels));
  for (const s of practiceHistory) {
    if (typeof s.levelNumber === 'number' && s.accuracy >= PASSING_ACCURACY_THRESHOLD) {
      completedLevelKeys.add(getLevelProgressKey(s.lessonId, s.levelNumber));
    }
  }
  const completedLessonIds = new Set(
    practiceHistory
      .filter((s) => s.accuracy >= PASSING_ACCURACY_THRESHOLD)
      .map((s) => s.lessonId)
  );

  const sectionsToRender: CurriculumSection[] = lessons.some(
    (l) => l.section === 'Custom Drills'
  )
    ? [...CURRICULUM_SECTIONS, 'Custom Drills']
    : CURRICULUM_SECTIONS;

  const hasTroubledKeys = Object.keys(troubledKeys).length > 0;

  return (
    <div className="w-full max-w-[1000px] mx-auto px-4 sm:px-6 py-6 pb-24 animate-fadeIn">
      {/* Top Navigation & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <button
          type="button"
          onClick={onNavigateToPractice}
          className="inline-flex items-center gap-2 min-h-10 px-3.5 py-2 rounded-lg kc-btn-secondary text-xs font-semibold border transition-colors w-fit"
        >
          <ArrowLeft className="w-4 h-4 kc-accent-text" />
          <span>Return to Practice</span>
        </button>

        <div className="flex flex-wrap items-center gap-3">
          {hasTroubledKeys && onSelectWeakKeysDrill && (
            <button
              type="button"
              onClick={onSelectWeakKeysDrill}
              className="kc-lesson-weak-drill inline-flex items-center gap-1.5 min-h-10 px-4 py-2 rounded-lg text-xs font-semibold transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Practice Weak Keys</span>
            </button>
          )}

          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg kc-badge-accent border">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold kc-title tracking-tight">
                Learn the Keys 1
              </h1>
              <p className="text-xs kc-muted font-medium">
                {lessons.filter((l) => l.id !== 999).length} Lessons • 10 Levels Each • 5-Step Loop
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 5-Step Pedagogical Loop Strip */}
      <div
        aria-label="5-step lesson mastery system"
        className="mb-7 p-3 rounded-xl glass-card border grid grid-cols-2 sm:grid-cols-5 gap-2"
      >
        {[
          { step: '1. Learn', desc: 'Finger guide & bumps' },
          { step: '2. Review', desc: 'Repeat new keys only' },
          { step: '3. Practice', desc: 'Mix with earlier keys' },
          { step: '4. Play', desc: 'Falling letters game' },
          { step: '5. Section Review', desc: 'Random covered check' }
        ].map((item) => (
          <div key={item.step} className="px-2.5 py-1.5 rounded-lg kc-subpanel border">
            <div className="text-[11px] font-bold kc-accent-text">{item.step}</div>
            <div className="text-[10.5px] font-medium kc-muted truncate">{item.desc}</div>
          </div>
        ))}
      </div>

      {/* Grouped Sections: Starting Out, Reaching Out, The Home Stretch */}
      <div className="space-y-10">
        {sectionsToRender.map((sectionName, sIdx) => {
          const sectionLessons = lessons
            .map((lesson, idx) => ({ lesson, idx }))
            .filter(({ lesson }) => lesson.section === sectionName);

          if (sectionLessons.length === 0) return null;

          return (
            <section key={sectionName} aria-label={sectionName}>
              <div className="flex items-center gap-3 mb-4">
                <span className="kc-lesson-unit text-xs font-bold px-2.5 py-1 rounded-lg">
                  {sectionName === 'Custom Drills' ? 'Custom' : `Unit ${sIdx + 1}`}
                </span>
                <h2 className="text-lg sm:text-xl font-bold kc-title tracking-tight">
                  {sectionName}
                </h2>
                <div className="kc-lesson-rule flex-1 h-px" />
              </div>

              <div className="flex flex-col gap-5">
                {sectionLessons.map(({ lesson, idx }) => {
                  const isCurrentLesson = idx === currentLessonIdx;
                  const levelsCompletedCount = lesson.levels.filter((lvl) =>
                    completedLevelKeys.has(`${lesson.id}-${lvl.levelNumber}`)
                  ).length;
                  const isFullyOrLegacyCompleted =
                    levelsCompletedCount === lesson.levels.length ||
                    (levelsCompletedCount === 0 && completedLessonIds.has(lesson.id));

                  return (
                    <div
                      key={lesson.id}
                      data-current={isCurrentLesson}
                      className="kc-lesson-card glass-card p-5 rounded-xl transition-colors duration-150 border flex flex-col justify-between gap-4"
                    >
                      {/* Top Header */}
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <span className="kc-lesson-number text-[11px] font-semibold px-2.5 py-0.5 rounded-lg">
                              {lesson.id === 999 ? 'Custom Drill' : `Lesson ${lesson.id}`}
                            </span>
                            <span className="kc-lesson-key-label text-[11px] font-semibold px-2.5 py-0.5 rounded-lg">
                              {lesson.keysLabel}
                            </span>
                            {isFullyOrLegacyCompleted && (
                              <span
                                title="Completed"
                                className="kc-lesson-complete w-5 h-5 rounded-full flex items-center justify-center border"
                              >
                                <Check className="w-3 h-3 stroke-[3]" />
                              </span>
                            )}
                          </div>

                          <h3 className="text-base sm:text-lg font-bold kc-title">
                            {lesson.title}
                          </h3>
                          {lesson.description && (
                            <p className="text-xs kc-muted mt-1 leading-relaxed">
                              {lesson.description}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectScreen(idx, isCurrentLesson ? currentLevelIdx : 0)}
                          aria-label={`${isCurrentLesson ? 'Continue' : 'Start'} ${lesson.title}`}
                          className="kc-lesson-start kc-btn-primary w-full sm:w-auto justify-center min-h-10 px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>{isCurrentLesson ? 'Continue' : 'Start'}</span>
                        </button>
                      </div>

                      {/* 10 Level Pills */}
                      <div>
                        <div className="flex items-center justify-between text-[11px] font-semibold kc-muted mb-2 tabular-nums">
                          <span>Levels ({lesson.levels.length} • 90s+ each)</span>
                          <span>
                            {levelsCompletedCount} / {lesson.levels.length} completed
                          </span>
                        </div>
                        <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                          {lesson.levels.map((lvl, lvlIdx) => {
                            const isActiveLevel = isCurrentLesson && lvlIdx === currentLevelIdx;
                            const isDone = completedLevelKeys.has(`${lesson.id}-${lvl.levelNumber}`);

                            return (
                              <button
                                key={lvl.levelNumber}
                                type="button"
                                title={`Level ${lvl.levelNumber} (${lvl.stepLabel}): ${lvl.title} — ${
                                  lvl.style === 'falling-game' ? 'Falling Letters Game' : 'Key Tiles'
                                }`}
                                onClick={() => onSelectScreen(idx, lvlIdx)}
                                data-active={isActiveLevel}
                                data-completed={isDone}
                                data-step={lvl.step}
                                className="kc-lesson-level h-10 rounded-lg text-xs font-bold tabular-nums transition-colors flex items-center justify-center border"
                              >
                                {lvl.levelNumber}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
