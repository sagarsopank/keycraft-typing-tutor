import { KeyDefinition, FingerId, ActiveKeyInfo, HandSkinTone } from '../types';

export const KEYBOARD_ROWS_DEF: KeyDefinition[][] = [
  [
    { id: 'Backquote', top: '~', bottom: '`', width: 'w-[46px]', finger: 'L_PINKY', x: 35, y: 54, ariaLabel: 'Backquote or tilde' },
    { id: 'Digit1', top: '!', bottom: '1', width: 'w-[46px]', finger: 'L_PINKY', x: 85, y: 54, ariaLabel: '1 and exclamation' },
    { id: 'Digit2', top: '@', bottom: '2', width: 'w-[46px]', finger: 'L_RING', x: 135, y: 54, ariaLabel: '2 and at symbol' },
    { id: 'Digit3', top: '#', bottom: '3', width: 'w-[46px]', finger: 'L_MIDDLE', x: 185, y: 54, ariaLabel: '3 and hash' },
    { id: 'Digit4', top: '$', bottom: '4', width: 'w-[46px]', finger: 'L_INDEX', x: 235, y: 54, ariaLabel: '4 and dollar' },
    { id: 'Digit5', top: '%', bottom: '5', width: 'w-[46px]', finger: 'L_INDEX', x: 285, y: 54, ariaLabel: '5 and percent' },
    { id: 'Digit6', top: '^', bottom: '6', width: 'w-[46px]', finger: 'R_INDEX', x: 335, y: 54, ariaLabel: '6 and caret' },
    { id: 'Digit7', top: '&', bottom: '7', width: 'w-[46px]', finger: 'R_INDEX', x: 385, y: 54, ariaLabel: '7 and ampersand' },
    { id: 'Digit8', top: '*', bottom: '8', width: 'w-[46px]', finger: 'R_MIDDLE', x: 435, y: 54, ariaLabel: '8 and asterisk' },
    { id: 'Digit9', top: '(', bottom: '9', width: 'w-[46px]', finger: 'R_RING', x: 485, y: 54, ariaLabel: '9 and left parenthesis' },
    { id: 'Digit0', top: ')', bottom: '0', width: 'w-[46px]', finger: 'R_PINKY', x: 535, y: 54, ariaLabel: '0 and right parenthesis' },
    { id: 'Minus', top: '_', bottom: '-', width: 'w-[46px]', finger: 'R_PINKY', x: 585, y: 54, ariaLabel: 'Minus and underscore' },
    { id: 'Equal', top: '+', bottom: '=', width: 'w-[46px]', finger: 'R_PINKY', x: 635, y: 54, ariaLabel: 'Equal and plus' },
    { id: 'Backspace', label: '← Backspace', align: 'center', width: 'w-[74px]', finger: 'R_PINKY', x: 696, y: 54, ariaLabel: 'Backspace' }
  ],
  [
    { id: 'Tab', label: 'Tab ⇥', align: 'bottom-left', width: 'w-[68px]', finger: 'L_PINKY', x: 46, y: 104, ariaLabel: 'Tab' },
    { id: 'KeyQ', label: 'Q', width: 'w-[46px]', finger: 'L_PINKY', x: 107, y: 104, ariaLabel: 'Letter Q' },
    { id: 'KeyW', label: 'W', width: 'w-[46px]', finger: 'L_RING', x: 157, y: 104, ariaLabel: 'Letter W' },
    { id: 'KeyE', label: 'E', width: 'w-[46px]', finger: 'L_MIDDLE', x: 207, y: 104, ariaLabel: 'Letter E' },
    { id: 'KeyR', label: 'R', width: 'w-[46px]', finger: 'L_INDEX', x: 257, y: 104, ariaLabel: 'Letter R' },
    { id: 'KeyT', label: 'T', width: 'w-[46px]', finger: 'L_INDEX', x: 307, y: 104, ariaLabel: 'Letter T' },
    { id: 'KeyY', label: 'Y', width: 'w-[46px]', finger: 'R_INDEX', x: 357, y: 104, ariaLabel: 'Letter Y' },
    { id: 'KeyU', label: 'U', width: 'w-[46px]', finger: 'R_INDEX', x: 407, y: 104, ariaLabel: 'Letter U' },
    { id: 'KeyI', label: 'I', width: 'w-[46px]', finger: 'R_MIDDLE', x: 457, y: 104, ariaLabel: 'Letter I' },
    { id: 'KeyO', label: 'O', width: 'w-[46px]', finger: 'R_RING', x: 507, y: 104, ariaLabel: 'Letter O' },
    { id: 'KeyP', label: 'P', width: 'w-[46px]', finger: 'R_PINKY', x: 557, y: 104, ariaLabel: 'Letter P' },
    { id: 'BracketLeft', top: '{', bottom: '[', width: 'w-[46px]', finger: 'R_PINKY', x: 607, y: 104, ariaLabel: 'Left bracket' },
    { id: 'BracketRight', top: '}', bottom: ']', width: 'w-[46px]', finger: 'R_PINKY', x: 657, y: 104, ariaLabel: 'Right bracket' },
    { id: 'Backslash', top: '|', bottom: '\\', width: 'w-[46px]', finger: 'R_PINKY', x: 707, y: 104, ariaLabel: 'Backslash' }
  ],
  [
    { id: 'CapsLock', label: 'Caps Lock', align: 'bottom-left', width: 'w-[80px]', finger: 'L_PINKY', x: 52, y: 154, ariaLabel: 'Caps Lock' },
    { id: 'KeyA', label: 'A', width: 'w-[46px]', finger: 'L_PINKY', x: 119, y: 154, ariaLabel: 'Letter A' },
    { id: 'KeyS', label: 'S', width: 'w-[46px]', finger: 'L_RING', x: 169, y: 154, ariaLabel: 'Letter S' },
    { id: 'KeyD', label: 'D', width: 'w-[46px]', finger: 'L_MIDDLE', x: 219, y: 154, ariaLabel: 'Letter D' },
    { id: 'KeyF', label: 'F', width: 'w-[46px]', bump: true, finger: 'L_INDEX', x: 269, y: 154, ariaLabel: 'Letter F home key' },
    { id: 'KeyG', label: 'G', width: 'w-[46px]', finger: 'L_INDEX', x: 319, y: 154, ariaLabel: 'Letter G' },
    { id: 'KeyH', label: 'H', width: 'w-[46px]', finger: 'R_INDEX', x: 369, y: 154, ariaLabel: 'Letter H' },
    { id: 'KeyJ', label: 'J', width: 'w-[46px]', bump: true, finger: 'R_INDEX', x: 419, y: 154, ariaLabel: 'Letter J home key' },
    { id: 'KeyK', label: 'K', width: 'w-[46px]', finger: 'R_MIDDLE', x: 469, y: 154, ariaLabel: 'Letter K' },
    { id: 'KeyL', label: 'L', width: 'w-[46px]', finger: 'R_RING', x: 519, y: 154, ariaLabel: 'Letter L' },
    { id: 'Semicolon', top: ':', bottom: ';', width: 'w-[46px]', finger: 'R_PINKY', x: 569, y: 154, ariaLabel: 'Semicolon and colon' },
    { id: 'Quote', top: '"', bottom: "'", width: 'w-[46px]', finger: 'R_PINKY', x: 619, y: 154, ariaLabel: 'Single and double quote' },
    { id: 'Enter', label: 'Enter ↵', align: 'bottom-right', width: 'w-[78px]', finger: 'R_PINKY', x: 691, y: 154, ariaLabel: 'Enter' }
  ],
  [
    { id: 'ShiftLeft', label: '⇧ Shift', align: 'bottom-left', width: 'w-[98px]', finger: 'L_PINKY', x: 64, y: 204, ariaLabel: 'Left shift' },
    { id: 'KeyZ', label: 'Z', width: 'w-[46px]', finger: 'L_PINKY', x: 143, y: 204, ariaLabel: 'Letter Z' },
    { id: 'KeyX', label: 'X', width: 'w-[46px]', finger: 'L_RING', x: 193, y: 204, ariaLabel: 'Letter X' },
    { id: 'KeyC', label: 'C', width: 'w-[46px]', finger: 'L_MIDDLE', x: 243, y: 204, ariaLabel: 'Letter C' },
    { id: 'KeyV', label: 'V', width: 'w-[46px]', finger: 'L_INDEX', x: 293, y: 204, ariaLabel: 'Letter V' },
    { id: 'KeyB', label: 'B', width: 'w-[46px]', finger: 'L_INDEX', x: 343, y: 204, ariaLabel: 'Letter B' },
    { id: 'KeyN', label: 'N', width: 'w-[46px]', finger: 'R_INDEX', x: 393, y: 204, ariaLabel: 'Letter N' },
    { id: 'KeyM', label: 'M', width: 'w-[46px]', finger: 'R_INDEX', x: 443, y: 204, ariaLabel: 'Letter M' },
    { id: 'Comma', top: '<', bottom: ',', width: 'w-[46px]', finger: 'R_MIDDLE', x: 493, y: 204, ariaLabel: 'Comma and less than' },
    { id: 'Period', top: '>', bottom: '.', width: 'w-[46px]', finger: 'R_RING', x: 543, y: 204, ariaLabel: 'Period and greater than' },
    { id: 'Slash', top: '?', bottom: '/', width: 'w-[46px]', finger: 'R_PINKY', x: 593, y: 204, ariaLabel: 'Slash and question mark' },
    { id: 'ShiftRight', label: 'Shift ⇧', align: 'bottom-right', width: 'w-[104px]', finger: 'R_PINKY', x: 678, y: 204, ariaLabel: 'Right shift' }
  ],
  [
    { id: 'ControlLeft', label: 'Ctrl', align: 'center', width: 'w-[54px]', finger: 'L_PINKY', x: 39, y: 254, ariaLabel: 'Control' },
    { id: 'MetaLeft', label: '⊞', align: 'center', width: 'w-[52px]', finger: 'L_THUMB', x: 96, y: 254, ariaLabel: 'Windows' },
    { id: 'AltLeft', label: 'Alt', align: 'center', width: 'w-[54px]', finger: 'L_THUMB', x: 153, y: 254, ariaLabel: 'Option Alt' },
    { id: 'Space', label: '', width: 'w-[316px]', finger: 'L_THUMB', x: 356, y: 254, ariaLabel: 'Space bar' },
    { id: 'AltRight', label: 'Alt', align: 'center', width: 'w-[54px]', finger: 'R_THUMB', x: 556, y: 254, ariaLabel: 'Option Alt' },
    { id: 'MetaRight', label: '≡', align: 'center', width: 'w-[52px]', finger: 'R_THUMB', x: 613, y: 254, ariaLabel: 'Menu' },
    { id: 'ControlRight', label: 'Ctrl', align: 'center', width: 'w-[54px]', finger: 'R_PINKY', x: 671, y: 254, ariaLabel: 'Control' }
  ]
];

