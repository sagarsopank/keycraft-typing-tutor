import {
  CurriculumSection,
  Lesson,
  LessonLevel,
  LessonStepType
} from '../types';
import {
  formatKeyBadgeLabel,
  getFingerAccessibleName,
  getKeyInfoForChar,
  hasTactileBump
} from './keyboard';

interface LessonBlueprint {
  id: number;
  title: string;
  section: CurriculumSection;
  keysLabel: string;
  description: string;
  primaryKeys: string[];
  anchorKeys: string[];
  wordChunks: string[];
}

function makeChunk(pattern: string): string {
  if (pattern.length === 8) return pattern;
  if (pattern.length > 8) return pattern.slice(0, 8);
  let out = pattern;
  while (out.length < 8) {
    out += pattern;
  }
  return out.slice(0, 8);
}

function buildChunksFromList(patterns: string[], count: number): string[] {
  const result: string[] = [];
  for (let i = 0; i < count; i++) {
    result.push(makeChunk(patterns[i % patterns.length]));
  }
  return result;
}

/** Deterministic PRNG (Mulberry32) so randomized Section Review drills stay testable & reproducible */
function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Builds clean human-readable Finger Guide hint highlighting tactile F/J bumps + assigned fingers */
function buildFingerGuideHint(focusKeys: string[]): string {
  const unique = Array.from(new Set(focusKeys));
  const parts = unique.map((k) => {
    const info = getKeyInfoForChar(k);
    const fingerName = getFingerAccessibleName(info.finger) || 'Assigned finger';
    const label = formatKeyBadgeLabel(k);
    const bumpNote = hasTactileBump(k) ? ' (tactile bump)' : '';
    return `${fingerName} presses ${label}${bumpNote}`;
  });

  const bothBumpsIncluded = unique.includes('f') && unique.includes('j');
  if (bothBumpsIncluded) {
    return `${parts.join(' • ')}. Locate the raised home-row bumps under F and J without looking down.`;
  }
  return `Anchor hands on the F & J tactile bumps: ${parts.join(' • ')}.`;
}

/**
 * Step 1 (Learn): Clear single-key & alternating discovery patterns introducing the focus key pair
 */
function buildLearnPatterns(focusA: string, focusB: string): string[] {
  if (focusB === '\n') {
    return [
      `${focusA.repeat(4)}${focusB}${focusA}${focusA}${focusB}`,
      `${focusA}${focusA} ${focusA}${focusA} ${focusA}${focusB}`,
      `${focusA} ${focusA} ${focusA} ${focusA}${focusB}`,
      `${focusA}${focusA}${focusA} ${focusA}${focusA}${focusB}`
    ];
  }
  if (focusB === ' ') {
    return [
      `${focusA.repeat(4)} ${focusA.repeat(3)}`,
      `${focusA}${focusA} ${focusA}${focusA} ${focusA}${focusA}`,
      `${focusA} ${focusA} ${focusA} ${focusA} `,
      `${focusA}${focusA}${focusA} ${focusA}${focusA}${focusA} `
    ];
  }
  return [
    `${focusA.repeat(4)}${focusB.repeat(4)}`,
    `${focusB.repeat(4)}${focusA.repeat(4)}`,
    `${focusA}${focusA} ${focusB}${focusB} ${focusA}${focusB}`,
    `${focusA}${focusB}${focusA}${focusB} ${focusB}${focusA} `,
    `${focusB}${focusA}${focusB}${focusA} ${focusA}${focusB} `
  ];
}

/**
 * Step 2 (Review): Repeat ONLY the focus keys (e.g. "fff jjj fjf jfj ffjj jjff")
 */
function buildReviewPatterns(focusKeys: string[]): string[] {
  const letters = focusKeys.filter((k) => k !== ' ' && k !== '\n');
  const includesEnter = focusKeys.includes('\n');

  if (letters.length === 0) {
    return ['   f   j', ' f  j  f', 'ff jj ff', 'f j f j '];
  }
  if (letters.length === 1) {
    const k = letters[0];
    if (includesEnter) {
      return [
        `${k}${k}${k}\n${k}${k}${k}\n`,
        `${k}${k} ${k}${k}${k}\n`,
        `${k}${k}${k}${k} ${k}${k}\n`
      ];
    }
    return [
      `${k}${k}${k} ${k}${k}${k} `,
      `${k}${k} ${k}${k} ${k}${k}`,
      `${k} ${k}${k} ${k}${k}${k} `,
      `${k}${k}${k}${k} ${k}${k}${k}`
    ];
  }

  const [a, b] = letters;
  if (includesEnter) {
    return [
      `${a}${a}${a}\n${b}${b}${b}\n`,
      `${a}${b}${a}\n${b}${a}${b}\n`,
      `${a}${a}${b}${b}\n${b}${b}${a}\n`,
      `${a}${a} ${b}${b} ${a}\n`
    ];
  }
  return [
    `${a}${a}${a} ${b}${b}${b} `,
    `${a}${b}${a} ${b}${a}${b} `,
    `${a}${a}${b}${b} ${b}${b}${a}${a}`,
    `${b}${b}${a}${a} ${a}${a}${b}${b}`,
    `${a}${b}${b} ${b}${a}${a} `
  ];
}

/**
 * Step 3 (Practice): Mix new focus keys systematically with earlier cumulative keys
 */
function buildPracticePatterns(
  focusKeys: string[],
  earlierKeys: string[],
  wordChunks: string[],
  preferWords: boolean
): string[] {
  const newChars = focusKeys.filter((k) => k !== ' ' && k !== '\n');
  const [n1, n2 = n1] = newChars.length > 0 ? newChars : ['f', 'j'];
  const priorLetters = earlierKeys.filter((k) => k !== ' ' && k !== '\n');
  const [e1 = 'f', e2 = e1, e3 = 'j', e4 = e2] = priorLetters;
  const hasEnter = focusKeys.includes('\n');

  const mixChunks = hasEnter
    ? [
        `${n1}${e1} ${e2}${n1}\n${e3}`,
        `${e1}${n1}${e2}\n${n1}${e3}\n`,
        `${e3}${e1} ${n1}${e2} ${e4}\n`
      ]
    : [
        `${n1}${n2} ${n2}${n1} ${n1}${e1}`,
        `${n1}${e1}${n2} ${n2}${e2}${n1}`,
        `${e1}${n1} ${e2}${n2} ${e3}${n1}`,
        `${n1}${n1}${e1} ${n2}${n2}${e2}`,
        `${e4}${n2} ${e1}${n1} ${n2}${e3}`
      ];

  if (preferWords && wordChunks.length > 0) {
    return [...wordChunks.map(makeChunk), ...mixChunks];
  }
  return mixChunks;
}

/**
 * Step 5 (Section Review): Short randomized sequences checking every key covered so far
 */
function buildSectionReviewPatterns(
  coveredKeys: string[],
  seed: number,
  chunkCount = 24
): string[] {
  const nonSpace = coveredKeys.filter((k) => k !== ' ' && k !== '\n');
  const allowEnter = coveredKeys.includes('\n');
  const pool = nonSpace.length > 0 ? nonSpace : ['f', 'j'];
  const rng = createSeededRng(seed);
  const chunks: string[] = [];

  for (let i = 0; i < chunkCount; i++) {
    let chunk = '';
    for (let pos = 0; pos < 8; pos++) {
      // Insert natural word spaces after 3-char groups (never at start of chunk)
      if (pos === 3 || pos === 6) {
        chunk += allowEnter && pos === 6 && i % 3 === 2 ? '\n' : ' ';
        continue;
      }
      const pickIdx = Math.floor(rng() * pool.length);
      chunk += pool[pickIdx] ?? pool[0];
    }
    chunks.push(chunk);
  }
  return chunks;
}

function makeLevel(params: {
  levelNumber: number;
  title: string;
  step: LessonStepType;
  stepNumber: 1 | 2 | 3 | 4 | 5;
  focusKeys: string[];
  guideHint: string;
  style: LessonLevel['style'];
  targetKeys: string[];
  patterns: string[];
  totalChunks?: number;
}): LessonLevel {
  const stepLabels: Record<LessonStepType, string> = {
    learn: '1. Learn',
    review: '2. Review',
    practice: '3. Practice',
    play: '4. Play',
    'section-review': '5. Section Review'
  };
  const count = params.totalChunks ?? 24;
  return {
    levelNumber: params.levelNumber,
    title: params.title,
    step: params.step,
    stepNumber: params.stepNumber,
    stepLabel: stepLabels[params.step],
    focusKeys: params.focusKeys,
    guideHint: params.guideHint,
    style: params.style,
    targetKeys: params.targetKeys,
    minDurationSeconds: 90,
    lines: buildChunksFromList(params.patterns, count),
    repeatBlocks: buildChunksFromList(params.patterns, 10)
  };
}

