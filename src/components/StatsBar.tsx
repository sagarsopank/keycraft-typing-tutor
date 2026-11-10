import React from 'react';
import { Zap, Target, Flame, Clock, CheckCircle } from 'lucide-react';
import { TypingStats } from '../types';

interface StatsBarProps {
  stats: TypingStats;
  totalChars: number;
  highContrast: boolean;
}

export const StatsBar: React.FC<StatsBarProps> = ({
  stats,
  totalChars,
  highContrast
}) => {
  const progressPercent =
    totalChars > 0 ? Math.min(100, Math.round((stats.typedCount / totalChars) * 100)) : 0;

  return (
    <div className="w-full max-w-[915px] mb-3 flex flex-col gap-2">
      {/* Top micro metrics row */}
      <div className="flex items-center justify-between text-xs font-medium px-1">
        {/* Left: Speed & Accuracy */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5" title="Net Words Per Minute (1 word = 5 characters)">
            <Zap className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span className="text-gray-500 font-normal">Speed:</span>
            <span className="font-bold text-gray-800 text-sm">{stats.wpm}</span>
            <span className="text-[11px] text-gray-400">WPM</span>
          </div>

          <div className="flex items-center gap-1.5" title="Overall Accuracy Percentage">
            <Target className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className="text-gray-500 font-normal">Accuracy:</span>
            <span
              className={`font-bold text-sm ${
                stats.accuracy >= 95
                  ? 'text-emerald-600'
                  : stats.accuracy >= 85
                  ? 'text-amber-600'
                  : 'text-rose-600'
              }`}
            >
              {stats.accuracy}%
            </span>
          </div>

          {stats.currentStreak > 5 && (
            <div className="hidden sm:flex items-center gap-1 text-amber-600 animate-pulse" title="Consecutive correct keystrokes">
              <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              <span className="font-bold text-sm">{stats.currentStreak}</span>
              <span className="text-[11px] text-amber-700/80">streak</span>
            </div>
          )}
        </div>

        {/* Right: Progress & Timer */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1 text-gray-500">
            <Clock className="w-3.5 h-3.5 text-gray-400" />
            <span className="font-mono text-gray-700 font-medium">
              {Math.floor(stats.elapsedSeconds)}s
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <CheckCircle className="w-3.5 h-3.5 text-blue-600" />
            <span className="font-semibold text-gray-800 text-xs">
              {stats.typedCount} / {totalChars}
            </span>
            <span className="text-gray-400 text-[11px]">({progressPercent}%)</span>
          </div>
        </div>
      </div>

      {/* Thin elegant progress bar */}
      <div
        className="w-full h-1.5 bg-gray-200/80 rounded-full overflow-hidden"
        role="progressbar"
        aria-valuenow={progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Drill progress"
      >
        <div
          className={`h-full transition-all duration-150 ease-out rounded-full ${
            highContrast ? 'bg-blue-600' : 'bg-gradient-to-r from-blue-500 to-sky-400'
          }`}
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </div>
  );
};