// Recompute exact pixel center (x, y) for every key inside the 744px keyboard chassis
// Chassis has border-2 (2px each side) + px-[16px] (16px each side) => 18px inset, 708px inner width
export const KEYBOARD_ROWS: KeyDefinition[][] = KEYBOARD_ROWS_DEF.map((row, rIdx) => {
  const innerWidth = 708;
  const rowY = 26 + rIdx * (44 + 6) + 22;
  const widths = row.map((k) => {
    const match = k.width.match(/\[(\d+)px\]/);
    return match ? parseInt(match[1], 10) : 46;
  });
  const totalKeyWidth = widths.reduce((acc, w) => acc + w, 0);
  const gap = row.length > 1 ? (innerWidth - totalKeyWidth) / (row.length - 1) : 0;

  let currentLeft = 18;
  return row.map((k, kIdx) => {
    const w = widths[kIdx];
    const computedX = Math.round(currentLeft + w / 2);
    currentLeft += w + gap;
    return {
      ...k,
      x: computedX,
      y: rowY
    };
  });
});

export const ALL_KEYS: KeyDefinition[] = KEYBOARD_ROWS.flat();

// Pre-indexed map for O(1) key lookups by ID
export const KEY_BY_ID = new Map<string, KeyDefinition>(
  ALL_KEYS.map((k) => [k.id, k])
);