function buildLessonLevels(bp: LessonBlueprint, priorUnlocked: string[]): LessonLevel[] {
  const [k1, k2, k3] = bp.primaryKeys;
  const pairA = [k1, k2];
  const labelA1 = formatKeyBadgeLabel(k1);
  const labelA2 = formatKeyBadgeLabel(k2);

  // Cycle 2 focuses on the 3rd lesson key (paired with an anchor) or advanced pair mastery for 2-key lessons
  const hasThirdKey = Boolean(k3);
  const focusCycle2 = hasThirdKey
    ? k3 === ' '
      ? [' ', k1, k2]
      : [k3, bp.anchorKeys[0] ?? k1]
    : [k1, k2];
  const labelC2 = hasThirdKey ? formatKeyBadgeLabel(k3) : `${labelA1} & ${labelA2}`;

  const coveredAfterCycle1 = Array.from(new Set([' ', ...priorUnlocked, k1, k2]));
  const coveredAfterCycle2 = Array.from(new Set([...coveredAfterCycle1, ...(k3 ? [k3] : [])]));

  // Cycle 1: Steps 1 -> 5 for primary key pair (k1 & k2)
  const l1Patterns = buildLearnPatterns(k1, k2);
  const l2Patterns =
    bp.id === 1
      ? ['fff jjj ', 'fjf jfj ', 'ffjjjjff', 'jjffffjj', 'fffjjjfj']
      : buildReviewPatterns(pairA);
  const l3Patterns =
    bp.id === 1
      ? ['fj fj jf', 'jf fjj  ', 'jff fjf ', 'fjj jff ', 'jf fj jj']
      : buildPracticePatterns(pairA, priorUnlocked.length > 0 ? priorUnlocked : bp.anchorKeys, bp.wordChunks, false);
  const l4Patterns = buildPracticePatterns(
    pairA,
    priorUnlocked.length > 0 ? priorUnlocked : bp.anchorKeys,
    [],
    false
  );
  const l5Patterns = buildSectionReviewPatterns(coveredAfterCycle1, bp.id * 101 + 5, 24);

  // Cycle 2: Steps 1 -> 5 for 3rd key / cumulative pair mastery + Section Review
  const l6Patterns =
    k3 === ' '
      ? buildLearnPatterns(k1, ' ')
      : k3
      ? buildLearnPatterns(k3, bp.anchorKeys[0] ?? k1)
      : buildLearnPatterns(k2, bp.anchorKeys[0] ?? k1);
  const l7Patterns =
    k3 === ' '
      ? ['f j f j ', 'ff jj f ', 'jj ff j ', 'fj f jf ', 'fjj jff ']
      : k3
      ? buildReviewPatterns([k3])
      : buildReviewPatterns([k1, k2]);
  const l8Patterns = buildPracticePatterns(
    focusCycle2,
    coveredAfterCycle1,
    bp.wordChunks,
    true
  );
  const l9Patterns = buildPracticePatterns(
    hasThirdKey ? [k1, k2, k3] : [k1, k2],
    coveredAfterCycle2,
    bp.wordChunks,
    true
  );
  const l10Patterns = buildSectionReviewPatterns(coveredAfterCycle2, bp.id * 211 + 10, 26);

  return [
    makeLevel({
      levelNumber: 1,
      title: `Learn ${labelA1} & ${labelA2} Keys`,
      step: 'learn',
      stepNumber: 1,
      focusKeys: pairA,
      guideHint: buildFingerGuideHint(pairA),
      style: 'tiles',
      targetKeys: bp.primaryKeys,
      patterns: l1Patterns
    }),
    makeLevel({
      levelNumber: 2,
      title: `Review ${labelA1} & ${labelA2} Only`,
      step: 'review',
      stepNumber: 2,
      focusKeys: pairA,
      guideHint: `Repeat only ${labelA1} & ${labelA2} cleanly to lock in finger muscle memory.`,
      style: 'tiles',
      targetKeys: bp.primaryKeys,
      patterns: l2Patterns
    }),
    makeLevel({
      levelNumber: 3,
      title: `Practice ${labelA1}, ${labelA2} & Earlier`,
      step: 'practice',
      stepNumber: 3,
      focusKeys: pairA,
      guideHint: `Blend ${labelA1} & ${labelA2} with keys you mastered earlier.`,
      style: 'tiles',
      targetKeys: bp.primaryKeys,
      patterns: l3Patterns
    }),
    makeLevel({
      levelNumber: 4,
      title: `Play: Catch ${labelA1} & ${labelA2}`,
      step: 'play',
      stepNumber: 4,
      focusKeys: pairA,
      guideHint: `Catch falling ${labelA1} & ${labelA2} letters before they hit the ground.`,
      style: 'falling-game',
      targetKeys: bp.primaryKeys,
      patterns: l4Patterns
    }),
    makeLevel({
      levelNumber: 5,
      title: `${bp.section} Checkpoint`,
      step: 'section-review',
      stepNumber: 5,
      focusKeys: coveredAfterCycle1,
      guideHint: `Random sequences checking everything covered up to ${labelA1} & ${labelA2}.`,
      style: 'tiles',
      targetKeys: bp.primaryKeys,
      patterns: l5Patterns
    }),
    makeLevel({
      levelNumber: 6,
      title: hasThirdKey ? `Learn ${labelC2} Key` : `Learn ${labelC2} Reach`,
      step: 'learn',
      stepNumber: 1,
      focusKeys: focusCycle2,
      guideHint: buildFingerGuideHint(focusCycle2),
      style: 'tiles',
      targetKeys: bp.primaryKeys,
      patterns: l6Patterns
    }),
    makeLevel({
      levelNumber: 7,
      title: hasThirdKey ? `Review ${labelC2} Isolation` : `Review ${labelC2} Patterns`,
      step: 'review',
      stepNumber: 2,
      focusKeys: k3 === ' ' ? [' ', k1, k2] : hasThirdKey ? [k3] : [k1, k2],
      guideHint: `Repeat ${labelC2} drills without looking down at your keyboard.`,
      style: 'tiles',
      targetKeys: bp.primaryKeys,
      patterns: l7Patterns
    }),
    makeLevel({
      levelNumber: 8,
      title: 'Practice Mixed Words',
      step: 'practice',
      stepNumber: 3,
      focusKeys: bp.primaryKeys,
      guideHint: `Combine ${bp.keysLabel} smoothly with earlier words and phrases.`,
      style: 'tiles',
      targetKeys: bp.primaryKeys,
      patterns: l8Patterns
    }),
    makeLevel({
      levelNumber: 9,
      title: 'Play: Full Key Drop Game',
      step: 'play',
      stepNumber: 4,
      focusKeys: bp.primaryKeys,
      guideHint: `Speed round — type all ${bp.keysLabel} & anchor letters before landing.`,
      style: 'falling-game',
      targetKeys: bp.primaryKeys,
      patterns: l9Patterns
    }),
    makeLevel({
      levelNumber: 10,
      title: `${bp.section} Review`,
      step: 'section-review',
      stepNumber: 5,
      focusKeys: coveredAfterCycle2,
      guideHint: `Full random check across all keys learned from Lesson 1 through Lesson ${bp.id}.`,
      style: 'tiles',
      targetKeys: bp.primaryKeys,
      patterns: l10Patterns,
      totalChunks: 26
    })
  ];
}

