import { ChevronRight, ChevronDown } from 'lucide-react';
import { CURRICULUM_SECTIONS } from '../data/lessons';
import type { LessonSummary } from '../utils/lessonProgress';
import { cn } from '@/src/lib/utils';

function duration(seconds: number) {
  const total = Math.round(seconds);
  return Math.floor(total / 60) + 'm ' + String(total % 60).padStart(2, '0') + 's';
}

function getCardSpanClass(count: number): string {
  if (count === 4 || count === 8 || count === 2) return 'span-3'; // 2 cards per row (2x2 or 2x4 grid on desktop)
  if (count === 3 || count === 6) return 'span-2'; // 3 cards in one row
  if (count === 1) return 'span-6'; // full banner
  return 'span-3';
}

export function LessonsPage({ summaries, activeIndex, onOpen, onChoose, onWeakKeys }: {
  summaries: LessonSummary[]; activeIndex: number | null;
  onOpen: (item: LessonSummary) => void; onChoose: (index: number, level: number) => void;
  onWeakKeys?: () => void;
}) {
  const sections = [...CURRICULUM_SECTIONS, 'Custom Drills'] as const;
  return (
    <section className="kc-study-page">
      <div className="kc-study-heading">
        <h1>Lessons</h1>
        {onWeakKeys && (
          <button type="button" className="kc-btn-secondary px-4 min-h-11" onClick={onWeakKeys}>
            Practice weak keys
          </button>
        )}
      </div>
      {sections.map((section, group) => {
        const items = summaries.filter(item => item.lesson.section === section);
        if (!items.length) return null;
        const spanClass = getCardSpanClass(items.length);
        return (
          <section className="kc-module" key={section}>
            <h2><span>{group + 1}</span>{section}</h2>
            <div className="kc-curriculum-grid">
              {items.map(item => {
                const { lesson, count, completed } = item;
                const action = item.index === activeIndex ? 'Resume' : item.state;
                return (
                  <article key={lesson.id} className={cn('kc-curriculum-card', spanClass)}>
                    <p className="kc-lesson-id">{section === 'Custom Drills' ? 'Custom drill' : 'Lesson ' + lesson.id}</p>
                    <h3>{lesson.title}</h3>
                    <p>{count} of {lesson.levels.length} levels complete</p>

                    {/* Custom 8px rounded progress bar */}
                    <div
                      role="progressbar"
                      aria-label={`${count} of ${lesson.levels.length} levels complete`}
                      aria-valuemin={0}
                      aria-valuemax={lesson.levels.length}
                      aria-valuenow={count}
                      className="w-full h-2 rounded-full bg-secondary overflow-hidden my-1"
                    >
                      <div
                        className="h-full rounded-full bg-[var(--kc-success)] transition-[width] duration-200"
                        style={{ width: `${(count / Math.max(1, lesson.levels.length)) * 100}%` }}
                      />
                    </div>

                    {item.attempts ? (
                      <dl>
                        {[
                          ['Avg speed', item.speed + ' WPM'],
                          ['Avg accuracy', item.accuracy + '%'],
                          ['Time spent', duration(item.seconds)]
                        ].map(([label, value]) => (
                          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                        ))}
                      </dl>
                    ) : (
                      <p>{action === 'Start' ? 'Ready to start' : 'Lesson in progress'}</p>
                    )}

                    <button
                      type="button"
                      className="kc-lesson-action"
                      aria-label={action + ' ' + lesson.title}
                      onClick={() => onOpen(item)}
                    >
                      {action}<ChevronRight size={16} />
                    </button>

                    <details className="w-full group mt-2">
                      <summary className="flex items-center justify-between cursor-pointer py-1.5 px-2 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors select-none min-h-[36px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                        <span>Choose level</span>
                        <ChevronDown size={14} className="transition-transform duration-200 group-open:rotate-180" />
                      </summary>
                      <div className="kc-level-choices pt-2">
                        {lesson.levels.map((level, i) => (
                          <button
                            key={level.levelNumber}
                            type="button"
                            onClick={() => onChoose(item.index, i)}
                            aria-label={'Level ' + level.levelNumber + ': ' + level.title + (completed[i] ? ' (completed)' : '')}
                            className={cn(
                              'min-h-[40px] text-xs font-semibold transition-colors flex items-center justify-center gap-1 rounded-md border',
                              completed[i]
                                ? 'bg-muted/40 border-border text-foreground hover:bg-muted'
                                : 'border-border text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                            )}
                          >
                            <span>{level.levelNumber}</span>
                            {completed[i] && <span className="text-[var(--kc-success)] font-bold">✓</span>}
                          </button>
                        ))}
                      </div>
                    </details>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
    </section>
  );
}
