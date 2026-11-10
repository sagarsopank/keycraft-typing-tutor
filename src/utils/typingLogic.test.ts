import test from 'node:test';
import assert from 'node:assert/strict';
import {
  flattenLessonLines,
  calculateTypingMetrics,
  evaluateKeyInput,
  isLineWrapSlackKeystroke,
  getPerformanceRating,
  countCorrectChars
} from './typingLogic';
import { LESSONS, generateTroubledKeyDrill } from '../data/lessons';
import { getKeyInfoForChar } from '../data/keyboard';

test('flattenLessonLines indexes all characters correctly', () => {
  const lines = ['abc', 'def'];
  const flat = flattenLessonLines(lines);

  assert.equal(flat.length, 6);
  assert.equal(flat[0].char, 'a');
  assert.equal(flat[0].lineIdx, 0);
  assert.equal(flat[0].cIdx, 0);
  assert.equal(flat[0].isLastInLine, false);

  assert.equal(flat[2].char, 'c');
  assert.equal(flat[2].isLastInLine, true);

  assert.equal(flat[3].char, 'd');
  assert.equal(flat[3].lineIdx, 1);
  assert.equal(flat[3].cIdx, 0);
  assert.equal(flat[5].char, 'f');
  assert.equal(flat[5].isLastInLine, true);
});

test('calculateTypingMetrics computes accurate WPM and percentage', () => {
  // 50 characters typed in 30 seconds = 10 words in 0.5 minutes = 20 WPM
  const metrics = calculateTypingMetrics(50, 50, 0, 30);
  assert.equal(metrics.wpm, 20);
  assert.equal(metrics.accuracy, 100);

  // 100 keystrokes with 5 errors
  const withErrors = calculateTypingMetrics(95, 100, 5, 60);
  assert.equal(withErrors.accuracy, 95);
  assert.equal(withErrors.wpm, 19);
});

test('evaluateKeyInput verifies character exact match', () => {
  assert.equal(evaluateKeyInput('a', 'a').isMatch, true);
  assert.equal(evaluateKeyInput('A', 'a').isMatch, false);
  assert.equal(evaluateKeyInput(' ', ' ').isMatch, true);
  assert.equal(evaluateKeyInput(';', ';').isMatch, true);
});

test('isLineWrapSlackKeystroke absorbs accidental space/enter at line starts', () => {
  const startOfSecondLine = {
    char: 'n',
    lineIdx: 1,
    cIdx: 0,
    globalIdx: 26,
    isLastInLine: false
  };

  // User pressed space within 200ms of finishing previous line
  assert.equal(isLineWrapSlackKeystroke(startOfSecondLine, ' ', 200), true);
  assert.equal(isLineWrapSlackKeystroke(startOfSecondLine, 'Enter', 300), true);

  // Too late (e.g. 1500ms later) should not absorb
  assert.equal(isLineWrapSlackKeystroke(startOfSecondLine, ' ', 1500), false);

  // Normal character 'n' should not be absorbed
  assert.equal(isLineWrapSlackKeystroke(startOfSecondLine, 'n', 200), false);

  // Intended leading space should NOT be swallowed by slack detection
  const startWithSpace = {
    char: ' ',
    lineIdx: 1,
    cIdx: 0,
    globalIdx: 26,
    isLastInLine: false
  };
  assert.equal(isLineWrapSlackKeystroke(startWithSpace, ' ', 200), false);

  // Intended Enter key at start of line should NOT be swallowed by slack detection
  const startWithEnter = {
    char: '\n',
    lineIdx: 1,
    cIdx: 0,
    globalIdx: 26,
    isLastInLine: false
  };
  assert.equal(isLineWrapSlackKeystroke(startWithEnter, 'Enter', 200), false);
});

test('Learn the Keys 1 curriculum has 11 lessons x 10 levels (>=90s) and valid keys', () => {
  assert.equal(LESSONS.length, 11);

  const unlocked = new Set<string>([' ']);
  for (const lesson of LESSONS) {
    assert.equal(lesson.levels.length, 10);
    for (const key of lesson.levels[0].targetKeys) {
      unlocked.add(key);
    }
    for (const lvl of lesson.levels) {
      assert.ok(lvl.minDurationSeconds >= 90);
      assert.ok(lvl.lines.length > 0);
      assert.ok(lvl.repeatBlocks.length > 0);

      for (const chunk of [...lvl.lines, ...lvl.repeatBlocks]) {
        assert.equal(chunk.length, 8);
        for (const ch of chunk) {
          assert.ok(
            unlocked.has(ch),
            `Unexpected key ${JSON.stringify(ch)} in Lesson ${lesson.id} Level ${lvl.levelNumber}`
          );
          const info = getKeyInfoForChar(ch);
          assert.ok(info.keyId !== null && info.targetKey !== null);
        }
      }
    }
  }

  // Verify Lesson 1 Levels 1-3 match the screenshot progression
  assert.equal(LESSONS[0].levels[0].style, 'tiles');
  assert.equal(LESSONS[0].levels[0].lines[0], 'jjjjjjjj');
  assert.equal(LESSONS[0].levels[1].style, 'tiles');
  assert.equal(LESSONS[0].levels[1].lines[0], 'fffjfffj');
  assert.equal(LESSONS[0].levels[2].style, 'column-drop');
  assert.equal(LESSONS[0].levels[2].lines[0].slice(0, 4), 'jffj');
});

test('countCorrectChars counts only correct and corrected characters', () => {
  const count = countCorrectChars({
    0: 'correct',
    1: 'wrong',
    2: 'corrected',
    3: 'error',
    4: 'correct'
  });
  assert.equal(count, 3);
});

test('generateTroubledKeyDrill deduplicates case variants and supports punctuation', () => {
  const drill = generateTroubledKeyDrill({ A: 3, a: 2, ';': 4, ' ': 10 });
  assert.equal(drill.id, 999);
  assert.equal(drill.title, 'Weak Keys Practice (A, ;)');
  assert.equal(drill.levels.length, 1);
  assert.ok(drill.levels[0].minDurationSeconds >= 90);
});

test('getKeyInfoForChar handles Enter and ignores multi-char uppercase expansions like ß', () => {
  assert.equal(getKeyInfoForChar('ß').keyId, null);
  assert.equal(getKeyInfoForChar('A').keyId, 'KeyA');
  assert.equal(getKeyInfoForChar('A').shiftId, 'ShiftRight');
  assert.equal(getKeyInfoForChar('\n').keyId, 'Enter');
  assert.equal(getKeyInfoForChar('\n').finger, 'R_PINKY');
});

test('getPerformanceRating assigns correct ratings', () => {
  const master = getPerformanceRating(65, 99);
  assert.equal(master.title, 'Master Typist');
  assert.equal(master.stars, 5);

  const beginner = getPerformanceRating(20, 80);
  assert.equal(beginner.title, 'Focus on Accuracy');
});