// Exact home-row resting anchor coordinates on the 744x295 keyboard canvas
export const FINGER_HOME_POS: Record<FingerId, { x: number; y: number }> = {
  L_PINKY: {
    x: KEY_BY_ID.get('KeyA')?.x || 121,
    y: (KEY_BY_ID.get('KeyA')?.y || 151) + 12
  },
  L_RING: {
    x: KEY_BY_ID.get('KeyS')?.x || 171,
    y: (KEY_BY_ID.get('KeyS')?.y || 151) + 10
  },
  L_MIDDLE: {
    x: KEY_BY_ID.get('KeyD')?.x || 222,
    y: (KEY_BY_ID.get('KeyD')?.y || 151) + 8
  },
  L_INDEX: {
    x: KEY_BY_ID.get('KeyF')?.x || 272,
    y: (KEY_BY_ID.get('KeyF')?.y || 151) + 10
  },
  L_THUMB: {
    x: 295,
    y: (KEY_BY_ID.get('Space')?.y || 251) + 14
  },
  R_THUMB: {
    x: 425,
    y: (KEY_BY_ID.get('Space')?.y || 251) + 14
  },
  R_INDEX: {
    x: KEY_BY_ID.get('KeyJ')?.x || 423,
    y: (KEY_BY_ID.get('KeyJ')?.y || 151) + 10
  },
  R_MIDDLE: {
    x: KEY_BY_ID.get('KeyK')?.x || 473,
    y: (KEY_BY_ID.get('KeyK')?.y || 151) + 8
  },
  R_RING: {
    x: KEY_BY_ID.get('KeyL')?.x || 524,
    y: (KEY_BY_ID.get('KeyL')?.y || 151) + 10
  },
  R_PINKY: {
    x: KEY_BY_ID.get('Semicolon')?.x || 574,
    y: (KEY_BY_ID.get('Semicolon')?.y || 151) + 12
  }
};

