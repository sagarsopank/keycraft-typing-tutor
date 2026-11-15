import assert from 'node:assert/strict';
import test from 'node:test';
import {
  analyzePassageSession,
  buildPassageStream,
  categorizeKeyRow,
  countCompletedWords,
  formatMistakeCharLabel
} from './passageAnalysis';
import { TYPING_PASSAGES, getPassageFullText, getPassageWordCount } from '../data/passages';

import { INPUT_ANCHOR, committedPassageInput } from './passageInput';

test('passage input consumes committed text once and ignores provisional input', () => {
  assert.deepEqual(committedPassageInput(INPUT_ANCHOR + 'A, b', 'insertText'), ['A', ',', ' ', 'b']);
  assert.deepEqual(committedPassageInput('a' + INPUT_ANCHOR, 'insertText'), ['a']);
  assert.deepEqual(committedPassageInput(INPUT_ANCHOR, 'insertText'), []);
  assert.deepEqual(committedPassageInput('x', 'insertCompositionText'), []);
  assert.deepEqual(committedPassageInput('x', 'insertFromComposition'), []);
  assert.deepEqual(committedPassageInput('', 'deleteContentBackward'), ['Backspace']);
});

test('TYPING_PASSAGES contains original curated passages with clean text', () => {
  assert.ok(TYPING_PASSAGES.length >= 6);
  for (const passage of TYPING_PASSAGES) {
    assert.ok(passage.id.trim().length > 0);
    assert.ok(passage.title.trim().length > 0);
    assert.ok(passage.paragraphs.length >= 2);
    const full = getPassageFullText(passage);
    assert.ok(full.length >= 200);
    assert.ok(getPassageWordCount(passage) >= 40);
  }
});

test('buildPassageStream normalizes whitespace and extends short text to minChars', () => {
  assert.equal(buildPassageStream('   '), '');
  const stream = buildPassageStream('First   line\n\nsecond line.', 80);
  assert.ok(stream.length >= 80);
  assert.equal(stream.includes('\n'), false);
  assert.equal(stream.includes('  '), false);
});

test('categorizeKeyRow and formatMistakeCharLabel classify characters accurately', () => {
  assert.equal(categorizeKeyRow('A'), 'uppercase');
  assert.equal(categorizeKeyRow('f'), 'home');
  assert.equal(categorizeKeyRow('q'), 'top');
  assert.equal(categorizeKeyRow('z'), 'bottom');
  assert.equal(categorizeKeyRow(','), 'punctuation');
  assert.equal(categorizeKeyRow(' '), 'other');
  assert.equal(formatMistakeCharLabel(' '), 'Space');
  assert.equal(formatMistakeCharLabel('\n'), 'Enter');
  assert.equal(formatMistakeCharLabel('k'), 'k');
});

test('countCompletedWords counts completed whitespace tokens within cursor range', () => {
  assert.equal(countCompletedWords('alpha beta gamma', 0), 0);
  assert.equal(countCompletedWords('alpha beta gamma', 5), 1);
  assert.equal(countCompletedWords('alpha beta gamma', 11), 2);
});

test('analyzePassageSession produces metrics, sorted weak keys, breakdown, and actionable tips', () => {
  const result = analyzePassageSession({
    streamText: 'Focus on steady rhythm and clean punctuation across every paragraph.',
    cursorIndex: 67,
    correctChars: 61,
    totalKeystrokes: 70,
    errorCount: 6,
    elapsedSeconds: 60,
    troubledKeys: { T: 3, ',': 2, p: 1 }
  });

  assert.ok(result.netWpm > 0);
  assert.ok(result.rawWpm >= result.netWpm);
  assert.equal(result.cpm, 61);
  assert.ok(result.accuracy < 92);
  assert.equal(result.errorCount, 6);
  assert.equal(result.wordsCompleted, 10);
  assert.equal(result.topWeakKeys[0].char, 'T');
  assert.equal(result.errorBreakdown.uppercase, 3);
  assert.equal(result.errorBreakdown.punctuation, 2);
  assert.equal(result.errorBreakdown.top, 1);
  assert.ok(result.tips.length >= 2);
});
