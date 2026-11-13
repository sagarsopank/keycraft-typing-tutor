import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SPEED_TEST_PASSAGES,
  SPEED_TEST_WORD_POOL,
  evaluateSpeedTestWords,
  generateSpeedTestLines,
  generateSpeedTestWords,
  getSpeedTier
} from './speedTestWords';

test('SPEED_TEST_PASSAGES and generateSpeedTestLines produce unique non-repeating lines', () => {
  assert.ok(SPEED_TEST_PASSAGES.length >= 25);
  const seenIds = new Set(SPEED_TEST_PASSAGES.map((p) => p.id));
  assert.equal(seenIds.size, SPEED_TEST_PASSAGES.length);

  const firstRun = generateSpeedTestLines({
    targetWordCount: 160,
    punctuation: false
  });
  assert.ok(firstRun.words.length >= 160);
  for (const w of firstRun.words) {
    assert.ok(/^[a-z0-9]+$/.test(w), `Expected stripped lowercase word, got "${w}"`);
  }

  const excludedAllButLast = SPEED_TEST_PASSAGES.slice(0, -1).map((p) => p.id);
  const expectedLast = SPEED_TEST_PASSAGES[SPEED_TEST_PASSAGES.length - 1];
  const uniquePick = generateSpeedTestLines({
    targetWordCount: 150,
    punctuation: true,
    recentIds: excludedAllButLast
  });
  assert.equal(uniquePick.leadPassageId, expectedLast.id);
  assert.equal(uniquePick.leadTopic, expectedLast.topic);
  assert.ok(uniquePick.words.some((w) => /[A-Z.,]/.test(w)));
});

test('generateSpeedTestWords generates non-empty words and respects punctuation toggle', () => {
  assert.ok(SPEED_TEST_WORD_POOL.length >= 100);
  const plain = generateSpeedTestWords(40, { punctuation: false });
  assert.equal(plain.length, 40);
  for (const w of plain) {
    assert.ok(/^[a-z]+$/.test(w), `Expected plain lowercase word, got "${w}"`);
  }

  let toggle = 0;
  const punctuated = generateSpeedTestWords(30, {
    punctuation: true,
    rng: () => {
      toggle = (toggle + 1) % 7;
      return toggle / 10;
    }
  });
  assert.equal(punctuated.length, 30);
  assert.ok(
    punctuated.some((w) => /[A-Z.,;?!]/.test(w)),
    'Expected punctuation/capitalized variants when punctuation mode is enabled'
  );
});

test('getSpeedTier maps WPM thresholds into meaningful tiers', () => {
  assert.equal(getSpeedTier(18).label, 'Building Pace');
  assert.equal(getSpeedTier(35).label, 'Steady Rhythm');
  assert.equal(getSpeedTier(52).label, 'Fluent Flow');
  assert.equal(getSpeedTier(70).label, 'Rapid Typist');
  assert.equal(getSpeedTier(95).label, 'Apex Speed');
});

test('evaluateSpeedTestWords computes live WPM, CPM, accuracy, and word counts accurately', () => {
  const summary = evaluateSpeedTestWords({
    committedWords: ['quick', 'focus', 'wrng', 'rhythm'],
    targetWords: ['quick', 'focus', 'wrong', 'rhythm', 'tempo'],
    activeTyped: 'tem',
    totalKeystrokes: 28,
    errorCount: 2,
    elapsedSeconds: 30
  });

  assert.equal(summary.correctWords, 3);
  assert.equal(summary.mistypedWords, 1);
  assert.equal(summary.mistakes, 2);
  // 3 correct words ("quick", "focus", "rhythm") = 5+1 + 5+1 + 6+1 = 19 chars, + "tem" = 3 chars => 22 correct chars over 30s (0.5 min)
  assert.equal(summary.correctChars, 22);
  assert.equal(summary.cpm, 44);
  assert.equal(summary.wpm, 9);
  assert.equal(summary.rawWpm, 11);
  assert.equal(summary.accuracy, 93);
});
