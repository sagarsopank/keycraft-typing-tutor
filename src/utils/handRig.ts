import { ActiveKeyInfo, FingerId } from '../types';
import { FINGER_HOME_POS, KEY_BY_ID } from '../data/keyboard';

export interface Point2D {
  x: number;
  y: number;
}

export interface NailGeometry {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  angleDeg: number;
  outlinePath: string;
  highlightPath: string;
}

export interface FingerJointChain {
  fingerId: FingerId;
  isActive: boolean;
  mcp: Point2D;
  pip: Point2D;
  dip: Point2D;
  tip: Point2D;
  webLeft: Point2D;
  webRight: Point2D;
  outerRootLeft: Point2D;
  outerRootRight: Point2D;
  widthProfile: readonly [number, number, number, number];
  angleDeg: number;
  fillPath: string;
  leftContourPath: string;
  rightContourPath: string;
  tipCapPath: string;
  pipCreasePath: string;
  dipCreasePath: string;
  knuckleHighlight: Point2D;
  tendonPath: string;
  nail: NailGeometry;
}

export interface ThumbJointChain {
  fingerId: 'L_THUMB' | 'R_THUMB';
  isActive: boolean;
  cmc: Point2D;
  mcp: Point2D;
  ip: Point2D;
  tip: Point2D;
  webUpperPoint: Point2D;
  heelOuterPoint: Point2D;
  widthProfile: readonly [number, number, number, number];
  angleDeg: number;
  fillPath: string;
  strokePath: string;
  mcpCreasePath: string;
  ipCreasePath: string;
  thenarCreasePath: string;
  nail: NailGeometry;
}

export interface HandRigSide {
  side: 'left' | 'right';
  isActive: boolean;
  shift: Point2D;
  wristTiltDeg: number;
  wristPivot: Point2D;
  palmPath: string;
  palmOuterContour: string;
  palmInnerWristContour: string;
  interdigitalWebPaths: readonly string[];
  wristCreasePaths: readonly string[];
  fingers: readonly FingerJointChain[];
  thumb: ThumbJointChain;
}

export interface DualHandsPose {
  left: HandRigSide;
  right: HandRigSide;
}

interface AugmentedPoint extends Point2D {
  idHint?: string;
}

/**
 * Exact horizontal symmetry sum of Home Row keys on the 744px logical keyboard:
 * KeyA(129) + Semicolon(610) = 739, KeyS(182) + KeyL(557) = 739,
 * KeyD(236) + KeyK(503) = 739, KeyF(289) + KeyJ(450) = 739.
 */
export const KEYBOARD_SYMMETRY_SUM_X = 739;

type NonThumbFingerId =
  | 'L_PINKY'
  | 'L_RING'
  | 'L_MIDDLE'
  | 'L_INDEX'
  | 'R_INDEX'
  | 'R_MIDDLE'
  | 'R_RING'
  | 'R_PINKY';

interface FingerAnatomySpec {
  mcp: Point2D;
  restTip: Point2D;
  wristTendonEnd: Point2D;
  /** Half-widths at [MCP base, PIP, DIP, Tip] matching tapered human fingers */
  widthProfile: readonly [number, number, number, number];
  /** Dorsal bone ratios [MCP->PIP, PIP->DIP, DIP->Tip] */
  segmentFractions: readonly [number, number, number];
  restLength: number;
  minReachFactor: number;
  maxReachFactor: number;
  comfortFlexPx: number;
  nailRatio: { rx: number; ry: number; insetPx: number };
}

function dist(a: Point2D, b: Point2D): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function mirrorX(x: number): number {
  return KEYBOARD_SYMMETRY_SUM_X - x;
}

function mirrorPoint(p: Point2D): Point2D {
  return { x: mirrorX(p.x), y: p.y };
}

