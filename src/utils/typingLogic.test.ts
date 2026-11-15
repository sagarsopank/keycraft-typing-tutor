import test from 'node:test';
import assert from 'node:assert/strict';
import {
  flattenLessonLines,
  calculateTypingMetrics,
  evaluateKeyInput,
  isLineWrapSlackKeystroke,
  getPerformanceRating,
  countCorrectChars,
  isPracticeSuspended
} from './typingLogic';
import { LESSONS, generateTroubledKeyDrill } from '../data/lessons';
import { getKeyInfoForChar, hasTactileBump } from '../data/keyboard';

test('modal/menu suspension, blur, hidden tabs, and manual pause freeze the same practice policy', () => {
  const running = { isFocused: true, isHidden: false, isPaused: false, interactionBlocked: false };
  assert.equal(isPracticeSuspended(running), false);
  assert.equal(isPracticeSuspended({ ...running, interactionBlocked: true }), true);
  assert.equal(isPracticeSuspended({ ...running, isFocused: false }), true);
  assert.equal(isPracticeSuspended({ ...running, isHidden: true }), true);
  assert.equal(isPracticeSuspended({ ...running, isPaused: true }), true);
});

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

test('Learn the Keys 1 curriculum implements the 5-step mastery loop across all 19 lessons x 10 levels', () => {
  assert.equal(LESSONS.length, 19);

  const expectedSteps = [
    'learn',
    'review',
    'practice',
    'play',
    'section-review',
    'learn',
    'review',
    'practice',
    'play',
    'section-review'
  ] as const;

  const unlocked = new Set<string>([' ']);
  for (const lesson of LESSONS) {
    assert.equal(lesson.levels.length, 10);
    for (const key of lesson.levels[0].targetKeys) {
      unlocked.add(key);
    }

    lesson.levels.forEach((lvl, idx) => {
      assert.equal(lvl.step, expectedSteps[idx]);
      assert.ok(lvl.minDurationSeconds >= 90);
      assert.ok(lvl.lines.length > 0);
      assert.ok(lvl.repeatBlocks.length > 0);
      assert.ok(lvl.focusKeys.length > 0);
      assert.ok(lvl.guideHint.length > 10);

      if (lvl.step === 'play') {
        assert.equal(lvl.style, 'falling-game');
      } else {
        assert.ok(lvl.style === 'tiles' || lvl.style === 'text');
      }

      // Step 2 (Review) repeats ONLY the step's focusKeys (plus Space word-group separators)
      const reviewAllowed = new Set<string>([' ', ...lvl.focusKeys]);

      for (const chunk of [...lvl.lines, ...lvl.repeatBlocks]) {
        assert.equal(chunk.length, 8);
        for (const ch of chunk) {
          assert.ok(
            unlocked.has(ch),
            `Unexpected key ${JSON.stringify(ch)} in Lesson ${lesson.id} Level ${lvl.levelNumber}`
          );
          if (lvl.step === 'review') {
            assert.ok(
              reviewAllowed.has(ch),
              `Review Level ${lesson.id}-${lvl.levelNumber} leaked non-focus key ${JSON.stringify(ch)}`
            );
          }
          const info = getKeyInfoForChar(ch);
          assert.ok(info.keyId !== null && info.targetKey !== null);
        }
      }
    });
  }

  // Verify Lesson 1 implements F & J tactile bumps, isolated Review, Practice blend, Falling Play, and Review
  const l1 = LESSONS[0];
  assert.equal(hasTactileBump('f'), true);
  assert.equal(hasTactileBump('j'), true);
  assert.match(l1.levels[0].guideHint.toLowerCase(), /tactile bump/);
  assert.equal(l1.levels[1].step, 'review');
  assert.equal(l1.levels[1].lines[0], 'fff jjj ');
  assert.equal(l1.levels[2].step, 'practice');
  assert.equal(l1.levels[2].lines[0], 'fj fj jf');
  assert.equal(l1.levels[3].step, 'play');
  assert.equal(l1.levels[3].style, 'falling-game');
  assert.equal(l1.levels[4].step, 'section-review');
  assert.notEqual(l1.levels[4].lines[0], l1.levels[4].lines[1]);

  // Verify cumulative Section Review in Lesson 3 checks keys from Lessons 1..3
  const l3ReviewJoined = LESSONS[2].levels[9].lines.join('');
  assert.ok(/[fj]/.test(l3ReviewJoined) && /[dei]/.test(l3ReviewJoined));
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

test('flattenLessonLines incremental offsets match full concatenation identically', () => {
  const initialLines = ['jjjjjjjj', 'ffffffff'];
  const repeatLines = ['jjffjjff', 'fjfjfjfj'];
  const full = flattenLessonLines([...initialLines, ...repeatLines]);
  const initialFlat = flattenLessonLines(initialLines);
  const appended = flattenLessonLines(repeatLines, initialLines.length, initialFlat.length);
  assert.deepEqual([...initialFlat, ...appended], full);
});
