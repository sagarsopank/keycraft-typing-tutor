import test from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS } from '../data/lessons';
import type { PracticeSession } from '../types';
import { summarizeLessons } from './lessonProgress';

function attempt(id: string, levelNumber?: number, accuracy = 80, lessonId = LESSONS[0].id): PracticeSession {
  return { id, lessonId, levelNumber, lessonTitle: 'Test', wpm: 22, rawWpm: 25,
    accuracy, errorCount: 2, elapsedSeconds: 90, timestamp: 1000, xpEarned: 10 };
}
test('resume uses the first missing level and averages all genuine attempts including legacy sessions', () => {
  const history = [attempt('legacy'), attempt('repeat', 1), attempt('again', 1, 100),
    attempt('failed', 2, 60), attempt('skip', 3), attempt('passage', 2, 100, 1001),
    attempt('seed-1', 2), attempt('speed', 2, 100, 1002), attempt('custom', 2, 100, 999)];
  const [first, second] = summarizeLessons(LESSONS, history, {});
  assert.equal(first.count, 2);
  assert.equal(first.next, 1);
  assert.equal(first.state, 'Resume');
  assert.equal(first.seconds, 450);
  assert.equal(first.speed, 22);
  assert.equal(first.accuracy, 80);
  assert.equal(second.state, 'Start');
});
test('completed lessons open review at level one; legacy metrics alone cannot pass a level', () => {
  const first = LESSONS[0];
  const records = Object.fromEntries(first.levels.map(level => [first.id+'-'+level.levelNumber,
    {lessonId:first.id,levelNumber:level.levelNumber,bestAccuracy:90,bestWpm:20,completedAt:200}]));
  assert.equal(summarizeLessons(LESSONS,[attempt('legacy')],{})[0].count, 0);
  const summary = summarizeLessons(LESSONS,[],records)[0];
  assert.equal(summary.state,'Review');
  assert.equal(summary.next,0);
  assert.equal(summary.count,first.levels.length);
});
