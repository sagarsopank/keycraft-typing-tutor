import React from 'react';
import { CheckCircle2, Lightbulb, Trophy, Hand } from 'lucide-react';
import { ActiveKeyInfo } from '../types';
import { getFingerAccessibleName } from '../data/keyboard';

interface PracticeTipsPanelProps {
  activeKeyInfo: ActiveKeyInfo;
  accuracy: number;
  wpm: number;
  isPlaying: boolean;
}

const CORE_TIPS = [
  'Use all fingers',
  'Keep your hands on home row',
  'Type smoothly'
];

/**
 * Decorative futuristic companion widget displayed cleanly beside the practice desk
 * on wide desktop viewports when Dark Neon theme is active.
 */
export const DarkNeonMascotCard: React.FC = () => {
  return (
    <aside
      aria-hidden="true"
      className="hidden xl:flex flex-col items-center justify-center w-[196px] shrink-0 select-none pointer-events-none animate-fadeIn"
    >
      <div className="relative flex flex-col items-center">
        {/* Soft cyan & purple ambient halo behind mascot */}
        <div className="absolute -top-4 w-36 h-36 rounded-full bg-[#00B8FF]/25 blur-2xl animate-neon-glow" />

        {/* Cute Cyber Bot SVG */}
        <svg
          viewBox="0 0 180 155"
          className="w-[152px] h-[130px] relative z-10 drop-shadow-[0_12px_24px_rgba(0,184,255,0.35)]"
        >
          <defs>
            <linearGradient id="botBodyGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e2e8f0" />
              <stop offset="55%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#94a3b8" />
            </linearGradient>
            <linearGradient id="botHeadPhoneGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00F0FF" />
              <stop offset="100%" stopColor="#087BFF" />
            </linearGradient>
            <linearGradient id="botVisorGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#030817" />
              <stop offset="100%" stopColor="#0B1835" />
            </linearGradient>
          </defs>

          {/* Sparkles */}
          <path d="M138 22 L144 10" stroke="#FFD43B" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M148 30 L158 24" stroke="#FFD43B" strokeWidth="3.5" strokeLinecap="round" />

          {/* Antenna & Headphones */}
          <rect x="28" y="42" width="16" height="36" rx="8" fill="url(#botHeadPhoneGrad)" />
          <rect x="132" y="42" width="16" height="36" rx="8" fill="url(#botHeadPhoneGrad)" />
          <path
            d="M42 48 C42 16, 134 16, 134 48"
            stroke="#087BFF"
            strokeWidth="8"
            strokeLinecap="round"
            fill="none"
          />

          {/* Head */}
          <rect x="40" y="28" width="96" height="72" rx="30" fill="url(#botBodyGrad)" />
          {/* Glowing Cyan Visor */}
          <rect
            x="52"
            y="42"
            width="72"
            height="44"
            rx="16"
            fill="url(#botVisorGrad)"
            stroke="#00F0FF"
            strokeWidth="2"
          />
          {/* Happy Eyes */}
          <path
            d="M66 64 Q73 54 80 64"
            stroke="#00F0FF"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M96 64 Q103 54 110 64"
            stroke="#00F0FF"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
          {/* Smile */}
          <path
            d="M82 74 Q88 79 94 74"
            stroke="#00B8FF"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />

          {/* Thumbs Up Hand */}
          <circle cx="144" cy="96" r="11" fill="url(#botBodyGrad)" />
          <rect x="142" y="76" width="8" height="16" rx="4" fill="#e2e8f0" />

          {/* Lower Torso */}
          <rect x="58" y="102" width="60" height="34" rx="16" fill="url(#botBodyGrad)" />
          <circle cx="88" cy="119" r="9" fill="#07132B" stroke="#00F0FF" strokeWidth="2.5" />
        </svg>

        {/* Glowing Sign Held by Companion */}
        <div className="-mt-4 px-5 py-3 rounded-2xl neon-tip-card text-center relative z-20 w-[174px]">
          <div className="font-display text-white font-bold text-base leading-tight tracking-tight">
            You
          </div>
          <div className="font-display text-[#FFD43B] font-extrabold text-lg leading-tight tracking-tight drop-shadow-[0_0_10px_rgba(255,212,59,0.4)]">
            Can Do It!
          </div>
        </div>
      </div>
    </aside>
  );
};

/**
 * Right-side learning & accuracy coaching card shown in Dark Neon theme.
 */
export const DarkNeonTipsCard: React.FC<PracticeTipsPanelProps> = ({
  activeKeyInfo,
  accuracy,
  wpm,
  isPlaying
}) => {
  const activeFinger = getFingerAccessibleName(activeKeyInfo.finger);

  return (
    <aside aria-label="Typing Tips and Guidance" className="w-full xl:w-[228px] shrink-0 select-none">
      <div className="rounded-[24px] neon-tip-card p-4 sm:p-5 text-white">
        {/* Header */}
        <div className="flex items-center gap-2 mb-3.5">
          <span className="w-7 h-7 rounded-xl bg-[#FFD43B]/15 border border-[#FFD43B]/40 flex items-center justify-center shrink-0">
            <Lightbulb className="w-4 h-4 text-[#FFD43B]" />
          </span>
          <h2 className="font-display text-sm font-extrabold tracking-tight text-white">
            Typing Tips
          </h2>
        </div>

        {/* Checklist Tips */}
        <ul className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-1 gap-2.5 mb-3.5">
          {CORE_TIPS.map((tip) => (
            <li key={tip} className="flex items-start gap-2 text-xs text-[#9FB2D0] leading-snug">
              <CheckCircle2 className="w-4 h-4 text-[#00E59B] shrink-0 mt-0.5 drop-shadow-[0_0_6px_rgba(0,229,155,0.45)]" />
              <span className="font-medium text-slate-100">{tip}</span>
            </li>
          ))}
        </ul>

        {/* Live Finger / Session Focus Strip */}
        <div className="rounded-xl bg-[#07132B]/85 border border-[rgba(0,190,255,0.22)] px-3 py-2 mb-3.5 text-[11px] flex items-center gap-2">
          <Hand className="w-3.5 h-3.5 text-[#00F0FF] shrink-0" />
          <span className="text-[#9FB2D0] truncate">
            {activeFinger
              ? activeFinger
              : isPlaying
              ? `${wpm} WPM • ${accuracy}% Acc`
              : 'Rest fingers on F & J'}
          </span>
        </div>

        {/* Bottom Goal Callout */}
        <div className="rounded-2xl bg-[#07132B]/90 border border-[#FFD43B]/30 px-3 py-2.5 flex items-center gap-2.5 shadow-[inset_0_1px_1px_rgba(255,212,59,0.12)]">
          <Trophy className="w-5 h-5 text-[#FFD43B] fill-[#FFD43B]/25 shrink-0" />
          <div className="text-xs leading-tight font-bold">
            <span className="text-[#FFD43B]">Aim for 100%</span>{' '}
            <span className="text-white block sm:inline xl:block">Accuracy!</span>
          </div>
        </div>
      </div>
    </aside>
  );
};
