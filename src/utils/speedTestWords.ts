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

export interface SpeedTestPassageSnippet {
  id: string;
  topic: string;
  lines: string;
}

export const SPEED_TEST_PASSAGES: ReadonlyArray<SpeedTestPassageSnippet> = [
  {
    id: 'harbor-morning',
    topic: 'Harbor Morning',
    lines: 'Calm water mirrors the lantern glow along the stone dock before sunrise. Crates of fresh citrus, rope coils, and warm bread move quietly between wooden hulls while gulls circle above the quiet harbor wall.'
  },
  {
    id: 'studio-desk',
    topic: 'Studio Desk',
    lines: 'Clean tools arranged within easy reach save minutes of hesitation on every task. A balanced desk keeps the mind steady, letting each sentence flow smoothly from thought to screen without unnecessary clutter.'
  },
  {
    id: 'night-train',
    topic: 'Night Train',
    lines: 'Soft yellow lamps trace the valley fields as the evening express climbs past sleeping towns. Inside the quiet carriage, pages turn steadily while rain taps a gentle rhythm across the dark glass windows.'
  },
  {
    id: 'bakery-oven',
    topic: 'Bakery Oven',
    lines: 'Golden crusts crackle softly as fresh trays slide onto maple racks near the front window. Early commuters pause on the sidewalk, pulled inside by toasted sesame aroma and steam rising from dark roast cups.'
  },
  {
    id: 'code-review',
    topic: 'Code Review',
    lines: 'Clear function names explain intent long before a reader inspects a single conditional branch. When modules remain small and focused, teams locate subtle edge cases fast and ship confident updates.'
  },
  {
    id: 'mountain-pass',
    topic: 'Mountain Pass',
    lines: 'Crisp thin air clears away the valley fog as hikers round the final granite switchback. Below the ridge, silver streams wind through pine groves toward small wooden bridges far down in the canyon.'
  },
  {
    id: 'bicycle-repair',
    topic: 'Bicycle Repair',
    lines: 'Careful tuning turns a noisy chain into silent momentum on open pavement. Checking tire pressure, cable tension, and true wheel alignment takes five minutes in the garage and rewards every mile ahead.'
  },
  {
    id: 'old-bookshop',
    topic: 'Old Bookshop',
    lines: 'Narrow cedar shelves lean softly beneath decades of field guides, maps, and stitched leather novels. Light slants across dusty floorboards, illuminating handwritten notes tucked inside forgotten bookmarks.'
  },
  {
    id: 'rain-on-slate',
    topic: 'Rain on Slate',
    lines: 'Steady afternoon showers cool the courtyard flagstones after a humid summer morning. Leaves glisten along the brick wall while sparrows gather under wide eaves to wait out the passing cloudburst.'
  },
  {
    id: 'observatory',
    topic: 'Observatory',
    lines: 'High above the town lights, the brass dome rotates silently toward an eastern cluster of faint stars. Patient observers log coordinates cleanly, comparing clear exposures captured hours apart across calm winter skies.'
  },
  {
    id: 'ferry-crossing',
    topic: 'Ferry Crossing',
    lines: 'Deep engine hums vibrate softly through the oak benches as the morning ferry leaves the slip. Passengers lean along the brass railing to watch mist lift off green islands dotted with pine trees.'
  },
  {
    id: 'music-practice',
    topic: 'Music Practice',
    lines: 'Practicing difficult scales at half tempo builds finger independence far faster than rushing through mistakes. Smooth timing returns naturally once every transition feels relaxed and unforced.'
  },
  {
    id: 'desert-dawn',
    topic: 'Desert Dawn',
    lines: 'Pale rose light spreads slowly across red sandstone arches before heat shimmers above the trail. Cool night breezes linger inside shallow canyons where dry grass bends cleanly toward the rising sun.'
  },
  {
    id: 'garden-pond',
    topic: 'Garden Pond',
    lines: 'Dragonflies skim bright petals floating on dark still water beside moss covered stones. A wooden bench sits under willow branches, offering quiet shade while distant church bells mark the noon hour.'
  },
  {
    id: 'hardware-bench',
    topic: 'Hardware Bench',
    lines: 'Labeling small brass screws by length prevents long searches halfway through a repair project. Patient builders test each joint twice with a square ruler before driving the final fastener into oak.'
  },
  {
    id: 'autumn-market',
    topic: 'Autumn Market',
    lines: 'Woven baskets brim with crisp apples, purple figs, and bundled thyme along the gravel square. Canvas awnings snap lightly in cool wind while shoppers trade recipes beside stacks of warm squash.'
  },
  {
    id: 'library-quiet',
    topic: 'Library Quiet',
    lines: 'Tall oak tables reflect warm green reading lamps across the silent reference hall. Soft footsteps fade over thick wool runners as students compare pages, check indexes, and outline neat summaries.'
  },
  {
    id: 'pottery-wheel',
    topic: 'Pottery Wheel',
    lines: 'Wet stoneware spins cleanly between steady palms while subtle pressure lifts thin balanced walls. Patience at the center keeps every bowl even from heavy base to smooth curved rim.'
  },
  {
    id: 'lighthouse-log',
    topic: 'Lighthouse Log',
    lines: 'Clear beam intervals guide cargo ships safely around granite reefs along the stormy cape. Inside the painted stone tower, glass lenses gleam cleanly beside neat weather ledgers kept for sixty years.'
  },
  {
    id: 'map-drafting',
    topic: 'Map Drafting',
    lines: 'Contour lines pack closely wherever steep cliffs rise above winding river valleys. Fine pen strokes separate dirt tracks from paved highways so travelers read elevation changes at a single glance.'
  },
  {
    id: 'morning-sprint',
    topic: 'Morning Sprint',
    lines: 'Short focused sprints train smooth finger rhythm without fatiguing your wrists or shoulders. Keep your eyes two words ahead of the cursor so both hands prepare the next chord seamlessly.'
  },
  {
    id: 'jazz-quartet',
    topic: 'Jazz Quartet',
    lines: 'Warm upright bass lines lock behind brushed snare patterns inside the small basement club. Trumpets trade playful phrases while attentive listeners nod smoothly to the swinging acoustic tempo.'
  },
  {
    id: 'bridge-walk',
    topic: 'Bridge Walk',
    lines: 'Steel cables frame orange clouds above the wide river as evening traffic hums below the walkway. Cool wind carries salt air inland while tugboats push barges smoothly under tall concrete arches.'
  },
  {
    id: 'clockmaker',
    topic: 'Clockmaker',
    lines: 'Tiny steel gears mesh without friction only after dried oil leaves every jewel bearing. Under a bright magnifier, tweezers place hairspring coils gently until balanced ticks resume across the bench.'
  },
  {
    id: 'campus-path',
    topic: 'Campus Path',
    lines: 'Brick walkways cross wide green lawns shaded by mature maple and beech canopies. Bicycles glide past stone arches while friends share warm tea outside open hall steps between afternoon lectures.'
  },
  {
    id: 'greenhouse',
    topic: 'Greenhouse',
    lines: 'Glass panes hold gentle warmth over rows of basil, mint, and silver lavender seedlings. Fine water mist settles cleanly onto broad leaves while sparrows tap softly against sunny roof vents.'
  },
  {
    id: 'mail-route',
    topic: 'Mail Route',
    lines: 'Sorted bundles rest neatly inside canvas satchels as the morning carrier climbs terraced hill steps. Familiar dogs wag beside painted gates while crisp envelopes drop smoothly through brass mail slots.'
  },
  {
    id: 'summit-camp',
    topic: 'Summit Camp',
    lines: 'Canvas tents glow like amber lanterns below sharp silhouettes of high snow ridges at dusk. Warm broth simmers quietly over camp stoves while stars pierce clear frost air far above treeline.'
  },
  {
    id: 'paper-mill',
    topic: 'Paper Mill',
    lines: 'Fine cotton fibers settle onto brass mesh screens before heavy felt rollers press away moisture. Crisp cream sheets dry cleanly along wooden lofts ready for sketchbooks, letters, and archival prints.'
  },
  {
    id: 'river-kayaks',
    topic: 'River Kayaks',
    lines: 'Smooth paddle strokes glide twin hulls past mossy boulders in clear shallow currents. Herons lift silently from tall reeds ahead, skimming low water until the gravel bend curves out of sight.'
  },
  {
    id: 'kitchen-prep',
    topic: 'Kitchen Prep',
    lines: 'Diced onions, garlic cloves, and bright herbs wait in small glass bowls beside the heavy cast skillet. Organizing ingredients beforehand keeps busy weeknight cooking calm, quick, and clean.'
  },
  {
    id: 'acoustic-room',
    topic: 'Acoustic Room',
    lines: 'Slatted timber panels scatter sharp echoes so spoken voices sound warm and clear across the hall. Even quiet whispers travel cleanly toward back rows without straining the speaker.'
  }
];

function stripPunctuationToWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function generateSpeedTestLines(options?: {
  targetWordCount?: number;
  punctuation?: boolean;
  recentIds?: ReadonlyArray<string>;
  rng?: () => number;
}): { words: string[]; leadPassageId: string; leadTopic: string } {
  const targetWordCount = options?.targetWordCount ?? 190;
  const punctuation = Boolean(options?.punctuation);
  const recentSet = new Set(options?.recentIds ?? []);
  const rng = options?.rng ?? Math.random;

  const pool = [...SPEED_TEST_PASSAGES];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1)) % (i + 1);
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }

  // Ensure leading passage differs from recent selections when possible
  const freshIndex = pool.findIndex((item) => !recentSet.has(item.id));
  if (freshIndex > 0) {
    const [picked] = pool.splice(freshIndex, 1);
    pool.unshift(picked);
  }

  const lead = pool[0];
  const words: string[] = [];
  let idx = 0;

  while (words.length < targetWordCount) {
    const snippet = pool[idx % pool.length];
    const tokens = punctuation
      ? snippet.lines.trim().split(/\s+/).filter(Boolean)
      : stripPunctuationToWords(snippet.lines);
    words.push(...tokens);
    idx++;
  }

  return {
    words,
    leadPassageId: lead.id,
    leadTopic: lead.topic
  };
}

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
