import { ArrowRight, BookOpen, FileText, Gauge, ChartNoAxesColumn } from 'lucide-react';
import type { NavTab } from '../types';
import { getPathForTab } from '../utils/seo';
import type { LessonSummary } from '../utils/lessonProgress';

export function StudentHome({ summaries, activeIndex, activeLevel, onOpen, onNavigate }: {
  summaries: LessonSummary[]; activeIndex: number | null; activeLevel: number;
  onOpen: (item: LessonSummary) => void; onNavigate: (tab: NavTab) => void;
}) {
  const curriculum = summaries.filter(item => item.lesson.section !== 'Custom Drills');
  const active = curriculum.find(item => item.index === activeIndex);
  const resume = active ?? curriculum.filter(item => item.state === 'Resume').sort((a,b) => b.latest-a.latest)[0];
  const total = curriculum.reduce((sum, item) => sum + item.lesson.levels.length, 0);
  const passed = curriculum.reduce((sum, item) => sum + item.count, 0);
  const cards = [
    { tab: 'lessons', title: 'Lessons', icon: BookOpen, detail: 'Learn the keyboard step by step.', note: passed + ' of ' + total + ' levels complete' },
    { tab: 'passages', title: 'Passages', icon: FileText, detail: 'Build speed and endurance with longer text.', note: '5, 10, or 15 minutes' },
    { tab: 'typing-test', title: 'Speed Test', icon: Gauge, detail: 'Measure your typing speed and accuracy.', note: '60 seconds' },
    { tab: 'stats', title: 'Stats', icon: ChartNoAxesColumn, detail: 'Review recent results and see which keys need work.', note: 'Your progress' }
  ] as const;
  return <section className="kc-study-page"><h1>Student Home</h1>
    {resume && <button className="kc-study-resume" onClick={() => onOpen(resume)}>
      Resume {resume.lesson.title} · Level {(active ? activeLevel : resume.next) + 1} of {resume.lesson.levels.length}<ArrowRight size={18}/></button>}
    <div className="kc-destination-grid">{cards.map(({tab,title,icon: Icon,detail,note}) =>
      <a key={tab} className="kc-destination" href={getPathForTab(tab)} onClick={event => {
        if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault(); onNavigate(tab);
      }}><Icon size={24}/><h2>{title}</h2><p>{detail}</p><span>{note}<ArrowRight size={16}/></span></a>)}</div>
  </section>;
}
