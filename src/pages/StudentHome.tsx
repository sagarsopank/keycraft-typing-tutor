import { ArrowRight, BookOpen, FileText, Gauge, ChartNoAxesColumn, Sparkles } from 'lucide-react';
import type { NavTab } from '../types';
import { getPathForTab } from '../utils/seo';
import type { LessonSummary } from '../utils/lessonProgress';

export function StudentHome({ summaries, activeIndex, activeLevel, onOpen, onNavigate }: {
  summaries: LessonSummary[]; activeIndex: number | null; activeLevel: number;
  onOpen: (item: LessonSummary) => void; onNavigate: (tab: NavTab) => void;
}) {
  const curriculum = summaries.filter(item => item.lesson.section !== 'Custom Drills');
  const active = curriculum.find(item => item.index === activeIndex);
  const resume = active ?? curriculum.filter(item => item.state === 'Resume').sort((a,b) => b.latest - a.latest)[0];
  const firstLesson = curriculum[0];
  const total = curriculum.reduce((sum, item) => sum + item.lesson.levels.length, 0);
  const passed = curriculum.reduce((sum, item) => sum + item.count, 0);

  const isNewLearner = passed === 0;
  const isCurriculumComplete = passed >= total;

  let leadTitle = 'Resume lesson';
  let leadSubtitle = '';
  let leadActionText = 'Resume lesson';
  let leadTarget = resume ?? firstLesson;

  if (isNewLearner) {
    leadTitle = 'Start your first lesson';
    leadSubtitle = `${firstLesson.lesson.title} · Keys: ${firstLesson.lesson.keysLabel}`;
    leadActionText = 'Start learning';
    leadTarget = firstLesson;
  } else if (isCurriculumComplete) {
    leadTitle = 'Review lessons';
    leadSubtitle = `All ${total} levels complete! Keep your rhythm sharp or practice weak keys.`;
    leadActionText = 'Review lessons';
    leadTarget = firstLesson;
  } else if (resume) {
    const nextLvl = (active ? activeLevel : resume.next) + 1;
    leadTitle = `Resume ${resume.lesson.title}`;
    leadSubtitle = `Level ${nextLvl} of ${resume.lesson.levels.length} · ${passed} of ${total} levels completed`;
    leadActionText = `Resume Level ${nextLvl}`;
    leadTarget = resume;
  }

  const cards = [
    { tab: 'lessons', title: 'Lessons', icon: BookOpen, detail: 'Learn the keyboard step by step.', note: `${passed} of ${total} levels complete` },
    { tab: 'passages', title: 'Passages', icon: FileText, detail: 'Build speed and endurance with longer text.', note: '5, 10, or 15 minutes' },
    { tab: 'typing-test', title: 'Speed Test', icon: Gauge, detail: 'Measure your typing speed and accuracy.', note: '60 seconds' },
    { tab: 'stats', title: 'Stats', icon: ChartNoAxesColumn, detail: 'Review recent results and see which keys need work.', note: 'Your progress' }
  ] as const;

  return (
    <section className="kc-study-page">
      <h1>Student Home</h1>
      
      {/* Featured Lead Card with strong Navy weight */}
      <div className="kc-study-lead-panel mb-8 p-6 sm:p-8 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex flex-col gap-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[var(--kc-accent-primary)]">
            <Sparkles size={14} />
            <span>Next step</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white m-0">{leadTitle}</h2>
          <p className="text-sm sm:text-base text-slate-300 m-0 max-w-xl">{leadSubtitle}</p>
        </div>
        <button
          type="button"
          className="kc-btn-primary inline-flex items-center gap-2 px-6 min-h-[48px] rounded-xl text-base font-bold shrink-0 transition-transform hover:scale-[1.02] active:scale-[0.98]"
          onClick={() => onOpen(leadTarget)}
        >
          <span>{leadActionText}</span>
          <ArrowRight size={18} />
        </button>
      </div>

      <div className="kc-destination-grid">
        {cards.map(({ tab, title, icon: Icon, detail, note }) => (
          <a
            key={tab}
            className="kc-destination"
            href={getPathForTab(tab)}
            onClick={(event) => {
              if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              onNavigate(tab);
            }}
          >
            <Icon size={24} />
            <h2>{title}</h2>
            <p>{detail}</p>
            <span>{note}<ArrowRight size={16} /></span>
          </a>
        ))}
      </div>
    </section>
  );
}
