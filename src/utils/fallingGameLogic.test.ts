import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceFallingTileY,
  calculateCatchScore,
  FALLING_GROUND_Y,
  FALLING_TILE_HEIGHT,
  getDropSpeedPxPerSec,
  scoreFallingAdvance
} from './fallingGameLogic';

test('getDropSpeedPxPerSec scales smoothly with catches and cycle tier cleanly capped', () => {
  assert.equal(getDropSpeedPxPerSec(0, false), 10);
  assert.equal(getDropSpeedPxPerSec(8, false), 11.5);
  assert.equal(getDropSpeedPxPerSec(0, true), 13);
  assert.equal(getDropSpeedPxPerSec(500, true), 28);
});

test('falling catches exclude wrong answers and cannot be farmed by backspace and retyping', () => {
  const awarded = new Set<number>();
  const first = scoreFallingAdvance(0, 1, { 0: 'correct' }, awarded, 0);
  assert.equal(first.points, 10);
  assert.equal(first.catches, 1);
  const wrong = scoreFallingAdvance(1, 2, { 1: 'wrong' }, awarded, first.combo);
  assert.deepEqual(wrong, { points: 0, catches: 0, combo: 0, bestCombo: 1 });
  scoreFallingAdvance(2, 0, {}, awarded, wrong.combo);
  const repeated = scoreFallingAdvance(0, 1, { 0: 'correct' }, awarded, 0);
  assert.equal(repeated.points, 0);
  assert.equal(repeated.catches, 0);
});

test('batched cursor advances score every new correct tile and reset combos on skipped errors', () => {
  const result = scoreFallingAdvance(0, 4, { 0: 'correct', 1: 'wrong', 2: 'corrected', 3: 'correct' }, new Set(), 4);
  assert.deepEqual(result, { points: 30, catches: 3, combo: 2, bestCombo: 5 });
});

test('calculateCatchScore awards combo multipliers cleanly up to 5x', () => {
  assert.equal(calculateCatchScore(0), 10);
  assert.equal(calculateCatchScore(4), 10);
  assert.equal(calculateCatchScore(5), 20);
  assert.equal(calculateCatchScore(10), 30);
  assert.equal(calculateCatchScore(25), 50);
});

test('advanceFallingTileY moves tiles down and triggers hitGround accurately at FALLING_GROUND_Y', () => {
  const mid = advanceFallingTileY(100, 0.1, 10);
  assert.equal(mid.hitGround, false);
  assert.equal(mid.nextY, 101);

  const ground = advanceFallingTileY(FALLING_GROUND_Y - FALLING_TILE_HEIGHT - 0.5, 0.1, 20);
  assert.equal(ground.hitGround, true);
  assert.equal(ground.nextY, FALLING_GROUND_Y - FALLING_TILE_HEIGHT);
});
