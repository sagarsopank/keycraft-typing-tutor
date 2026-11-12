export type FontCategory =
  | 'Default'
  | 'Monospace'
  | 'Sans Serif'
  | 'Serif'
  | 'Handwriting'
  | 'Display'
  | 'Accessibility';

export type FontFamilyPreference =
  | 'default'
  | 'droid-sans-mono'
  | 'amarante'
  | 'anonymous-pro'
  | 'aref-ruqaa'
  | 'cagliostro'
  | 'cantata-one'
  | 'comfortaa'
  | 'cutive-mono'
  | 'fredericka-the-great'
  | 'fredoka-one'
  | 'gloria-hallelujah'
  | 'gruppo'
  | 'happy-monkey'
  | 'imprima'
  | 'inder'
  | 'limelight'
  | 'mitr'
  | 'monoton'
  | 'montserrat-alternates'
  | 'mystery-quest'
  | 'nova-mono'
  | 'opendyslexic'
  | 'patrick-hand'
  | 'paytone-one'
  | 'primary-penmanship'
  | 'questrial'
  | 'raleway'
  | 'ravi-prakash'
  | 'reem-kufi'
  | 'righteous'
  | 'rufina'
  | 'sarpanch'
  | 'share-tech-mono'
  | 'slackey'
  | 'source-code-pro'
  | 'space-mono'
  | 'ubuntu-mono'
  | 'vast-shadow'
  | 'wallpoet';

export type FontSourceKind = 'default' | 'google' | 'fontsource' | 'local-with-fallback';

export interface FontOption {
  id: FontFamilyPreference;
  label: string;
  category: FontCategory;
  source: FontSourceKind;
  /** Exact font-family string for Google Fonts CSS2 query when source fetches from fonts.googleapis.com */
  googleFamily?: string;
  cssFamily: string;
  hasBold: boolean;
}

export const DEFAULT_FONT_FAMILY: FontFamilyPreference = 'raleway';

