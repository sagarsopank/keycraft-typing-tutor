import { ActiveKeyInfo, HandSkinTone } from '../types';
import { KEY_BY_ID } from '../data/keyboard';

export type HandSide = 'left' | 'right';

export type HighlightFinger =
  | 'index'
  | 'index-full'
  | 'middle'
  | 'middle-full'
  | 'ring'
  | 'ring-full'
  | 'pinky'
  | 'pinky-full'
  | 'thumb'
  | 'thumb-full';

export interface KeyPoseMapping {
  side: HandSide;
  pose: string;
  finger: HighlightFinger;
}

export interface KeyPoseResult {
  key: string | null;
  pose: KeyPoseMapping | null;
  shift: boolean;
}

export interface KeyCenter {
  x: number;
  y: number;
}

export interface HandPoseTarget {
  poseName: string;
  highlight: HighlightFinger | null;
  targetKey: string | null;
}

export interface DualHandPoseTarget {
  left: HandPoseTarget;
  right: HandPoseTarget;
}

export interface WorldPoseOffset {
  x: number;
  z: number;
}

export const MAX_STAGE_OFFSET_X = 26;
export const MAX_STAGE_OFFSET_Z = 24;

/** Compute bounded world (x, z) hand-group correction so a calibrated fingertip lands on targetCenter. */
export function computePoseGroupOffset(
  tipStagePos: KeyCenter,
  targetCenter: KeyCenter,
  maxStageX = MAX_STAGE_OFFSET_X,
  maxStageZ = MAX_STAGE_OFFSET_Z
): WorldPoseOffset {
  const dxStage = Math.max(-maxStageX, Math.min(maxStageX, targetCenter.x - tipStagePos.x));
  const dzStage = Math.max(-maxStageZ, Math.min(maxStageZ, targetCenter.y - tipStagePos.y));
  return {
    x: dxStage / STAGE_WORLD_SCALE,
    z: dzStage / STAGE_WORLD_SCALE
  };
}

/** Logical coordinate frame for Keyflow 3D camera & calibration (1 world unit = 300 stage units). */
export const STAGE_WIDTH = 900;
export const STAGE_HEIGHT = 480;
export const STAGE_WORLD_SCALE = 300;
export const CHASSIS_LOGICAL_WIDTH = 744;
export const CHASSIS_STAGE_HEIGHT_PX = (CHASSIS_LOGICAL_WIDTH * STAGE_HEIGHT) / STAGE_WIDTH;

export const HIGHLIGHT_NAMES: readonly HighlightFinger[] = [
  'index',
  'middle',
  'ring',
  'pinky',
  'thumb',
  'index-full',
  'middle-full',
  'ring-full',
  'pinky-full',
  'thumb-full'
];

type FingerBase = 'index' | 'middle' | 'ring' | 'pinky' | 'thumb';

function makeEntry(
  side: HandSide,
  row: string,
  column: number,
  finger: FingerBase,
  full = false
): KeyPoseMapping {
  return {
    side,
    pose: `${row}-row-${column}-${side}`,
    finger: (full ? `${finger}-full` : finger) as HighlightFinger
  };
}

export const HAND_KEYS: Record<string, KeyPoseMapping> = {};

function addRowMappings(
  keys: string,
  side: HandSide,
  rowType: string,
  columns: number[],
  fingers: FingerBase[],
  full = false
) {
  [...keys].forEach((key, index) => {
    HAND_KEYS[key] = makeEntry(side, rowType, columns[index], fingers[index], full);
  });
}

addRowMappings('qwert', 'left', 'top', [5, 4, 3, 2, 1], ['pinky', 'ring', 'middle', 'index', 'index']);
addRowMappings(
  'yuiop[]\\',
  'right',
  'top',
  [1, 2, 3, 4, 5, 6, 7, 8],
  ['index', 'index', 'middle', 'ring', 'pinky', 'pinky', 'pinky', 'pinky']
);
addRowMappings('asdfg', 'left', 'home', [5, 4, 3, 2, 1], ['pinky', 'ring', 'middle', 'index', 'index'], true);
addRowMappings(
  "hjkl;'",
  'right',
  'home',
  [1, 2, 3, 4, 5, 6],
  ['index', 'index', 'middle', 'ring', 'pinky', 'pinky'],
  true
);
HAND_KEYS[';'].pose = 'default-right';
addRowMappings('zxcvb', 'left', 'bottom', [5, 4, 3, 2, 1], ['pinky', 'ring', 'middle', 'index', 'index'], true);
addRowMappings('nm,./', 'right', 'bottom', [1, 2, 3, 4, 5], ['index', 'index', 'middle', 'ring', 'pinky'], true);
addRowMappings('`12345', 'left', 'num', [7, 6, 5, 4, 3, 2], ['pinky', 'pinky', 'ring', 'middle', 'index', 'index']);
addRowMappings(
  '67890-=',
  'right',
  'num',
  [0, 2, 3, 4, 5, 6, 7],
  ['index', 'index', 'middle', 'ring', 'pinky', 'pinky', 'pinky']
);

