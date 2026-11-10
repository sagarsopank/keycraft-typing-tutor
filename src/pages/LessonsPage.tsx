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
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/85 hover:bg-white text-[#15345C] text-xs font-semibold shadow-xs border border-white/95 transition-all hover:-translate-x-0.5 w-fit"
        >
          <ArrowLeft className="w-4 h-4 text-[#087bee]" />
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
            <div className="p-2 rounded-xl bg-[#dceeff] text-[#087bee]">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#08254B] tracking-tight">
                Learn the Keys 1
              </h1>
              <p className="text-xs text-[#71839d] font-medium">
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
                <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#08254B] text-white">
                  {sectionName === 'Custom Drills' ? 'Custom' : `Unit ${sIdx + 1}`}
                </span>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#08254B] tracking-tight">
                  {sectionName}
                </h2>
                <div className="flex-1 h-px bg-blue-200/60" />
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
                          ? 'bg-gradient-to-br from-white via-[#eff6ff] to-[#dceeff]/50 border-[#087bee] shadow-[0_10px_28px_rgba(8,123,238,0.16)] ring-2 ring-[#087bee]/25'
                          : 'bg-white/85 hover:bg-white backdrop-blur-xl border-white/95 shadow-[0_6px_20px_rgba(15,70,140,0.06)]'
                      }`}
                    >
                      {/* Top Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 mb-1.5">
                            <span
                              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                                isCurrentLesson
                                  ? 'bg-[#087bee] text-white'
                                  : 'bg-[#eef4fb] text-[#087bee]'
                              }`}
                            >
                              {lesson.id === 999 ? 'Custom Drill' : `Lesson ${lesson.id}`}
                            </span>
                            <span className="text-[11px] font-bold text-[#476082] bg-slate-100 px-2.5 py-0.5 rounded-full">
                              {lesson.keysLabel}
                            </span>
                            {isFullyOrLegacyCompleted && (
                              <span
                                title="Completed"
                                className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center border border-emerald-200"
                              >
                                <Check className="w-3 h-3 stroke-[3]" />
                              </span>
                            )}
                          </div>

                          <h3 className="text-base sm:text-lg font-extrabold text-[#08254B]">
                            {lesson.title}
                          </h3>
                          {lesson.description && (
                            <p className="text-xs text-[#71839d] mt-1 leading-relaxed">
                              {lesson.description}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectScreen(idx, isCurrentLesson ? currentLevelIdx : 0)}
                          className="px-3.5 py-2 rounded-2xl bg-gradient-to-r from-[#168bff] to-[#087bee] hover:from-[#1380ee] hover:to-[#076ed8] text-white text-xs font-bold shadow-sm flex items-center gap-1.5 shrink-0 transition"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>{isCurrentLesson ? 'Continue' : 'Start'}</span>
                        </button>
                      </div>

                      {/* 10 Level Pills */}
                      <div>
                        <div className="flex items-center justify-between text-[11px] font-semibold text-[#71839d] mb-2">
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
                                    ? 'bg-[#087bee] text-white border-[#087bee] shadow-xs ring-2 ring-[#168bff]/30'
                                    : isDone
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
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