export const FONT_OPTIONS: ReadonlyArray<FontOption> = [
  {
    id: 'default',
    label: 'Theme Default',
    category: 'Default',
    source: 'default',
    cssFamily: "'Raleway', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
    hasBold: true
  },
  {
    id: 'droid-sans-mono',
    label: 'Droid Sans Mono',
    category: 'Monospace',
    source: 'google',
    googleFamily: 'Droid Sans Mono',
    cssFamily: "'Droid Sans Mono', monospace",
    hasBold: false
  },
  {
    id: 'amarante',
    label: 'Amarante',
    category: 'Display',
    source: 'google',
    googleFamily: 'Amarante',
    cssFamily: "'Amarante', serif",
    hasBold: false
  },
  {
    id: 'anonymous-pro',
    label: 'Anonymous Pro',
    category: 'Monospace',
    source: 'google',
    googleFamily: 'Anonymous Pro',
    cssFamily: "'Anonymous Pro', monospace",
    hasBold: true
  },
  {
    id: 'aref-ruqaa',
    label: 'Aref Ruqaa',
    category: 'Serif',
    source: 'google',
    googleFamily: 'Aref Ruqaa',
    cssFamily: "'Aref Ruqaa', serif",
    hasBold: true
  },
  {
    id: 'cagliostro',
    label: 'Cagliostro',
    category: 'Sans Serif',
    source: 'google',
    googleFamily: 'Cagliostro',
    cssFamily: "'Cagliostro', sans-serif",
    hasBold: false
  },
  {
    id: 'cantata-one',
    label: 'Cantata One',
    category: 'Serif',
    source: 'google',
    googleFamily: 'Cantata One',
    cssFamily: "'Cantata One', serif",
    hasBold: false
  },
  {
    id: 'comfortaa',
    label: 'Comfortaa',
    category: 'Sans Serif',
    source: 'google',
    googleFamily: 'Comfortaa',
    cssFamily: "'Comfortaa', sans-serif",
    hasBold: true
  },
  {
    id: 'cutive-mono',
    label: 'Cutive Mono',
    category: 'Monospace',
    source: 'google',
    googleFamily: 'Cutive Mono',
    cssFamily: "'Cutive Mono', monospace",
    hasBold: false
  },
  {
    id: 'fredericka-the-great',
    label: 'Fredericka the Great',
    category: 'Display',
    source: 'google',
    googleFamily: 'Fredericka the Great',
    cssFamily: "'Fredericka the Great', serif",
    hasBold: false
  },
  {
    id: 'fredoka-one',
    label: 'Fredoka One',
    category: 'Display',
    source: 'google',
    googleFamily: 'Fredoka One',
    cssFamily: "'Fredoka One', sans-serif",
    hasBold: false
  },
  {
    id: 'gloria-hallelujah',
    label: 'Gloria Hallelujah',
    category: 'Handwriting',
    source: 'google',
    googleFamily: 'Gloria Hallelujah',
    cssFamily: "'Gloria Hallelujah', cursive",
    hasBold: false
  },
  {
    id: 'gruppo',
    label: 'Gruppo',
    category: 'Display',
    source: 'google',
    googleFamily: 'Gruppo',
    cssFamily: "'Gruppo', sans-serif",
    hasBold: false
  },
  {
    id: 'happy-monkey',
    label: 'Happy Monkey',
    category: 'Display',
    source: 'google',
    googleFamily: 'Happy Monkey',
    cssFamily: "'Happy Monkey', sans-serif",
    hasBold: false
  },
  {
    id: 'imprima',
    label: 'Imprima',
    category: 'Sans Serif',
    source: 'google',
    googleFamily: 'Imprima',
    cssFamily: "'Imprima', sans-serif",
    hasBold: false
  },
  {
    id: 'inder',
    label: 'Inder',
    category: 'Sans Serif',
    source: 'google',
    googleFamily: 'Inder',
    cssFamily: "'Inder', sans-serif",
    hasBold: false
  },
  {
    id: 'limelight',
    label: 'Limelight',
    category: 'Display',
    source: 'google',
    googleFamily: 'Limelight',
    cssFamily: "'Limelight', sans-serif",
    hasBold: false
  },
  {
    id: 'mitr',
    label: 'Mitr',
    category: 'Sans Serif',
    source: 'google',
    googleFamily: 'Mitr',
    cssFamily: "'Mitr', sans-serif",
    hasBold: true
  },
  {
    id: 'monoton',
    label: 'Monoton',
    category: 'Display',
    source: 'google',
    googleFamily: 'Monoton',
    cssFamily: "'Monoton', sans-serif",
    hasBold: false
  },
  {
    id: 'montserrat-alternates',
    label: 'Montserrat Alternates',
    category: 'Sans Serif',
    source: 'google',
    googleFamily: 'Montserrat Alternates',
    cssFamily: "'Montserrat Alternates', sans-serif",
    hasBold: true
  },
  {
    id: 'mystery-quest',
    label: 'Mystery Quest',
    category: 'Display',
    source: 'google',
    googleFamily: 'Mystery Quest',
    cssFamily: "'Mystery Quest', cursive",
    hasBold: false
  },
  {
    id: 'nova-mono',
    label: 'Nova Mono',
    category: 'Monospace',
    source: 'google',
    googleFamily: 'Nova Mono',
    cssFamily: "'Nova Mono', monospace",
    hasBold: false
  },
  {
    id: 'opendyslexic',
    label: 'OpenDyslexic',
    category: 'Accessibility',
    source: 'fontsource',
    cssFamily: "'OpenDyslexic', sans-serif",
    hasBold: true
  },
  {
    id: 'patrick-hand',
    label: 'Patrick Hand',
    category: 'Handwriting',
    source: 'google',
    googleFamily: 'Patrick Hand',
    cssFamily: "'Patrick Hand', cursive",
    hasBold: false
  },
  {
    id: 'paytone-one',
    label: 'Paytone One',
    category: 'Display',
    source: 'google',
    googleFamily: 'Paytone One',
    cssFamily: "'Paytone One', sans-serif",
    hasBold: false
  },
  {
    id: 'primary-penmanship',
    label: 'Primary Penmanship',
    category: 'Handwriting',
    source: 'local-with-fallback',
    googleFamily: 'Playpen Sans',
    cssFamily: "'KG Primary Penmanship', 'Primary Penmanship', 'Playpen Sans', cursive, sans-serif",
    hasBold: true
  },
  {
    id: 'questrial',
    label: 'Questrial',
    category: 'Sans Serif',
    source: 'google',
    googleFamily: 'Questrial',
    cssFamily: "'Questrial', sans-serif",
    hasBold: false
  },
  {
    id: 'raleway',
    label: 'Raleway',
    category: 'Sans Serif',
    source: 'google',
    googleFamily: 'Raleway',
    cssFamily: "'Raleway', sans-serif",
    hasBold: true
  },
  {
    id: 'ravi-prakash',
    label: 'Ravi Prakash',
    category: 'Display',
    source: 'google',
    googleFamily: 'Ravi Prakash',
    cssFamily: "'Ravi Prakash', cursive",
    hasBold: false
  },
  {
    id: 'reem-kufi',
    label: 'Reem Kufi',
    category: 'Sans Serif',
    source: 'google',
    googleFamily: 'Reem Kufi',
    cssFamily: "'Reem Kufi', sans-serif",
    hasBold: true
  },
  {
    id: 'righteous',
    label: 'Righteous',
    category: 'Display',
    source: 'google',
    googleFamily: 'Righteous',
    cssFamily: "'Righteous', sans-serif",
    hasBold: false
  },
  {
    id: 'rufina',
    label: 'Rufina',
    category: 'Serif',
    source: 'google',
    googleFamily: 'Rufina',
    cssFamily: "'Rufina', serif",
    hasBold: true
  },
  {
    id: 'sarpanch',
    label: 'Sarpanch',
    category: 'Sans Serif',
    source: 'google',
    googleFamily: 'Sarpanch',
    cssFamily: "'Sarpanch', sans-serif",
    hasBold: true
  },
  {
    id: 'share-tech-mono',
    label: 'Share Tech Mono',
    category: 'Monospace',
    source: 'google',
    googleFamily: 'Share Tech Mono',
    cssFamily: "'Share Tech Mono', monospace",
    hasBold: false
  },
  {
    id: 'slackey',
    label: 'Slackey',
    category: 'Display',
    source: 'google',
    googleFamily: 'Slackey',
    cssFamily: "'Slackey', cursive",
    hasBold: false
  },
  {
    id: 'source-code-pro',
    label: 'Source Code Pro',
    category: 'Monospace',
    source: 'google',
    googleFamily: 'Source Code Pro',
    cssFamily: "'Source Code Pro', monospace",
    hasBold: true
  },
  {
    id: 'space-mono',
    label: 'Space Mono',
    category: 'Monospace',
    source: 'google',
    googleFamily: 'Space Mono',
    cssFamily: "'Space Mono', monospace",
    hasBold: true
  },
  {
    id: 'ubuntu-mono',
    label: 'Ubuntu Mono',
    category: 'Monospace',
    source: 'google',
    googleFamily: 'Ubuntu Mono',
    cssFamily: "'Ubuntu Mono', monospace",
    hasBold: true
  },
  {
    id: 'vast-shadow',
    label: 'Vast Shadow',
    category: 'Display',
    source: 'google',
    googleFamily: 'Vast Shadow',
    cssFamily: "'Vast Shadow', serif",
    hasBold: false
  },
  {
    id: 'wallpoet',
    label: 'Wallpoet',
    category: 'Display',
    source: 'google',
    googleFamily: 'Wallpoet',
    cssFamily: "'Wallpoet', monospace",
    hasBold: false
  }
];