// Finger zone pastel colors for visual color-coding mode
export const FINGER_ZONE_COLORS: Record<FingerId, string> = {
  L_PINKY: '#fce7f3',
  L_RING: '#ffedd5',
  L_MIDDLE: '#fef9c3',
  L_INDEX: '#dcfce7',
  L_THUMB: '#f1f5f9',
  R_THUMB: '#f1f5f9',
  R_INDEX: '#e0f2fe',
  R_MIDDLE: '#ede9fe',
  R_RING: '#fae8ff',
  R_PINKY: '#ffe4e6'
};

// High-contrast friendly finger colors
export const FINGER_ZONE_COLORS_HIGH_CONTRAST: Record<FingerId, string> = {
  L_PINKY: '#fed7e2',
  L_RING: '#fed7aa',
  L_MIDDLE: '#fef08a',
  L_INDEX: '#bbf7d0',
  L_THUMB: '#e2e8f0',
  R_THUMB: '#e2e8f0',
  R_INDEX: '#bae6fd',
  R_MIDDLE: '#ddd6fe',
  R_RING: '#f5d0fe',
  R_PINKY: '#fecdd3'
};

// Dark Neon translucent finger tints preserving crisp white keycap legends
export const FINGER_ZONE_COLORS_DARK_NEON: Record<FingerId, string> = {
  L_PINKY: 'rgba(236, 72, 153, 0.24)',
  L_RING: 'rgba(249, 115, 22, 0.24)',
  L_MIDDLE: 'rgba(234, 179, 8, 0.24)',
  L_INDEX: 'rgba(0, 229, 155, 0.22)',
  L_THUMB: 'rgba(100, 116, 139, 0.28)',
  R_THUMB: 'rgba(100, 116, 139, 0.28)',
  R_INDEX: 'rgba(0, 184, 255, 0.25)',
  R_MIDDLE: 'rgba(139, 53, 255, 0.26)',
  R_RING: 'rgba(217, 70, 239, 0.24)',
  R_PINKY: 'rgba(244, 63, 94, 0.24)'
};

// Soft pastel clay finger zone colors with high readability for dark legends
export const FINGER_ZONE_COLORS_CLAY: Record<FingerId, string> = {
  L_PINKY: '#FFD1DC',
  L_RING: '#FDBCB4',
  L_MIDDLE: '#FEF08A',
  L_INDEX: '#98FF98',
  L_THUMB: '#E6E6FA',
  R_THUMB: '#E6E6FA',
  R_INDEX: '#ADD8E6',
  R_MIDDLE: '#DDD6FE',
  R_RING: '#B5EAD7',
  R_PINKY: '#FFD1DC'
};

// Skin tones palettes for diverse, realistic rendering
export const SKIN_TONE_PALETTES: Record<
  HandSkinTone,
  {
    leftGradient: [string, string, string, string];
    rightGradient: [string, string, string, string];
    stroke: string;
    nailsFill: string;
    nailsStroke: string;
  }