const LESSON_BLUEPRINTS: LessonBlueprint[] = [
  // Section 1: Starting Out
  {
    id: 1,
    title: 'J, F, and Space',
    section: 'Starting Out',
    keysLabel: 'F • J • Space',
    description: 'Anchor your index fingers on the home row bumps F and J with thumb Space rhythm.',
    primaryKeys: ['f', 'j', ' '],
    anchorKeys: ['f', 'j'],
    wordChunks: ['fj fj jf', 'fjj jff ', 'jj ff jj', 'f j f j ', 'jjf ffj ', 'fjf jfj ']
  },
  {
    id: 2,
    title: 'U, R, and K Keys',
    section: 'Starting Out',
    keysLabel: 'U • R • K',
    description: 'Build upward index reaches to U and R alongside right middle finger key K.',
    primaryKeys: ['u', 'r', 'k'],
    anchorKeys: ['j', 'f'],
    wordChunks: ['fur jur ', 'ruk fuj ', 'uk fu rk', 'jur fur ', 'kuf ruj ', 'urk juk ']
  },
  {
    id: 3,
    title: 'D, E, and I Keys',
    section: 'Starting Out',
    keysLabel: 'D • E • I',
    description: 'Practice left and right middle finger control across D, E, and I.',
    primaryKeys: ['d', 'e', 'i'],
    anchorKeys: ['f', 'j'],
    wordChunks: ['red kid ', 'fed ride', 'fire die', 'duke rid', 'deer fee', 'free kid']
  },
  {
    id: 4,
    title: 'C, G, and N Keys',
    section: 'Starting Out',
    keysLabel: 'C • G • N',
    description: 'Master downward and center reaches to C, G, and N to complete Starting Out.',
    primaryKeys: ['c', 'g', 'n'],
    anchorKeys: ['d', 'j'],
    wordChunks: ['nice rig', 'find gun', 'ice king', 'ring run', 'grin fun', 'deck fin']
  },

  // Section 2: Reaching Out
  {
    id: 5,
    title: 'T, S, and L Keys',
    section: 'Reaching Out',
    keysLabel: 'T • S • L',
    description: 'Combine center top reach T with ring finger home keys S and L.',
    primaryKeys: ['t', 's', 'l'],
    anchorKeys: ['f', 'j'],
    wordChunks: ['just let', 'fist lit', 'list set', 'still it', 'silk tie', 'test run']
  },
  {
    id: 6,
    title: 'O, B, and A Keys',
    section: 'Reaching Out',
    keysLabel: 'O • B • A',
    description: 'Reach for O and B while anchoring left pinky on A.',
    primaryKeys: ['o', 'b', 'a'],
    anchorKeys: ['l', 's'],
    wordChunks: ['boat job', 'dark oak', 'ball log', 'good lab', 'fast car', 'book art']
  },
  {
    id: 7,
    title: 'V, H, and M Keys',
    section: 'Reaching Out',
    keysLabel: 'V • H • M',
    description: 'Strengthen lower and inner index finger agility on V, H, and M.',
    primaryKeys: ['v', 'h', 'm'],
    anchorKeys: ['f', 'j'],
    wordChunks: ['have him', 'move hom', 'five man', 'love ham', 'make him', 'home vim']
  },
  {
    id: 8,
    title: 'Period and Comma',
    section: 'Reaching Out',
    keysLabel: '. • ,',
    description: 'Add punctuation fluency with right ring Period (.) and middle Comma (,).',
    primaryKeys: ['.', ','],
    anchorKeys: ['l', 'k'],
    wordChunks: ['hi, tim.', 'go, run.', 'calm, ok', 'red, dot', 'see. ok,', 'fit, job']
  },

  // Section 3: The Home Stretch
  {
    id: 9,
    title: 'W, X, and ; Keys',
    section: 'The Home Stretch',
    keysLabel: 'W • X • ;',
    description: 'Coordinate ring finger reaches W and X with right pinky Semicolon (;).',
    primaryKeys: ['w', 'x', ';'],
    anchorKeys: ['s', 'l'],
    wordChunks: ['wax; six', 'few; box', 'win; fix', 'mix; new', 'low; tax', 'jaw; wax']
  },
  {
    id: 10,
    title: 'Q, Y, and P Keys',
    section: 'The Home Stretch',
    keysLabel: 'Q • Y • P',
    description: 'Build precision on top outer pinky keys Q and P plus center reach Y.',
    primaryKeys: ['q', 'y', 'p'],
    anchorKeys: ['a', 'j'],
    wordChunks: ['play; up', 'you quit', 'quip; py', 'my happy', 'type joy', 'pulp sky']
  },
  {
    id: 11,
    title: 'Z and Enter Keys',
    section: 'The Home Stretch',
    keysLabel: 'Z • Enter',
    description: 'Finish the alphabet with left pinky Z and right pinky Enter key control.',
    primaryKeys: ['z', '\n'],
    anchorKeys: ['a', 'j'],
    wordChunks: ['zoo\nzip\n', 'jazz\nfiz', 'zero\nbox', 'quiz\nzen', 'maze\nczy', 'fizz\njoy']
  }
];

export const CURRICULUM_SECTIONS: CurriculumSection[] = [
  'Starting Out',
  'Reaching Out',
  'The Home Stretch',
  'GCC TBC Drills'
];

function splitTextInto8Chunks(text: string): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  const chunks: string[] = [];
  for (let i = 0; i < cleaned.length; i += 8) {
    const slice = cleaned.slice(i, i + 8);
    chunks.push(makeChunk(slice));
  }
  return chunks.length > 0 ? chunks : ['        '];
}

function extractAllChars(patternLists: string[][]): string[] {
  const set = new Set<string>();
  for (const list of patternLists) {
    for (const str of list) {
      for (const ch of str) {
        set.add(ch);
      }
    }
  }
  return Array.from(set);
}

