import { calculateTypingMetrics } from './typingLogic';

/**
 * Original curated pool of common everyday English words balanced across
 * home, top, and bottom keyboard rows for 60-second speed benchmarks.
 */
export const SPEED_TEST_WORD_POOL: ReadonlyArray<string> = [
  'about', 'above', 'across', 'action', 'active', 'actual', 'after', 'again', 'agree', 'ahead',
  'allow', 'almost', 'alone', 'along', 'already', 'always', 'among', 'anchor', 'angle', 'answer',
  'appear', 'apple', 'april', 'area', 'around', 'arrive', 'artist', 'aspect', 'autumn', 'awake',
  'balance', 'basket', 'beach', 'became', 'because', 'become', 'before', 'begin', 'behind', 'believe',
  'below', 'bench', 'better', 'beyond', 'blank', 'bloom', 'board', 'branch', 'brave', 'bread',
  'breeze', 'bridge', 'bright', 'bring', 'broad', 'broken', 'bronze', 'brown', 'brush', 'build',
  'calm', 'camera', 'candle', 'canvas', 'careful', 'carry', 'castle', 'center', 'chair', 'chalk',
  'chance', 'change', 'chapter', 'chart', 'check', 'choose', 'circle', 'city', 'clean', 'clear',
  'climb', 'clock', 'close', 'cloud', 'coast', 'coffee', 'color', 'column', 'come', 'common',
  'compass', 'corner', 'could', 'count', 'course', 'cover', 'craft', 'create', 'creek', 'crisp',
  'cross', 'crowd', 'crown', 'curve', 'cycle', 'daily', 'dance', 'dawn', 'decide', 'deep',
  'design', 'detail', 'direct', 'door', 'double', 'draft', 'dream', 'drift', 'drive', 'early',
  'earth', 'east', 'echo', 'edge', 'effort', 'eight', 'empty', 'energy', 'engine', 'enjoy',
  'enough', 'enter', 'equal', 'even', 'evening', 'event', 'every', 'exact', 'extra', 'fabric',
  'factor', 'faint', 'fair', 'family', 'famous', 'farther', 'fast', 'feather', 'field', 'figure',
  'filter', 'final', 'find', 'finger', 'finish', 'first', 'flame', 'flash', 'flight', 'float',
  'floor', 'flower', 'focus', 'follow', 'forest', 'forget', 'form', 'forward', 'frame', 'fresh',
  'friend', 'front', 'fruit', 'future', 'garden', 'gather', 'gentle', 'glass', 'globe', 'grain',
  'grand', 'grant', 'graph', 'grass', 'great', 'green', 'ground', 'group', 'growth', 'guide',
  'habit', 'hammer', 'handle', 'happen', 'harbor', 'harvest', 'heart', 'heavy', 'height', 'hello',
  'help', 'hidden', 'higher', 'history', 'hollow', 'honest', 'horizon', 'house', 'human', 'humble',
  'idea', 'image', 'impact', 'improve', 'index', 'inside', 'island', 'ivory', 'jacket', 'journey',
  'judge', 'keep', 'kettle', 'keyboard', 'kind', 'kitchen', 'known', 'ladder', 'lake', 'lamp',
  'landing', 'lantern', 'large', 'later', 'laugh', 'launch', 'layer', 'learn', 'leave', 'lemon',
  'length', 'lesson', 'letter', 'level', 'light', 'limit', 'linen', 'listen', 'little', 'local',
  'logic', 'long', 'look', 'loose', 'lucky', 'lunch', 'machine', 'magic', 'major', 'maker',
  'manage', 'manner', 'maple', 'marble', 'margin', 'market', 'master', 'match', 'matter', 'meadow',
  'measure', 'memory', 'mental', 'method', 'middle', 'might', 'mild', 'mind', 'minute', 'mirror',
  'mobile', 'model', 'modern', 'moment', 'month', 'morning', 'motion', 'mount', 'music', 'narrow',
  'nature', 'nearby', 'nearly', 'neat', 'needle', 'never', 'night', 'noble', 'noise', 'normal',
  'north', 'noted', 'notice', 'number', 'object', 'ocean', 'offer', 'often', 'olive', 'open',
  'orange', 'order', 'other', 'outer', 'outline', 'owner', 'pace', 'paddle', 'page', 'paint',
  'pair', 'panel', 'paper', 'park', 'part', 'path', 'pattern', 'pause', 'peace', 'pearl',
  'pencil', 'people', 'perfect', 'person', 'petal', 'phrase', 'piano', 'picture', 'piece', 'pilot',
  'pine', 'place', 'plain', 'plan', 'plane', 'planet', 'plant', 'plate', 'play', 'please',
  'pocket', 'point', 'polish', 'pond', 'portal', 'post', 'power', 'practice', 'press', 'pretty',
  'price', 'print', 'prism', 'prompt', 'proper', 'proud', 'prove', 'public', 'pulse', 'pure',
  'puzzle', 'quick', 'quiet', 'radio', 'rain', 'raise', 'range', 'rapid', 'reach', 'react',
  'read', 'ready', 'reason', 'record', 'reed', 'reflect', 'region', 'relax', 'remain', 'repeat',
  'reply', 'report', 'rest', 'result', 'return', 'rhythm', 'ribbon', 'ridge', 'right', 'ring',
  'river', 'road', 'rock', 'roll', 'roof', 'room', 'round', 'route', 'royal', 'ruler',
  'rush', 'safe', 'sail', 'salt', 'sample', 'sand', 'save', 'scale', 'scene', 'school',
  'score', 'screen', 'script', 'search', 'season', 'second', 'secret', 'seed', 'seem', 'select',
  'sense', 'series', 'serve', 'settle', 'seven', 'shade', 'shadow', 'shape', 'share', 'sharp',
  'sheet', 'shelf', 'shell', 'shift', 'shine', 'ship', 'shore', 'short', 'should', 'show',
  'side', 'sight', 'signal', 'silent', 'silver', 'simple', 'since', 'single', 'skill', 'sky',
  'sleep', 'slice', 'slide', 'small', 'smart', 'smile', 'smooth', 'snow', 'soft', 'solid',
  'solve', 'some', 'song', 'soon', 'sound', 'source', 'south', 'space', 'spark', 'speak',
  'speed', 'spell', 'spend', 'spirit', 'split', 'spoken', 'spring', 'square', 'stable', 'stage',
  'stair', 'stamp', 'stand', 'star', 'start', 'state', 'steady', 'steam', 'steel', 'step',
  'still', 'stone', 'store', 'storm', 'story', 'stream', 'street', 'strong', 'study', 'style',
  'sugar', 'summer', 'summit', 'sun', 'supply', 'sure', 'surface', 'sweet', 'swift', 'switch',
  'table', 'tailor', 'take', 'talent', 'talk', 'target', 'task', 'taste', 'teach', 'team',
  'temple', 'tempo', 'thank', 'their', 'theme', 'there', 'these', 'thick', 'thing', 'think',
  'third', 'though', 'thread', 'three', 'thrive', 'through', 'thumb', 'tide', 'timber', 'time',
  'today', 'together', 'tone', 'tool', 'topic', 'total', 'touch', 'tower', 'trace', 'track',
  'trade', 'trail', 'train', 'travel', 'tree', 'trend', 'trial', 'trick', 'trim', 'true',
  'trust', 'truth', 'tune', 'turn', 'twice', 'under', 'unit', 'until', 'upper', 'urban',
  'useful', 'usual', 'valley', 'value', 'velvet', 'verify', 'vessel', 'view', 'village', 'violet',
  'visit', 'voice', 'volume', 'wait', 'walk', 'wall', 'wander', 'warm', 'watch', 'water',
  'wave', 'weather', 'weave', 'week', 'weight', 'welcome', 'west', 'wheel', 'where', 'while',
  'white', 'whole', 'wide', 'width', 'willow', 'wind', 'window', 'winter', 'wire', 'wisdom',
  'wise', 'wish', 'with', 'wonder', 'wood', 'word', 'work', 'world', 'worth', 'write',
  'yellow', 'yield', 'young', 'zephyr', 'zone'
];

