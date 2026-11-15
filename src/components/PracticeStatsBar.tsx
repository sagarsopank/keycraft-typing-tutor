import React from 'react';
import { Zap, Target, AlertCircle, Clock } from 'lucide-react';
import { cn } from '@/src/lib/utils';

export interface PracticeStatsBarProps {
  wpm: number;
  accuracy: number;
  mistakes: number;
  timeLeftSeconds: number;
  isIdle?: boolean;
  isPlaying?: boolean;
  className?: string;
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export const PracticeStatsBar: React.FC<PracticeStatsBarProps> = ({
  wpm,
  accuracy,
  mistakes,
  timeLeftSeconds,
  isIdle = false,
  isPlaying = false,
  className
}) => {
  return (
    <div
      role="status"
      aria-label="Live Typing Metrics"
      className={cn(
        'w-full rounded-xl px-4 sm:px-6 py-2.5 border grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-2 items-center justify-between select-none kc-passage-stats-bar bg-card text-card-foreground border-border shadow-sm mb-2',
        className
      )}
    >
      {/* WPM */}
      <div className="flex items-center justify-start sm:justify-center gap-2">
        <Zap className="w-4 h-4 text-muted-foreground shrink-0" />
        <div className="flex items-baseline gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">WPM</span>
          <span className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-foreground min-w-[3.5ch] text-right">
            {isIdle ? '—' : wpm}
          </span>
        </div>
      </div>

      {/* Accuracy */}
      <div className="flex items-center justify-start sm:justify-center gap-2">
        <Target className="w-4 h-4 text-[var(--kc-success)] shrink-0" />
        <div className="flex items-baseline gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Accuracy</span>
          <span className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-foreground min-w-[4.5ch] text-right">
            {isIdle ? '—' : `${accuracy}%`}
          </span>
        </div>
      </div>

      {/* Mistakes */}
      <div className="flex items-center justify-start sm:justify-center gap-2">
        <AlertCircle
          className={cn('w-4 h-4 shrink-0', mistakes > 0 ? 'text-[var(--kc-danger)]' : 'text-muted-foreground')}
        />
        <div className="flex items-baseline gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Mistakes</span>
          <span
            className={cn(
              'text-xl sm:text-2xl font-bold font-mono tabular-nums min-w-[2.5ch] text-right',
              mistakes > 0 ? 'text-[var(--kc-danger)]' : 'text-foreground'
            )}
          >
            {mistakes}
          </span>
        </div>
      </div>

      {/* Time Left */}
      <div className="flex items-center justify-start sm:justify-center gap-2">
        <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
        <div className="flex items-baseline gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Time Left</span>
          <span
            className={cn(
              'text-xl sm:text-2xl font-bold font-mono tabular-nums min-w-[5.5ch] text-right',
              isPlaying && timeLeftSeconds <= 30 && timeLeftSeconds > 0
                ? 'text-[var(--kc-warning)] font-extrabold animate-pulse'
                : 'text-foreground'
            )}
          >
            {formatCountdown(timeLeftSeconds)}
          </span>
        </div>
      </div>
    </div>
  );
};

PracticeStatsBar.displayName = 'PracticeStatsBar';
