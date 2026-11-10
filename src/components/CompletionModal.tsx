import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Award, Zap, Target, Clock, RotateCcw, ChevronRight, Star, Sparkles } from 'lucide-react';
import { Lesson, TypingStats } from '../types';
import { getPerformanceRating } from '../utils/typingLogic';

interface CompletionModalProps {
  isOpen: boolean;
  lesson: Lesson;
  levelNumber: number;
  totalLevels: number;
  hasNextLevelOrLesson: boolean;
  stats: TypingStats;
  screenTroubledKeys?: Record<string, number>;
  onNextScreen: () => void;
  onRedoScreen: () => void;
  onPracticeWeakKeys?: () => void;
  onNavigateToStats?: () => void;
  onNavigateToLessons?: () => void;
}

export const CompletionModal: React.FC<CompletionModalProps> = ({
  isOpen,
  lesson,
  levelNumber,
  totalLevels,
  hasNextLevelOrLesson,
  stats,
  screenTroubledKeys,
  onNextScreen,
  onRedoScreen,
  onPracticeWeakKeys,
  onNavigateToStats,
  onNavigateToLessons
}) => {
  useEffect(() => {
    if (!isOpen) return;

    // Trigger joyful celebration confetti
    try {
      confetti({
        particleCount: 70,
        spread: 60,
        origin: { y: 0.65 }
      });
    } catch {
      // Confetti fallback
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const rating = getPerformanceRating(stats.wpm, stats.accuracy);
  const activeTroubledMap = screenTroubledKeys ?? stats.troubledKeys;
  const troubledKeysList = Object.entries(activeTroubledMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="completion-title"
      className="fixed inset-0 bg-[#061c3b]/45 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fadeIn select-none"
    >
      <div className="bg-white/95 backdrop-blur-2xl rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-[0_24px_64px_rgba(8,37,75,0.22)] border border-white/90 text-center animate-scaleUp">
        {/* Top Trophy Icon */}
        <div className="w-14 h-14 rounded-full bg-[#dceeff] text-[#087bee] mx-auto flex items-center justify-center mb-3 shadow-inner">
          <Award className="w-8 h-8" />
        </div>

        {/* Rating Badge */}
        <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-bold mb-2 shadow-xs bg-amber-100 text-amber-800">
          <div className="flex text-amber-500">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={`w-3.5 h-3.5 ${
                  i < rating.stars ? 'fill-amber-400 text-amber-400' : 'text-amber-200'
                }`}
              />
            ))}
          </div>
          <span>{rating.title}</span>
        </div>

        <h2 id="completion-title" className="text-xl font-bold text-gray-800">
          {lesson.id === 999
            ? 'Custom Weak Keys Drill Complete!'
            : `Lesson ${lesson.id} • Level ${levelNumber} of ${totalLevels} Complete!`}
        </h2>
        <p className="text-xs text-gray-500 mt-0.5 mb-5">{lesson.title}</p>

        {/* 3 Main Metric Cards */}
        <div className="grid grid-cols-3 gap-2.5 mb-5">
          <div className="bg-[#f8fafc] border border-gray-200/80 rounded-xl p-3">
            <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-gray-500 mb-0.5">
              <Zap className="w-3.5 h-3.5 text-[#1a85d6]" />
              <span>Speed</span>
            </div>
            <div className="text-2xl font-extrabold text-[#1a85d6]">{stats.wpm}</div>
            <div className="text-[10px] text-gray-400">Net WPM</div>
          </div>

          <div className="bg-[#f8fafc] border border-gray-200/80 rounded-xl p-3">
            <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-gray-500 mb-0.5">
              <Target className="w-3.5 h-3.5 text-[#2e7d32]" />
              <span>Accuracy</span>
            </div>
            <div className="text-2xl font-extrabold text-[#2e7d32]">
              {stats.accuracy}%
            </div>
            <div className="text-[10px] text-gray-400">{stats.errorCount} errors</div>
          </div>

          <div className="bg-[#f8fafc] border border-gray-200/80 rounded-xl p-3">
            <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-gray-500 mb-0.5">
              <Clock className="w-3.5 h-3.5 text-amber-500" />
              <span>Time</span>
            </div>
            <div className="text-2xl font-extrabold text-gray-700">
              {Math.max(1, Math.round(stats.elapsedSeconds))}s
            </div>
            <div className="text-[10px] text-gray-400">Duration</div>
          </div>
        </div>

        {/* Weak Keys Feedback if any mistakes occurred */}
        {troubledKeysList.length > 0 && onPracticeWeakKeys && (
          <div className="mb-5 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-left flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-rose-800">Keys to strengthen:</div>
              <div className="text-xs text-rose-700 font-mono mt-0.5 flex flex-wrap gap-1.5">
                {troubledKeysList.map(([key, count]) => (
                  <span key={key} className="bg-white px-1.5 py-0.5 rounded border border-rose-300 font-bold">
                    {key === ' ' ? 'Space' : key === '\n' ? 'Enter' : `'${key}'`} ({count}x)
                  </span>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={onPracticeWeakKeys}
              className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-medium text-[11px] transition shadow-xs flex items-center gap-1 shrink-0"
            >
              <Sparkles className="w-3 h-3" />
              <span>Drill</span>
            </button>
          </div>
        )}

        {/* Actions Buttons */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onRedoScreen}
            className="flex-1 py-2.5 px-4 rounded-2xl border border-slate-200 text-[#15345C] font-semibold text-sm hover:bg-slate-50 transition flex items-center justify-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-[#168bff]"
          >
            <RotateCcw className="w-4 h-4 text-[#71839d]" />
            <span>Redo (R)</span>
          </button>

          <button
            type="button"
            onClick={onNextScreen}
            className="flex-1 py-2.5 px-4 rounded-2xl bg-gradient-to-r from-[#168bff] to-[#087bee] hover:from-[#1380ee] hover:to-[#076ed8] text-white font-bold text-sm shadow-[0_2px_12px_rgba(22,139,255,0.35)] transition flex items-center justify-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-[#168bff]"
          >
            <span>
              {levelNumber < totalLevels
                ? 'Next Level (↵)'
                : hasNextLevelOrLesson
                ? 'Next Lesson (↵)'
                : 'Restart Course'}
            </span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Secondary Navigation Links */}
        <div className="flex items-center justify-center gap-4 mt-4 pt-3 border-t border-slate-100 text-xs">
          {onNavigateToStats && (
            <button
              type="button"
              onClick={onNavigateToStats}
              className="text-[#087bee] font-bold hover:underline"
            >
              View Full Stats Dashboard →
            </button>
          )}
          {onNavigateToLessons && (
            <button
              type="button"
              onClick={onNavigateToLessons}
              className="text-[#71839d] hover:text-[#15345C] font-semibold"
            >
              All Lessons
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
