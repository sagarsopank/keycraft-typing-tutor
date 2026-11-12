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
import { useTheme } from '../context/ThemeContext';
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
  const { isClay } = useTheme();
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
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full kc-btn-secondary text-xs font-semibold shadow-xs border transition-all hover:-translate-x-0.5 w-fit"
        >
          <ArrowLeft className="w-4 h-4 kc-accent-text" />
          <span>Return to Practice</span>
        </button>

        <div className="flex flex-wrap items-center gap-3">
          {hasTroubledKeys && onSelectWeakKeysDrill && (
            <button
              type="button"
              onClick={onSelectWeakKeysDrill}
              className="kc-lesson-weak-drill inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold shadow-sm transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Practice Weak Keys</span>
            </button>
          )}

          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl kc-badge-accent border">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold kc-title tracking-tight">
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
        className="mb-7 p-3 rounded-2xl glass-card border grid grid-cols-2 sm:grid-cols-5 gap-2"
      >
        {[
          { step: '1. Learn', desc: 'Finger guide & bumps' },
          { step: '2. Review', desc: 'Repeat new keys only' },
          { step: '3. Practice', desc: 'Mix with earlier keys' },
          { step: '4. Play', desc: 'Falling letters game' },
          { step: '5. Section Review', desc: 'Random covered check' }
        ].map((item) => (
          <div key={item.step} className="px-2.5 py-1.5 rounded-xl kc-subpanel border">
            <div className="text-[11px] font-extrabold kc-accent-text">{item.step}</div>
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
                <span
                  className={`kc-lesson-unit text-xs font-extrabold px-2.5 py-1 rounded-full ${
                    (isClay
                      ? 'bg-[#FDBCB4] text-[#5B21B6] border-2 border-white/80 shadow-[inset_-2px_-2px_4px_rgba(0,0,0,0.06)]'
                      : 'bg-[#08254B] text-white')
                  }`}
                >
                  {sectionName === 'Custom Drills' ? 'Custom' : `Unit ${sIdx + 1}`}
                </span>
                <h2 className="text-lg sm:text-xl font-extrabold kc-title tracking-tight">
                  {sectionName}
                </h2>
                <div
                  className={`kc-lesson-rule flex-1 h-px ${
                    (isClay ? 'bg-[#6D28D9]/20' : 'bg-blue-200/60')
                  }`}
                />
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
                      className={`kc-lesson-card p-5 rounded-3xl transition-all duration-200 border flex flex-col justify-between gap-4 ${
                        isCurrentLesson
                          ? (isClay
                            ? 'bg-[#F4EEFC] border-[4px] border-white/85 shadow-[inset_-4px_-4px_8px_rgba(0,0,0,0.08),10px_10px_20px_rgba(109,40,217,0.16)] ring-2 ring-[#6D28D9]/35'
                            : 'bg-gradient-to-br from-white via-[#eff6ff] to-[#dceeff]/50 border-[#0369A1] shadow-[0_10px_28px_rgba(8,123,238,0.16)] ring-2 ring-[#0369A1]/25')
                          : 'glass-card'
                      }`}
                    >
                      {/* Top Header */}
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <span
                              className={`kc-lesson-number text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                                isCurrentLesson
                                  ? (isClay
                                    ? 'bg-[#FDBCB4] text-[#1F2937] border-2 border-white/75'
                                    : 'bg-[#0369A1] text-white')
                                  : (isClay
                                  ? 'bg-[#ADD8E6] text-[#1F2937] border-2 border-white/75'
                                  : 'bg-[#dceeff] text-[#0369A1]')
                              }`}
                            >
                              {lesson.id === 999 ? 'Custom Drill' : `Lesson ${lesson.id}`}
                            </span>
                            <span
                              className={`kc-lesson-key-label text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                                (isClay
                                  ? 'text-[#374151] bg-white/70 border-2 border-white/80'
                                  : 'text-[#475569] bg-slate-100')
                              }`}
                            >
                              {lesson.keysLabel}
                            </span>
                            {isFullyOrLegacyCompleted && (
                              <span
                                title="Completed"
                                className={`kc-lesson-complete w-5 h-5 rounded-full flex items-center justify-center border ${
                                  (isClay
                                    ? 'bg-[#98FF98] text-[#065F46] border-2 border-white/80'
                                    : 'bg-emerald-100 text-emerald-700 border-emerald-200')
                                }`}
                              >
                                <Check className="w-3 h-3 stroke-[3]" />
                              </span>
                            )}
                          </div>

                          <h3 className="text-base sm:text-lg font-extrabold kc-title">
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
                          className={`kc-lesson-start w-full sm:w-auto justify-center px-3.5 py-2 rounded-2xl text-xs font-bold shadow-sm flex items-center gap-1.5 shrink-0 transition ${
                            (isClay
                              ? 'clay-pill-press bg-[#FDBCB4] text-[#1F2937] border-[3px] border-white/80 shadow-[inset_-3px_-3px_6px_rgba(0,0,0,0.08),5px_5px_10px_rgba(0,0,0,0.12)]'
                              : 'kc-btn-primary')
                          }`}
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>{isCurrentLesson ? 'Continue' : 'Start'}</span>
                        </button>
                      </div>

                      {/* 10 Level Pills */}
                      <div>
                        <div className="flex items-center justify-between text-[11px] font-semibold kc-muted mb-2">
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
                                className={`kc-lesson-level h-8 rounded-xl text-xs font-extrabold transition flex items-center justify-center border ${
                                  isActiveLevel
                                    ? (isClay
                                      ? 'clay-pill-press bg-[#FDBCB4] text-[#1F2937] border-[3px] border-white/85 shadow-[inset_-2px_-2px_4px_rgba(0,0,0,0.08),3px_3px_8px_rgba(0,0,0,0.12)]'
                                      : 'bg-[#0369A1] text-white border-[#0369A1] shadow-xs ring-2 ring-[#0369A1]/30')
                                    : isDone
                                    ? (isClay
                                      ? 'clay-pill-press bg-[#98FF98] text-[#065F46] border-2 border-white/80 hover:bg-[#B5EAD7]'
                                      : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100')
                                    : (isClay
                                    ? lvl.step === 'play'
                                      ? 'clay-pill-press bg-[#E6E6FA] text-[#5B21B6] border-2 border-white/85 hover:bg-[#FFD1DC]/75'
                                      : 'clay-pill-press bg-[#FFFDFD] text-[#374151] border-2 border-white/80 hover:bg-[#ADD8E6]/75'
                                    : lvl.step === 'play'
                                    ? 'bg-purple-50 text-purple-800 border-purple-200 hover:bg-purple-100'
                                    : 'bg-slate-50 text-[#15345C] border-slate-200 hover:bg-[#dceeff] hover:border-[#93c5fd] hover:text-[#0369A1]')
                                }`}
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
