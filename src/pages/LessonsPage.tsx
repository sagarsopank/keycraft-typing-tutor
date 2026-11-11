import React from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Play,
  Sparkles
} from 'lucide-react';
import { CurriculumSection, Lesson, PracticeSession } from '../types';
import { CURRICULUM_SECTIONS } from '../data/lessons';
import { useTheme } from '../context/ThemeContext';

interface LessonsPageProps {
  lessons: Lesson[];
  currentLessonIdx: number;
  currentLevelIdx: number;
  troubledKeys?: Record<string, number>;
  practiceHistory?: PracticeSession[];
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
  onSelectScreen,
  onSelectWeakKeysDrill,
  onNavigateToPractice
}) => {
  const { isDarkNeon, isClay } = useTheme();
  // Track completed lesson+level combinations from history
  const completedLevelKeys = new Set(
    practiceHistory
      .filter((s) => typeof s.levelNumber === 'number')
      .map((s) => `${s.lessonId}-${s.levelNumber}`)
  );
  const completedLessonIds = new Set(practiceHistory.map((s) => s.lessonId));

  const sectionsToRender: CurriculumSection[] = lessons.some(
    (l) => l.section === 'Custom Drills'
  )
    ? [...CURRICULUM_SECTIONS, 'Custom Drills']
    : CURRICULUM_SECTIONS;

  const hasTroubledKeys = Object.keys(troubledKeys).length > 0;

  return (
    <div className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 py-6 pb-24 select-none animate-fadeIn">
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
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white text-xs font-bold shadow-sm transition"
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
                {lessons.filter((l) => l.id !== 999).length} Lessons • 10 Levels Each • 90s+ Per Level
              </p>
            </div>
          </div>
        </div>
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
                  className={`text-xs font-extrabold px-2.5 py-1 rounded-full ${
                    isDarkNeon
                      ? 'bg-gradient-to-r from-[#00B8FF] to-[#8B35FF] text-white shadow-[0_0_12px_rgba(0,184,255,0.35)]'
                      : 'bg-[#08254B] text-white'
                  }`}
                >
                  {sectionName === 'Custom Drills' ? 'Custom' : `Unit ${sIdx + 1}`}
                </span>
                <h2 className="text-lg sm:text-xl font-extrabold kc-title tracking-tight">
                  {sectionName}
                </h2>
                <div
                  className={`flex-1 h-px ${isDarkNeon ? 'bg-[#00B8FF]/25' : 'bg-blue-200/60'}`}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                      className={`p-5 rounded-3xl transition-all duration-200 border flex flex-col justify-between gap-4 ${
                        isCurrentLesson
                          ? isDarkNeon
                            ? 'bg-gradient-to-br from-[#0B1835] via-[#0e224d] to-[#112a63] border-[#00F0FF]/70 shadow-[0_12px_32px_rgba(0,184,255,0.22)] ring-1 ring-[#00F0FF]/35'
                            : 'bg-gradient-to-br from-white via-[#eff6ff] to-[#dceeff]/50 border-[#087bee] shadow-[0_10px_28px_rgba(8,123,238,0.16)] ring-2 ring-[#087bee]/25'
                          : 'glass-card'
                      }`}
                    >
                      {/* Top Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 mb-1.5">
                            <span
                              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                                isCurrentLesson
                                  ? isDarkNeon
                                    ? 'bg-gradient-to-r from-[#00B8FF] to-[#087BFF] text-white'
                                    : isClay
                                    ? 'bg-[#FDBCB4] text-[#1F2937] border-2 border-white/75'
                                    : 'bg-[#087bee] text-white'
                                  : isDarkNeon
                                  ? 'bg-[#00B8FF]/18 text-[#00F0FF]'
                                  : isClay
                                  ? 'bg-[#ADD8E6] text-[#1F2937] border-2 border-white/75'
                                  : 'bg-[#eef4fb] text-[#087bee]'
                              }`}
                            >
                              {lesson.id === 999 ? 'Custom Drill' : `Lesson ${lesson.id}`}
                            </span>
                            <span
                              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                                isDarkNeon
                                  ? 'text-[#9FB2D0] bg-[#07132B] border border-[rgba(0,190,255,0.2)]'
                                  : isClay
                                  ? 'text-[#374151] bg-white/70 border-2 border-white/80'
                                  : 'text-[#476082] bg-slate-100'
                              }`}
                            >
                              {lesson.keysLabel}
                            </span>
                            {isFullyOrLegacyCompleted && (
                              <span
                                title="Completed"
                                className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                                  isDarkNeon
                                    ? 'bg-[#00E59B]/20 text-[#00E59B] border-[#00E59B]/45'
                                    : isClay
                                    ? 'bg-[#98FF98] text-[#065F46] border-2 border-white/80'
                                    : 'bg-emerald-100 text-emerald-600 border-emerald-200'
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
                          className={`px-3.5 py-2 rounded-2xl text-xs font-bold shadow-sm flex items-center gap-1.5 shrink-0 transition ${
                            isDarkNeon
                              ? 'text-white bg-gradient-to-r from-[#00B8FF] to-[#087BFF] hover:brightness-110 shadow-[0_0_16px_rgba(0,184,255,0.4)]'
                              : isClay
                              ? 'clay-pill-press bg-[#FDBCB4] text-[#1F2937] border-[3px] border-white/80 shadow-[inset_-3px_-3px_6px_rgba(0,0,0,0.08),5px_5px_10px_rgba(0,0,0,0.12)]'
                              : 'text-white bg-gradient-to-r from-[#168bff] to-[#087bee] hover:from-[#1380ee] hover:to-[#076ed8]'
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
                                title={`Level ${lvl.levelNumber}: ${lvl.title} (${
                                  lvl.style === 'column-drop' ? 'Column Drop' : 'Key Tiles'
                                })`}
                                onClick={() => onSelectScreen(idx, lvlIdx)}
                                className={`h-8 rounded-xl text-xs font-extrabold transition flex items-center justify-center border ${
                                  isActiveLevel
                                    ? isDarkNeon
                                      ? 'bg-gradient-to-r from-[#00B8FF] to-[#087BFF] text-white border-[#00F0FF] shadow-[0_0_12px_rgba(0,240,255,0.5)]'
                                      : isClay
                                      ? 'clay-pill-press bg-[#FDBCB4] text-[#1F2937] border-[3px] border-white/85 shadow-[inset_-2px_-2px_4px_rgba(0,0,0,0.08),3px_3px_8px_rgba(0,0,0,0.12)]'
                                      : 'bg-[#087bee] text-white border-[#087bee] shadow-xs ring-2 ring-[#168bff]/30'
                                    : isDone
                                    ? isDarkNeon
                                      ? 'bg-[#00E59B]/20 text-[#00E59B] border-[#00E59B]/45 hover:bg-[#00E59B]/30'
                                      : isClay
                                      ? 'clay-pill-press bg-[#98FF98] text-[#065F46] border-2 border-white/80 hover:bg-[#B5EAD7]'
                                      : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                    : isDarkNeon
                                    ? 'bg-[#07132B] text-[#9FB2D0] border-[rgba(0,190,255,0.22)] hover:border-[#00F0FF]/60 hover:text-white'
                                    : isClay
                                    ? 'clay-pill-press bg-[#FFFDFD] text-[#374151] border-2 border-white/80 hover:bg-[#ADD8E6]/75'
                                    : 'bg-slate-50 text-[#15345C] border-slate-200 hover:bg-[#dceeff] hover:border-[#93c5fd] hover:text-[#087bee]'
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
