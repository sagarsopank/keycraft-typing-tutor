import React, { useId, useMemo } from 'react';
import { ActiveKeyInfo, HandSkinTone } from '../types';
import { SKIN_TONE_PALETTES } from '../data/keyboard';
import { useTheme } from '../context/ThemeContext';
import { computeHandRigPose, HandRigSide } from '../utils/handRig';

export interface HandsSvgFallbackProps {
  activeKeyInfo: ActiveKeyInfo;
  isPressing?: boolean;
  opacity?: number;
  skinTone?: HandSkinTone;
  visible?: boolean;
}

/** Graceful 2D parametric SVG fallback if WebGL or 3D assets are unavailable. */
export const HandsSvgFallback: React.FC<HandsSvgFallbackProps> = React.memo(({
  activeKeyInfo,
  isPressing = false,
  opacity = 0.72,
  skinTone = 'medium-light',
  visible = true
}) => {
  const uid = useId().replace(/:/g, '');
  const { isClay } = useTheme();
  const palette = SKIN_TONE_PALETTES[skinTone] || SKIN_TONE_PALETTES['medium-light'];

  const pose = useMemo(
    () => computeHandRigPose(activeKeyInfo, isPressing),
    [activeKeyInfo, isPressing]
  );

  const ids = {
    skinLeft: `kc-skin-left-${skinTone}-${uid}`,
    skinRight: `kc-skin-right-${skinTone}-${uid}`,
    knuckleShine: `kc-knuckle-${skinTone}-${uid}`,
    wristFadeMask: `kc-wrist-fade-${uid}`,
    handsBottomFade: `kc-hands-mask-${uid}`,
    fingerAura: `kc-finger-aura-${uid}`
  };

  const highlightHex = (isClay ? '#EC4899' : '#1ca0f2');
  const spotlightOpacity = (isClay ? 0.34 : 0.3);

  const renderHandSide = (hand: HandRigSide) => {
    const skinFill = `url(#${hand.side === 'left' ? ids.skinLeft : ids.skinRight})`;
    const isCyber = skinTone === 'cyber';

    return (
      <g
        key={hand.side}
        className="kc-hand-glide"
        style={{
          transformBox: 'view-box',
          transformOrigin: `${hand.wristPivot.x}px ${hand.wristPivot.y}px`,
          transform: `translate(${hand.shift.x}px, ${hand.shift.y}px) rotate(${hand.wristTiltDeg}deg)`
        }}
      >
        {hand.fingers.map(
          (f) =>
            f.isActive && (
              <g key={`aura-${f.fingerId}`}>
                <path
                  d={`M ${f.tip.x} ${f.tip.y} L ${f.mcp.x} ${f.mcp.y}`}
                  stroke={`url(#${ids.fingerAura})`}
                  strokeWidth="40"
                  strokeOpacity="0.32"
                  strokeLinecap="round"
                />
                <path
                  d={`M ${f.tip.x} ${f.tip.y} L ${f.mcp.x} ${f.mcp.y}`}
                  stroke={`url(#${ids.fingerAura})`}
                  strokeWidth="22"
                  strokeOpacity="0.5"
                  strokeLinecap="round"
                />
              </g>
            )
        )}
        {hand.thumb.isActive && (
          <g key={`aura-${hand.thumb.fingerId}`}>
            <path
              d={`M ${hand.thumb.tip.x} ${hand.thumb.tip.y} L ${hand.thumb.cmc.x} ${hand.thumb.cmc.y}`}
              stroke={`url(#${ids.fingerAura})`}
              strokeWidth="42"
              strokeOpacity="0.32"
              strokeLinecap="round"
            />
            <path
              d={`M ${hand.thumb.tip.x} ${hand.thumb.tip.y} L ${hand.thumb.cmc.x} ${hand.thumb.cmc.y}`}
              stroke={`url(#${ids.fingerAura})`}
              strokeWidth="24"
              strokeOpacity="0.5"
              strokeLinecap="round"
            />
          </g>
        )}

        <g fill={skinFill} stroke="none">
          <path d={hand.palmPath} />
          <path d={hand.thumb.fillPath} />
          {hand.fingers.map((f) => (
            <path key={`fill-${f.fingerId}`} d={f.fillPath} />
          ))}
        </g>

        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {hand.fingers.map((f) => (
            <path
              key={`tendon-${f.fingerId}`}
              d={f.tendonPath}
              stroke={palette.stroke}
              strokeWidth="1.05"
              strokeOpacity={isCyber ? 0.25 : 0.13}
            />
          ))}

          {hand.fingers.map((f) => (
            <ellipse
              key={`knuckle-${f.fingerId}`}
              cx={f.knuckleHighlight.x}
              cy={f.knuckleHighlight.y}
              rx={f.widthProfile[0] * 0.56}
              ry={3.8}
              fill={`url(#${ids.knuckleShine})`}
              opacity={skinTone === 'deep' ? 0.28 : isCyber ? 0.45 : 0.38}
            />
          ))}

          {hand.fingers.map((f) => (
            <g key={`creases-${f.fingerId}`} stroke={palette.stroke} strokeWidth="0.95">
              <path d={f.pipCreasePath} strokeOpacity={isCyber ? 0.34 : 0.24} />
              <path d={f.dipCreasePath} strokeOpacity={isCyber ? 0.28 : 0.18} />
            </g>
          ))}

          <path
            d={hand.thumb.mcpCreasePath}
            stroke={palette.stroke}
            strokeWidth="0.95"
            strokeOpacity={isCyber ? 0.32 : 0.22}
          />
          <path
            d={hand.thumb.ipCreasePath}
            stroke={palette.stroke}
            strokeWidth="0.9"
            strokeOpacity={isCyber ? 0.26 : 0.17}
          />
          <path
            d={hand.thumb.thenarCreasePath}
            stroke={palette.stroke}
            strokeWidth="1.15"
            strokeOpacity={isCyber ? 0.28 : 0.18}
          />

          <path
            d={hand.wristCreasePaths[0]}
            stroke={palette.stroke}
            strokeWidth="1.1"
            strokeOpacity={isCyber ? 0.3 : 0.2}
          />
          <path
            d={hand.wristCreasePaths[1]}
            stroke={palette.stroke}
            strokeWidth="1"
            strokeOpacity={isCyber ? 0.22 : 0.14}
          />
        </g>

        <g
          fill="none"
          stroke={palette.stroke}
          strokeWidth="1.45"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={hand.palmOuterContour} />
          <path d={hand.palmInnerWristContour} />
          {hand.interdigitalWebPaths.map((d, idx) => (
            <path key={`web-${idx}`} d={d} />
          ))}
          <path d={hand.thumb.strokePath} />
          {hand.fingers.map((f) => (
            <g key={`stroke-${f.fingerId}`}>
              <path d={f.leftContourPath} />
              <path d={f.tipCapPath} />
              <path d={f.rightContourPath} />
            </g>
          ))}
        </g>

        <g>
          {[
            ...hand.fingers.map((f) => ({ id: f.fingerId, nail: f.nail })),
            { id: hand.thumb.fingerId, nail: hand.thumb.nail }
          ].map(({ id, nail }) => (
            <g
              key={`nail-${id}`}
              transform={`translate(${nail.cx}, ${nail.cy}) rotate(${nail.angleDeg})`}
            >
              <path
                d={nail.outlinePath}
                fill={palette.nailsFill}
                fillOpacity="0.72"
                stroke={palette.nailsStroke}
                strokeWidth="0.85"
              />
              <path
                d={nail.highlightPath}
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity="0.48"
                strokeWidth="0.8"
                strokeLinecap="round"
              />
            </g>
          ))}
        </g>

        {hand.fingers.map(
          (f) =>
            f.isActive && (
              <circle
                key={`spot-${f.fingerId}`}
                cx={f.tip.x}
                cy={f.tip.y}
                r={f.fingerId.endsWith('PINKY') ? 15 : 17}
                fill={highlightHex}
                fillOpacity={spotlightOpacity}
              />
            )
        )}

        {hand.thumb.isActive && (
          <circle
            cx={hand.thumb.tip.x}
            cy={hand.thumb.tip.y}
            r={18}
            fill={highlightHex}
            fillOpacity={spotlightOpacity}
          />
        )}
      </g>
    );
  };

  return (
    <div
      aria-hidden="true"
      data-hands-mode="svg-fallback"
      className="pointer-events-none select-none absolute left-0 right-0 top-[2px] z-20 flex justify-center overflow-visible transition-opacity duration-200"
      style={{ opacity: visible ? opacity : 0 }}
    >
      <svg viewBox="0 0 744 520" className="w-full h-auto overflow-visible drop-shadow-sm">
        <defs>
          <linearGradient
            id={ids.skinLeft}
            gradientUnits="userSpaceOnUse"
            x1="120"
            y1="140"
            x2="295"
            y2="395"
          >
            <stop offset="0%" stopColor={palette.leftGradient[0]} />
            <stop offset="48%" stopColor={palette.leftGradient[1]} />
            <stop offset="85%" stopColor={palette.leftGradient[2]} />
            <stop offset="100%" stopColor={palette.leftGradient[3]} />
          </linearGradient>

          <linearGradient
            id={ids.skinRight}
            gradientUnits="userSpaceOnUse"
            x1="619"
            y1="140"
            x2="444"
            y2="395"
          >
            <stop offset="0%" stopColor={palette.rightGradient[0]} />
            <stop offset="48%" stopColor={palette.rightGradient[1]} />
            <stop offset="85%" stopColor={palette.rightGradient[2]} />
            <stop offset="100%" stopColor={palette.rightGradient[3]} />
          </linearGradient>

          <linearGradient id={ids.knuckleShine} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
            <stop offset="100%" stopColor={palette.stroke} stopOpacity="0.16" />
          </linearGradient>

          <linearGradient id={ids.wristFadeMask} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="white" stopOpacity="1" />
            <stop offset="57%" stopColor="white" stopOpacity="1" />
            <stop offset="67%" stopColor="white" stopOpacity="0.48" />
            <stop offset="75%" stopColor="white" stopOpacity="0" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </linearGradient>

          <mask
            id={ids.handsBottomFade}
            maskUnits="userSpaceOnUse"
            x="-40"
            y="0"
            width="824"
            height="520"
          >
            <rect x="-40" y="0" width="824" height="520" fill={`url(#${ids.wristFadeMask})`} />
          </mask>

          <linearGradient id={ids.fingerAura} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop
              offset="0%"
              stopColor={(isClay ? '#EC4899' : '#1ca0f2')}
              stopOpacity={(isClay ? '0.48' : '0.52')}
            />
            <stop
              offset="65%"
              stopColor={(isClay ? '#FDBCB4' : '#38b2f8')}
              stopOpacity={'0.24'}
            />
            <stop offset="100%" stopColor={isClay ? '#FDBCB4' : '#38b2f8'} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        <g mask={`url(#${ids.handsBottomFade})`}>
          {renderHandSide(pose.left)}
          {renderHandSide(pose.right)}
        </g>
      </svg>
    </div>
  );
});

HandsSvgFallback.displayName = 'HandsSvgFallback';
