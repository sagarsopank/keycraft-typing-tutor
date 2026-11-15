import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateLandingDemo, LANDING_PROMPT, LANDING_LESSON_COUNT, LANDING_LEVEL_COUNT, LANDING_STAGES } from './landingDemo';
import { LESSONS } from '../data/lessons';

test('landing content and the eight-key preview derive from the real curriculum', () => {
  assert.equal(LANDING_LESSON_COUNT, 19);
  assert.equal(LANDING_LEVEL_COUNT, 190);
  assert.equal(LANDING_STAGES.length, 4);
  assert.equal(LANDING_STAGES.reduce((count, stage) => count + stage.levels, 0), LANDING_LEVEL_COUNT);
  assert.equal(LANDING_PROMPT, LESSONS[0].levels[0].lines.join('').slice(0, 8));
  assert.equal(LANDING_PROMPT.length, 8);
});

test('demo handles physical input, pasted text, mistakes, backspace, and reset without side effects', () => {
  assert.equal(evaluateLandingDemo('').nextKey, LANDING_PROMPT[0]);
  assert.equal(evaluateLandingDemo(LANDING_PROMPT.slice(0, 3)).correctCount, 3);
  const wrong = evaluateLandingDemo(LANDING_PROMPT.slice(0, 3) + '!');
  assert.equal(wrong.hasError, true);
  assert.equal(wrong.correctCount, 3);
  assert.equal(wrong.nextKey, LANDING_PROMPT[3]);
  assert.equal(evaluateLandingDemo(LANDING_PROMPT.slice(0, 3)).hasError, false);
  assert.equal(evaluateLandingDemo(LANDING_PROMPT + 'more text').complete, true);
  assert.equal(evaluateLandingDemo(LANDING_PROMPT).nextKey, null);
  assert.equal(evaluateLandingDemo('').correctCount, 0);
});