const PUNCTUATION_MARKS = [',', '.', ';', '?'];

export function generateSpeedTestWords(
  count = 160,
  options?: { punctuation?: boolean; rng?: () => number }
): string[] {
  const rng = options?.rng ?? Math.random;
  const punctuation = Boolean(options?.punctuation);
  const words: string[] = [];

  for (let i = 0; i < count; i++) {
    const idx = Math.floor(rng() * SPEED_TEST_WORD_POOL.length) % SPEED_TEST_WORD_POOL.length;
    let word = SPEED_TEST_WORD_POOL[idx];

    if (punctuation) {
      if (i === 0 || (i > 1 && words[i - 1].endsWith('.')) || (i > 1 && words[i - 1].endsWith('?'))) {
        word = word[0].toUpperCase() + word.slice(1);
      } else if (i % 7 === 6) {
        const mark = PUNCTUATION_MARKS[i % PUNCTUATION_MARKS.length];
        word = `${word}${mark}`;
      }
    }

    words.push(word);
  }

  return words;
}

export interface SpeedTestScoreSummary {
  wpm: number;
  rawWpm: number;
  cpm: number;
  accuracy: number;
  mistakes: number;
  correctWords: number;
  mistypedWords: number;
  correctChars: number;
  totalKeystrokes: number;
  tierLabel: string;
  tierHint: string;
}

