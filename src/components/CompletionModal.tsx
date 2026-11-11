import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Award, Zap, Target, Clock, RotateCcw, ChevronRight, Star, Sparkles } from 'lucide-react';
import { Lesson, TypingStats } from '../types';
import { getPerformanceRating } from '../utils/typingLogic';
import { useTheme } from '../context/ThemeContext';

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
  const { isDarkNeon, isClay } = useTheme();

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
      className={`fixed inset-0 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fadeIn select-none ${
        isDarkNeon ? 'bg-[#030817]/75' : isClay ? 'bg-[#E6E6FA]/60' : 'bg-[#061c3b]/45'
      }`}
    >
      <div className="kc-card-elevated backdrop-blur-2xl rounded-3xl max-w-md w-full p-6 sm:p-7 border text-center animate-scaleUp">
        {/* Top Trophy Icon */}
        <div
          className={`w-14 h-14 rounded-full mx-auto flex items-center justify-center mb-3 shadow-inner ${
            isDarkNeon
              ? 'bg-[#00B8FF]/20 text-[#00F0FF] border border-[#00F0FF]/40 shadow-[0_0_20px_rgba(0,240,255,0.25)]'
              : isClay
              ? 'bg-[#FDBCB4] text-[#1F2937] border-[3px] border-white/80 shadow-[inset_-3px_-3px_6px_rgba(0,0,0,0.08),4px_4px_10px_rgba(0,0,0,0.12)]'
              : 'bg-[#dceeff] text-[#087bee]'
          }`}
        >
          <Award className="w-8 h-8" />
        </div>

        {/* Rating Badge */}
        <div
          className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-bold mb-2 shadow-xs ${
            isDarkNeon
              ? 'bg-[#FFD43B]/15 text-[#FFD43B] border border-[#FFD43B]/35'
              : isClay
              ? 'bg-[#FFD1DC] text-[#831843] border-2 border-white/75'
              : 'bg-amber-100 text-amber-800'
          }`}
        >
          <div className="flex text-amber-400">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={`w-3.5 h-3.5 ${
                  i < rating.stars
                    ? 'fill-amber-400 text-amber-400'
                    : isDarkNeon
                    ? 'text-slate-600'
                    : 'text-amber-200'
                }`}
              />
            ))}
          </div>
          <span>{rating.title}</span>
        </div>

        <h2 id="completion-title" className="text-xl font-bold kc-title">
          {lesson.id === 999
            ? 'Custom Weak Keys Drill Complete!'
            : `Lesson ${lesson.id} • Level ${levelNumber} of ${totalLevels} Complete!`}
        </h2>
        <p className="text-xs kc-muted mt-0.5 mb-5">{lesson.title}</p>

        {/* 3 Main Metric Cards */}
        <div className="grid grid-cols-3 gap-2.5 mb-5">
          <div className="kc-subpanel border rounded-xl p-3">
            <div className="flex items-center justify-center gap-1 text-[11px] font-medium kc-muted mb-0.5">
              <Zap className="w-3.5 h-3.5 kc-accent-text" />
              <span>Speed</span>
            </div>
            <div className={`text-2xl font-extrabold ${isDarkNeon ? 'text-[#00F0FF]' : 'text-[#1a85d6]'}`}>
              {stats.wpm}
            </div>
            <div className="text-[10px] kc-muted">Net WPM</div>
          </div>

          <div className="kc-subpanel border rounded-xl p-3">
            <div className="flex items-center justify-center gap-1 text-[11px] font-medium kc-muted mb-0.5">
              <Target className={`w-3.5 h-3.5 ${isDarkNeon ? 'text-[#00E59B]' : 'text-[#2e7d32]'}`} />
              <span>Accuracy</span>
            </div>
            <div className={`text-2xl font-extrabold ${isDarkNeon ? 'text-[#00E59B]' : 'text-[#2e7d32]'}`}>
              {stats.accuracy}%
            </div>
            <div className="text-[10px] kc-muted">{stats.errorCount} errors</div>
          </div>

          <div className="kc-subpanel border rounded-xl p-3">
            <div className="flex items-center justify-center gap-1 text-[11px] font-medium kc-muted mb-0.5">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>Time</span>
            </div>
            <div className="text-2xl font-extrabold kc-title">
              {Math.max(1, Math.round(stats.elapsedSeconds))}s
            </div>
            <div className="text-[10px] kc-muted">Duration</div>
          </div>
        </div>

        {/* Weak Keys Feedback if any mistakes occurred */}
        {troubledKeysList.length > 0 && onPracticeWeakKeys && (
          <div
            className={`mb-5 p-2.5 rounded-xl border text-left flex items-center justify-between ${
              isDarkNeon
                ? 'bg-rose-500/15 border-rose-400/40'
                : 'bg-rose-50 border-rose-200'
            }`}
          >
            <div>
              <div className={`text-xs font-bold ${isDarkNeon ? 'text-rose-200' : 'text-rose-800'}`}>
                Keys to strengthen:
              </div>
              <div
                className={`text-xs font-mono mt-0.5 flex flex-wrap gap-1.5 ${
                  isDarkNeon ? 'text-rose-300' : 'text-rose-700'
                }`}
              >
                {troubledKeysList.map(([key, count]) => (
                  <span
                    key={key}
                    className={`px-1.5 py-0.5 rounded border font-bold ${
                      isDarkNeon
                        ? 'bg-[#07132B] border-rose-400/40 text-white'
                        : 'bg-white border-rose-300'
                    }`}
                  >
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
            className="flex-1 py-2.5 px-4 rounded-2xl border kc-btn-secondary font-semibold text-sm transition flex items-center justify-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-[#168bff]"
          >
            <RotateCcw className="w-4 h-4 kc-muted" />
            <span>Redo (R)</span>
          </button>

          <button
            type="button"
            onClick={onNextScreen}
            className={`flex-1 py-2.5 px-4 rounded-2xl font-bold text-sm transition flex items-center justify-center gap-1.5 focus:outline-none focus-visible:ring-2 ${
              isDarkNeon
                ? 'text-white bg-gradient-to-r from-[#00B8FF] to-[#087BFF] hover:brightness-110 shadow-[0_0_18px_rgba(0,184,255,0.45)] focus-visible:ring-[#00F0FF]'
                : isClay
                ? 'clay-pill-press bg-[#FDBCB4] text-[#1F2937] border-[3px] border-white/80 shadow-[inset_-3px_-3px_6px_rgba(0,0,0,0.08),5px_5px_12px_rgba(0,0,0,0.12)]'
                : 'text-white bg-gradient-to-r from-[#168bff] to-[#087bee] hover:from-[#1380ee] hover:to-[#076ed8] shadow-[0_2px_12px_rgba(22,139,255,0.35)] focus-visible:ring-[#38bdf8]'
            }`}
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
        <div className="flex items-center justify-center gap-4 mt-4 pt-3 border-t kc-divider text-xs">
          {onNavigateToStats && (
            <button
              type="button"
              onClick={onNavigateToStats}
              className="kc-accent-text font-bold hover:underline"
            >
              View Full Stats Dashboard →
            </button>
          )}
          {onNavigateToLessons && (
            <button
              type="button"
              onClick={onNavigateToLessons}
              className="kc-muted hover:underline font-semibold"
            >
              All Lessons
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
