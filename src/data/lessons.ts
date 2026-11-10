import { CurriculumSection, Lesson, LessonLevel } from '../types';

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

function buildLessonLevels(bp: LessonBlueprint): LessonLevel[] {
  const [k1, k2, k3] = bp.primaryKeys;
  const thirdKey = k3 ?? bp.anchorKeys[0] ?? ' ';
  const a1 = bp.anchorKeys[0] ?? k1;
  const a2 = bp.anchorKeys[1] ?? k2;
  const isSpaceThird = thirdKey === ' ';
  const isEnterSecond = k2 === '\n';

  // Level 1 (Tiles): First key focus — opens with 8 identical tiles (Screenshot 1 style)
  const l1Base = [
    k1.repeat(8),
    k1.repeat(8),
    `${k1.repeat(7)}${k2}`,
    `${k1.repeat(4)}${k2}${k1.repeat(3)}`,
    `${k1.repeat(3)}${k2}${k1.repeat(3)}${k2}`,
    `${k1}${k1}${k2}${k1}${k1}${k2}${k1}${k1}`
  ];
  const l1Lines = buildChunksFromList(l1Base, 24);
  const l1Repeat = buildChunksFromList(l1Base.slice(2), 10);

  // Level 2 (Tiles): Second key focus & alternation (Screenshot 2 style)
  const l2Base = isEnterSecond
    ? [
        `${k1}${k1}${k1}\n${k1}${k1}${k1}\n`,
        `${k1}${k1}\n${k1}${k1}\n${k1}\n`,
        `${k1}\n${k1}\n${k1}\n${k1}\n`,
        `${a1}${k1}\n${a2}${k1}\n${k1}\n`
      ]
    : [
        `${k2}${k2}${k2}${k1}${k2}${k2}${k2}${k1}`,
        `${k2.repeat(4)}${k1.repeat(4)}`,
        `${k2}${k2}${k1}${k2}${k2}${k1}${k2}${k1}`,
        `${k1}${k2}${k1}${k2}${k1}${k2}${k1}${k2}`,
        `${k2}${k1}${k2}${k2}${k1}${k2}${k1}${k1}`
      ];
  const l2Lines = buildChunksFromList(l2Base, 24);
  const l2Repeat = buildChunksFromList(l2Base, 10);

  // Level 3 (Column Drop): Screenshot 3 style — starts with k1, k2, k2, k1 in the 4 lanes
  const l3Base = [
    `${k1}${k2}${k2}${k1}${k2}${k1}${k2}${k1}`,
    `${k2}${k1}${k1}${k2}${k1}${k2}${k1}${k2}`,
    `${k1}${k1}${k2}${k2}${k1}${k2}${k1}${k2}`,
    `${k2}${k2}${k1}${k1}${k2}${k1}${k2}${k1}`
  ];
  const l3Lines = buildChunksFromList(l3Base, 24);
  const l3Repeat = buildChunksFromList(l3Base, 10);

  // Level 4 (Tiles): Introduce 3rd key (or Space/anchor blend for 2-key lessons)
  const l4Base = isSpaceThird
    ? [
        `${k1}${k2} ${k1}${k2} ${k1}${k2}`,
        `${k1}${k1} ${k2}${k2} ${k1}${k2}`,
        `${k1} ${k2} ${k1} ${k2} `,
        `${k2}${k1} ${k1}${k2} ${k2}${k1}`
      ]
    : [
        `${thirdKey.repeat(4)}${k1}${k2}${thirdKey}${thirdKey}`,
        `${thirdKey}${thirdKey} ${thirdKey}${thirdKey} ${k1}${k2}`,
        `${k1}${thirdKey} ${k2}${thirdKey} ${k1}${k2}`,
        `${thirdKey}${k1}${k2} ${thirdKey}${k2}${k1}`
      ];
  const l4Lines = buildChunksFromList(l4Base, 24);
  const l4Repeat = buildChunksFromList(l4Base, 10);

  // Level 5 (Column Drop): All target keys of the lesson
  const l5Base = isSpaceThird
    ? [
        `${k1}${k2} ${k2}${k1} ${k1}${k2}`,
        `${k1} ${k1}${k2} ${k2} ${k1}`,
        `${k2}${k1} ${k1} ${k2}${k1}`,
        `${k1}${k2}${k1} ${k2}${k1}${k2} `
      ]
    : [
        `${k1}${k2}${thirdKey}${k1}${k2}${thirdKey}${k1}${k2}`,
        `${thirdKey}${k2}${k1}${thirdKey}${k1}${k2}${thirdKey}${k1}`,
        `${k1}${thirdKey}${k2} ${k2}${thirdKey}${k1} `,
        `${k2}${k1}${thirdKey}${a1}${k1}${k2}${thirdKey}${a2}`
      ];
  const l5Lines = buildChunksFromList(l5Base, 24);
  const l5Repeat = buildChunksFromList(l5Base, 10);

  // Level 6 (Tiles): Double-tap & mirror rhythm drills
  const l6Base = isSpaceThird
    ? [
        `${k1}${k1} ${k2}${k2} ${k1}${k1}`,
        `${k2}${k2} ${k1}${k1} ${k2}${k2}`,
        `${k1}${k2}${k2} ${k2}${k1}${k1} `,
        `${k1}${k1}${k2} ${k2}${k2}${k1} `
      ]
    : [
        `${k1}${k1}${k2}${k2}${thirdKey}${thirdKey} ${k1}`,
        `${thirdKey}${thirdKey}${k2}${k2}${k1}${k1} ${k2}`,
        `${k1}${k2} ${k2}${thirdKey} ${thirdKey}${k1}`,
        `${a1}${k1} ${a2}${k2} ${a1}${thirdKey}`
      ];
  const l6Lines = buildChunksFromList(l6Base, 24);
  const l6Repeat = buildChunksFromList(l6Base, 10);

  // Level 7 (Column Drop): Cumulative review drop with anchor keys
  const l7Base = [
    `${k1}${a1}${k2}${a2}${thirdKey}${k1}${a1}${k2}`,
    `${a1}${k1}${a2}${k2}${k1}${thirdKey}${a2}${k2}`,
    `${k2}${k1}${thirdKey}${a1}${a2}${k2}${k1}${thirdKey}`,
    `${thirdKey}${a1}${k1}${a2}${k2}${k1}${thirdKey}${a1}`
  ];
  const l7Lines = buildChunksFromList(l7Base, 24);
  const l7Repeat = buildChunksFromList(l7Base, 10);

  // Level 8 (Tiles): Real words & natural syllable flows using unlocked keys
  const wordPatterns = bp.wordChunks.map(makeChunk);
  const l8Lines = buildChunksFromList(wordPatterns, 24);
  const l8Repeat = buildChunksFromList(wordPatterns, 10);

  // Level 9 (Column Drop): Fast reach & speed column drops
  const l9Base = [
    ...wordPatterns.slice(0, 3),
    `${k1}${thirdKey}${k2}${a1}${k2}${k1}${a2}${thirdKey}`,
    `${a2}${k2}${thirdKey}${k1}${a1}${thirdKey}${k1}${k2}`
  ];
  const l9Lines = buildChunksFromList(l9Base, 24);
  const l9Repeat = buildChunksFromList(l9Base, 10);

  // Level 10 (Tiles): Lesson mastery benchmark
  const l10Base = [
    ...wordPatterns,
    `${k1}${k2}${thirdKey} ${k2}${k1}${thirdKey} `,
    `${a1}${k1}${k2} ${a2}${thirdKey}${k1} `
  ];
  const l10Lines = buildChunksFromList(l10Base, 26);
  const l10Repeat = buildChunksFromList(l10Base, 10);

  return [
    {
      levelNumber: 1,
      title: `Learn ${k1.toUpperCase()} Key`,
      style: 'tiles',
      targetKeys: bp.primaryKeys,
      minDurationSeconds: 90,
      lines: l1Lines,
      repeatBlocks: l1Repeat
    },
    {
      levelNumber: 2,
      title: isEnterSecond
        ? 'Z & Enter Key Pairing'
        : `Learn ${k2 === ' ' ? 'Space' : k2.toUpperCase()} & ${k1.toUpperCase()}`,
      style: 'tiles',
      targetKeys: bp.primaryKeys,
      minDurationSeconds: 90,
      lines: l2Lines,
      repeatBlocks: l2Repeat
    },
    {
      levelNumber: 3,
      title: 'Column Key Drop Drill',
      style: 'column-drop',
      targetKeys: bp.primaryKeys,
      minDurationSeconds: 90,
      lines: l3Lines,
      repeatBlocks: l3Repeat
    },
    {
      levelNumber: 4,
      title: isSpaceThird ? 'Add Space Bar Rhythm' : `Add ${thirdKey.toUpperCase()} Key`,
      style: 'tiles',
      targetKeys: bp.primaryKeys,
      minDurationSeconds: 90,
      lines: l4Lines,
      repeatBlocks: l4Repeat
    },
    {
      levelNumber: 5,
      title: 'Full Key Column Drop',
      style: 'column-drop',
      targetKeys: bp.primaryKeys,
      minDurationSeconds: 90,
      lines: l5Lines,
      repeatBlocks: l5Repeat
    },
    {
      levelNumber: 6,
      title: 'Double-Tap Cadence',
      style: 'tiles',
      targetKeys: bp.primaryKeys,
      minDurationSeconds: 90,
      lines: l6Lines,
      repeatBlocks: l6Repeat
    },
    {
      levelNumber: 7,
      title: 'Cumulative Reach Drop',
      style: 'column-drop',
      targetKeys: bp.primaryKeys,
      minDurationSeconds: 90,
      lines: l7Lines,
      repeatBlocks: l7Repeat
    },
    {
      levelNumber: 8,
      title: 'Pattern & Word Flows',
      style: 'tiles',
      targetKeys: bp.primaryKeys,
      minDurationSeconds: 90,
      lines: l8Lines,
      repeatBlocks: l8Repeat
    },
    {
      levelNumber: 9,
      title: 'Speed Column Challenge',
      style: 'column-drop',
      targetKeys: bp.primaryKeys,
      minDurationSeconds: 90,
      lines: l9Lines,
      repeatBlocks: l9Repeat
    },
    {
      levelNumber: 10,
      title: 'Lesson Mastery Benchmark',
      style: 'tiles',
      targetKeys: bp.primaryKeys,
      minDurationSeconds: 90,
      lines: l10Lines,
      repeatBlocks: l10Repeat
    }
  ];
}

const LESSON_BLUEPRINTS: LessonBlueprint[] = [
  // Section 1: Starting Out
  {
    id: 1,
    title: 'J, F, and Space',
    section: 'Starting Out',
    keysLabel: 'J • F • Space',
    description: 'Anchor your index fingers on the home row bumps F and J with thumb Space rhythm.',
    primaryKeys: ['j', 'f', ' '],
    anchorKeys: ['j', 'f'],
    wordChunks: ['jf jf jf', 'jj ff jj', 'jff fjj ', 'f j f j ', 'jjf ffj ', 'fj jf fj']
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

export const LESSONS: Lesson[] = LESSON_BLUEPRINTS.map((bp) => ({
  id: bp.id,
  title: bp.title,
  section: bp.section,
  keysLabel: bp.keysLabel,
  description: bp.description,
  levels: buildLessonLevels(bp)
}));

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
      {
        levelNumber: 1,
        title: `Focus Drill (${displayFocus})`,
        style: 'tiles',
        targetKeys: focusKeys,
        minDurationSeconds: 90,
        lines: buildChunksFromList(basePatterns, 24),
        repeatBlocks: buildChunksFromList(basePatterns, 10)
      }
    ]
  };
}
