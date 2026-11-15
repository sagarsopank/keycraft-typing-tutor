import { LESSONS } from '../data/lessons';

export const LANDING_PROMPT = LESSONS[0].levels[0].lines.join('').slice(0, 8);
export const LANDING_LESSON_COUNT = LESSONS.length;
export const LANDING_LEVEL_COUNT = LESSONS.reduce((sum, lesson) => sum + lesson.levels.length, 0);
export const LANDING_STAGES = ['Starting Out', 'Reaching Out', 'The Home Stretch', 'GCC TBC Drills'].map((name) => {
  const lessons = LESSONS.filter((lesson) => lesson.section === name);
  return { name, lessons: lessons.length, levels: lessons.reduce((sum, lesson) => sum + lesson.levels.length, 0) };
});

export const LANDING_FAQ: ReadonlyArray<readonly [string, string]> = [
  ['Is KeyCraft free to use?', 'Yes. You can work through the typing curriculum, play the falling-letter drills, and track your practice without paying.'],
  ['Do I need to create an account?', 'No account is needed to start typing. Create an optional free account when you want to sync your practice history and preferences across devices.'],
  ['Where is my progress saved?', 'Guest practice is saved in this browser. Clearing browser storage removes that local history. With an account, your completed sessions can also sync to the cloud.'],
  ['What will I learn?', 'Start with J, F, and Space, then build your reach across the letter keys and selected punctuation. The curriculum includes 19 lessons and 190 levels across 4 comprehensive stages, including official GCC TBC MSBTE examination drills.'],
  ['Can I make practice more comfortable?', 'Yes. Switch between light and dark mode anytime from the top bar, change your keyboard finish and sound profile, choose a practice font and size, or enable high contrast and dyslexia-friendly typography in Settings.']
];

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