> = {
  'medium-light': {
    leftGradient: ['#fedecf', '#f9c5b5', '#f3aa97', '#e89480'],
    rightGradient: ['#fedecf', '#f9c5b5', '#f3aa97', '#e89480'],
    stroke: '#d98b79',
    nailsFill: '#fff0ea',
    nailsStroke: '#e59d8c'
  },
  fair: {
    leftGradient: ['#f8e5e1', '#eed1cc', '#dfbcb6', '#cca59e'],
    rightGradient: ['#f8e5e1', '#eed1cc', '#dfbcb6', '#cca59e'],
    stroke: '#bca19a',
    nailsFill: '#fff5f3',
    nailsStroke: '#c8aba5'
  },
  golden: {
    leftGradient: ['#dfb78c', '#cf9e6e', '#b88251', '#9e6a39'],
    rightGradient: ['#dfb78c', '#cf9e6e', '#b88251', '#9e6a39'],
    stroke: '#8a5c2f',
    nailsFill: '#ecdac4',
    nailsStroke: '#976a3e'
  },
  deep: {
    leftGradient: ['#795140', '#633e2f', '#4f2e21', '#3d2217'],
    rightGradient: ['#795140', '#633e2f', '#4f2e21', '#3d2217'],
    stroke: '#351b11',
    nailsFill: '#a67d6b',
    nailsStroke: '#432619'
  },
  cyber: {
    leftGradient: ['#60a5fa', '#3b82f6', '#1d4ed8', '#1e3a8a'],
    rightGradient: ['#60a5fa', '#3b82f6', '#1d4ed8', '#1e3a8a'],
    stroke: '#1e40af',
    nailsFill: '#93c5fd',
    nailsStroke: '#2563eb'
  }
};

// Helper: Resolve which key(s) and finger(s) are required for a given target character
export function getKeyInfoForChar(char: string | undefined | null): ActiveKeyInfo {
  if (!char) return { keyId: null, shiftId: null, finger: null, targetKey: null };

  if (char === ' ') {
    const spaceKey = KEY_BY_ID.get('Space') || null;
    return { keyId: 'Space', shiftId: null, finger: 'L_THUMB', targetKey: spaceKey };
  }

  if (char === '\n' || char === 'Enter') {
    const enterKey = KEY_BY_ID.get('Enter') || null;
    return { keyId: 'Enter', shiftId: null, finger: 'R_PINKY', targetKey: enterKey };
  }

  // Check English letters A-Z (single ASCII character only, preventing multi-char expansions like 'ß' -> 'SS')
  const upper = char.toUpperCase();
  if (/^[A-Z]$/.test(upper)) {
    const keyId = `Key${upper}`;
    const targetKey = KEY_BY_ID.get(keyId) || null;
    const isUpper = char !== char.toLowerCase();
    const isLeftFinger = targetKey?.finger?.startsWith('L_') ?? false;
    return {
      keyId,
      shiftId: isUpper ? (isLeftFinger ? 'ShiftRight' : 'ShiftLeft') : null,
      finger: targetKey?.finger || 'L_INDEX',
      targetKey
    };
  }

  // Check symbols & digits
  for (const key of ALL_KEYS) {
    if (key.bottom === char) {
      return { keyId: key.id, shiftId: null, finger: key.finger, targetKey: key };
    }
    if (key.top === char) {
      const isLeftFinger = key.finger?.startsWith('L_') ?? false;
      return {
        keyId: key.id,
        shiftId: isLeftFinger ? 'ShiftRight' : 'ShiftLeft',
        finger: key.finger,
        targetKey: key
      };
    }
  }

  return { keyId: null, shiftId: null, finger: null, targetKey: null };
}

// User-friendly label for screen reader announcements
export function getFingerAccessibleName(finger: FingerId | null): string {
  if (!finger) return '';
  const mapping: Record<FingerId, string> = {
    L_PINKY: 'Left pinky finger',
    L_RING: 'Left ring finger',
    L_MIDDLE: 'Left middle finger',
    L_INDEX: 'Left index finger',
    L_THUMB: 'Left thumb',
    R_THUMB: 'Right thumb',
    R_INDEX: 'Right index finger',
    R_MIDDLE: 'Right middle finger',
    R_RING: 'Right ring finger',
    R_PINKY: 'Right pinky finger'
  };
  return mapping[finger] || finger;
}