const FONT_MAP = new Map<FontFamilyPreference, FontOption>(
  FONT_OPTIONS.map((opt) => [opt.id, opt])
);

export const VALID_FONT_FAMILIES = new Set<string>(FONT_OPTIONS.map((opt) => opt.id));

export const FONT_PICKER_CATEGORIES: ReadonlyArray<'All' | Exclude<FontCategory, 'Default'>> = [
  'All',
  'Monospace',
  'Sans Serif',
  'Serif',
  'Handwriting',
  'Display',
  'Accessibility'
];

export function normalizeFontFamily(value: unknown): FontFamilyPreference {
  if (typeof value === 'string' && VALID_FONT_FAMILIES.has(value)) {
    return value as FontFamilyPreference;
  }
  return DEFAULT_FONT_FAMILY;
}

export function getFontOption(id: FontFamilyPreference): FontOption {
  return FONT_MAP.get(id) ?? FONT_MAP.get(DEFAULT_FONT_FAMILY) ?? FONT_OPTIONS[0];
}

export function getGoogleFontStylesheetUrl(option: FontOption, previewText?: string): string | null {
  if (!option.googleFamily) return null;
  const familySlug = encodeURIComponent(option.googleFamily).replace(/%20/g, '+');
  const weights = option.hasBold ? ':wght@400;700' : '';
  const textParam = previewText ? `&text=${encodeURIComponent(previewText)}` : '';
  return `https://fonts.googleapis.com/css2?family=${familySlug}${weights}&display=swap${textParam}`;
}

export function getBatchedGoogleFontPreviewUrls(): string[] {
  const googleOptions = FONT_OPTIONS.filter((o) => Boolean(o.googleFamily));
  const previewSampleChars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 !@#&-';
  const urls: string[] = [];
  const CHUNK_SIZE = 16;

  for (let i = 0; i < googleOptions.length; i += CHUNK_SIZE) {
    const chunk = googleOptions.slice(i, i + CHUNK_SIZE);
    const params = chunk
      .map((opt) => `family=${encodeURIComponent(opt.googleFamily!).replace(/%20/g, '+')}`)
      .join('&');
    urls.push(
      `https://fonts.googleapis.com/css2?${params}&display=swap&text=${encodeURIComponent(
        previewSampleChars
      )}`
    );
  }
  return urls;
}
