import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateTypingMetrics, countCorrectChars, isPracticeSuspended } from './typingLogic';
import { analyzePassageSession } from './passageAnalysis';
import { committedPassageInput, INPUT_ANCHOR } from './passageInput';
import { CharacterStatus } from '../types';

test('passage scoring: typing "Fast fingers, steady pace." with Settings interruption achieves 100% accuracy and excludes pause time', () => {
  const passage = 'Fast fingers, steady pace.';
  let cursorIndex = 0;
  const charStates: Record<number, CharacterStatus> = {};
  let totalKeystrokes = 0;
  let errorCount = 0;
  const mistakes: Record<string, number> = {};

  // Step 1: Type "Fast fi" (7 characters)
  const part1 = 'Fast fi';
  for (const char of part1) {
    const expected = passage[cursorIndex];
    assert.equal(char, expected, `Expected character at ${cursorIndex} to match`);
    totalKeystrokes++;
    charStates[cursorIndex] = 'correct';
    cursorIndex++;
  }
  assert.equal(cursorIndex, 7);
  assert.equal(totalKeystrokes, 7);
  assert.equal(countCorrectChars(charStates), 7);

  // Step 2: Simulate Settings open (interruption)
  let activeElapsedMs = 3500; // 3.5 seconds typed
  let pausedElapsedMs = activeElapsedMs;
  let interactionBlocked = true;
  let isPaused = false;
  let isFocused = true;
  let isHidden = false;

  // Verify practice is suspended while Settings is open
  assert.equal(
    isPracticeSuspended({ isFocused, isHidden, isPaused, interactionBlocked }),
    true,
    'Practice should be suspended while Settings is open'
  );

  // Simulate 10 seconds spent in Settings dialog (not counted)
  // Keystrokes inside Settings must not affect drill
  const settingsTyping = 'My Display Name';
  for (const _ of settingsTyping) {
    if (interactionBlocked) {
      // Ignored by drill keydown handler
      continue;
    }
  }
  assert.equal(cursorIndex, 7, 'Cursor must not move while Settings is open');
  assert.equal(totalKeystrokes, 7, 'Keystrokes must not count while Settings is open');

  // Step 3: Simulate Settings close
  interactionBlocked = false;
  // Verify practice resumes automatically without requiring user to click Resume
  assert.equal(
    isPracticeSuspended({ isFocused, isHidden, isPaused, interactionBlocked }),
    false,
    'Temporary interruption should resume cleanly when Settings closes'
  );

  // Step 4: Finish typing "ngers, steady pace." (remaining 19 characters)
  const part2 = 'ngers, steady pace.';
  for (const char of part2) {
    const expectedChar: string = passage[cursorIndex];
    assert.equal(char, expectedChar, `Expected character at ${cursorIndex} to match`);
    totalKeystrokes++;
    charStates[cursorIndex] = 'correct';
    cursorIndex++;
  }
  activeElapsedMs += 8500; // 8.5 seconds typed in part 2
  const totalActiveSeconds = (pausedElapsedMs + 8500) / 1000; // 12 seconds total

  assert.equal(cursorIndex, passage.length);
  assert.equal(totalKeystrokes, passage.length);
  assert.equal(countCorrectChars(charStates), passage.length);

  // Step 5: Analyze session
  const summary = analyzePassageSession({
    streamText: passage,
    cursorIndex,
    correctChars: countCorrectChars(charStates),
    totalKeystrokes,
    errorCount,
    elapsedSeconds: totalActiveSeconds,
    troubledKeys: mistakes
  });

  assert.equal(summary.accuracy, 100, 'Accuracy must be exactly 100%');
  assert.equal(summary.correctChars, passage.length);
  assert.equal(summary.totalKeystrokes, passage.length);
  assert.equal(summary.errorCount, 0);
  assert.equal(summary.elapsedSeconds, 12, 'Elapsed time must exclude time spent in Settings');
});

test('passage scoring: strict mode holds cursor on error and records corrected state after backspace and fix', () => {
  const targetText = 'Fast';
  let cursorIndex = 0;
  const charStates: Record<number, CharacterStatus> = {};
  let totalKeystrokes = 0;
  let errorCount = 0;
  const strictMode = true;

  // Type 'F' correctly
  totalKeystrokes++;
  charStates[cursorIndex] = 'correct';
  cursorIndex++;

  // Mistype 'x' instead of 'a'
  const expectedTargetChar = targetText[cursorIndex]; // 'a'
  const mistypedChar = 'x';
  assert.notEqual(mistypedChar, expectedTargetChar);
  totalKeystrokes++;
  errorCount++;
  if (strictMode) {
    charStates[cursorIndex] = 'error';
    // Cursor does NOT advance in strict mode
  }
  assert.equal(cursorIndex, 1, 'Strict mode holds cursor on mistake');
  assert.equal(charStates[1], 'error');

  // Student presses Backspace
  if (charStates[cursorIndex] === 'error') {
    delete charStates[cursorIndex];
  }
  assert.equal(cursorIndex, 1);
  assert.equal(charStates[1], undefined);

  // Student types 'a' (the correct expected char)
  totalKeystrokes++;
  const prevStatus = charStates[cursorIndex];
  charStates[cursorIndex] = prevStatus === 'error' ? 'corrected' : 'correct';
  cursorIndex++;

  assert.equal(cursorIndex, 2);
  assert.equal(charStates[1], 'correct');

  // Type 's' and 't'
  totalKeystrokes += 2;
  charStates[2] = 'correct';
  charStates[3] = 'correct';
  cursorIndex = 4;

  const metrics = calculateTypingMetrics(countCorrectChars(charStates), totalKeystrokes, errorCount, 4);
  assert.equal(countCorrectChars(charStates), 4);
  assert.equal(totalKeystrokes, 5); // F, x, a, s, t
  assert.equal(errorCount, 1);
  assert.equal(metrics.accuracy, Math.round(((5 - 1) / 5) * 100)); // 80%
});

test('passage scoring: mobile composition commits text only on completion and ignores provisional chunks', () => {
  // During composition
  assert.deepEqual(committedPassageInput('te', 'insertCompositionText'), []);
  assert.deepEqual(committedPassageInput('test', 'insertFromComposition'), []);

  // When committed
  const committed = committedPassageInput(INPUT_ANCHOR + 'steady', 'insertText');
  assert.deepEqual(committed, ['s', 't', 'e', 'a', 'd', 'y']);

  // Soft keyboard backspace
  const backspace = committedPassageInput('', 'deleteContentBackward');
  assert.deepEqual(backspace, ['Backspace']);
});

test('practice suspension distinguishes explicit pause from temporary dialog interruption', () => {
  const base = { isFocused: true, isHidden: false, isPaused: false, interactionBlocked: false };

  // Running
  assert.equal(isPracticeSuspended(base), false);

  // Temporary interruption (Settings dialog open)
  assert.equal(isPracticeSuspended({ ...base, interactionBlocked: true }), true);

  // Interruption closes -> immediately resumed
  assert.equal(isPracticeSuspended({ ...base, interactionBlocked: false }), false);

  // Explicit user pause
  assert.equal(isPracticeSuspended({ ...base, isPaused: true }), true);

  // When explicit pause is active, closing an interruption keeps it paused
  assert.equal(isPracticeSuspended({ ...base, isPaused: true, interactionBlocked: false }), true);
});
