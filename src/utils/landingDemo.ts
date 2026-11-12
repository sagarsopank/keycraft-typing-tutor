import { LESSONS } from '../data/lessons';

export const LANDING_PROMPT = LESSONS[0].levels[0].lines.join('').slice(0, 8);
export const LANDING_LESSON_COUNT = LESSONS.length;
export const LANDING_LEVEL_COUNT = LESSONS.reduce((sum, lesson) => sum + lesson.levels.length, 0);
export const LANDING_STAGES = ['Starting Out', 'Reaching Out', 'The Home Stretch'].map((name) => {
  const lessons = LESSONS.filter((lesson) => lesson.section === name);
  return { name, lessons: lessons.length, levels: lessons.reduce((sum, lesson) => sum + lesson.levels.length, 0) };
});

/** This preview never calls the real practice engine or persistence services. */
export function evaluateLandingDemo(value: string, prompt = LANDING_PROMPT) {
  const input = value.slice(0, prompt.length);
  let correctCount = 0;
  while (correctCount < input.length && input[correctCount] === prompt[correctCount]) correctCount++;
  return {
    input,
    correctCount,
    hasError: correctCount < input.length,
    complete: correctCount === prompt.length,
    nextKey: prompt[correctCount] ?? null
  };
}
