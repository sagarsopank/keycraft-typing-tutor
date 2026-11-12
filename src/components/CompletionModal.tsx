import React, { useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import {
  Award,
  Zap,
  Target,
  Clock,
  RotateCcw,
  ChevronRight,
  Star,
  Sparkles
} from 'lucide-react';
import { Lesson, TypingStats } from '../types';
import { getPerformanceRating } from '../utils/typingLogic';
import { cn } from '@/src/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/src/components/ui/dialog';
import { Button } from '@/src/components/ui/button';
import { Badge } from '@/src/components/ui/badge';
import { Separator } from '@/src/components/ui/separator';

interface CompletionModalProps {
  isOpen: boolean;
  lesson: Lesson;
  levelNumber: number;
  totalLevels: number;
  currentStepLabel?: string;
  nextStepLabel?: string;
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
  currentStepLabel,
  nextStepLabel,
  hasNextLevelOrLesson,
  stats,
  screenTroubledKeys,
  onNextScreen,
  onRedoScreen,
  onPracticeWeakKeys,
  onNavigateToStats,
  onNavigateToLessons
}) => {
  const nextBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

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

  const rating = getPerformanceRating(stats.wpm, stats.accuracy);
  const activeTroubledMap = screenTroubledKeys ?? stats.troubledKeys;
  const troubledKeysList = Object.entries(activeTroubledMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  const nextActionLabel =
    levelNumber < totalLevels
      ? nextStepLabel
        ? `Next: ${nextStepLabel} (↵)`
        : 'Next Level (↵)'
      : hasNextLevelOrLesson
      ? 'Next Lesson (↵)'
      : 'Restart Course';

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onRedoScreen();
      }}
    >
      <DialogContent
        showCloseButton={false}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
          const target = e.target as HTMLElement;
          if (target.closest('input, textarea, select, [contenteditable="true"]')) return;
          if (e.key.toLowerCase() === 'r') {
            e.preventDefault();
            e.stopPropagation();
            onRedoScreen();
          }
        }}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          nextBtnRef.current?.focus();
        }}
        className="kc-completion-dialog sm:max-w-md rounded-3xl border border-border p-6 shadow-2xl"
      >
        <DialogHeader className="items-center text-center gap-2">
          <div className="size-14 rounded-full bg-accent text-accent-foreground border border-border flex items-center justify-center shadow-inner">
            <Award className="size-7" />
          </div>

          <Badge variant="secondary" className="gap-1.5 px-3 py-1">
            <span className="inline-flex items-center gap-0.5 text-amber-500">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={cn(
                    'size-3',
                    i < rating.stars ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40'
                  )}
                />
              ))}
            </span>
            <span>{rating.title}</span>
          </Badge>

          <DialogTitle className="text-xl font-bold text-foreground">
            {lesson.id === 999
              ? 'Custom Weak Keys Drill Complete!'
              : `Lesson ${lesson.id} • Level ${levelNumber} of ${totalLevels} Complete!`}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {lesson.title}
            {currentStepLabel ? ` • ${currentStepLabel}` : ''}
          </DialogDescription>
        </DialogHeader>

        {/* 3 Main Metric Cards */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-border bg-muted/60 p-3 text-center flex flex-col gap-0.5">
            <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground">
              <Zap className="size-3.5 kc-accent-text" />
              <span>Speed</span>
            </div>
            <div className="text-2xl font-extrabold kc-accent-text tabular-nums">
              {stats.wpm}
            </div>
            <div className="text-[10px] text-muted-foreground">Net WPM</div>
          </div>

          <div className="rounded-xl border border-border bg-muted/60 p-3 text-center flex flex-col gap-0.5">
            <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground">
              <Target className="size-3.5 kc-text-success" />
              <span>Accuracy</span>
            </div>
            <div className="text-2xl font-extrabold kc-text-success tabular-nums">
              {stats.accuracy}%
            </div>
            <div className="text-[10px] text-muted-foreground">
              {stats.errorCount} {stats.errorCount === 1 ? 'error' : 'errors'}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-muted/60 p-3 text-center flex flex-col gap-0.5">
            <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground">
              <Clock className="size-3.5 kc-text-xp" />
              <span>Time</span>
            </div>
            <div className="text-2xl font-extrabold text-foreground tabular-nums">
              {Math.max(1, Math.round(stats.elapsedSeconds))}s
            </div>
            <div className="text-[10px] text-muted-foreground">Duration</div>
          </div>
        </div>

        {/* Weak Keys Feedback if any mistakes occurred */}
        {troubledKeysList.length > 0 && onPracticeWeakKeys && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 flex items-center justify-between gap-2.5 text-left">
            <div className="flex flex-col gap-1 min-w-0">
              <span className="text-xs font-bold text-destructive">
                Keys to strengthen:
              </span>
              <div className="flex flex-wrap gap-1.5 font-mono">
                {troubledKeysList.map(([key, count]) => (
                  <Badge
                    key={key}
                    variant="outline"
                    className="border-destructive/40 bg-background/80 text-destructive font-bold"
                  >
                    {key === ' ' ? 'Space' : key === '\n' ? 'Enter' : `'${key}'`} ({count}x)
                  </Badge>
                ))}
              </div>
            </div>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={onPracticeWeakKeys}
              className="shrink-0"
            >
              <Sparkles data-icon="inline-start" />
              Drill
            </Button>
          </div>
        )}

        <DialogFooter className="mx-0 mb-0 rounded-none border-t-0 bg-transparent p-0 sm:flex-row gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={onRedoScreen}
            className="flex-1 rounded-xl font-semibold"
          >
            <RotateCcw data-icon="inline-start" />
            Redo (R)
          </Button>
          <Button
            ref={nextBtnRef}
            type="button"
            size="lg"
            onClick={onNextScreen}
            className="flex-1 rounded-xl font-bold"
          >
            {nextActionLabel}
            <ChevronRight data-icon="inline-end" />
          </Button>
        </DialogFooter>

        {(onNavigateToStats || onNavigateToLessons) && (
          <>
            <Separator />
            <div className="flex items-center justify-center gap-4 text-xs">
              {onNavigateToStats && (
                <Button
                  type="button"
                  variant="link"
                  size="xs"
                  onClick={onNavigateToStats}
                  className="font-bold"
                >
                  View Full Stats Dashboard →
                </Button>
              )}
              {onNavigateToLessons && (
                <Button
                  type="button"
                  variant="link"
                  size="xs"
                  onClick={onNavigateToLessons}
                  className="text-muted-foreground font-semibold"
                >
                  All Lessons
                </Button>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
