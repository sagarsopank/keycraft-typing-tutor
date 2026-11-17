import { useState, useMemo } from 'react';
import { ChevronRight, ChevronDown } from 'lucide-react';
import type { LessonSummary } from '../utils/lessonProgress';
import { cn } from '@/src/lib/utils';

function duration(seconds: number) {
  const total = Math.round(seconds);
  return Math.floor(total / 60) + 'm ' + String(total % 60).padStart(2, '0') + 's';
}

interface StageMetadata {
  id: string;
  section: string;
  label: string;
  stageNumber: number;
}

const STAGE_CONFIG: StageMetadata[] = [
  { id: 'starting-out', section: 'Starting Out', label: 'Starting out', stageNumber: 1 },
  { id: 'reaching-out', section: 'Reaching Out', label: 'Reaching out', stageNumber: 2 },
  { id: 'building-fluency', section: 'The Home Stretch', label: 'Building fluency', stageNumber: 3 },
  { id: 'gcc-drills', section: 'GCC TBC Drills', label: 'GCC TBC Drills & Exams', stageNumber: 4 }
];

export function LessonsPage({
  summaries,
  activeIndex,
  onOpen,
  onChoose,
  onWeakKeys
}: {
  summaries: LessonSummary[];
  activeIndex: number | null;
  onOpen: (item: LessonSummary) => void;
  onChoose: (index: number, level: number) => void;
  onWeakKeys?: () => void;
}) {
  // Determine if there are custom drills
  const hasCustom = summaries.some((item) => item.lesson.section === 'Custom Drills');
  const stageList = useMemo(() => {
    const list = [...STAGE_CONFIG];
    if (hasCustom) {
      list.push({
        id: 'custom-drills',
        section: 'Custom Drills',
        label: 'Custom drills',
        stageNumber: 5
      });
    }
    return list;
  }, [hasCustom]);

  // Find initial active stage from activeIndex
  const initialStageIdx = useMemo(() => {
    if (activeIndex !== null && summaries[activeIndex]) {
      const activeSec = summaries[activeIndex].lesson.section;
      const foundIdx = stageList.findIndex((st) => st.section === activeSec);
      if (foundIdx !== -1) return foundIdx;
    }
    return 0;
  }, [activeIndex, summaries, stageList]);

  const [activeStageIdx, setActiveStageIdx] = useState<number>(initialStageIdx);
  const currentStage = stageList[activeStageIdx] || stageList[0];

  const currentStageItems = useMemo(() => {
    return summaries.filter((item) => item.lesson.section === currentStage.section);
  }, [summaries, currentStage]);

  const stageCompletedCount = useMemo(() => {
    return currentStageItems.filter((item) => item.state === 'Review' || item.count >= item.lesson.levels.length).length;
  }, [currentStageItems]);

  return (
    <section className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Editorial Header */}
      <div className="mb-8 sm:mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="kc-eyebrow mb-2">Curriculum</span>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-foreground tracking-tight">
            Your learning path
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1.5 max-w-xl">
            Work through the stages at your own pace. Master finger positions and build muscle memory.
          </p>
        </div>

        {onWeakKeys && (
          <button
            type="button"
            className="self-start sm:self-auto px-4 py-2.5 rounded-full border border-border bg-card hover:bg-secondary text-xs sm:text-sm font-semibold transition-colors shadow-sm flex items-center gap-2"
            onClick={onWeakKeys}
          >
            Practice weak keys
          </button>
        )}
      </div>

      {/* Mobile Stage Selector (< 1024px) */}
      <div className="lg:hidden mb-6">
        <label htmlFor="stage-selector" className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
          Select Stage
        </label>
        <select
          id="stage-selector"
          value={activeStageIdx}
          onChange={(e) => setActiveStageIdx(Number(e.target.value))}
          className="w-full h-12 px-4 rounded-xl border border-border bg-card text-foreground font-medium text-sm focus:outline-none focus:ring-2 focus:ring-ring shadow-sm"
        >
          {stageList.map((st, i) => (
            <option key={st.id} value={i}>
              Stage {st.stageNumber}: {st.label}
            </option>
          ))}
        </select>
      </div>

      {/* Master-Detail Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-8 items-start">
        {/* Left Column: Stages Selector (Desktop) */}
        <aside className="hidden lg:block sticky top-24">
          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3 px-3">
            Stages
          </p>
          <nav aria-label="Curriculum stages" className="flex flex-col gap-1.5">
            {stageList.map((st, idx) => {
              const isSelected = idx === activeStageIdx;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setActiveStageIdx(idx)}
                  className={cn(
                    'w-full text-left px-4 py-3 rounded-full text-sm transition-all flex items-center justify-between',
                    isSelected
                      ? 'bg-[var(--kc-studio-green)] text-white font-semibold shadow-sm'
                      : 'text-foreground/80 hover:text-foreground hover:bg-secondary/70 font-medium'
                  )}
                >
                  <span>{st.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Column: Stage Detail Card */}
        <main className="bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-sm">
          {/* Stage Card Header */}
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-border pb-5 mb-6">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                Stage {currentStage.stageNumber} of {stageList.length}
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-foreground mt-0.5">
                {currentStage.label}
              </h2>
            </div>
            <p className="font-mono text-xs sm:text-sm text-muted-foreground font-medium">
              {stageCompletedCount} of {currentStageItems.length} complete
            </p>
          </div>

          {/* Lessons List in Current Stage */}
          <div className="flex flex-col divide-y divide-border/60">
            {currentStageItems.map((item, itemIdx) => {
              const { lesson, count, completed } = item;
              const isCurrentActive = item.index === activeIndex;
              const isDone = item.state === 'Review' || count >= lesson.levels.length;
              const actionLabel = isCurrentActive ? 'Resume lesson' : isDone ? 'Review' : 'Start lesson';

              return (
                <article key={lesson.id} className="py-5 first:pt-0 last:pb-0 flex flex-col gap-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    {/* Left: Number badge + Title + Subtitle */}
                    <div className="flex items-center gap-3.5">
                      <div
                        className={cn(
                          'w-9 h-9 rounded-full flex items-center justify-center font-mono font-semibold text-sm flex-shrink-0 transition-colors',
                          isDone
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : isCurrentActive
                            ? 'bg-[var(--kc-studio-green)] text-white'
                            : 'bg-secondary text-muted-foreground border border-border'
                        )}
                      >
                        {isDone ? '✓' : itemIdx + 1}
                      </div>

                      <div>
                        <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
                          {lesson.title}
                          {isCurrentActive && (
                            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold">
                              Up next
                            </span>
                          )}
                        </h3>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {count} of {lesson.levels.length} levels complete
                          {item.attempts > 0 && ` • ${item.speed} WPM • ${item.accuracy}% acc • ${duration(item.seconds)}`}
                        </p>
                      </div>
                    </div>

                    {/* Right: Action Button */}
                    <button
                      type="button"
                      onClick={() => onOpen(item)}
                      className={cn(
                        'self-start sm:self-auto px-5 py-2.5 rounded-full text-xs font-semibold transition-all inline-flex items-center gap-1.5 shadow-sm',
                        isCurrentActive || (!isDone && itemIdx === 0)
                          ? 'bg-[var(--kc-studio-green)] hover:opacity-90 text-white font-semibold'
                          : 'border border-border bg-card hover:bg-secondary text-foreground'
                      )}
                    >
                      <span>{actionLabel}</span>
                      <ChevronRight size={14} />
                    </button>
                  </div>

                  {/* Level Accordion Drawer */}
                  <details className="w-full group pt-1">
                    <summary className="flex items-center gap-1.5 cursor-pointer text-xs font-medium text-muted-foreground hover:text-foreground transition-colors select-none">
                      <ChevronDown size={13} className="transition-transform duration-200 group-open:rotate-180" />
                      <span>Level choices ({count}/{lesson.levels.length})</span>
                    </summary>

                    <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 pt-3">
                      {lesson.levels.map((level, i) => (
                        <button
                          key={level.levelNumber}
                          type="button"
                          onClick={() => onChoose(item.index, i)}
                          aria-label={`Level ${level.levelNumber}: ${level.title}${completed[i] ? ' (completed)' : ''}`}
                          className={cn(
                            'h-9 rounded-lg text-xs font-mono font-medium flex items-center justify-center border transition-all',
                            completed[i]
                              ? 'bg-secondary/80 border-border text-foreground font-semibold hover:bg-secondary'
                              : 'border-border/60 text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                          )}
                        >
                          <span>{level.levelNumber}</span>
                          {completed[i] && <span className="text-emerald-600 dark:text-emerald-400 text-[10px] ml-0.5 font-bold">✓</span>}
                        </button>
                      ))}
                    </div>
                  </details>
                </article>
              );
            })}
          </div>
        </main>
      </div>
    </section>
  );
}

