import { getFingerAccessibleName, getKeyInfoForChar } from '../data/keyboard';
import { calculateTypingMetrics } from './typingLogic';

export type KeyRowCategory = 'uppercase' | 'punctuation' | 'home' | 'top' | 'bottom' | 'other';

export interface WeakKeyInsight {
  char: string;
  displayLabel: string;
  errors: number;
  fingerName: string;
}

export interface PassageErrorBreakdown {
  uppercase: number;
  punctuation: number;
  home: number;
  top: number;
  bottom: number;
  other: number;
}

export interface PassageAnalysisResult {
  netWpm: number;
  rawWpm: number;
  cpm: number;
  accuracy: number;
  errorCount: number;
  correctChars: number;
  totalKeystrokes: number;
  wordsCompleted: number;
  elapsedSeconds: number;
  topWeakKeys: WeakKeyInsight[];
  errorBreakdown: PassageErrorBreakdown;
  tips: string[];
}

const HOME_ROW_CHARS = new Set(['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l']);
const TOP_ROW_CHARS = new Set(['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p']);
const BOTTOM_ROW_CHARS = new Set(['z', 'x', 'c', 'v', 'b', 'n', 'm']);

export function categorizeKeyRow(char: string): KeyRowCategory {
  if (!char) return 'other';
  if (/^[A-Z]$/.test(char)) return 'uppercase';
  const lower = char.toLowerCase();
  if (HOME_ROW_CHARS.has(lower)) return 'home';
  if (TOP_ROW_CHARS.has(lower)) return 'top';
  if (BOTTOM_ROW_CHARS.has(lower)) return 'bottom';
  if (char === ' ') return 'other';
  return 'punctuation';
}

export function formatMistakeCharLabel(char: string): string {
  if (char === ' ') return 'Space';
  if (char === '\n') return 'Enter';
  return char;
}

/**
 * Normalizes passage text and repeats cleanly when a typist reaches the end
 * before a 5, 10, or 15-minute endurance timer finishes.
 */
export function buildPassageStream(baseText: string, minChars = 320): string {
  const clean = baseText.replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  let result = clean;
  while (result.length < minChars) {
    result = `${result} ${clean}`;
  }
  return result;
}

export function countCompletedWords(text: string, typedCharsCount: number): number {
  const slice = text.slice(0, Math.max(0, typedCharsCount)).trim();
  if (!slice) return 0;
  return slice.split(/\s+/).length;
}

export function analyzePassageSession(params: {
  streamText: string;
  cursorIndex: number;
  correctChars: number;
  totalKeystrokes: number;
  errorCount: number;
  elapsedSeconds: number;
  troubledKeys: Record<string, number>;
}): PassageAnalysisResult {
  const {
    streamText,
    cursorIndex,
    correctChars,
    totalKeystrokes,
    errorCount,
    elapsedSeconds,
    troubledKeys
  } = params;

  const safeElapsed = Math.max(1, elapsedSeconds);
  const { wpm: netWpm, rawWpm, accuracy } = calculateTypingMetrics(
    correctChars,
    totalKeystrokes,
    errorCount,
    safeElapsed
  );
  const cpm = safeElapsed > 0 ? Math.max(0, Math.round((correctChars / safeElapsed) * 60)) : 0;
  const wordsCompleted = countCompletedWords(streamText, cursorIndex);

  const errorBreakdown: PassageErrorBreakdown = {
    uppercase: 0,
    punctuation: 0,
    home: 0,
    top: 0,
    bottom: 0,
    other: 0
  };

  for (const [char, count] of Object.entries(troubledKeys)) {
    if (count <= 0) continue;
    const category = categorizeKeyRow(char);
    errorBreakdown[category] += count;
  }

  const topWeakKeys: WeakKeyInsight[] = Object.entries(troubledKeys)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([char, errors]) => {
      const info = getKeyInfoForChar(char);
      return {
        char,
        displayLabel: formatMistakeCharLabel(char),
        errors,
        fingerName: getFingerAccessibleName(info.finger)
      };
    });

  const tips: string[] = [];

  if (accuracy < 92) {
    tips.push(
      `Your accuracy was ${accuracy}%. Slow down slightly by 10-15% on unfamiliar clusters so accuracy stabilizes above 95% first.`
    );
  } else if (accuracy >= 97 && netWpm >= 45) {
    tips.push(
      `Excellent ${accuracy}% accuracy at ${netWpm} WPM. Try reading two words ahead of your cursor to push speed higher without tensing your wrists.`
    );
  } else {
    tips.push(
      `Solid ${accuracy}% precision. Keep an even rhythm across spaces rather than bursting on easy words and pausing on harder ones.`
    );
  }

  if (rawWpm - netWpm >= 8) {
    tips.push(
      `There is a ${rawWpm - netWpm} WPM gap between Raw Speed (${rawWpm}) and Net Speed (${netWpm}) due to corrections. Aim for clean first strikes to reclaim lost speed.`
    );
  }

  if (errorCount > 0 && errorBreakdown.uppercase >= Math.max(2, Math.ceil(errorCount * 0.25))) {
    tips.push(
      `Many slips happened on capital letters (${errorBreakdown.uppercase} errors). Use the opposite hand's Shift pinky instead of reaching with the same hand.`
    );
  }

  if (errorCount > 0 && errorBreakdown.punctuation >= Math.max(2, Math.ceil(errorCount * 0.25))) {
    tips.push(
      `Punctuation symbols caused ${errorBreakdown.punctuation} mistakes. Keep your right pinky hovering near comma, period, and apostrophe anchors.`
    );
  } else if (errorCount > 0 && errorBreakdown.bottom >= Math.max(2, Math.ceil(errorCount * 0.3))) {
    tips.push(
      `Bottom-row reaches (${errorBreakdown.bottom} mistakes) tripped your flow. Curl your fingers gently back to F and J after hitting bottom-row letters.`
    );
  }

  if (topWeakKeys.length > 0) {
    const focusSample = topWeakKeys
      .slice(0, 3)
      .map((item) => `'${item.displayLabel}' (${item.fingerName})`)
      .join(', ');
    tips.push(`Targeted focus keys from this run: ${focusSample}. Use "Practice Weak Keys" below for a quick 90-second fix.`);
  } else if (tips.length < 3) {
    tips.push('Zero recurring problem keys detected! Challenge yourself with a 10 or 15-minute endurance passage next.');
  }

  return {
    netWpm,
    rawWpm,
    cpm,
    accuracy,
    errorCount,
    correctChars,
    totalKeystrokes,
    wordsCompleted,
    elapsedSeconds: Math.round(elapsedSeconds),
    topWeakKeys,
    errorBreakdown,
    tips: tips.slice(0, 4)
  };
}