Object.assign(HAND_KEYS, {
  ' ': { side: 'right', pose: 'default-right', finger: 'thumb' },
  Enter: { side: 'right', pose: 'home-row-7-right', finger: 'pinky-full' },
  Backspace: { side: 'right', pose: 'num-row-7-right', finger: 'pinky' },
  Tab: { side: 'left', pose: 'top-row-7-left', finger: 'pinky' },
  CapsLock: { side: 'left', pose: 'home-row-6-left', finger: 'pinky-full' },
  Shift: { side: 'left', pose: 'bottom-row-6-left', finger: 'pinky-full' },
  ShiftLeft: { side: 'left', pose: 'bottom-row-6-left', finger: 'pinky-full' },
  ShiftRight: { side: 'right', pose: 'bottom-row-7-right', finger: 'pinky-full' },
  Control: { side: 'left', pose: 'option-left', finger: 'pinky' },
  ControlRight: { side: 'right', pose: 'option-right', finger: 'pinky' },
  Alt: { side: 'left', pose: 'option-left', finger: 'thumb' },
  AltRight: { side: 'right', pose: 'option-right', finger: 'thumb' },
  Meta: { side: 'left', pose: 'option-left', finger: 'thumb' },
  MetaRight: { side: 'right', pose: 'option-right', finger: 'thumb' },
  Escape: { side: 'left', pose: 'num-row-7-left', finger: 'pinky' }
} satisfies Record<string, KeyPoseMapping>);

const UNSHIFTED_BY_SHIFTED: Record<string, string> = Object.fromEntries(
  [...'~!@#$%^&*()_+{}|:"<>?'].map((shiftedKey, idx) => [
    shiftedKey,
    '`1234567890-=[]\\;\',./'[idx]
  ])
);

const SHIFTED_BY_UNSHIFTED: Record<string, string> = Object.fromEntries(
  Object.entries(UNSHIFTED_BY_SHIFTED).map(([shiftedKey, baseKey]) => [baseKey, shiftedKey])
);

/** Map DOM key codes / KeyDefinition ids to Keyflow pose keys. */
export const KEY_ID_TO_HAND_KEY: Record<string, string> = {
  ...Object.fromEntries(
    Array.from({ length: 26 }, (_, i) => {
      const ch = String.fromCharCode(65 + i);
      return [`Key${ch}`, ch.toLowerCase()];
    })
  ),
  ...Object.fromEntries(
    Array.from({ length: 10 }, (_, d) => [`Digit${d}`, String(d)])
  ),
  Backquote: '`',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
  Space: ' ',
  Spacebar: ' ',
  Enter: 'Enter',
  Backspace: 'Backspace',
  Tab: 'Tab',
  CapsLock: 'CapsLock',
  ShiftLeft: 'ShiftLeft',
  ShiftRight: 'ShiftRight',
  ControlLeft: 'Control',
  ControlRight: 'ControlRight',
  AltLeft: 'Alt',
  AltRight: 'AltRight',
  MetaLeft: 'Meta',
  MetaRight: 'MetaRight',
  Escape: 'Escape'
};

/** Normalize either a typed character ('f', 'A', '!', ' ', '\n') or DOM code ('KeyF', 'Digit1', 'Space') to Keyflow pose input. */
export function normalizeKeyInput(
  keyOrCode: string | null | undefined,
  shiftedOverride = false
): string | null {
  if (!keyOrCode) return null;
  let normalized = keyOrCode;
  if (normalized === '\n') normalized = 'Enter';
  else if (normalized === '\t') normalized = 'Tab';
  else if (normalized in KEY_ID_TO_HAND_KEY) {
    normalized = KEY_ID_TO_HAND_KEY[normalized];
  }

  if (shiftedOverride && normalized.length === 1) {
    if (/[a-z]/.test(normalized)) {
      return normalized.toUpperCase();
    }
    if (SHIFTED_BY_UNSHIFTED[normalized]) {
      return SHIFTED_BY_UNSHIFTED[normalized];
    }
  }
  return normalized;
}

/** Convert Keycraft's ActiveKeyInfo into Keyflow's expected character/key string. */
export function activeKeyInfoToHandKey(info: ActiveKeyInfo | null | undefined): string | null {
  if (!info || !info.keyId) return null;
  return normalizeKeyInput(info.keyId, Boolean(info.shiftId));
}

export function keyPose(keyOrCode: string | null | undefined): KeyPoseResult {
  const normalized = normalizeKeyInput(keyOrCode);
  if (!normalized) {
    return { key: null, pose: null, shift: false };
  }

  let key = normalized;
  let shift = false;
  if (key.length === 1 && /[A-Z]/.test(key)) {
    shift = true;
    key = key.toLowerCase();
  } else if (UNSHIFTED_BY_SHIFTED[key]) {
    shift = true;
    key = UNSHIFTED_BY_SHIFTED[key];
  }

  const pose = HAND_KEYS[key] || null;
  return { key, pose, shift };
}

