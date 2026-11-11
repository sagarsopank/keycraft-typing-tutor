import React, { useMemo } from 'react';
import { ActiveKeyInfo, HandSkinTone } from '../types';
import { ALL_KEYS, FINGER_HOME_POS, KEY_BY_ID, SKIN_TONE_PALETTES } from '../data/keyboard';
import { useTheme } from '../context/ThemeContext';

interface HandsOverlayProps {
  activeKeyInfo: ActiveKeyInfo;
  isPressing?: boolean;
  opacity?: number;
  skinTone?: HandSkinTone;
}

export const HandsOverlay: React.FC<HandsOverlayProps> = React.memo(({
  activeKeyInfo,
  isPressing = false,
  opacity = 0.72,
  skinTone = 'medium-light'
}) => {
  const { isDarkNeon, isClay } = useTheme();
  const { finger, targetKey, shiftId } = activeKeyInfo;

  const isShiftLeft = shiftId === 'ShiftLeft';
  const isShiftRight = shiftId === 'ShiftRight';
  const shiftLeftKey = KEY_BY_ID.get('ShiftLeft') || null;
  const shiftRightKey = KEY_BY_ID.get('ShiftRight') || null;

  const isLeftHandActive = (finger && finger.startsWith('L_')) || isShiftLeft;
  const isRightHandActive = (finger && finger.startsWith('R_')) || isShiftRight;

  const palette = SKIN_TONE_PALETTES[skinTone] || SKIN_TONE_PALETTES['medium-light'];

  // Calculate whole-hand palm translation so the entire hand glides toward target key
  const leftHandShift = useMemo(() => {
    if (!isLeftHandActive) {
      return { x: 0, y: 8 };
    }

    let refKey = targetKey;
    let refFinger = finger;

    if (isShiftLeft && (!finger || !finger.startsWith('L_'))) {
      refKey = shiftLeftKey;
      refFinger = 'L_PINKY';
    }

    if (!refKey || !refFinger) return { x: 0, y: -4 };

    const home = FINGER_HOME_POS[refFinger] || { x: 210, y: 161 };
    const rawDx = refKey.x - home.x;
    const rawDy = refKey.y - home.y;

    // Lateral bias based on which finger is active
    const fingerBiasX = (home.x - 200) * 0.16;

    return {
      x: rawDx * 0.38 + fingerBiasX,
      y: rawDy * 0.35 - 5 + (isPressing ? 3 : 0)
    };
  }, [isLeftHandActive, targetKey, finger, isShiftLeft, shiftLeftKey, isPressing]);

  const rightHandShift = useMemo(() => {
    if (!isRightHandActive) {
      return { x: 0, y: 8 };
    }

    let refKey = targetKey;
    let refFinger = finger;

    if (isShiftRight && (!finger || !finger.startsWith('R_'))) {
      refKey = shiftRightKey;
      refFinger = 'R_PINKY';
    }

    if (!refKey || !refFinger) return { x: 0, y: -4 };

    const home = FINGER_HOME_POS[refFinger] || { x: 480, y: 161 };
    const rawDx = refKey.x - home.x;
    const rawDy = refKey.y - home.y;

    const fingerBiasX = (home.x - 498) * 0.16;

    return {
      x: rawDx * 0.38 + fingerBiasX,
      y: rawDy * 0.35 - 5 + (isPressing ? 3 : 0)
    };
  }, [isRightHandActive, targetKey, finger, isShiftRight, shiftRightKey, isPressing]);

  // Finger tips coordinates calculation
  const getFingerCoords = (fingerId: keyof typeof FINGER_HOME_POS, handShift: { x: number; y: number }) => {
    const home = FINGER_HOME_POS[fingerId];
    if (!home) return { x: 0, y: 0, isActive: false };

    // Check shift key assignment
    if (fingerId === 'L_PINKY' && isShiftLeft && shiftLeftKey) {
      return {
        x: shiftLeftKey.x - handShift.x,
        y: shiftLeftKey.y - handShift.y + (isPressing ? 3 : 0),
        isActive: true
      };
    }
    if (fingerId === 'R_PINKY' && isShiftRight && shiftRightKey) {
      return {
        x: shiftRightKey.x - handShift.x,
        y: shiftRightKey.y - handShift.y + (isPressing ? 3 : 0),
        isActive: true
      };
    }

    if (finger !== fingerId || !targetKey) {
      return { x: home.x, y: home.y, isActive: false };
    }

    return {
      x: targetKey.x - handShift.x,
      y: targetKey.y - handShift.y + (isPressing ? 3 : 0),
      isActive: true
    };
  };

  const LP = getFingerCoords('L_PINKY', leftHandShift);
  const LR = getFingerCoords('L_RING', leftHandShift);
  const LM = getFingerCoords('L_MIDDLE', leftHandShift);
  const LI = getFingerCoords('L_INDEX', leftHandShift);
  const LT = getFingerCoords('L_THUMB', leftHandShift);

  const RT = getFingerCoords('R_THUMB', rightHandShift);
  const RI = getFingerCoords('R_INDEX', rightHandShift);
  const RM = getFingerCoords('R_MIDDLE', rightHandShift);
  const RR = getFingerCoords('R_RING', rightHandShift);
  const RP = getFingerCoords('R_PINKY', rightHandShift);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute left-0 right-0 top-[2px] z-20 flex justify-center overflow-visible"
      style={{ opacity }}
    >
      <svg
        viewBox="0 0 744 435"
        className="w-[744px] h-[435px] overflow-visible drop-shadow-sm"
      >
        <defs>
          {/* Shaded skin tone linear gradients */}
          <linearGradient id={`handSkinLeft-${skinTone}`} x1="0%" y1="0%" x2="100%" y2="85%">
            <stop offset="0%" stopColor={palette.leftGradient[0]} />
            <stop offset="48%" stopColor={palette.leftGradient[1]} />
            <stop offset="85%" stopColor={palette.leftGradient[2]} />
            <stop offset="100%" stopColor={palette.leftGradient[3]} />
          </linearGradient>

          <linearGradient id={`handSkinRight-${skinTone}`} x1="100%" y1="0%" x2="0%" y2="85%">
            <stop offset="0%" stopColor={palette.rightGradient[0]} />
            <stop offset="48%" stopColor={palette.rightGradient[1]} />
            <stop offset="85%" stopColor={palette.rightGradient[2]} />
            <stop offset="100%" stopColor={palette.rightGradient[3]} />
          </linearGradient>

          {/* Soft wrist fade-out mask */}
          <linearGradient id="wristFadeMask" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="white" stopOpacity="1" />
            <stop offset="90%" stopColor="white" stopOpacity="1" />
            <stop offset="100%" stopColor="white" stopOpacity="0.8" />
          </linearGradient>

          <mask id="handsBottomFade">
            <rect x="-80" y="-40" width="900" height="490" fill="url(#wristFadeMask)" />
          </mask>

          {/* Blue / Neon / Clay sleeve cuff gradient */}
          <linearGradient id="sleeveGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={isDarkNeon ? '#00B8FF' : isClay ? '#A78BFA' : '#3b82f6'} />
            <stop offset="100%" stopColor={isClay ? '#6D28D9' : '#1d4ed8'} />
          </linearGradient>

          {/* Active finger glow aura filter */}
          <filter id="activeFingerGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="8" result="blur" />
          </filter>

          <linearGradient id="blueFingerAura" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop
              offset="0%"
              stopColor={isDarkNeon ? '#00F0FF' : isClay ? '#EC4899' : '#1ca0f2'}
              stopOpacity={isDarkNeon ? '0.88' : isClay ? '0.68' : '0.75'}
            />
            <stop
              offset="65%"
              stopColor={isDarkNeon ? '#00B8FF' : isClay ? '#FDBCB4' : '#38b2f8'}
              stopOpacity={isDarkNeon ? '0.52' : '0.45'}
            />
            <stop offset="100%" stopColor={isClay ? '#FDBCB4' : '#38b2f8'} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        <g mask="url(#handsBottomFade)">
          {/* ============================================================== */}
          {/* LEFT HAND                                                      */}
          {/* ============================================================== */}
          <g
            style={{
              transform: `translate(${leftHandShift.x}px, ${leftHandShift.y}px)`,
              transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)'
            }}
          >
            {/* Active Finger Blue Glow Aura */}
            {LP.isActive && (
              <path
                d={`M ${LP.x} ${LP.y} L 122 255`}
                stroke="url(#blueFingerAura)"
                strokeWidth="44"
                strokeLinecap="round"
                filter="url(#activeFingerGlow)"
              />
            )}
            {LR.isActive && (
              <path
                d={`M ${LR.x} ${LR.y} L 164 248`}
                stroke="url(#blueFingerAura)"
                strokeWidth="46"
                strokeLinecap="round"
                filter="url(#activeFingerGlow)"
              />
            )}
            {LM.isActive && (
              <path
                d={`M ${LM.x} ${LM.y} L 204 245`}
                stroke="url(#blueFingerAura)"
                strokeWidth="46"
                strokeLinecap="round"
                filter="url(#activeFingerGlow)"
              />
            )}
            {LI.isActive && (
              <path
                d={`M ${LI.x} ${LI.y} L 236 258`}
                stroke="url(#blueFingerAura)"
                strokeWidth="48"
                strokeLinecap="round"
                filter="url(#activeFingerGlow)"
              />
            )}
            {LT.isActive && (
              <path
                d={`M ${LT.x} ${LT.y} L 258 345`}
                stroke="url(#blueFingerAura)"
                strokeWidth="50"
                strokeLinecap="round"
                filter="url(#activeFingerGlow)"
              />
            )}

            {/* Left Hand Articulated Fingers & Palm */}
            <g
              fill={`url(#handSkinLeft-${skinTone})`}
              stroke={palette.stroke}
              strokeWidth="1.5"
              strokeLinejoin="round"
            >
              {/* Left Pinky */}
              <path
                d={`M 103 262
                    C 100 225, ${LP.x - 16} ${LP.y + 30}, ${LP.x - 14} ${LP.y + 4}
                    C ${LP.x - 12} ${LP.y - 14}, ${LP.x + 12} ${LP.y - 14}, ${LP.x + 14} ${LP.y + 4}
                    C ${LP.x + 16} ${LP.y + 30}, 137 225, 140 252 Z`}
              />
              {/* Left Ring */}
              <path
                d={`M 138 250
                    C 142 208, ${LR.x - 17} ${LR.y + 30}, ${LR.x - 15} ${LR.y + 4}
                    C ${LR.x - 12} ${LR.y - 15}, ${LR.x + 12} ${LR.y - 15}, ${LR.x + 15} ${LR.y + 4}
                    C ${LR.x + 17} ${LR.y + 30}, 182 208, 179 246 Z`}
              />
              {/* Left Middle */}
              <path
                d={`M 177 246
                    C 184 202, ${LM.x - 18} ${LM.y + 32}, ${LM.x - 16} ${LM.y + 4}
                    C ${LM.x - 13} ${LM.y - 16}, ${LM.x + 13} ${LM.y - 16}, ${LM.x + 16} ${LM.y + 4}
                    C ${LM.x + 18} ${LM.y + 32}, 225 202, 218 248 Z`}
              />
              {/* Left Index */}
              <path
                d={`M 215 248
                    C 228 210, ${LI.x - 18} ${LI.y + 28}, ${LI.x - 15} ${LI.y + 4}
                    C ${LI.x - 11} ${LI.y - 15}, ${LI.x + 14} ${LI.y - 12}, ${LI.x + 15} ${LI.y + 7}
                    C ${LI.x + 14} ${LI.y + 32}, 262 226, 252 268 Z`}
              />
              {/* Left Palm, Thumb, and Wrist */}
              <path
                d={`M 103 255
                    C 101 295, 108 340, 114 382
                    L 98 432
                    L 246 432
                    L 256 386
                    C 276 364, 304 334, ${LT.x + 14} ${LT.y + 18}
                    C ${LT.x + 22} ${LT.y - 4}, ${LT.x - 2} ${LT.y - 16}, ${LT.x - 14} ${LT.y}
                    C ${LT.x - 24} ${LT.y + 14}, 266 312, 255 314
                    C 254 288, 254 270, 251 258
                    C 215 240, 145 242, 103 255 Z`}
              />
            </g>

            {/* Fingernails */}
            <g fill={palette.nailsFill} fillOpacity="0.65" stroke={palette.nailsStroke} strokeWidth="0.9">
              <rect x={LP.x - 7.5} y={LP.y - 8} width="15" height="13" rx="6" />
              <rect x={LR.x - 8.5} y={LR.y - 9} width="17" height="14" rx="7" />
              <rect x={LM.x - 9} y={LM.y - 9} width="18" height="15" rx="7" />
              <rect x={LI.x - 8.5} y={LI.y - 8} width="17" height="14" rx="7" />
            </g>

            {/* Spotlight on whichever left finger is active */}
            {LP.isActive && <circle cx={LP.x} cy={LP.y} r="18" fill={isDarkNeon ? '#00F0FF' : isClay ? '#EC4899' : '#1ca0f2'} fillOpacity={isDarkNeon ? '0.45' : '0.32'} />}
            {LR.isActive && <circle cx={LR.x} cy={LR.y} r="19" fill={isDarkNeon ? '#00F0FF' : isClay ? '#EC4899' : '#1ca0f2'} fillOpacity={isDarkNeon ? '0.45' : '0.32'} />}
            {LM.isActive && <circle cx={LM.x} cy={LM.y} r="19" fill={isDarkNeon ? '#00F0FF' : isClay ? '#EC4899' : '#1ca0f2'} fillOpacity={isDarkNeon ? '0.45' : '0.32'} />}
            {LI.isActive && <circle cx={LI.x} cy={LI.y} r="19" fill={isDarkNeon ? '#00F0FF' : isClay ? '#EC4899' : '#1ca0f2'} fillOpacity={isDarkNeon ? '0.45' : '0.32'} />}
            {LT.isActive && <circle cx={LT.x} cy={LT.y} r="20" fill={isDarkNeon ? '#00F0FF' : isClay ? '#EC4899' : '#1ca0f2'} fillOpacity={isDarkNeon ? '0.45' : '0.32'} />}

            {/* Left Hand Sleeve Cuff */}
            <path
              d="M 96 398 C 120 392, 230 392, 258 398 L 270 445 L 84 445 Z"
              fill="url(#sleeveGradient)"
              stroke={isDarkNeon ? '#00B8FF' : isClay ? '#6D28D9' : '#1d4ed8'}
              strokeWidth="1.5"
            />
          </g>

          {/* ============================================================== */}
          {/* RIGHT HAND                                                     */}
          {/* ============================================================== */}
          <g
            style={{
              transform: `translate(${rightHandShift.x}px, ${rightHandShift.y}px)`,
              transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)'
            }}
          >
            {/* Active Finger Blue Glow Aura */}
            {RT.isActive && (
              <path
                d={`M ${RT.x} ${RT.y} L 460 345`}
                stroke="url(#blueFingerAura)"
                strokeWidth="50"
                strokeLinecap="round"
                filter="url(#activeFingerGlow)"
              />
            )}
            {RI.isActive && (
              <path
                d={`M ${RI.x} ${RI.y} L 464 258`}
                stroke="url(#blueFingerAura)"
                strokeWidth="48"
                strokeLinecap="round"
                filter="url(#activeFingerGlow)"
              />
            )}
            {RM.isActive && (
              <path
                d={`M ${RM.x} ${RM.y} L 494 245`}
                stroke="url(#blueFingerAura)"
                strokeWidth="46"
                strokeLinecap="round"
                filter="url(#activeFingerGlow)"
              />
            )}
            {RR.isActive && (
              <path
                d={`M ${RR.x} ${RR.y} L 534 248`}
                stroke="url(#blueFingerAura)"
                strokeWidth="46"
                strokeLinecap="round"
                filter="url(#activeFingerGlow)"
              />
            )}
            {RP.isActive && (
              <path
                d={`M ${RP.x} ${RP.y} L 574 255`}
                stroke="url(#blueFingerAura)"
                strokeWidth="44"
                strokeLinecap="round"
                filter="url(#activeFingerGlow)"
              />
            )}

            {/* Right Hand Articulated Fingers & Palm */}
            <g
              fill={`url(#handSkinRight-${skinTone})`}
              stroke={palette.stroke}
              strokeWidth="1.5"
              strokeLinejoin="round"
            >
              {/* Right Pinky */}
              <path
                d={`M 594 262
                    C 597 225, ${RP.x + 16} ${RP.y + 30}, ${RP.x + 14} ${RP.y + 4}
                    C ${RP.x + 12} ${RP.y - 14}, ${RP.x - 12} ${RP.y - 14}, ${RP.x - 14} ${RP.y + 4}
                    C ${RP.x - 16} ${RP.y + 30}, 560 225, 557 252 Z`}
              />
              {/* Right Ring */}
              <path
                d={`M 559 250
                    C 555 208, ${RR.x + 17} ${RR.y + 30}, ${RR.x + 15} ${RR.y + 4}
                    C ${RR.x + 12} ${RR.y - 15}, ${RR.x - 12} ${RR.y - 15}, ${RR.x - 15} ${RR.y + 4}
                    C ${RR.x - 17} ${RR.y + 30}, 515 208, 518 246 Z`}
              />
              {/* Right Middle */}
              <path
                d={`M 520 246
                    C 513 202, ${RM.x + 18} ${RM.y + 32}, ${RM.x + 16} ${RM.y + 4}
                    C ${RM.x + 13} ${RM.y - 16}, ${RM.x - 13} ${RM.y - 16}, ${RM.x - 16} ${RM.y + 4}
                    C ${RM.x - 18} ${RM.y + 32}, 472 202, 479 248 Z`}
              />
              {/* Right Index */}
              <path
                d={`M 482 248
                    C 469 210, ${RI.x + 18} ${RI.y + 28}, ${RI.x + 15} ${RI.y + 4}
                    C ${RI.x + 11} ${RI.y - 15}, ${RI.x - 14} ${RI.y - 12}, ${RI.x - 15} ${RI.y + 7}
                    C ${RI.x - 14} ${RI.y + 32}, 435 226, 445 268 Z`}
              />
              {/* Right Palm, Thumb, and Wrist */}
              <path
                d={`M 594 255
                    C 596 295, 589 340, 583 382
                    L 599 432
                    L 451 432
                    L 441 386
                    C 421 364, 393 334, ${RT.x - 14} ${RT.y + 18}
                    C ${RT.x - 22} ${RT.y - 4}, ${RT.x + 2} ${RT.y - 16}, ${RT.x + 14} ${RT.y}
                    C ${RT.x + 24} ${RT.y + 14}, 431 312, 442 314
                    C 443 288, 443 270, 446 258
                    C 482 240, 552 242, 594 255 Z`}
              />
            </g>

            {/* Fingernails */}
            <g fill={palette.nailsFill} fillOpacity="0.65" stroke={palette.nailsStroke} strokeWidth="0.9">
              <rect x={RP.x - 7.5} y={RP.y - 8} width="15" height="13" rx="6" />
              <rect x={RR.x - 8.5} y={RR.y - 9} width="17" height="14" rx="7" />
              <rect x={RM.x - 9} y={RM.y - 9} width="18" height="15" rx="7" />
              <rect x={RI.x - 8.5} y={RI.y - 8} width="17" height="14" rx="7" />
            </g>

            {/* Spotlight on whichever right finger is active */}
            {RT.isActive && <circle cx={RT.x} cy={RT.y} r="20" fill={isDarkNeon ? '#00F0FF' : isClay ? '#EC4899' : '#1ca0f2'} fillOpacity={isDarkNeon ? '0.45' : '0.32'} />}
            {RI.isActive && <circle cx={RI.x} cy={RI.y} r="19" fill={isDarkNeon ? '#00F0FF' : isClay ? '#EC4899' : '#1ca0f2'} fillOpacity={isDarkNeon ? '0.45' : '0.32'} />}
            {RM.isActive && <circle cx={RM.x} cy={RM.y} r="19" fill={isDarkNeon ? '#00F0FF' : isClay ? '#EC4899' : '#1ca0f2'} fillOpacity={isDarkNeon ? '0.45' : '0.32'} />}
            {RR.isActive && <circle cx={RR.x} cy={RR.y} r="19" fill={isDarkNeon ? '#00F0FF' : isClay ? '#EC4899' : '#1ca0f2'} fillOpacity={isDarkNeon ? '0.45' : '0.32'} />}
            {RP.isActive && <circle cx={RP.x} cy={RP.y} r="18" fill={isDarkNeon ? '#00F0FF' : isClay ? '#EC4899' : '#1ca0f2'} fillOpacity={isDarkNeon ? '0.45' : '0.32'} />}

            {/* Right Hand Sleeve Cuff */}
            <path
              d="M 438 398 C 466 392, 576 392, 600 398 L 612 445 L 426 445 Z"
              fill="url(#sleeveGradient)"
              stroke={isDarkNeon ? '#00B8FF' : isClay ? '#6D28D9' : '#1d4ed8'}
              strokeWidth="1.5"
            />
          </g>
        </g>
      </svg>
    </div>
  );
});
