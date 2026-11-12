import { CharacterStatus, FlatChar } from '../types';

/** Shared by the clock and the falling stage so overlays freeze both together. */
export function isPracticeSuspended(state: {
  isFocused: boolean;
  isHidden: boolean;
  isPaused: boolean;
  interactionBlocked: boolean;
}): boolean {
  return !state.isFocused || state.isHidden || state.isPaused || state.interactionBlocked;
}

/**
 * Flatten lesson lines into an array of character descriptors
 */
export function flattenLessonLines(
  lines: string[],
  lineIdxOffset = 0,
  globalIdxOffset = 0
): FlatChar[] {
  const result: FlatChar[] = [];
  for (let i = 0; i < lines.length; i++) {
    const lineIdx = lineIdxOffset + i;
    const line = lines[i];
    for (let cIdx = 0; cIdx < line.length; cIdx++) {
      result.push({
        char: line[cIdx],
        lineIdx,
        cIdx,
        globalIdx: globalIdxOffset + result.length,
        isLastInLine: cIdx === line.length - 1
      });
    }
  }
  return result;
}

/**
 * Calculate net WPM, raw WPM, and accuracy percentage
 */
export function calculateTypingMetrics(
  typedCount: number,
  totalKeystrokes: number,
  errorCount: number,
  elapsedSeconds: number
): { wpm: number; rawWpm: number; accuracy: number } {
  // Standard metric: 1 word = 5 keystrokes
  const minutes = Math.max(elapsedSeconds / 60, 0.033); // at least 2 seconds equivalent

  const rawWpm = elapsedSeconds > 0 ? Math.round(totalKeystrokes / 5 / minutes) : 0;
  // Net WPM counts correct characters
  const netWpm = elapsedSeconds > 0 ? Math.max(0, Math.round(typedCount / 5 / minutes)) : 0;

  const accuracy =
    totalKeystrokes > 0
      ? Math.max(0, Math.round(((totalKeystrokes - errorCount) / totalKeystrokes) * 100))
      : 100;

  return {
    wpm: netWpm,
    rawWpm,
    accuracy
  };
}

/**
 * Evaluate if a typed character matches the target expected character
 */
export function evaluateKeyInput(
  typedChar: string,
  expectedChar: string
): { isMatch: boolean } {
  return {
    isMatch: typedChar === expectedChar
  };
}

/**
 * Count correctly typed (or corrected) characters in character status map
 */
export function countCorrectChars(charStates: Record<number, CharacterStatus>): number {
  let count = 0;
  for (const status of Object.values(charStates)) {
    if (status === 'correct' || status === 'corrected') {
      count++;
    }
  }
  return count;
}

/**
 * Line wrap detection: check if typed character is an accidental wrap keystroke (Space or Enter right after end of line)
 */
export function isLineWrapSlackKeystroke(
  currentChar: FlatChar,
  typedChar: string,
  timeSinceLastLineWrapMs: number
): boolean {
  if (
    currentChar.cIdx === 0 &&
    currentChar.lineIdx > 0 &&
    (typedChar === ' ' || typedChar === 'Enter') &&
    currentChar.char !== typedChar &&
    currentChar.char !== '\n' &&
    timeSinceLastLineWrapMs < 550
  ) {
    return true;
  }
  return false;
}

/**
 * Determine performance rating badge based on WPM and Accuracy
 */
export function getPerformanceRating(wpm: number, accuracy: number): {
  title: string;
  badgeColor: string;
  stars: number;
} {
  if (wpm >= 60 && accuracy >= 98) {
    return { title: 'Master Typist', badgeColor: 'bg-amber-500 text-white', stars: 5 };
  }
  if (wpm >= 45 && accuracy >= 95) {
    return { title: 'Fast & Accurate', badgeColor: 'bg-emerald-600 text-white', stars: 4 };
  }
  if (wpm >= 30 && accuracy >= 90) {
    return { title: 'Solid Progress', badgeColor: 'bg-blue-600 text-white', stars: 3 };
  }
  if (accuracy >= 85) {
    return { title: 'Keep Building Rhythm', badgeColor: 'bg-indigo-600 text-white', stars: 2 };
  }
  return { title: 'Focus on Accuracy', badgeColor: 'bg-gray-600 text-white', stars: 1 };
}