const GCC_LESSONS: Lesson[] = (() => {
  // Lesson 12: Home Keys (asdf ;lkj)
  const l12Patterns = [
    ['asdfasdf', 'asdf asd', 'a s d f ', 'ff dd ss', 'aa ss dd'],
    ['asdfasdf', 'aa ss dd', 'ff dd ss', 'asdf asd', 'a s d f '],
    ['asdf;lkj', 'asdf ;lk', 'j asdf ;', 'lkj asdf', ';lkjasdf'],
    ['asdf;lkj', 'asdf ;lk', 'j asdf ;', 'lkj asdf'],
    ['asdf ;lk', 'j asdf ;', 'lkj asdf', ';lkj asd'],
    ['a add ad', 'ds; ask ', 'lad all ', 'falls a ', 'add adds'],
    ['add adds', 'ask lad ', 'all fall', 's; a add', 'adds; as'],
    splitTextInto8Chunks('a add adds; ask lad all falls a add adds; ask lad all falls a add adds;'),
    ['add lad ', 'all ask ', 'adds; fa', 'lls a ad'],
    splitTextInto8Chunks('asdf ;lkj asdf ;lkj a add adds; ask lad all falls a add adds;')
  ];
  const l12TargetKeys = extractAllChars(l12Patterns);

  const lesson12: Lesson = {
    id: 12,
    title: 'GCC Lesson 1: Home Keys',
    section: 'GCC TBC Drills',
    keysLabel: 'A S D F • J K L ;',
    description: 'Master proper home row finger positioning (asdf ;lkj) with thumb Spacebar rhythm and Exercise 1.',
    levels: [
      makeLevel({ levelNumber: 1, title: 'Learn Left Hand Home Keys', step: 'learn', stepNumber: 1, focusKeys: ['a', 's', 'd', 'f'], guideHint: 'Left hand resting keys: Little a, Ring s, Middle d, Index f.', style: 'tiles', targetKeys: l12TargetKeys, patterns: l12Patterns[0] }),
      makeLevel({ levelNumber: 2, title: 'Review Left Hand Isolation', step: 'review', stepNumber: 2, focusKeys: ['a', 's', 'd', 'f'], guideHint: 'Repeat left hand home keys cleanly without looking down.', style: 'tiles', targetKeys: l12TargetKeys, patterns: l12Patterns[1] }),
      makeLevel({ levelNumber: 3, title: 'Practice Dual-Hand Home Drill', step: 'practice', stepNumber: 3, focusKeys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'], guideHint: 'Type asdf (space) ;lkj (space) in steady alternation.', style: 'tiles', targetKeys: l12TargetKeys, patterns: l12Patterns[2] }),
      makeLevel({ levelNumber: 4, title: 'Play: Home Row Falling Letters', step: 'play', stepNumber: 4, focusKeys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'], guideHint: 'Catch falling home row letters before they reach the bottom.', style: 'falling-game', targetKeys: l12TargetKeys, patterns: l12Patterns[3] }),
      makeLevel({ levelNumber: 5, title: 'Home Row Cadence Checkpoint', step: 'section-review', stepNumber: 5, focusKeys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'], guideHint: 'Check your home row rhythm across alternating finger drills.', style: 'tiles', targetKeys: l12TargetKeys, patterns: l12Patterns[4] }),
      makeLevel({ levelNumber: 6, title: 'Learn Exercise 1 Words', step: 'learn', stepNumber: 1, focusKeys: ['a', 'd', 's', 'k', 'l', 'f', ';'], guideHint: 'Combine home keys into words: a, add, adds;, ask, lad, all, falls.', style: 'tiles', targetKeys: l12TargetKeys, patterns: l12Patterns[5] }),
      makeLevel({ levelNumber: 7, title: 'Review Exercise 1 Isolation', step: 'review', stepNumber: 2, focusKeys: ['a', 'd', 's', 'k', 'l', 'f', ';'], guideHint: 'Repeat Exercise 1 words with clean spacing and semicolon cadence.', style: 'tiles', targetKeys: l12TargetKeys, patterns: l12Patterns[6] }),
      makeLevel({ levelNumber: 8, title: 'Practice Exercise 1 Full Sentence', step: 'practice', stepNumber: 3, focusKeys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'], guideHint: 'Type the complete Exercise 1 sentence line smoothly.', style: 'tiles', targetKeys: l12TargetKeys, patterns: l12Patterns[7] }),
      makeLevel({ levelNumber: 9, title: 'Play: Exercise 1 Speed Drop', step: 'play', stepNumber: 4, focusKeys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'], guideHint: 'Type falling Exercise 1 words quickly before they land.', style: 'falling-game', targetKeys: l12TargetKeys, patterns: l12Patterns[8] }),
      makeLevel({ levelNumber: 10, title: 'GCC Lesson 1 Mastery Review', step: 'section-review', stepNumber: 5, focusKeys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'], guideHint: 'Complete review of home keys and Exercise 1 sentence runs.', style: 'tiles', targetKeys: l12TargetKeys, patterns: l12Patterns[9] })
    ]
  };

  // Lesson 13: Extended Home Row (G & H)
  const l13Patterns = [
    ['asdfgfas', 'dfgf asd', 'fgf asdf', 'gfgf fgf', 'asdfgf a'],
    ['fgf asdf', 'asdfgfas', 'gfgf fgf', 'dfgf asd', 'fgf fgf '],
    ['asdfgf ;', 'lkjhj as', 'dfgf ;lk', 'jhj asdf', 'gf ;lkjh'],
    ['asdfgf ;', 'lkjhj as', 'dfgf ;lk', 'jhj asdf'],
    ['asdfgf a', ';lkjhj ;', 'asdfgf ;', 'lkjhj as'],
    splitTextInto8Chunks('as sad ash sag dash hall glass lakhs dad ass had lag lash fall flask shall'),
    ['as sad a', 'sh sag d', 'ash hall', 'glass la', 'khs dad '],
    splitTextInto8Chunks('fad all has jag sash half slash salad lad ask gas add gall glad flash halls'),
    ['as sad a', 'sh sag d', 'ash hall', 'glass la'],
    splitTextInto8Chunks('asdfgf ;lkjhj as sad ash sag dash hall glass lakhs dad ass had lag lash fall flask shall')
  ];
  const l13TargetKeys = extractAllChars(l13Patterns);

  const lesson13: Lesson = {
    id: 13,
    title: 'GCC Lesson 2: Extended Home Row (G & H)',
    section: 'GCC TBC Drills',
    keysLabel: 'G • H • Home Row',
    description: 'Extend index reaches inward to G and H while keeping hands anchored on F and J, plus Exercise 2.',
    levels: [
      makeLevel({ levelNumber: 1, title: 'Learn Left Index G Reach', step: 'learn', stepNumber: 1, focusKeys: ['f', 'g', 'a', 's', 'd'], guideHint: 'Reach left index finger inward from F to G and return to anchor.', style: 'tiles', targetKeys: l13TargetKeys, patterns: l13Patterns[0] }),
      makeLevel({ levelNumber: 2, title: 'Review G Reach Isolation', step: 'review', stepNumber: 2, focusKeys: ['f', 'g', 'a', 's', 'd'], guideHint: 'Repeat G reach drills cleanly without looking down.', style: 'tiles', targetKeys: l13TargetKeys, patterns: l13Patterns[1] }),
      makeLevel({ levelNumber: 3, title: 'Practice G & H Alternation', step: 'practice', stepNumber: 3, focusKeys: ['g', 'h', 'f', 'j', 'a', 's', 'd', 'k', 'l', ';'], guideHint: 'Type asdfgf (space) ;lkjhj (space) in steady rhythm.', style: 'tiles', targetKeys: l13TargetKeys, patterns: l13Patterns[2] }),
      makeLevel({ levelNumber: 4, title: 'Play: Extended Home Falling Game', step: 'play', stepNumber: 4, focusKeys: ['g', 'h', 'f', 'j', 'a', 's', 'd', 'k', 'l', ';'], guideHint: 'Catch falling home keys including center reaches G and H.', style: 'falling-game', targetKeys: l13TargetKeys, patterns: l13Patterns[3] }),
      makeLevel({ levelNumber: 5, title: 'G & H Speed Checkpoint', step: 'section-review', stepNumber: 5, focusKeys: ['g', 'h', 'f', 'j', 'a', 's', 'd', 'k', 'l', ';'], guideHint: 'Verify speed across all 10 home row keys.', style: 'tiles', targetKeys: l13TargetKeys, patterns: l13Patterns[4] }),
      makeLevel({ levelNumber: 6, title: 'Learn Exercise 2 Words (Set 1 & 2)', step: 'learn', stepNumber: 1, focusKeys: ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'], guideHint: 'Type Exercise 2 vocabulary: as, sad, ash, sag, dash, hall, glass, lakhs, dad, ass, had, lag, lash, fall, flask, shall.', style: 'tiles', targetKeys: l13TargetKeys, patterns: l13Patterns[5] }),
      makeLevel({ levelNumber: 7, title: 'Review Exercise 2 Word Isolation', step: 'review', stepNumber: 2, focusKeys: ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'], guideHint: 'Repeat Exercise 2 word patterns cleanly.', style: 'tiles', targetKeys: l13TargetKeys, patterns: l13Patterns[6] }),
      makeLevel({ levelNumber: 8, title: 'Practice Exercise 2 Words (Set 3 & 4)', step: 'practice', stepNumber: 3, focusKeys: ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'], guideHint: 'Practice: fad, all, has, jag, sash, half, slash, salad, lad, ask, gas, add, gall, glad, flash, halls.', style: 'tiles', targetKeys: l13TargetKeys, patterns: l13Patterns[7] }),
      makeLevel({ levelNumber: 9, title: 'Play: Falling Word Keys', step: 'play', stepNumber: 4, focusKeys: ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'], guideHint: 'Catch words from Exercise 2 before they hit the ground.', style: 'falling-game', targetKeys: l13TargetKeys, patterns: l13Patterns[8] }),
      makeLevel({ levelNumber: 10, title: 'GCC Lesson 2 Mastery Review', step: 'section-review', stepNumber: 5, focusKeys: ['g', 'h', 'f', 'j', 'a', 's', 'd', 'k', 'l', ';'], guideHint: 'Complete review of G & H drills and Exercise 2 words.', style: 'tiles', targetKeys: l13TargetKeys, patterns: l13Patterns[9] })
    ]
  };

  // Lesson 14: Upper Row Reach (QWER & UIOP)
  const l14Patterns = [
    ['awerqfaa', 'werqfa a', 'werqfa w', 'erqfa we', 'rqfa awe'],
    ['awerqfaa', 'werqfa w', 'erqfa we', 'rqfa awe', 'werqfa a'],
    ['awerqfa ', ';oiupj; ', 'awerqfa ', ';oiupj; ', 'awerqfa;'],
    ['awerqfa ', ';oiupj; ', 'awerqfa ', ';oiupj; '],
    ['awerqfa ', ';oiupj; ', 'awerqfa ', ';oiupj; '],
    splitTextInto8Chunks('sails jails lakes kodak fields sales dirks'),
    ['sails ja', 'ils lake', 's kodak ', 'fields s', 'ales dir'],
    splitTextInto8Chunks('fails flukes liked doles forks awful apples folds skull jokes larks asked squeal dark'),
    ['sails ja', 'ils lake', 's kodak ', 'fields s'],
    splitTextInto8Chunks('awerqfa ;oiupj; sails jails lakes kodak fields sales dirks fails flukes liked')
  ];
  const l14TargetKeys = extractAllChars(l14Patterns);

  const lesson14: Lesson = {
    id: 14,
    title: 'GCC Lesson 3: Upper Row Reach',
    section: 'GCC TBC Drills',
    keysLabel: 'Q W E R • U I O P',
    description: 'Reach smoothly from home keys to the upper row (awerqfa ;oiupj;) and practice Exercise 3 words.',
    levels: [
      makeLevel({ levelNumber: 1, title: 'Learn Left Upper Reach', step: 'learn', stepNumber: 1, focusKeys: ['q', 'w', 'e', 'r', 'a', 'f'], guideHint: 'Reach left hand fingers up to Q, W, E, R while maintaining A and F anchors.', style: 'tiles', targetKeys: l14TargetKeys, patterns: l14Patterns[0] }),
      makeLevel({ levelNumber: 2, title: 'Review Left Upper Isolation', step: 'review', stepNumber: 2, focusKeys: ['q', 'w', 'e', 'r', 'a', 'f'], guideHint: 'Repeat left upper reach drills cleanly.', style: 'tiles', targetKeys: l14TargetKeys, patterns: l14Patterns[1] }),
      makeLevel({ levelNumber: 3, title: 'Practice Dual Upper Reach', step: 'practice', stepNumber: 3, focusKeys: ['q', 'w', 'e', 'r', 'u', 'i', 'o', 'p', 'a', 'f', 'j', ';'], guideHint: 'Type awerqfa (space) ;oiupj; (space) in smooth alternation.', style: 'tiles', targetKeys: l14TargetKeys, patterns: l14Patterns[2] }),
      makeLevel({ levelNumber: 4, title: 'Play: Upper Row Falling Game', step: 'play', stepNumber: 4, focusKeys: ['q', 'w', 'e', 'r', 'u', 'i', 'o', 'p', 'a', 'f', 'j', ';'], guideHint: 'Catch falling upper row letters before they reach bottom.', style: 'falling-game', targetKeys: l14TargetKeys, patterns: l14Patterns[3] }),
      makeLevel({ levelNumber: 5, title: 'Upper Reach Checkpoint', step: 'section-review', stepNumber: 5, focusKeys: ['q', 'w', 'e', 'r', 'u', 'i', 'o', 'p', 'a', 'f', 'j', ';'], guideHint: 'Check upper row accuracy and returning finger anchors.', style: 'tiles', targetKeys: l14TargetKeys, patterns: l14Patterns[4] }),
      makeLevel({ levelNumber: 6, title: 'Learn Exercise 3 Words (Set 1)', step: 'learn', stepNumber: 1, focusKeys: ['s', 'a', 'i', 'l', 'j', 'k', 'e', 'o', 'd', 'f', 'r'], guideHint: 'Type Exercise 3 words: sails, jails, lakes, kodak, fields, sales, dirks.', style: 'tiles', targetKeys: l14TargetKeys, patterns: l14Patterns[5] }),
      makeLevel({ levelNumber: 7, title: 'Review Upper Word Isolation', step: 'review', stepNumber: 2, focusKeys: ['s', 'a', 'i', 'l', 'j', 'k', 'e', 'o', 'd', 'f', 'r'], guideHint: 'Repeat Exercise 3 word patterns cleanly.', style: 'tiles', targetKeys: l14TargetKeys, patterns: l14Patterns[6] }),
      makeLevel({ levelNumber: 8, title: 'Practice Exercise 3 Words (Set 2 & 3)', step: 'practice', stepNumber: 3, focusKeys: ['q', 'w', 'e', 'r', 'u', 'i', 'o', 'p', 'a', 's', 'd', 'f', 'j', 'k', 'l'], guideHint: 'Practice: fails, flukes, liked, doles, forks, awful, apples, folds, skull, jokes, larks, asked, squeal, dark.', style: 'tiles', targetKeys: l14TargetKeys, patterns: l14Patterns[7] }),
      makeLevel({ levelNumber: 9, title: 'Play: Upper Words Falling Catch', step: 'play', stepNumber: 4, focusKeys: ['s', 'a', 'i', 'l', 'j', 'k', 'e', 'o', 'd', 'f', 'r'], guideHint: 'Catch Exercise 3 words before they land.', style: 'falling-game', targetKeys: l14TargetKeys, patterns: l14Patterns[8] }),
      makeLevel({ levelNumber: 10, title: 'GCC Lesson 3 Mastery Review', step: 'section-review', stepNumber: 5, focusKeys: ['q', 'w', 'e', 'r', 'u', 'i', 'o', 'p', 'a', 'f', 'j', ';'], guideHint: 'Full review of upper row reaches and Exercise 3 words.', style: 'tiles', targetKeys: l14TargetKeys, patterns: l14Patterns[9] })
    ]
  };

  // Lesson 15: Inner Upper Reaches (T & Y Agility)
  const l15Patterns = [
    ['gftfrfgf', 'tfrf gft', 'frf gftf', 'rf gftfr', 'fgftfrfg'],
    ['gftfrfgf', 'tfrf gft', 'frf gftf', 'rf gftfr', 'tfrf gft'],
    ['gftfrf h', 'jyjuj gf', 'tfrf hjy', 'juj gftf', 'rf hjyju'],
    ['gftfrf h', 'jyjuj gf', 'tfrf hjy', 'juj gftf'],
    ['gftfrf h', 'jyjuj gf', 'tfrf hjy', 'juj gftf'],
    splitTextInto8Chunks('easy kettles shawls joyful spiritual aweful please'),
    ['easy ket', 'tles sha', 'wls joyf', 'ul spiri', 'tual ple'],
    splitTextInto8Chunks('typewriter faithful artful struggles qualify loyalty hardship therefore styles should faults disloyal alert tough'),
    ['easy ket', 'tles sha', 'wls joyf', 'ul spiri'],
    splitTextInto8Chunks('gftfrf hjyjuj typewriter faithful artful struggles qualify loyalty hardship therefore')
  ];
  const l15TargetKeys = extractAllChars(l15Patterns);

  const lesson15: Lesson = {
    id: 15,
    title: 'GCC Lesson 4: Inner Upper Reaches (T & Y)',
    section: 'GCC TBC Drills',
    keysLabel: 'T • Y • Agility',
    description: 'Develop index finger stretch to center top keys T and Y (gftfrf hjyjuj) with Exercise 4 vocabulary.',
    levels: [
      makeLevel({ levelNumber: 1, title: 'Learn Left T Agility', step: 'learn', stepNumber: 1, focusKeys: ['g', 'f', 't', 'r'], guideHint: 'Reach left index up and inward to T while anchoring F and G.', style: 'tiles', targetKeys: l15TargetKeys, patterns: l15Patterns[0] }),
      makeLevel({ levelNumber: 2, title: 'Review Left T Isolation', step: 'review', stepNumber: 2, focusKeys: ['g', 'f', 't', 'r'], guideHint: 'Repeat gftfrf drills cleanly.', style: 'tiles', targetKeys: l15TargetKeys, patterns: l15Patterns[1] }),
      makeLevel({ levelNumber: 3, title: 'Practice Dual T & Y Agility', step: 'practice', stepNumber: 3, focusKeys: ['g', 'f', 't', 'r', 'h', 'j', 'y', 'u'], guideHint: 'Type gftfrf (space) hjyjuj (space) in steady cadence.', style: 'tiles', targetKeys: l15TargetKeys, patterns: l15Patterns[2] }),
      makeLevel({ levelNumber: 4, title: 'Play: Center Reach Falling Game', step: 'play', stepNumber: 4, focusKeys: ['g', 'f', 't', 'r', 'h', 'j', 'y', 'u'], guideHint: 'Catch falling T and Y keys before they hit the ground.', style: 'falling-game', targetKeys: l15TargetKeys, patterns: l15Patterns[3] }),
      makeLevel({ levelNumber: 5, title: 'T & Y Agility Checkpoint', step: 'section-review', stepNumber: 5, focusKeys: ['g', 'f', 't', 'r', 'h', 'j', 'y', 'u'], guideHint: 'Check cadence on inner upper index stretches.', style: 'tiles', targetKeys: l15TargetKeys, patterns: l15Patterns[4] }),
      makeLevel({ levelNumber: 6, title: 'Learn Exercise 4 Words (Set 1)', step: 'learn', stepNumber: 1, focusKeys: ['e', 'a', 's', 'y', 'k', 't', 'l', 'h', 'w', 'j', 'o', 'u', 'f', 'i', 'p', 'r'], guideHint: 'Type Exercise 4 words: easy, kettles, shawls, joyful, spiritual, aweful, please.', style: 'tiles', targetKeys: l15TargetKeys, patterns: l15Patterns[5] }),
      makeLevel({ levelNumber: 7, title: 'Review Exercise 4 Word Isolation', step: 'review', stepNumber: 2, focusKeys: ['e', 'a', 's', 'y', 'k', 't', 'l', 'h', 'w', 'j', 'o', 'u', 'f', 'i', 'p', 'r'], guideHint: 'Repeat Exercise 4 word patterns cleanly.', style: 'tiles', targetKeys: l15TargetKeys, patterns: l15Patterns[6] }),
      makeLevel({ levelNumber: 8, title: 'Practice Exercise 4 Words (Set 2 & 3)', step: 'practice', stepNumber: 3, focusKeys: ['t', 'y', 'p', 'e', 'w', 'r', 'i', 'f', 'a', 'h', 'u', 'l', 's', 'g', 'q', 'o', 'd'], guideHint: 'Practice: typewriter, faithful, artful, struggles, qualify, loyalty, hardship, therefore, styles, should, faults, disloyal, alert, tough.', style: 'tiles', targetKeys: l15TargetKeys, patterns: l15Patterns[7] }),
      makeLevel({ levelNumber: 9, title: 'Play: Rapid Technical Words Drop', step: 'play', stepNumber: 4, focusKeys: ['e', 'a', 's', 'y', 'k', 't', 'l', 'h', 'w', 'j', 'o', 'u', 'f', 'i', 'p', 'r'], guideHint: 'Catch falling Exercise 4 words quickly.', style: 'falling-game', targetKeys: l15TargetKeys, patterns: l15Patterns[8] }),
      makeLevel({ levelNumber: 10, title: 'GCC Lesson 4 Mastery Review', step: 'section-review', stepNumber: 5, focusKeys: ['g', 'f', 't', 'r', 'h', 'j', 'y', 'u'], guideHint: 'Complete review of T & Y agility drills and Exercise 4 vocabulary.', style: 'tiles', targetKeys: l15TargetKeys, patterns: l15Patterns[9] })
    ]
  };

  // Lesson 16: Bottom Row Reach (ZXCV & NM)
  const l16Patterns = [
    ['azxcvfaz', 'xcvf azx', 'cvf azxc', 'vf azxcv', 'fazxcvfa'],
    ['azxcvfaz', 'xcvf azx', 'cvf azxc', 'vf azxcv', 'xcvf azx'],
    ['azxcvf l', 'kmnbj az', 'xcvf lkm', 'nbj azxc', 'vf lkmnb'],
    ['azxcvf l', 'kmnbj az', 'xcvf lkm', 'nbj azxc'],
    ['azxcvf l', 'kmnbj az', 'xcvf lkm', 'nbj azxc'],
    splitTextInto8Chunks('local formal smacks surveyor daybook marginal logical'),
    ['local fo', 'rmal sma', 'cks surv', 'eyor day', 'book mar'],
    splitTextInto8Chunks('sixfold lacks sandal smaller dazzled jingled pebble weight eighty railway hurried usually tourist shocking'),
    ['local fo', 'rmal sma', 'cks surv', 'eyor day'],
    splitTextInto8Chunks('azxcvf lkmnbj local formal smacks surveyor daybook marginal logical sixfold lacks')
  ];
  const l16TargetKeys = extractAllChars(l16Patterns);

  const lesson16: Lesson = {
    id: 16,
    title: 'GCC Lesson 5: Bottom Row Reach',
    section: 'GCC TBC Drills',
    keysLabel: 'Z X C V • B N M',
    description: 'Control bottom row reaches downward from home row (azxcvf lkmnbj) and type Exercise 5 words.',
    levels: [
      makeLevel({ levelNumber: 1, title: 'Learn Left Bottom Reach', step: 'learn', stepNumber: 1, focusKeys: ['a', 'z', 'x', 'c', 'v', 'f'], guideHint: 'Reach left hand down to Z, X, C, V while returning fingers to home row.', style: 'tiles', targetKeys: l16TargetKeys, patterns: l16Patterns[0] }),
      makeLevel({ levelNumber: 2, title: 'Review Left Bottom Isolation', step: 'review', stepNumber: 2, focusKeys: ['a', 'z', 'x', 'c', 'v', 'f'], guideHint: 'Repeat azxcvf drills with clean finger coordination.', style: 'tiles', targetKeys: l16TargetKeys, patterns: l16Patterns[1] }),
      makeLevel({ levelNumber: 3, title: 'Practice Dual Bottom Reach', step: 'practice', stepNumber: 3, focusKeys: ['a', 'z', 'x', 'c', 'v', 'f', 'l', 'k', 'm', 'n', 'b', 'j'], guideHint: 'Type azxcvf (space) lkmnbj (space) in steady alternation.', style: 'tiles', targetKeys: l16TargetKeys, patterns: l16Patterns[2] }),
      makeLevel({ levelNumber: 4, title: 'Play: Bottom Row Falling Game', step: 'play', stepNumber: 4, focusKeys: ['a', 'z', 'x', 'c', 'v', 'f', 'l', 'k', 'm', 'n', 'b', 'j'], guideHint: 'Catch falling bottom row letters before they reach bottom.', style: 'falling-game', targetKeys: l16TargetKeys, patterns: l16Patterns[3] }),
      makeLevel({ levelNumber: 5, title: 'Bottom Row Checkpoint', step: 'section-review', stepNumber: 5, focusKeys: ['a', 'z', 'x', 'c', 'v', 'f', 'l', 'k', 'm', 'n', 'b', 'j'], guideHint: 'Verify finger accuracy across downward reach angles.', style: 'tiles', targetKeys: l16TargetKeys, patterns: l16Patterns[4] }),
      makeLevel({ levelNumber: 6, title: 'Learn Exercise 5 Words (Set 1)', step: 'learn', stepNumber: 1, focusKeys: ['l', 'o', 'c', 'a', 'f', 'r', 'm', 's', 'k', 'u', 'y', 'e', 'd', 'b', 'g', 'i', 'n'], guideHint: 'Type Exercise 5 words: local, formal, smacks, surveyor, daybook, marginal, logical.', style: 'tiles', targetKeys: l16TargetKeys, patterns: l16Patterns[5] }),
      makeLevel({ levelNumber: 7, title: 'Review Bottom Word Isolation', step: 'review', stepNumber: 2, focusKeys: ['l', 'o', 'c', 'a', 'f', 'r', 'm', 's', 'k', 'u', 'y', 'e', 'd', 'b', 'g', 'i', 'n', 'v'], guideHint: 'Repeat Exercise 5 word patterns cleanly.', style: 'tiles', targetKeys: l16TargetKeys, patterns: l16Patterns[6] }),
      makeLevel({ levelNumber: 8, title: 'Practice Exercise 5 Words (Set 2 & 3)', step: 'practice', stepNumber: 3, focusKeys: ['s', 'i', 'x', 'f', 'o', 'l', 'd', 'a', 'c', 'k', 'n', 'm', 'e', 'z', 'j', 'p', 'b', 'w', 'g', 'h', 't', 'r', 'y', 'u'], guideHint: 'Practice: sixfold, lacks, sandal, smaller, dazzled, jingled, pebble, weight, eighty, railway, hurried, usually, tourist, shocking.', style: 'tiles', targetKeys: l16TargetKeys, patterns: l16Patterns[7] }),
      makeLevel({ levelNumber: 9, title: 'Play: Bottom Row Rapid Drop', step: 'play', stepNumber: 4, focusKeys: ['l', 'o', 'c', 'a', 'f', 'r', 'm', 's', 'k', 'u', 'y', 'e', 'd', 'b', 'g', 'i', 'n'], guideHint: 'Catch falling bottom row vocabulary words.', style: 'falling-game', targetKeys: l16TargetKeys, patterns: l16Patterns[8] }),
      makeLevel({ levelNumber: 10, title: 'GCC Lesson 5 Mastery Review', step: 'section-review', stepNumber: 5, focusKeys: ['a', 'z', 'x', 'c', 'v', 'f', 'l', 'k', 'm', 'n', 'b', 'j'], guideHint: 'Complete review of 3-row keyboard integration and Exercise 5 words.', style: 'tiles', targetKeys: l16TargetKeys, patterns: l16Patterns[9] })
    ]
  };

  // Lesson 17: Full Alphabet Mastery (A–Z Drills)
  const l17Patterns = [
    splitTextInto8Chunks('abcdefghijklmnopqrstuvwxyz.,'),
    splitTextInto8Chunks(',.zyxwvutsrqponmlkjihgfedcba'),
    splitTextInto8Chunks('abcdefghijklmnopqrstuvwxyz., ,.zyxwvutsrqponmlkjihgfedcba'),
    ['abcdefgh', 'ijklmnop', 'qrstuvwx', 'yz.,zyxw'],
    ['abcdefgh', 'ijklmnop', 'qrstuvwx', 'yz.,zyxw'],
    splitTextInto8Chunks('possible received exhibition fascination interested government inspection trusting frequent mortgage examined aluminum refrigeration separate'),
    ['possible', 'received', 'interest', 'examiner', 'separate'],
    splitTextInto8Chunks('Jointly accounts regularity anticipation commence satisfactory amounts balance discount negligence crystallize Exploring Commerce exhibition'),
    ['possible', 'received', 'interest', 'examiner'],
    splitTextInto8Chunks('abcdefghijklmnopqrstuvwxyz., possible received exhibition fascination interested government inspection')
  ];
  const l17TargetKeys = extractAllChars(l17Patterns);
  const l17AllChars = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'z', '.', ','];

  const lesson17: Lesson = {
    id: 17,
    title: 'GCC Lesson 6: Full Alphabet Mastery',
    section: 'GCC TBC Drills',
    keysLabel: 'A–Z • Comma • Period',
    description: 'Type smooth forward and reverse alphabetical cycles alongside advanced technical words from Exercise 6.',
    levels: [
      makeLevel({ levelNumber: 1, title: 'Learn Alphabet Forward Flow', step: 'learn', stepNumber: 1, focusKeys: l17AllChars, guideHint: 'Type all 26 letters in forward order from A to Z followed by period and comma.', style: 'tiles', targetKeys: l17TargetKeys, patterns: l17Patterns[0] }),
      makeLevel({ levelNumber: 2, title: 'Review Alphabet Reverse Flow', step: 'review', stepNumber: 2, focusKeys: l17AllChars, guideHint: 'Type the full alphabet in reverse order from Z back to A.', style: 'tiles', targetKeys: l17TargetKeys, patterns: l17Patterns[1] }),
      makeLevel({ levelNumber: 3, title: 'Practice Dual Alphabet Cycle', step: 'practice', stepNumber: 3, focusKeys: l17AllChars, guideHint: 'Continuous forward and reverse alphabet cycle in one uninterrupted rhythm.', style: 'tiles', targetKeys: l17TargetKeys, patterns: l17Patterns[2] }),
      makeLevel({ levelNumber: 4, title: 'Play: Alphabet Falling Game', step: 'play', stepNumber: 4, focusKeys: l17AllChars, guideHint: 'Catch falling letters across the entire 26-letter keyboard.', style: 'falling-game', targetKeys: l17TargetKeys, patterns: l17Patterns[3] }),
      makeLevel({ levelNumber: 5, title: 'Alphabet Speed Checkpoint', step: 'section-review', stepNumber: 5, focusKeys: l17AllChars, guideHint: 'Check speed and rhythm across full alphabet runs.', style: 'tiles', targetKeys: l17TargetKeys, patterns: l17Patterns[4] }),
      makeLevel({ levelNumber: 6, title: 'Learn Exercise 6 Words (Set 1 & 2)', step: 'learn', stepNumber: 1, focusKeys: l17AllChars, guideHint: 'Type business terms: possible, received, exhibition, fascination, interested, government, inspection, trusting, frequent, mortgage, examined, aluminum, refrigeration, separate.', style: 'tiles', targetKeys: l17TargetKeys, patterns: l17Patterns[5] }),
      makeLevel({ levelNumber: 7, title: 'Review Technical Word Isolation', step: 'review', stepNumber: 2, focusKeys: ['p', 'o', 's', 'i', 'b', 'l', 'e', 'r', 'c', 'v', 'd', 'x', 'h', 't', 'n', 'f', 'a', 'g', 'm', 'u', 'q'], guideHint: 'Repeat core technical vocabulary cleanly.', style: 'tiles', targetKeys: l17TargetKeys, patterns: l17Patterns[6] }),
      makeLevel({ levelNumber: 8, title: 'Practice Exercise 6 Words (Set 3 & 4)', step: 'practice', stepNumber: 3, focusKeys: l17AllChars, guideHint: 'Practice: Jointly, accounts, regularity, anticipation, commence, satisfactory, amounts, balance, discount, negligence, crystallize, Exploring, Commerce, exhibition.', style: 'tiles', targetKeys: l17TargetKeys, patterns: l17Patterns[7] }),
      makeLevel({ levelNumber: 9, title: 'Play: 26-Letter Rapid Drop', step: 'play', stepNumber: 4, focusKeys: l17AllChars, guideHint: 'Speed round: catch falling business words before landing.', style: 'falling-game', targetKeys: l17TargetKeys, patterns: l17Patterns[8] }),
      makeLevel({ levelNumber: 10, title: 'GCC Lesson 6 Mastery Review', step: 'section-review', stepNumber: 5, focusKeys: l17AllChars, guideHint: 'Full review of alphabetical cycles and technical commercial vocabulary.', style: 'tiles', targetKeys: l17TargetKeys, patterns: l17Patterns[9] })
    ]
  };

  // Lesson 18: Shift Key & Capitalization
  const l18Patterns = [
    ['J K L U ', 'I O P H ', 'Y N M J ', 'K L U I ', 'O P H Y '],
    ['F D S A ', 'R E W Q ', 'G T V B ', 'C X Z F ', 'D S A R '],
    splitTextInto8Chunks('April Monday Tuesday Wednesday September October November December'),
    ['April Mo', 'nday Tue', 'sday Wed', 'nesday S'],
    ['April Mo', 'nday Tue', 'sday Wed', 'nesday S'],
    splitTextInto8Chunks('Germany London Bombay Holland Russia Canada India Japan'),
    ['Paris Ug', 'anda Zam', 'bia Fran', 'ce Karac', 'hi Ellor'],
    splitTextInto8Chunks('Queen Vermouth Xerox Yellow Ganapati Wonderful Honesty Mission'),
    ['April Mo', 'nday Tue', 'sday Wed', 'nesday S'],
    splitTextInto8Chunks('The quick brown fox jumps over the lazy little dog.')
  ];
  const l18TargetKeys = extractAllChars(l18Patterns);

  const lesson18: Lesson = {
    id: 18,
    title: 'GCC Lesson 7: Shift & Proper Nouns',
    section: 'GCC TBC Drills',
    keysLabel: 'Shift Keys • Capitals • Pangram',
    description: 'Apply left/right shift finger rules for capitals, type 36 world proper nouns (Ex 7), and master the pangram (Ex 8).',
    levels: [
      makeLevel({ levelNumber: 1, title: 'Learn Left Shift for Right Hand', step: 'learn', stepNumber: 1, focusKeys: ['J', 'K', 'L', 'U', 'I', 'O', 'P', 'H', 'Y', 'N', 'M'], guideHint: 'Hold Left Shift with left pinky while typing right hand capitals.', style: 'tiles', targetKeys: l18TargetKeys, patterns: l18Patterns[0] }),
      makeLevel({ levelNumber: 2, title: 'Review Right Shift for Left Hand', step: 'review', stepNumber: 2, focusKeys: ['F', 'D', 'S', 'A', 'R', 'E', 'W', 'Q', 'G', 'T', 'V', 'B', 'C', 'X', 'Z'], guideHint: 'Hold Right Shift with right pinky while typing left hand capitals.', style: 'tiles', targetKeys: l18TargetKeys, patterns: l18Patterns[1] }),
      makeLevel({ levelNumber: 3, title: 'Practice Months & Days', step: 'practice', stepNumber: 3, focusKeys: ['A', 'M', 'T', 'W', 'S', 'O', 'N', 'D', 'p', 'r', 'i', 'l', 'o', 'n', 'd', 'a', 'y', 'u', 'e', 's', 'b', 't'], guideHint: 'Type capitalized months and days: April, Monday, Tuesday, Wednesday, September, October, November, December.', style: 'tiles', targetKeys: l18TargetKeys, patterns: l18Patterns[2] }),
      makeLevel({ levelNumber: 4, title: 'Play: Capital Letter Falling Game', step: 'play', stepNumber: 4, focusKeys: ['A', 'M', 'T', 'W', 'S', 'O', 'N', 'D'], guideHint: 'Catch falling capital letters using the correct opposite Shift key.', style: 'falling-game', targetKeys: l18TargetKeys, patterns: l18Patterns[3] }),
      makeLevel({ levelNumber: 5, title: 'Shift Keys Checkpoint', step: 'section-review', stepNumber: 5, focusKeys: ['A', 'M', 'T', 'W', 'S', 'O', 'N', 'D'], guideHint: 'Check Shift key coordination across capitalized proper nouns.', style: 'tiles', targetKeys: l18TargetKeys, patterns: l18Patterns[4] }),
      makeLevel({ levelNumber: 6, title: 'Learn Countries & Cities 1', step: 'learn', stepNumber: 1, focusKeys: ['G', 'L', 'B', 'H', 'R', 'C', 'I', 'J', 'e', 'r', 'm', 'a', 'n', 'y', 'o', 'd', 'b', 'l', 'u', 's', 'i', 'p'], guideHint: 'Type proper nouns: Germany, London, Bombay, Holland, Russia, Canada, India, Japan.', style: 'tiles', targetKeys: l18TargetKeys, patterns: l18Patterns[5] }),
      makeLevel({ levelNumber: 7, title: 'Review Countries & Cities 2', step: 'review', stepNumber: 2, focusKeys: ['P', 'a', 'r', 'i', 's', 'U', 'g', 'n', 'd', 'Z', 'm', 'b', 'F', 'c', 'e', 'K', 'h', 'E', 'l', 'o'], guideHint: 'Repeat cities and countries: Paris, Uganda, Zambia, France, Karachi, Ellora.', style: 'tiles', targetKeys: l18TargetKeys, patterns: l18Patterns[6] }),
      makeLevel({ levelNumber: 8, title: 'Practice Exercise 7 Proper Nouns', step: 'practice', stepNumber: 3, focusKeys: ['Q', 'V', 'X', 'Y', 'G', 'W', 'H', 'M', 'u', 'e', 'n', 'r', 'm', 'o', 't', 'h', 'x', 'l', 'w', 'a', 'p', 'i', 'd', 's'], guideHint: 'Practice: Queen, Vermouth, Xerox, Yellow, Ganapati, Wonderful, Honesty, Mission.', style: 'tiles', targetKeys: l18TargetKeys, patterns: l18Patterns[7] }),
      makeLevel({ levelNumber: 9, title: 'Play: Shift Mastery Drop Game', step: 'play', stepNumber: 4, focusKeys: ['A', 'M', 'T', 'W', 'S', 'O', 'N', 'D', 'G', 'L', 'B', 'H', 'R', 'C', 'I', 'J'], guideHint: 'Rapid drop: type falling capitalized proper nouns before landing.', style: 'falling-game', targetKeys: l18TargetKeys, patterns: l18Patterns[8] }),
      makeLevel({ levelNumber: 10, title: 'GCC Lesson 7 Mastery Review', step: 'section-review', stepNumber: 5, focusKeys: ['T', 'h', 'e', 'q', 'u', 'i', 'c', 'k', 'b', 'r', 'o', 'w', 'n', 'f', 'x', 'j', 'm', 'p', 's', 'v', 't', 'l', 'a', 'z', 'y', 'd', 'g', '.'], guideHint: 'Type the complete 26-letter pangram smoothly: The quick brown fox jumps over the lazy little dog.', style: 'tiles', targetKeys: l18TargetKeys, patterns: l18Patterns[9] })
    ]
  };

  // Lesson 19: Proverbs & Examination Passages
  const l19Ex9Text = 'He came to me yesterday. He brought pens, pencil, books and bags with him. Did you see him? I did not. What a wonderful boy he was! He was nice.';
  const l19Ex9Chars = Array.from(new Set(l19Ex9Text));
  const l19Prov1To5 = 'Laws die, books never. Every man has his price. The belly teaches all arts. Honesty is the best policy. Diet cures more than a doctor.';
  const l19Prov6To10 = 'Rome was not built in a day. Common sense is not a common. Empty vessels make much noise. A beggar can never be bankrupt. Every cloud has a silver lining.';
  const l19Prov11To20 = 'Without labour nothing prospers. Cracked bell can never sound well. The best sauce for food is always hunger. Typewriter was invented by Henry Mill. The mob has many heads, but no brains. In quarreling the truth is always lost. In every art, it is good to have a master. One enemy can do more harm than ten friends. A soldier is the man who is trained to die. There is no room for two kings in one country.';
  const l19Prov21To30 = 'Every man is the architect of his own fortune. Hope for the best, but prepare for the worst. The paleness of the pilot is a sign of a storm. A blind man will not thank you for a looking-glass. When all men say you are an ass, it is time to bray. Where an opinion is general, it is usually correct. Assassination has never changed the history of the world. The eyes believe themselves; the ears believe other people. The best physicians are Dr. Diet, Dr. Quiet and Dr. Merry man. Early to bed, early to rise, makes a man healthy, wealthy and wise.';
  const l19ExamPara1 = 'Of all things desired by man, peace of mind is the most important. Neither health nor wealth, neither fame nor can status be a substitute for this most valuable asset. Many people are apparently in good health and yet they feel miserable because their mind is not at peace. A man may accumulate an immense fortune but, in the absence of mental peace, he cannot enjoy it. Yoga exercises solve this problem.';
  const l19ExamPara2 = 'Living is an art. It is the most complicated art as it based upon the scientific application of the good principles of living, which govern the behavior and attitude of a human being. Life has various aims for various people, to some it is just empty dream, to others it is zeal, pleasure and duty. Some live for enjoyment. They would like to ear, drink and be merry without caring for tomorrow, which they think may not come. For them, life is not a serious journey through years. In actual life, however, there are very few people who can themselves enjoy so easily, for life is not just a bed of roses, it has many thorns around.';

  const l19Patterns = [
    splitTextInto8Chunks(l19Ex9Text),
    splitTextInto8Chunks(l19Ex9Text),
    splitTextInto8Chunks(l19Prov1To5),
    splitTextInto8Chunks('Laws die, books never. Honesty is the best policy.'),
    splitTextInto8Chunks(l19Prov6To10),
    splitTextInto8Chunks(l19Prov11To20),
    splitTextInto8Chunks(l19Prov21To30),
    splitTextInto8Chunks(l19ExamPara1),
    splitTextInto8Chunks('Peace of mind is important. Living is an art.'),
    splitTextInto8Chunks(l19ExamPara2)
  ];
  const l19TargetKeys = extractAllChars(l19Patterns);

  const lesson19: Lesson = {
    id: 19,
    title: 'GCC Lesson 8: Proverbs & Exam Passages',
    section: 'GCC TBC Drills',
    keysLabel: 'Proverbs • Passages • Speed',
    description: 'Punctuation spacing rules, paragraph flow (Ex 9), all 30 classic MSBTE proverbs (Ex 10), and official speed passages.',
    levels: [
      makeLevel({ levelNumber: 1, title: 'Learn Exercise 9 Paragraph', step: 'learn', stepNumber: 1, focusKeys: l19Ex9Chars, guideHint: 'Type Exercise 9 with clean punctuation: period, question mark, and exclamation.', style: 'tiles', targetKeys: l19TargetKeys, patterns: l19Patterns[0] }),
      makeLevel({ levelNumber: 2, title: 'Review Exercise 9 Paragraph Flow', step: 'review', stepNumber: 2, focusKeys: l19Ex9Chars, guideHint: 'Repeat Exercise 9 paragraph cleanly without looking down.', style: 'tiles', targetKeys: l19TargetKeys, patterns: l19Patterns[1] }),
      makeLevel({ levelNumber: 3, title: 'Practice MSBTE Proverbs 1 to 5', step: 'practice', stepNumber: 3, focusKeys: Array.from(new Set(l19Prov1To5)), guideHint: 'Type Proverbs 1–5: Laws die, books never • Honesty is the best policy • Diet cures more than a doctor.', style: 'tiles', targetKeys: l19TargetKeys, patterns: l19Patterns[2] }),
      makeLevel({ levelNumber: 4, title: 'Play: Falling Sentences Speed Game', step: 'play', stepNumber: 4, focusKeys: ['L', 'a', 'w', 's', 'd', 'i', 'e', ',', 'b', 'o', 'k', 'n', 'v', 'r', '.'], guideHint: 'Catch falling proverb words before they reach the ground.', style: 'falling-game', targetKeys: l19TargetKeys, patterns: l19Patterns[3] }),
      makeLevel({ levelNumber: 5, title: 'Proverbs 6 to 10 Checkpoint', step: 'section-review', stepNumber: 5, focusKeys: Array.from(new Set(l19Prov6To10)), guideHint: 'Type Proverbs 6–10: Rome was not built in a day • Every cloud has a silver lining.', style: 'tiles', targetKeys: l19TargetKeys, patterns: l19Patterns[4] }),
      makeLevel({ levelNumber: 6, title: 'Learn MSBTE Proverbs 11 to 20', step: 'learn', stepNumber: 1, focusKeys: Array.from(new Set(l19Prov11To20)), guideHint: 'Type Proverbs 11–20: Typewriter was invented by Henry Mill • In every art, it is good to have a master.', style: 'tiles', targetKeys: l19TargetKeys, patterns: l19Patterns[5] }),
      makeLevel({ levelNumber: 7, title: 'Review MSBTE Proverbs 21 to 30', step: 'review', stepNumber: 2, focusKeys: Array.from(new Set(l19Prov21To30)), guideHint: 'Repeat Proverbs 21–30: Every man is the architect of his own fortune • Early to bed, early to rise.', style: 'tiles', targetKeys: l19TargetKeys, patterns: l19Patterns[6] }),
      makeLevel({ levelNumber: 8, title: 'Practice MSBTE Speed Passage 1', step: 'practice', stepNumber: 3, focusKeys: Array.from(new Set(l19ExamPara1)), guideHint: 'Type official MSBTE speed test passage: Peace of Mind.', style: 'tiles', targetKeys: l19TargetKeys, patterns: l19Patterns[7] }),
      makeLevel({ levelNumber: 9, title: 'Play: Final Examination Speed Drop', step: 'play', stepNumber: 4, focusKeys: ['P', 'e', 'a', 'c', 'o', 'f', 'm', 'i', 'n', 'd', 'L', 'v', 'g', 's', 't', '.'], guideHint: 'Catch falling speed test sentences before landing.', style: 'falling-game', targetKeys: l19TargetKeys, patterns: l19Patterns[8] }),
      makeLevel({ levelNumber: 10, title: 'GCC Lesson 8 Mastery: Living is an Art', step: 'section-review', stepNumber: 5, focusKeys: Array.from(new Set(l19ExamPara2)), guideHint: 'Final speed test passage run: Living is an Art (MSBTE Speed Standard).', style: 'tiles', targetKeys: l19TargetKeys, patterns: l19Patterns[9] })
    ]
  };

  return [lesson12, lesson13, lesson14, lesson15, lesson16, lesson17, lesson18, lesson19];
})();

export const LESSONS: Lesson[] = (() => {
  const cumulativeUnlocked = new Set<string>([' ']);
  const coreLessons = LESSON_BLUEPRINTS.map((bp) => {
    const prior = Array.from(cumulativeUnlocked);
    const levels = buildLessonLevels(bp, prior);
    for (const k of bp.primaryKeys) {
      cumulativeUnlocked.add(k);
    }
    return {
      id: bp.id,
      title: bp.title,
      section: bp.section,
      keysLabel: bp.keysLabel,
      description: bp.description,
      levels
    };
  });
  return [...coreLessons, ...GCC_LESSONS];
})();

// Helper to generate a targeted drill for troubled keys
export function generateTroubledKeyDrill(troubledKeys: Record<string, number>): Lesson {
  const aggregated = new Map<string, number>();

  for (const [rawKey, count] of Object.entries(troubledKeys)) {
    if (rawKey.length !== 1 || rawKey === ' ' || rawKey === '\n' || count <= 0) continue;
    const norm = rawKey >= 'A' && rawKey <= 'Z' ? rawKey.toLowerCase() : rawKey;
    if (norm >= '!' && norm <= '~') {
      aggregated.set(norm, (aggregated.get(norm) || 0) + count);
    }
  }

  const focusKeys = Array.from(aggregated.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => k)
    .slice(0, 4);

  if (focusKeys.length === 0) {
    focusKeys.push('j', 'f', 'k', 'd');
  }

  const fillers = ['j', 'f', 'k', 'd'].filter((k) => !focusKeys.includes(k));
  const padded = [...focusKeys, ...fillers].slice(0, 4);
  const [k1, k2, k3, k4] = padded;

  const displayFocus = focusKeys
    .map((k) => (k >= 'a' && k <= 'z' ? k.toUpperCase() : k))
    .join(', ');

  const basePatterns = [
    `${k1}${k1}${k1} ${k2}${k2}${k2}`,
    `${k3}${k3}${k3} ${k4}${k4}${k4}`,
    `${k1}${k2} ${k3}${k4} ${k1}${k3}`,
    `${k2}${k4} ${k1}${k4} ${k2}${k3}`
  ];

  return {
    id: 999,
    title: `Weak Keys Practice (${displayFocus})`,
    section: 'Custom Drills',
    keysLabel: displayFocus,
    description: 'Targeted practice to eliminate errors on keys you struggled with.',
    levels: [
      makeLevel({
        levelNumber: 1,
        title: `Focus Drill (${displayFocus})`,
        step: 'practice',
        stepNumber: 3,
        focusKeys,
        guideHint: `Target weak keys cleanly: ${displayFocus}.`,
        style: 'tiles',
        targetKeys: focusKeys,
        patterns: basePatterns
      })
    ]
  };
}