export function getSpeedTier(wpm: number): { label: string; hint: string } {
  if (wpm >= 85) {
    return {
      label: 'Apex Speed',
      hint: 'Elite touch-typing fluency. You move faster than most experienced writers.'
    };
  }
  if (wpm >= 65) {
    return {
      label: 'Rapid Typist',
      hint: 'Fast and effortless rhythm ideal for heavy daily writing or engineering.'
    };
  }
  if (wpm >= 45) {
    return {
      label: 'Fluent Flow',
      hint: 'Above everyday conversational typing speed with strong control.'
    };
  }
  if (wpm >= 30) {
    return {
      label: 'Steady Rhythm',
      hint: 'Good foundational control. Keep fingers light on the home row to break 45+ WPM.'
    };
  }
  return {
    label: 'Building Pace',
    hint: 'Focus on clean accuracy without looking down—speed follows naturally.'
  };
}

export function evaluateSpeedTestWords(params: {
  committedWords: ReadonlyArray<string>;
  targetWords: ReadonlyArray<string>;
  activeTyped: string;
  totalKeystrokes: number;
  errorCount: number;
  elapsedSeconds: number;
}): SpeedTestScoreSummary {
  const { committedWords, targetWords, activeTyped, totalKeystrokes, errorCount, elapsedSeconds } = params;

  let correctWords = 0;
  let mistypedWords = 0;
  let correctChars = 0;

  for (let i = 0; i < committedWords.length; i++) {
    const typed = committedWords[i];
    const target = targetWords[i] ?? '';
    if (typed === target) {
      correctWords++;
      correctChars += target.length + 1; // word + separating space
    } else {
      mistypedWords++;
    }
  }

  // Count matching prefix chars of currently active word (so live WPM updates smoothly mid-word)
  const activeTarget = targetWords[committedWords.length] ?? '';
  if (activeTyped && activeTarget.startsWith(activeTyped)) {
    correctChars += activeTyped.length;
  }

  const safeElapsed = Math.max(0.5, elapsedSeconds);
  const effectiveForMetrics = elapsedSeconds > 0 ? elapsedSeconds : 0;
  const { wpm, rawWpm, accuracy } = calculateTypingMetrics(
    correctChars,
    totalKeystrokes,
    errorCount,
    effectiveForMetrics
  );
  const cpm = elapsedSeconds > 0 ? Math.max(0, Math.round((correctChars / safeElapsed) * 60)) : 0;
  const tier = getSpeedTier(wpm);

  return {
    wpm,
    rawWpm,
    cpm,
    accuracy,
    mistakes: errorCount,
    correctWords,
    mistypedWords,
    correctChars,
    totalKeystrokes,
    tierLabel: tier.label,
    tierHint: tier.hint
  };
}