function lerpPoint(a: Point2D, b: Point2D, t: number): Point2D {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function r1(v: number): number {
  return Math.round(v * 10) / 10;
}

function pt(p: Point2D): string {
  return `${r1(p.x)} ${r1(p.y)}`;
}

/** Inverse-transforms a world keyboard point into the translated & rotated palm local space. */
function worldToHandLocal(
  worldTarget: Point2D,
  shift: Point2D,
  pivot: Point2D,
  tiltDeg: number
): Point2D {
  const unshiftedX = worldTarget.x - shift.x;
  const unshiftedY = worldTarget.y - shift.y;
  if (Math.abs(tiltDeg) < 0.01) {
    return { x: unshiftedX, y: unshiftedY };
  }
  const rad = (-tiltDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = unshiftedX - pivot.x;
  const dy = unshiftedY - pivot.y;
  return {
    x: pivot.x + dx * cos - dy * sin,
    y: pivot.y + dx * sin + dy * cos
  };
}

/**
 * Left hand anatomical dorsal anchors aligned to Home Row A(129), S(182), D(236), F(289).
 * Enforces realistic dorsal hierarchy: Middle (94.2) > Ring (86.0) > Index (82.4) > Pinky (69.9).
 */
const LEFT_FINGER_SPECS: Record<
  'L_PINKY' | 'L_RING' | 'L_MIDDLE' | 'L_INDEX',
  FingerAnatomySpec
> = {
  L_PINKY: {
    mcp: { x: 140, y: 238 },
    restTip: { x: 130, y: 168 },
    wristTendonEnd: { x: 158, y: 326 },
    widthProfile: [9.8, 8.6, 7.5, 6.4],
    segmentFractions: [0.46, 0.30, 0.24],
    restLength: dist({ x: 140, y: 238 }, { x: 130, y: 168 }),
    minReachFactor: 0.72,
    maxReachFactor: 1.24,
    comfortFlexPx: 14,
    nailRatio: { rx: 4.3, ry: 5.0, insetPx: 6.2 }
  },
  L_RING: {
    mcp: { x: 184, y: 234 },
    restTip: { x: 182, y: 148 },
    wristTendonEnd: { x: 184, y: 325 },
    widthProfile: [11.0, 9.8, 8.7, 7.4],
    segmentFractions: [0.46, 0.31, 0.23],
    restLength: dist({ x: 184, y: 234 }, { x: 182, y: 148 }),
    minReachFactor: 0.72,
    maxReachFactor: 1.15,
    comfortFlexPx: 18,
    nailRatio: { rx: 5.1, ry: 5.8, insetPx: 7.0 }
  },
  L_MIDDLE: {
    mcp: { x: 230, y: 232 },
    restTip: { x: 236, y: 138 },
    wristTendonEnd: { x: 211, y: 324 },
    widthProfile: [11.8, 10.5, 9.4, 8.0],
    segmentFractions: [0.46, 0.31, 0.23],
    restLength: dist({ x: 230, y: 232 }, { x: 236, y: 138 }),
    minReachFactor: 0.72,
    maxReachFactor: 1.15,
    comfortFlexPx: 20,
    nailRatio: { rx: 5.5, ry: 6.2, insetPx: 7.5 }
  },
  L_INDEX: {
    mcp: { x: 274, y: 233 },
    restTip: { x: 289, y: 152 },
    wristTendonEnd: { x: 238, y: 325 },
    widthProfile: [11.6, 10.3, 9.2, 7.9],
    segmentFractions: [0.46, 0.31, 0.23],
    restLength: dist({ x: 274, y: 233 }, { x: 289, y: 152 }),
    minReachFactor: 0.72,
    maxReachFactor: 1.15,
    comfortFlexPx: 20,
    nailRatio: { rx: 5.4, ry: 5.9, insetPx: 7.2 }
  }
};

function getFingerSpec(fingerId: NonThumbFingerId): FingerAnatomySpec {
  const isRight = fingerId.startsWith('R_');
  const leftKey = (isRight ? `L_${fingerId.slice(2)}` : fingerId) as keyof typeof LEFT_FINGER_SPECS;
  const base = LEFT_FINGER_SPECS[leftKey];
  if (!isRight) return base;
  return {
    ...base,
    mcp: mirrorPoint(base.mcp),
    restTip: mirrorPoint(base.restTip),
    wristTendonEnd: mirrorPoint(base.wristTendonEnd)
  };
}

const LEFT_THUMB_SPEC = {
  cmc: { x: 256, y: 294 },
  restMcp: { x: 282, y: 274 },
  restIp: { x: 301, y: 262 },
  restTip: { x: 314, y: 256 },
  widthProfile: [18.5, 13.8, 11.2, 9.4] as const,
  minCurlLen: 44,
  maxExtendLen: 78
};

const LEFT_WRIST_PIVOT: Point2D = { x: 198, y: 330 };
const RIGHT_WRIST_PIVOT: Point2D = mirrorPoint(LEFT_WRIST_PIVOT);

/**
 * Distributes reach motion between bounded finger joint flexion/extension and palm/wrist movement,
 * so fingers never elongate past natural anatomical bounds on corner or top-row keys.
 */
function computeHandMotion(
  side: 'left' | 'right',
  activeFinger: FingerId | null,
  activeTargetWorld: AugmentedPoint | null,
  isPressing: boolean
): { shift: Point2D; wristTiltDeg: number; isActive: boolean } {
  const belongsToSide =
    activeFinger !== null &&
    activeTargetWorld !== null &&
    (side === 'left' ? activeFinger.startsWith('L_') : activeFinger.startsWith('R_'));

  if (!belongsToSide || !activeFinger || !activeTargetWorld) {
    return {
      shift: { x: 0, y: 6 },
      wristTiltDeg: 0,
      isActive: false
    };
  }

  let target: Point2D = activeTargetWorld;
  if (activeTargetWorld.idHint === 'Space') {
    target = {
      x: side === 'left' ? 328 : mirrorX(328),
      y: activeTargetWorld.y
    };
  }

  const pressDy = isPressing ? 3 : 0;
  const effectiveTarget: Point2D = { x: target.x, y: target.y + pressDy };
  const pivot = side === 'right' ? RIGHT_WRIST_PIVOT : LEFT_WRIST_PIVOT;

  if (activeFinger === 'L_THUMB' || activeFinger === 'R_THUMB') {
    const rest = side === 'left' ? LEFT_THUMB_SPEC.restTip : mirrorPoint(LEFT_THUMB_SPEC.restTip);
    const dx = effectiveTarget.x - rest.x;
    const dy = effectiveTarget.y - rest.y;
    const tilt = clamp(dx * 0.025, -2.5, 2.5);
    let shiftX = clamp(dx * 0.34, -46, 46);
    let shiftY = clamp(dy * 0.36 - 2, -28, 18);
    const cmc = side === 'right' ? mirrorPoint(LEFT_THUMB_SPEC.cmc) : LEFT_THUMB_SPEC.cmc;
    const localThumbTarget = worldToHandLocal(effectiveTarget, { x: shiftX, y: shiftY }, pivot, tilt);
    const tDx = localThumbTarget.x - cmc.x;
    const tDy = localThumbTarget.y - cmc.y;
    const tDist = Math.hypot(tDx, tDy);
    if (tDist > LEFT_THUMB_SPEC.maxExtendLen && tDist > 0.001) {
      const excess = tDist - LEFT_THUMB_SPEC.maxExtendLen;
      const rad = (tilt * Math.PI) / 180;
      const ux = tDx / tDist;
      const uy = tDy / tDist;
      shiftX += (ux * Math.cos(rad) - uy * Math.sin(rad)) * excess;
      shiftY += (ux * Math.sin(rad) + uy * Math.cos(rad)) * excess;
    }
    return {
      shift: { x: shiftX, y: shiftY },
      wristTiltDeg: tilt,
      isActive: true
    };
  }

  const spec = getFingerSpec(activeFinger as NonThumbFingerId);
  const dx = effectiveTarget.x - spec.restTip.x;
  const dy = effectiveTarget.y - spec.restTip.y;
  const distFromRest = Math.hypot(dx, dy);

  const comfort = spec.comfortFlexPx;
  const overRatio = distFromRest > comfort ? (distFromRest - comfort) / distFromRest : 0;
  const palmWeightX = 0.24 + 0.56 * overRatio;
  const palmWeightY = 0.28 + 0.62 * overRatio;

  let shiftX = clamp(dx * palmWeightX, -92, 92);
  let shiftY = clamp(dy * palmWeightY, -98, 36);
  const wristTiltDeg = clamp(dx * 0.032, -3.5, 3.5);

  // Enforce strict reach ceiling in exact rotated palm-local coordinates so finger never misses or stretches
  const maxAllowedLen = spec.restLength * spec.maxReachFactor;
  const localTarget = worldToHandLocal(effectiveTarget, { x: shiftX, y: shiftY }, pivot, wristTiltDeg);
  const reachDx = localTarget.x - spec.mcp.x;
  const reachDy = localTarget.y - spec.mcp.y;
  const reachDist = Math.hypot(reachDx, reachDy);

  if (reachDist > maxAllowedLen && reachDist > 0.001) {
    const excess = reachDist - maxAllowedLen;
    const rad = (wristTiltDeg * Math.PI) / 180;
    const ux = reachDx / reachDist;
    const uy = reachDy / reachDist;
    // Rotate excess vector from palm-local frame back into world translation
    shiftX += (ux * Math.cos(rad) - uy * Math.sin(rad)) * excess;
    shiftY += (ux * Math.sin(rad) + uy * Math.cos(rad)) * excess;
  }

  // Also ensure minimum flex comfort if compressed sharply downward (e.g. Z/X/C/B row)
  const minAllowedLen = spec.restLength * spec.minReachFactor;
  const postLocal = worldToHandLocal(effectiveTarget, { x: shiftX, y: shiftY }, pivot, wristTiltDeg);
  const postDx = postLocal.x - spec.mcp.x;
  const postDy = postLocal.y - spec.mcp.y;
  const postDist = Math.hypot(postDx, postDy);
  if (postDist < minAllowedLen && postDist > 0.001) {
    const deficit = minAllowedLen - postDist;
    const rad = (wristTiltDeg * Math.PI) / 180;
    const ux = postDx / postDist;
    const uy = postDy / postDist;
    shiftX -= (ux * Math.cos(rad) - uy * Math.sin(rad)) * deficit;
    shiftY -= (ux * Math.sin(rad) + uy * Math.cos(rad)) * deficit;
  }

  return {
    shift: {
      x: clamp(shiftX, -118, 118),
      y: clamp(shiftY, -124, 52)
    },
    wristTiltDeg,
    isActive: true
  };
}

/**
 * Generates closed finger fill + separated left/right flank & fingertip contours + web-level junctions
 * at ~24% of proximal phalanx so interdigital finger webs join naturally without blocky base cut lines.
 */
function buildFingerEnvelope(
  mcp: Point2D,
  pip: Point2D,
  dip: Point2D,
  tip: Point2D,
  w: readonly [number, number, number, number],
  webFrac = 0.24
): {
  fillPath: string;
  fullOpenStrokePath: string;
  leftContourFromMcp: string;
  rightContourFromMcp: string;
  leftContourFromWeb: string;
  rightContourFromWeb: string;
  tipCapPath: string;
  webLeft: Point2D;
  webRight: Point2D;
  rootLeft: Point2D;
  rootRight: Point2D;
} {
  const pts = [mcp, pip, dip, tip];
  const leftPts: Point2D[] = [];
  const rightPts: Point2D[] = [];

  for (let i = 0; i < pts.length; i++) {
    const pPrev = pts[Math.max(0, i - 1)];
    const pNext = pts[Math.min(pts.length - 1, i + 1)];
    let tx = pNext.x - pPrev.x;
    let ty = pNext.y - pPrev.y;
    const len = Math.hypot(tx, ty) || 1;
    tx /= len;
    ty /= len;
    const nx = ty;
    const ny = -tx;
    const hw = w[i];
    leftPts.push({ x: pts[i].x + nx * hw, y: pts[i].y + ny * hw });
    rightPts.push({ x: pts[i].x - nx * hw, y: pts[i].y - ny * hw });
  }

  let fdx = tip.x - dip.x;
  let fdy = tip.y - dip.y;
  const fLen = Math.hypot(fdx, fdy) || 1;
  fdx /= fLen;
  fdy /= fLen;

  const bulge = w[3] * 1.18;
  const tipL = leftPts[3];
  const tipR = rightPts[3];

  const nL = { x: leftPts[1].x - pip.x, y: leftPts[1].y - pip.y };
  const nLen = Math.hypot(nL.x, nL.y) || 1;
  const uxL = nL.x / nLen;
  const uyL = nL.y / nLen;

  const c1L = lerpPoint(leftPts[0], leftPts[1], 0.45);
  c1L.x -= uxL * 0.4;
  c1L.y -= uyL * 0.4;
  const c2L = lerpPoint(leftPts[0], leftPts[1], 0.72);

  const c1R = lerpPoint(rightPts[2], rightPts[1], 0.48);
  const c2R = lerpPoint(rightPts[1], rightPts[0], 0.55);
  c2R.x += uxL * 0.4;
  c2R.y += uyL * 0.4;

  // Compute points at interdigital web level (~24% up from MCP to PIP)
  const webLeft = lerpPoint(leftPts[0], leftPts[1], webFrac);
  const webRight = lerpPoint(rightPts[0], rightPts[1], webFrac);

  const leftUpper = [
    `C ${pt(lerpPoint(webLeft, leftPts[1], 0.5))}, ${pt(lerpPoint(webLeft, leftPts[1], 0.8))}, ${pt(leftPts[1])}`,
    `C ${pt(lerpPoint(leftPts[1], leftPts[2], 0.45))}, ${pt(lerpPoint(leftPts[1], leftPts[2], 0.65))}, ${pt(leftPts[2])}`,
    `L ${pt(tipL)}`
  ].join(' ');

  const rightUpperDesc = [
    `M ${pt(tipR)}`,
    `L ${pt(rightPts[2])}`,
    `C ${pt(c1R)}, ${pt(lerpPoint(rightPts[2], rightPts[1], 0.7))}, ${pt(rightPts[1])}`,
    `C ${pt(lerpPoint(rightPts[1], webRight, 0.35))}, ${pt(lerpPoint(rightPts[1], webRight, 0.7))}, ${pt(webRight)}`
  ].join(' ');

  const leftContourFromMcp = [
    `M ${pt(leftPts[0])}`,
    `C ${pt(c1L)}, ${pt(c2L)}, ${pt(leftPts[1])}`,
    `C ${pt(lerpPoint(leftPts[1], leftPts[2], 0.45))}, ${pt(lerpPoint(leftPts[1], leftPts[2], 0.65))}, ${pt(leftPts[2])}`,
    `L ${pt(tipL)}`
  ].join(' ');

  const rightContourFromMcp = [
    `M ${pt(tipR)}`,
    `L ${pt(rightPts[2])}`,
    `C ${pt(c1R)}, ${pt(lerpPoint(rightPts[2], rightPts[1], 0.7))}, ${pt(rightPts[1])}`,
    `C ${pt(lerpPoint(rightPts[1], rightPts[0], 0.3))}, ${pt(c2R)}, ${pt(rightPts[0])}`
  ].join(' ');

  const leftContourFromWeb = `M ${pt(webLeft)} ${leftUpper}`;
  const rightContourFromWeb = rightUpperDesc;

  const tipCapPath = `M ${pt(tipL)} C ${r1(tipL.x + fdx * bulge)} ${r1(tipL.y + fdy * bulge)}, ${r1(
    tipR.x + fdx * bulge
  )} ${r1(tipR.y + fdy * bulge)}, ${pt(tipR)}`;

  const fullOpenStrokePath = [
    `M ${pt(leftPts[0])}`,
    `C ${pt(c1L)}, ${pt(c2L)}, ${pt(leftPts[1])}`,
    `C ${pt(lerpPoint(leftPts[1], leftPts[2], 0.45))}, ${pt(lerpPoint(leftPts[1], leftPts[2], 0.65))}, ${pt(leftPts[2])}`,
    `L ${pt(tipL)}`,
    `C ${r1(tipL.x + fdx * bulge)} ${r1(tipL.y + fdy * bulge)}, ${r1(tipR.x + fdx * bulge)} ${r1(
      tipR.y + fdy * bulge
    )}, ${pt(tipR)}`,
    `L ${pt(rightPts[2])}`,
    `C ${pt(c1R)}, ${pt(lerpPoint(rightPts[2], rightPts[1], 0.7))}, ${pt(rightPts[1])}`,
    `C ${pt(lerpPoint(rightPts[1], rightPts[0], 0.3))}, ${pt(c2R)}, ${pt(rightPts[0])}`
  ].join(' ');

  return {
    fullOpenStrokePath,
    fillPath: `${fullOpenStrokePath} Z`,
    leftContourFromMcp,
    rightContourFromMcp,
    leftContourFromWeb,
    rightContourFromWeb,
    tipCapPath,
    webLeft,
    webRight,
    rootLeft: leftPts[0],
    rootRight: rightPts[0]
  };
}

/** Builds a natural human dorsal fingernail contour (curved proximal cuticle + softly rounded free edge). */
function buildNaturalNail(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angleDeg: number
): NailGeometry {
  // Local vertical nail around (0, 0): cuticle curve at +ry bottom, slightly narrower rounded tip at -ry
  const topW = rx * 0.86;
  const outlinePath = [
    `M ${r1(-rx)} ${r1(ry * 0.35)}`,
    `C ${r1(-rx * 1.02)} ${r1(-ry * 0.55)}, ${r1(-topW)} ${r1(-ry)}, 0 ${r1(-ry)}`,
    `C ${r1(topW)} ${r1(-ry)}, ${r1(rx * 1.02)} ${r1(-ry * 0.55)}, ${r1(rx)} ${r1(ry * 0.35)}`,
    `Q 0 ${r1(ry * 0.96)}, ${r1(-rx)} ${r1(ry * 0.35)} Z`
  ].join(' ');

  // Soft dorsal lunula / light sheen crescent near proximal cuticle
  const highlightPath = `M ${r1(-rx * 0.58)} ${r1(ry * 0.42)} Q 0 ${r1(ry * 0.72)}, ${r1(rx * 0.58)} ${r1(
    ry * 0.42
  )}`;

  return { cx, cy, rx, ry, angleDeg, outlinePath, highlightPath };
}

function buildCurvedCreasePath(joint: Point2D, dirX: number, dirY: number, halfSpan: number): string {
  const nx = -dirY;
  const ny = dirX;
  const left = { x: joint.x - nx * halfSpan, y: joint.y - ny * halfSpan };
  const right = { x: joint.x + nx * halfSpan, y: joint.y + ny * halfSpan };
  const ctrl = { x: joint.x + dirX * 1.6, y: joint.y + dirY * 1.6 };
  return `M ${pt(left)} Q ${pt(ctrl)}, ${pt(right)}`;
}

/** Solves an articulated 4-joint finger (MCP -> PIP -> DIP -> Tip) inside anatomical lengths. */
function solveFingerChain(
  fingerId: NonThumbFingerId,
  isRight: boolean,
  isTargetFinger: boolean,
  targetLocal: Point2D | null,
  sympatheticDelta: Point2D
): FingerJointChain {
  const spec = getFingerSpec(fingerId);
  const mcp = spec.mcp;

  const desiredTip: Point2D = isTargetFinger && targetLocal
    ? targetLocal
    : {
        x: spec.restTip.x + sympatheticDelta.x,
        y: spec.restTip.y + sympatheticDelta.y
      };

  let dx = desiredTip.x - mcp.x;
  let dy = desiredTip.y - mcp.y;
  let rawLen = Math.hypot(dx, dy);
  if (rawLen < 0.001) {
    dx = 0;
    dy = -spec.restLength;
    rawLen = spec.restLength;
  }

  const ux = dx / rawLen;
  const uy = dy / rawLen;

  const clampedLen = clamp(
    rawLen,
    spec.restLength * spec.minReachFactor,
    spec.restLength * spec.maxReachFactor
  );

  const flexionAmount = Math.max(0, 1 - clampedLen / spec.restLength);
  const lateralBiasSign = isRight ? 1 : -1;
  const archBow = (1.4 + flexionAmount * 4.8) * lateralBiasSign;
  const px = -uy;
  const py = ux;

  const pipDist = clampedLen * spec.segmentFractions[0];
  const dipDist = clampedLen * (spec.segmentFractions[0] + spec.segmentFractions[1]);

  const pip: Point2D = {
    x: mcp.x + ux * pipDist + px * archBow * 0.72,
    y: mcp.y + uy * pipDist + py * archBow * 0.72
  };
  const dip: Point2D = {
    x: mcp.x + ux * dipDist + px * archBow * 0.34,
    y: mcp.y + uy * dipDist + py * archBow * 0.34
  };
  const tip: Point2D = {
    x: mcp.x + ux * clampedLen,
    y: mcp.y + uy * clampedLen
  };

  let dux = tip.x - dip.x;
  let duy = tip.y - dip.y;
  const dLen = Math.hypot(dux, duy) || 1;
  dux /= dLen;
  duy /= dLen;

  const angleDeg = (Math.atan2(dux, -duy) * 180) / Math.PI;
  const nailCenter = {
    x: tip.x - dux * spec.nailRatio.insetPx,
    y: tip.y - duy * spec.nailRatio.insetPx
  };

  const envelope = buildFingerEnvelope(mcp, pip, dip, tip, spec.widthProfile);
  const tendonCtrl = {
    x: (mcp.x + spec.wristTendonEnd.x) / 2 + (isRight ? -2 : 2),
    y: (mcp.y + spec.wristTendonEnd.y) / 2
  };

  const isOuterPinky = fingerId.endsWith('PINKY');
  const isInnerIndex = fingerId.endsWith('INDEX');

  // Outer edges flow continuously to MCP/palm sides; inner web flanks stop at anatomical interdigital webs
  const leftContourPath =
    (!isRight && isOuterPinky) || (isRight && isInnerIndex)
      ? envelope.leftContourFromMcp
      : envelope.leftContourFromWeb;
  const rightContourPath =
    (!isRight && isInnerIndex) || (isRight && isOuterPinky)
      ? envelope.rightContourFromMcp
      : envelope.rightContourFromWeb;

  return {
    fingerId,
    isActive: isTargetFinger,
    mcp,
    pip,
    dip,
    tip,
    webLeft: envelope.webLeft,
    webRight: envelope.webRight,
    outerRootLeft: envelope.rootLeft,
    outerRootRight: envelope.rootRight,
    widthProfile: spec.widthProfile,
    angleDeg,
    fillPath: envelope.fillPath,
    leftContourPath,
    rightContourPath,
    tipCapPath: envelope.tipCapPath,
    pipCreasePath: buildCurvedCreasePath(pip, ux, uy, spec.widthProfile[1] * 0.56),
    dipCreasePath: buildCurvedCreasePath(dip, dux, duy, spec.widthProfile[2] * 0.52),
    knuckleHighlight: { x: mcp.x, y: mcp.y + 3 },
    tendonPath: `M ${pt(mcp)} Q ${pt(tendonCtrl)}, ${pt(spec.wristTendonEnd)}`,
    nail: buildNaturalNail(
      nailCenter.x,
      nailCenter.y,
      spec.nailRatio.rx,
      spec.nailRatio.ry,
      angleDeg
    )
  };
}

/** Independently solves 2-phalange articulated Thumb (CMC -> MCP -> IP -> Tip) + rotated thumbnail. */
function solveThumbChain(
  side: 'left' | 'right',
  isTargetThumb: boolean,
  targetLocal: Point2D | null,
  sympatheticDelta: Point2D
): ThumbJointChain {
  const isRight = side === 'right';
  const cmc = isRight ? mirrorPoint(LEFT_THUMB_SPEC.cmc) : LEFT_THUMB_SPEC.cmc;
  const restTip = isRight ? mirrorPoint(LEFT_THUMB_SPEC.restTip) : LEFT_THUMB_SPEC.restTip;

  const desiredTip: Point2D = isTargetThumb && targetLocal
    ? targetLocal
    : {
        x: restTip.x + sympatheticDelta.x * 0.45,
        y: restTip.y + sympatheticDelta.y * 0.45
      };

  let dx = desiredTip.x - cmc.x;
  let dy = desiredTip.y - cmc.y;
  let totalLen = Math.hypot(dx, dy);
  if (totalLen < 0.001) {
    dx = isRight ? -50 : 50;
    dy = -35;
    totalLen = Math.hypot(dx, dy);
  }
  const ux = dx / totalLen;
  const uy = dy / totalLen;

  const clampedLen = clamp(totalLen, LEFT_THUMB_SPEC.minCurlLen, LEFT_THUMB_SPEC.maxExtendLen);
  const tip: Point2D = { x: cmc.x + ux * clampedLen, y: cmc.y + uy * clampedLen };

  const radialOut = isRight ? -1 : 1;
  const px = -uy;
  const py = ux;

  const mcp = {
    x: cmc.x + ux * clampedLen * 0.36 + px * radialOut * 6.2,
    y: cmc.y + uy * clampedLen * 0.36 + py * radialOut * 6.2
  };
  const ip = {
    x: cmc.x + ux * clampedLen * 0.69 + px * radialOut * 3.2,
    y: cmc.y + uy * clampedLen * 0.69 + py * radialOut * 3.2
  };

  let dux = tip.x - ip.x;
  let duy = tip.y - ip.y;
  const dLen = Math.hypot(dux, duy) || 1;
  dux /= dLen;
  duy /= dLen;

  const angleDeg = (Math.atan2(dux, -duy) * 180) / Math.PI;
  const envelope = buildFingerEnvelope(cmc, mcp, ip, tip, LEFT_THUMB_SPEC.widthProfile, 0.38);

  // Seamless outer border: stop upper edge at thumb web junction rather than cutting inside palm
  const strokePath = isRight
    ? `${envelope.leftContourFromMcp} ${envelope.tipCapPath.replace(/^M [^ ]+ [^ ]+/, '')} ${envelope.rightContourFromWeb.replace(/^M [^ ]+ [^ ]+/, '')}`
    : `${envelope.leftContourFromWeb} ${envelope.tipCapPath.replace(/^M [^ ]+ [^ ]+/, '')} ${envelope.rightContourFromMcp.replace(/^M [^ ]+ [^ ]+/, '')}`;

  const webUpperPoint = isRight ? envelope.webRight : envelope.webLeft;
  const heelOuterPoint = isRight ? envelope.rootLeft : envelope.rootRight;

  // Gentle internal thenar cushion shading arc
  const thenarStart = {
    x: isRight ? mirrorX(274) : 274,
    y: 268
  };
  const thenarEnd = {
    x: isRight ? mirrorX(242) : 242,
    y: 312
  };
  const thenarCtrl = {
    x: isRight ? mirrorX(254) : 254,
    y: 292
  };

  return {
    fingerId: isRight ? 'R_THUMB' : 'L_THUMB',
    isActive: isTargetThumb,
    cmc,
    mcp,
    ip,
    tip,
    webUpperPoint,
    heelOuterPoint,
    widthProfile: LEFT_THUMB_SPEC.widthProfile,
    angleDeg,
    fillPath: envelope.fillPath,
    strokePath,
    mcpCreasePath: buildCurvedCreasePath(mcp, ux, uy, 6.8),
    ipCreasePath: buildCurvedCreasePath(ip, dux, duy, 5.8),
    thenarCreasePath: `M ${pt(thenarStart)} Q ${pt(thenarCtrl)}, ${pt(thenarEnd)}`,
    nail: buildNaturalNail(tip.x - dux * 7.4, tip.y - duy * 7.4, 5.6, 6.2, angleDeg)
  };
}

/**
 * Generates dorsal palm + bare anatomical wrist contours ending at y = 516 strictly
 * within the unified 744x520 SVG canvas, uniting interdigital U-webs and thumb web smoothly.
 */
function buildPalmAndWristPaths(
  side: 'left' | 'right',
  fingers: readonly FingerJointChain[],
  thumb: ThumbJointChain
) {
  const tx = (x: number) => (side === 'right' ? mirrorX(x) : x);

  const pinky = fingers.find((f) => f.fingerId.endsWith('PINKY'))!;
  const ring = fingers.find((f) => f.fingerId.endsWith('RING'))!;
  const middle = fingers.find((f) => f.fingerId.endsWith('MIDDLE'))!;
  const index = fingers.find((f) => f.fingerId.endsWith('INDEX'))!;

  const outerKnuckle = { x: pinky.mcp.x + (side === 'right' ? 9.8 : -9.8), y: pinky.mcp.y };
  const innerKnuckle = { x: index.mcp.x + (side === 'right' ? -11.6 : 11.6), y: index.mcp.y };

  // Ordered left-to-right on screen for uniform web bridging
  const ltrFingers = side === 'left' ? [pinky, ring, middle, index] : [index, middle, ring, pinky];
  const interdigitalWebPaths: string[] = [];
  const webTopPathSteps: string[] = [];

  for (let i = 0; i < ltrFingers.length - 1; i++) {
    const a = ltrFingers[i].webRight;
    const b = ltrFingers[i + 1].webLeft;
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + 4.5 };
    interdigitalWebPaths.push(`M ${pt(a)} Q ${pt(mid)}, ${pt(b)}`);
    webTopPathSteps.push(`L ${pt(a)} Q ${pt(mid)}, ${pt(b)}`);
  }

  const ulnarPalm = { x: tx(126), y: 288 };
  const ulnarWrist = { x: tx(139), y: 328 };
  const ulnarForearm = { x: tx(129), y: 516 };

  const radialForearm = { x: tx(250), y: 516 };
  const radialWrist = { x: tx(258), y: 328 };

  const leftEdgeRoot = side === 'left' ? outerKnuckle : innerKnuckle;
  const rightEdgeRoot = side === 'left' ? innerKnuckle : outerKnuckle;

  // Walk clockwise from left-edge finger root up along webs -> right-edge root -> right wrist/forearm -> bottom -> left wrist/forearm
  const palmPathParts = [
    `M ${pt(leftEdgeRoot)}`,
    ...webTopPathSteps,
    `L ${pt(rightEdgeRoot)}`,
    side === 'left'
      ? `C ${pt({ x: tx(284), y: 248 })}, ${pt(thumb.webUpperPoint)}, ${pt(thumb.heelOuterPoint)} C ${pt({ x: tx(264), y: 318 })}, ${pt(radialWrist)}, ${pt({ x: radialWrist.x - 2, y: 378 })} C ${pt({ x: radialWrist.x - 2, y: 416 })}, ${pt({ x: radialForearm.x + 2, y: 458 })}, ${pt(radialForearm)}`
      : `C ${pt(ulnarPalm)}, ${pt({ x: ulnarPalm.x - 4, y: 310 })}, ${pt(ulnarWrist)} C ${pt({ x: ulnarWrist.x - 2, y: 378 })}, ${pt({ x: ulnarForearm.x - 4, y: 446 })}, ${pt(ulnarForearm)}`,
    side === 'left' ? `L ${pt(ulnarForearm)}` : `L ${pt(radialForearm)}`,
    side === 'left'
      ? `C ${pt({ x: ulnarForearm.x + 4, y: 446 })}, ${pt({ x: ulnarWrist.x + 2, y: 378 })}, ${pt(ulnarWrist)} C ${pt({ x: ulnarPalm.x + 4, y: 310 })}, ${pt(ulnarPalm)}, ${pt(outerKnuckle)} Z`
      : `C ${pt({ x: radialForearm.x - 2, y: 458 })}, ${pt({ x: radialWrist.x + 2, y: 416 })}, ${pt({ x: radialWrist.x + 2, y: 378 })} C ${pt(radialWrist)}, ${pt({ x: tx(264), y: 318 })}, ${pt(thumb.heelOuterPoint)} L ${pt(thumb.webUpperPoint)} C ${pt({ x: tx(284), y: 248 })}, ${pt({ x: innerKnuckle.x - 2, y: 242 })}, ${pt(innerKnuckle)} Z`
  ];

  const palmPath = palmPathParts.join(' ');

  const palmOuterContour = [
    `M ${pt(outerKnuckle)}`,
    `C ${pt(ulnarPalm)}, ${pt({ x: ulnarPalm.x + (side === 'right' ? -4 : 4), y: 310 })}, ${pt(ulnarWrist)}`,
    `C ${pt({ x: ulnarWrist.x + (side === 'right' ? -2 : 2), y: 378 })}, ${pt({ x: ulnarForearm.x + (side === 'right' ? -4 : 4), y: 446 })}, ${pt(ulnarForearm)}`
  ].join(' ');

  const webCtrl = {
    x: (innerKnuckle.x + thumb.webUpperPoint.x) * 0.5 + (side === 'right' ? -3 : 3),
    y: (innerKnuckle.y + thumb.webUpperPoint.y) * 0.5 + 4
  };
  const palmInnerWristContour = [
    `M ${pt(innerKnuckle)} Q ${pt(webCtrl)}, ${pt(thumb.webUpperPoint)}`,
    `M ${pt(thumb.heelOuterPoint)}`,
    `C ${pt({ x: tx(264), y: 316 })}, ${pt(radialWrist)}, ${pt({ x: radialWrist.x + (side === 'right' ? 2 : -2), y: 378 })}`,
    `C ${pt({ x: radialWrist.x + (side === 'right' ? 2 : -2), y: 416 })}, ${pt({ x: radialForearm.x + (side === 'right' ? -2 : 2), y: 458 })}, ${pt(radialForearm)}`
  ].join(' ');

  const wristCreasePaths = [
    `M ${r1(tx(148))} 331 Q ${r1(tx(198))} 337, ${r1(tx(248))} 329`,
    `M ${r1(tx(239))} 314 C ${r1(tx(244))} 324, ${r1(tx(245))} 338, ${r1(tx(243))} 354`
  ];

  return {
    palmPath,
    palmOuterContour,
    palmInnerWristContour,
    interdigitalWebPaths,
    wristCreasePaths
  };
}

/** Resolves complete articulated Left & Right hand poses for the active typing keystroke state. */
export function computeHandRigPose(
  activeKeyInfo: ActiveKeyInfo,
  isPressing = false
): DualHandsPose {
  const { finger, targetKey, shiftId } = activeKeyInfo;
  const isShiftLeft = shiftId === 'ShiftLeft';
  const isShiftRight = shiftId === 'ShiftRight';
  const shiftLeftKey = KEY_BY_ID.get('ShiftLeft') || null;
  const shiftRightKey = KEY_BY_ID.get('ShiftRight') || null;

  let leftActiveFinger: FingerId | null = null;
  let leftTargetWorld: AugmentedPoint | null = null;
  if (isShiftLeft && shiftLeftKey && (!finger || !finger.startsWith('L_'))) {
    leftActiveFinger = 'L_PINKY';
    leftTargetWorld = { x: shiftLeftKey.x, y: shiftLeftKey.y, idHint: 'ShiftLeft' };
  } else if (finger && finger.startsWith('L_') && targetKey) {
    leftActiveFinger = finger;
    leftTargetWorld = {
      x: targetKey.id === 'Space' ? 328 : targetKey.x,
      y: targetKey.y,
      idHint: targetKey.id
    };
  }

  let rightActiveFinger: FingerId | null = null;
  let rightTargetWorld: AugmentedPoint | null = null;
  if (isShiftRight && shiftRightKey && (!finger || !finger.startsWith('R_'))) {
    rightActiveFinger = 'R_PINKY';
    rightTargetWorld = { x: shiftRightKey.x, y: shiftRightKey.y, idHint: 'ShiftRight' };
  } else if (finger && finger.startsWith('R_') && targetKey) {
    rightActiveFinger = finger;
    rightTargetWorld = {
      x: targetKey.id === 'Space' ? mirrorX(328) : targetKey.x,
      y: targetKey.y,
      idHint: targetKey.id
    };
  }

  const buildSide = (
    side: 'left' | 'right',
    activeFinger: FingerId | null,
    targetWorld: AugmentedPoint | null
  ): HandRigSide => {
    const isRight = side === 'right';
    const pivot = isRight ? RIGHT_WRIST_PIVOT : LEFT_WRIST_PIVOT;
    const motion = computeHandMotion(side, activeFinger, targetWorld, isPressing);

    const targetLocal =
      targetWorld && activeFinger
        ? worldToHandLocal(
            {
              x: targetWorld.x,
              y: targetWorld.y + (isPressing ? 3 : 0)
            },
            motion.shift,
            pivot,
            motion.wristTiltDeg
          )
        : null;

    const activeSpec =
      activeFinger && !activeFinger.endsWith('THUMB')
        ? getFingerSpec(activeFinger as NonThumbFingerId)
        : null;
    const sympatheticDelta: Point2D =
      targetLocal && activeSpec
        ? {
            x: clamp((targetLocal.x - activeSpec.restTip.x) * 0.12, -5, 5),
            y: clamp((targetLocal.y - activeSpec.restTip.y) * 0.14, -7, 4)
          }
        : { x: 0, y: 0 };

    const fingerIds: readonly NonThumbFingerId[] = isRight
      ? ['R_PINKY', 'R_RING', 'R_MIDDLE', 'R_INDEX']
      : ['L_PINKY', 'L_RING', 'L_MIDDLE', 'L_INDEX'];

    const fingers = fingerIds.map((fid) =>
      solveFingerChain(
        fid,
        isRight,
        activeFinger === fid,
        activeFinger === fid ? targetLocal : null,
        sympatheticDelta
      )
    );

    const thumbId: 'L_THUMB' | 'R_THUMB' = isRight ? 'R_THUMB' : 'L_THUMB';
    const thumb = solveThumbChain(
      side,
      activeFinger === thumbId,
      activeFinger === thumbId ? targetLocal : null,
      sympatheticDelta
    );

    const palm = buildPalmAndWristPaths(side, fingers, thumb);

    return {
      side,
      isActive: motion.isActive,
      shift: motion.shift,
      wristTiltDeg: motion.wristTiltDeg,
      wristPivot: pivot,
      ...palm,
      fingers,
      thumb
    };
  };

  return {
    left: buildSide('left', leftActiveFinger, leftTargetWorld),
    right: buildSide('right', rightActiveFinger, rightTargetWorld)
  };
}

/** Exports anatomical anchor geometry for unit tests cleanly. */
export const HAND_RIG_HOME_REF = {
  FINGER_HOME_POS,
  LEFT_FINGER_SPECS,
  LEFT_THUMB_SPEC
};
