export type PassageCategory =
  | 'Everyday & Stories'
  | 'Tech & Engineering'
  | 'Science & Nature'
  | 'Career & Focus';

export type PassageDifficulty = 'Steady' | 'Balanced' | 'Challenge';

export interface TypingPassage {
  id: string;
  title: string;
  category: PassageCategory;
  difficulty: PassageDifficulty;
  estimatedWpmGoal: number;
  summary: string;
  paragraphs: ReadonlyArray<string>;
}

const RAW_PASSAGES: ReadonlyArray<TypingPassage> = [
  {
    id: 'harbour-morning',
    title: 'Morning at the Harbour Market',
    category: 'Everyday & Stories',
    difficulty: 'Steady',
    estimatedWpmGoal: 38,
    summary: 'Warm everyday prose focused on smooth letter transitions and natural spacing.',
    paragraphs: [
      'Before sunrise reaches the water, small wooden boats arrive along the stone pier with crates of fresh herbs, citrus, and roasted coffee beans. Shopkeepers sweep the narrow walkway, hang canvas awnings against the salt breeze, and arrange wicker baskets in neat diagonal rows so early visitors can browse without crowding.',
      'By eight o clock, the quiet lane fills with friendly conversation. Bakers lift trays of seeded loaves from warm ovens while florists trim stems in bright buckets of cold water. Taking a steady breath and moving carefully through simple tasks turns an ordinary morning into something memorable and calm.'
    ]
  },
  {
    id: 'lantern-workshop',
    title: 'The Lantern Maker and the Clock',
    category: 'Everyday & Stories',
    difficulty: 'Balanced',
    estimatedWpmGoal: 42,
    summary: 'Storytelling with balanced commas, apostrophes, and left-right hand alternation.',
    paragraphs: [
      'Every wooden shelf in Tariq’s corner shop held brass hinges, sheets of frosted glass, and rolls of linen cord. Neighbors often stopped by with old hallway lamps that flickered whenever autumn winds rattled the streetcar wires outside. Rather than rushing repairs, he inspected every loose screw and cleaned each lens before testing the switch.',
      'Good craftsmanship rarely depends on hurry. When your fingers know where each small tool rests, attention stays free for balance and alignment. Over years of patient practice, slow careful motions naturally gather speed without losing their quiet accuracy.'
    ].map((line) => line.replace(/’/g, "'"))
  },
  {
    id: 'tactile-rhythm',
    title: 'Why Tactile Typing Rhythm Matters',
    category: 'Tech & Engineering',
    difficulty: 'Balanced',
    estimatedWpmGoal: 48,
    summary: 'Technical essay exploring muscle memory, cadence, and clean keystroke recovery.',
    paragraphs: [
      'Typing quickly is less about sprinting between single letters and more about building an even, predictable tempo across whole words. When your hands hover comfortably over the home row, each finger travels only a short arc to strike its target key and return smoothly to rest.',
      'Notice how sudden tension slows down difficult combinations like double consonants or tricky punctuation marks. If you mistype a character, resist slamming Backspace in frustration; read one word ahead, correct cleanly, and let your natural cadence settle back into focus.'
    ]
  },
  {
    id: 'calm-software',
    title: 'Designing Calm Focus Tools',
    category: 'Tech & Engineering',
    difficulty: 'Challenge',
    estimatedWpmGoal: 52,
    summary: 'Modern engineering prose featuring hyphens, colons, capitals, and mixed symbols.',
    paragraphs: [
      'Modern workstations compete for attention with constant alerts, overlapping windows, and bright status badges. Thoughtful software takes the opposite path: clear typography, generous margins, and predictable keyboard shortcuts keep users centered on their actual goal instead of fighting noisy menus.',
      'When teams review latency budgets or debug state transitions—whether on mobile browsers or desktop clients—clarity saves real hours. Short, crisp documentation and well-named functions act like trail markers: anyone joining the project months later can still navigate safely.'
    ].map((line) => line.replace(/—/g, ' - '))
  },
  {
    id: 'ocean-currents',
    title: 'How Ocean Currents Shape Weather',
    category: 'Science & Nature',
    difficulty: 'Steady',
    estimatedWpmGoal: 40,
    summary: 'Descriptive science reading with clear sentences and moderate word variety.',
    paragraphs: [
      'Far beneath coastal waves, vast rivers of seawater circulate slowly around every continent on Earth. Sunlight warms tropical surface currents near the equator, while cold polar water sinks deep toward the ocean floor and carries dissolved oxygen across thousands of kilometers.',
      'These silent loops regulate regional climates along distant shorelines. Gentle coastal breezes carry moisture inland, softening summer heat and feeding mountain forests with steady seasonal rainfall year after year.'
    ]
  },
  {
    id: 'forest-geometry',
    title: 'The Hidden Geometry of Forests',
    category: 'Science & Nature',
    difficulty: 'Balanced',
    estimatedWpmGoal: 45,
    summary: 'Nature observation blending varied vowel clusters and steady punctuation.',
    paragraphs: [
      'Walk into an old pine grove after rain and you begin to notice repeating mathematical shapes everywhere. Each branch divides at angles that maximize morning sunlight for lower needles while shedding heavy snow cleanly through winter storms.',
      'Beneath the moss, thin fungal threads weave quiet supply networks between neighboring roots. Young saplings growing in deep shade receive sugar and mineral nutrients from taller canopy trees until a break in the leaves lets them stretch toward open sky.'
    ]
  },
  {
    id: 'project-status',
    title: 'Clear Project Status Writing',
    category: 'Career & Focus',
    difficulty: 'Challenge',
    estimatedWpmGoal: 50,
    summary: 'Workplace communication with dates, percentages, and structured sentences.',
    paragraphs: [
      'A reliable weekly update answers three essential questions in under two minutes: what shipped cleanly, which risks need attention before Friday, and what decision awaits sign-off. Replacing vague adjectives with concrete numbers helps every stakeholder read quickly without follow-up meetings.',
      'For example, instead of writing "performance improved nicely," note that checkout latency dropped from 420 ms to 185 ms across 98% of test runs. Precise writing respects everyone on the team and builds lasting trust across time zones.'
    ]
  },
  {
    id: 'deep-work-habits',
    title: 'Structured Deep-Work Habits',
    category: 'Career & Focus',
    difficulty: 'Balanced',
    estimatedWpmGoal: 46,
    summary: 'Practical productivity notes ideal for 10-minute and 15-minute stamina runs.',
    paragraphs: [
      'Sustained concentration works best in clear, bounded blocks rather than endless hours staring at a screen. Choosing one clear objective before opening your editor prevents aimless tab switching and gives your mind permission to settle into a single problem.',
      'During ten or fifteen minutes of uninterrupted typing, posture matters just as much as mental stamina. Keep your shoulders relaxed, wrists neutral rather than bent downward, and eyes scanning slightly ahead of the cursor so every sentence flows smoothly.'
    ]
  },
  {
    id: 'msbte-peace-of-mind',
    title: 'Peace of Mind (GCC MSBTE)',
    category: 'Career & Focus',
    difficulty: 'Steady',
    estimatedWpmGoal: 40,
    summary: 'Classic MSBTE examination speed passage exploring mental peace, health, and steady habits.',
    paragraphs: [
      'Of all things desired by man, peace of mind is the most important. Neither health nor wealth, neither fame nor can status be a substitute for this most valuable asset.',
      'Many people are apparently in good health and yet they feel miserable because their mind is not at peace. A man may accumulate an immense fortune but, in the absence of mental peace, he cannot enjoy it. Yoga exercises solve this problem.'
    ]
  },
  {
    id: 'msbte-living-is-an-art',
    title: 'Living is an Art (GCC MSBTE)',
    category: 'Everyday & Stories',
    difficulty: 'Balanced',
    estimatedWpmGoal: 45,
    summary: 'Classic MSBTE speed test passage on attitude, endurance, and purpose in life.',
    paragraphs: [
      'Living is an art. It is the most complicated art as it based upon the scientific application of the good principles of living, which govern the behavior and attitude of a human being. Life has various aims for various people, to some it is just empty dream, to others it is zeal, pleasure and duty.',
      'Some live for enjoyment. They would like to ear, drink and be merry without caring for tomorrow, which they think may not come. For them, life is not a serious journey through years. In actual life, however, there are very few people who can themselves enjoy so easily, for life is not just a bed of roses, it has many thorns around.'
    ]
  }
];

export const TYPING_PASSAGES: ReadonlyArray<TypingPassage> = RAW_PASSAGES;

export const PASSAGE_CATEGORIES: ReadonlyArray<PassageCategory> = [
  'Everyday & Stories',
  'Tech & Engineering',
  'Science & Nature',
  'Career & Focus'
];

export function getPassageWordCount(passage: Pick<TypingPassage, 'paragraphs'>): number {
  const joined = passage.paragraphs.join(' ').trim();
  return joined ? joined.split(/\s+/).length : 0;
}

export function getPassageFullText(passage: Pick<TypingPassage, 'paragraphs'>): string {
  return passage.paragraphs
    .map((p) => p.trim())
    .filter(Boolean)
    .join(' ');
}
