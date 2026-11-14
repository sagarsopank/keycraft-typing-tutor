import { ChevronRight } from 'lucide-react';
import { CURRICULUM_SECTIONS } from '../data/lessons';
import type { LessonSummary } from '../utils/lessonProgress';

function duration(seconds: number) {
  const total = Math.round(seconds);
  return Math.floor(total / 60) + 'm ' + String(total % 60).padStart(2, '0') + 's';
}
export function LessonsPage({ summaries, activeIndex, onOpen, onChoose, onWeakKeys }: {
  summaries: LessonSummary[]; activeIndex: number | null;
  onOpen: (item: LessonSummary) => void; onChoose: (index: number, level: number) => void;
  onWeakKeys?: () => void;
}) {
  const sections = [...CURRICULUM_SECTIONS, 'Custom Drills'] as const;
  return <section className="kc-study-page"><div className="kc-study-heading"><h1>Lessons</h1>
    {onWeakKeys && <button className="kc-btn-secondary px-4 min-h-11" onClick={onWeakKeys}>Practice weak keys</button>}</div>
    {sections.map((section, group) => {
      const items = summaries.filter(item => item.lesson.section === section);
      if (!items.length) return null;
      return <section className="kc-module" key={section}><h2><span>{group + 1}</span>{section}</h2>
        <div className="kc-curriculum-grid">{items.map(item => {
          const {lesson, count, completed} = item;
          const action = item.index === activeIndex ? 'Resume' : item.state;
          return <article key={lesson.id} className="kc-curriculum-card">
            <p className="kc-lesson-id">{section === 'Custom Drills' ? 'Custom drill' : 'Lesson ' + lesson.id}</p>
            <h3>{lesson.title}</h3>
            <p className="kc-lesson-keys text-xs font-semibold text-muted-foreground">Keys: {lesson.keysLabel}</p>
            <p>{count} of {lesson.levels.length} levels complete</p>
            <progress aria-label="Levels completed" value={count} max={lesson.levels.length}/>
            {item.attempts ? <dl>{[['Avg speed', item.speed+' WPM'],['Avg accuracy',item.accuracy+'%'],['Time spent',duration(item.seconds)]].map(([label,value]) =>
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl> : <p>{action === 'Start' ? 'Ready to start' : 'Lesson in progress'}</p>}
            <button className="kc-lesson-action" aria-label={action+' '+lesson.title} onClick={() => onOpen(item)}>{action}<ChevronRight size={16}/></button>
            <details><summary>Choose level</summary><div className="kc-level-choices">{lesson.levels.map((level,i) =>
              <button key={level.levelNumber} onClick={() => onChoose(item.index,i)} aria-label={'Level '+level.levelNumber+': '+level.title+(completed[i]?' (completed)':'')}>{level.levelNumber}{completed[i]?' ✓':''}</button>)}</div></details>
          </article>;
        })}</div></section>;
    })}
  </section>;
}