export function resolveDualHandPoses(activeKey: string | null | undefined): DualHandPoseTarget {
  const { key, pose, shift } = keyPose(activeKey);
  const resolveSide = (side: HandSide): HandPoseTarget => {
    const active = pose?.side === side;
    const oppositeShift = Boolean(shift && pose && pose.side !== side);
    if (active && pose) {
      // Spacebar uses default-right resting thumb over Space; skip pinky alignment offset on Space.
      return {
        poseName: pose.pose,
        highlight: pose.finger,
        targetKey: key === ' ' ? null : key
      };
    }
    if (oppositeShift) {
      return {
        poseName: side === 'left' ? 'bottom-row-6-left' : 'bottom-row-7-right',
        highlight: 'pinky-full',
        targetKey: side === 'left' ? 'ShiftLeft' : 'ShiftRight'
      };
    }
    return {
      poseName: `default-${side}`,
      highlight: null,
      targetKey: null
    };
  };

  return {
    left: resolveSide('left'),
    right: resolveSide('right')
  };
}

/** Build fallback stage key centers directly from Keycraft's canonical 744px keyboard coordinates. */
export function buildDefaultKeycraftCenters(): Record<string, KeyCenter> {
  const scale = STAGE_WIDTH / CHASSIS_LOGICAL_WIDTH;
  const centers: Record<string, KeyCenter> = {};

  for (const [keyId, handKey] of Object.entries(KEY_ID_TO_HAND_KEY)) {
    const def = KEY_BY_ID.get(keyId);
    if (!def) continue;
    const point: KeyCenter = {
      x: Math.round(def.x * scale * 2) / 2,
      y: Math.round(def.y * scale * 2) / 2
    };
    centers[handKey] = point;
    if (keyId === 'ShiftLeft') {
      centers.Shift = point;
    }
    if (handKey.length === 1 && SHIFTED_BY_UNSHIFTED[handKey]) {
      centers[SHIFTED_BY_UNSHIFTED[handKey]] = point;
    }
  }

  return centers;
}

/**
 * Measure live DOM key centers inside KeyboardChassis relative to the 3D overlay stage box.
 * Works identically under responsive CSS transform scaling across desktop and mobile viewports.
 */
export function measureStageKeyCenters(
  keyboardContainer: HTMLElement,
  stageElement: HTMLElement
): Record<string, KeyCenter> | null {
  const stageRect = stageElement.getBoundingClientRect();
  if (stageRect.width < 20 || stageRect.height < 20) {
    return null;
  }

  const centers: Record<string, KeyCenter> = {};
  let measuredCount = 0;

  for (const [keyId, handKey] of Object.entries(KEY_ID_TO_HAND_KEY)) {
    const keyBtn = keyboardContainer.querySelector<HTMLElement>(`#virtual-key-${keyId}`);
    if (!keyBtn) continue;
    const rect = keyBtn.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) continue;

    const x = ((rect.left + rect.width / 2 - stageRect.left) / stageRect.width) * STAGE_WIDTH;
    const y = ((rect.top + rect.height / 2 - stageRect.top) / stageRect.height) * STAGE_HEIGHT;
    const point: KeyCenter = {
      x: Math.round(x * 2) / 2,
      y: Math.round(y * 2) / 2
    };

    centers[handKey] = point;
    if (keyId === 'ShiftLeft') {
      centers.Shift = point;
    }
    if (handKey.length === 1 && SHIFTED_BY_UNSHIFTED[handKey]) {
      centers[SHIFTED_BY_UNSHIFTED[handKey]] = point;
    }
    measuredCount += 1;
  }

  return measuredCount >= 20 ? centers : null;
}

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/** Least-squares linear fit y = a * x + b with singular/underdetermined guard. */
export function fitLinearLeastSquares(
  points: ReadonlyArray<readonly [number, number]>
): readonly [number, number] | null {
  const n = points.length;
  if (n < 2) return null;

  let sx = 0;
  let sy = 0;
  let xx = 0;
  let xy = 0;
  for (const [x, y] of points) {
    sx += x;
    sy += y;
    xx += x * x;
    xy += x * y;
  }

  const denom = n * xx - sx * sx;
  if (Math.abs(denom) < 1e-6) return null;

  const a = (n * xy - sx * sy) / denom;
  const b = (sy - a * sx) / n;
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return [a, b];
}

const SKIN_TINT_HEX: Record<HandSkinTone, number> = {
  'medium-light': 0xffffff,
  fair: 0xfff5ee,
  golden: 0xe6be9a,
  deep: 0x9c6848,
  cyber: 0x9ad8ff
};

export function getSkinTintHex(skinTone: HandSkinTone): number {
  return SKIN_TINT_HEX[skinTone] ?? 0xffffff;
}
