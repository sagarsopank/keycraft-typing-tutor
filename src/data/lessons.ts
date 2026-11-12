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

export const LESSONS: Lesson[] = (() => {
  const cumulativeUnlocked = new Set<string>([' ']);
  return LESSON_BLUEPRINTS.map((bp) => {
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
})();

export const CURRICULUM_SECTIONS: CurriculumSection[] = [
  'Starting Out',
  'Reaching Out',
  'The Home Stretch'
];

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
