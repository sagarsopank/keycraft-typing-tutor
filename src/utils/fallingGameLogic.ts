export const FALLING_STAGE_WIDTH = 744;
export const FALLING_LANE_HEIGHT = 36;
export const FALLING_LANE_GAP = 6;
// 4 horizontal lanes (Lanes 0-2 waiting tracks + Lane 3 highlighted bottom Catch/Ground track)
export const FALLING_STAGE_HEIGHT = 144;
export const FALLING_GROUND_Y = 142;
export const FALLING_TILE_WIDTH = 44;
export const FALLING_TILE_HEIGHT = 32;
export const FALLING_START_Y = 90;
export const FALLING_INITIAL_SHIELDS = 5;

export function getDropSpeedPxPerSec(caughtCount: number, isAccelerated = false): number {
  const base = isAccelerated ? 13 : 10;
  const ramp = Math.floor(Math.max(0, caughtCount) / 8) * 1.5;
  return Math.min(28, base + ramp);
}

export function calculateCatchScore(combo: number): number {
  const safeCombo = Math.max(0, combo);
  const multiplier = Math.min(5, 1 + Math.floor(safeCombo / 5));
  return 10 * multiplier;
}

/** Score each correctly caught tile once, regardless of cursor rewinds or batching. */
export function scoreFallingAdvance(
  previousIndex: number,
  nextIndex: number,
  charStates: Record<number, CharacterStatus>,
  rewardedTiles: Set<number>,
  currentCombo: number
): { points: number; catches: number; combo: number; bestCombo: number } {
  let combo = nextIndex < previousIndex || charStates[nextIndex] === 'error' ? 0 : currentCombo;
  let bestCombo = combo;
  let points = 0;
  let catches = 0;
  for (let index = previousIndex; index < nextIndex; index++) {
    const status = charStates[index];
    if (status !== 'correct' && status !== 'corrected') {
      combo = 0;
      continue;
    }
    if (rewardedTiles.has(index)) continue;
    rewardedTiles.add(index);
    points += calculateCatchScore(combo);
    catches++;
    combo++;
    bestCombo = Math.max(bestCombo, combo);
  }
  return { points, catches, combo, bestCombo };
}

export function advanceFallingTileY(
  currentY: number,
  dtSeconds: number,
  speedPxPerSec: number
): { nextY: number; hitGround: boolean } {
  const safeDt = Math.max(0, Math.min(0.1, dtSeconds));
  const nextY = currentY + speedPxPerSec * safeDt;
  const hitGround = nextY + FALLING_TILE_HEIGHT >= FALLING_GROUND_Y;
  return {
    nextY: hitGround ? FALLING_GROUND_Y - FALLING_TILE_HEIGHT : nextY,
    hitGround
  };
}
import type { CharacterStatus } from '../types';

