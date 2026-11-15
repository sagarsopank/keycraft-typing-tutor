import React, { useId, useRef, useState, useEffect, useCallback, type MouseEvent } from 'react';
import {
  ArrowRight, ArrowUpRight, Check, CheckCircle2, ChevronDown, ChevronRight, Cloud,
  Hand, Keyboard, RotateCcw, ShieldCheck, Target, Volume2, VolumeX, SunMoon, Type,
  Trophy, Zap, Cpu
} from 'lucide-react';
import type { NavTab } from '../types';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import { ThreeKeycapBackground } from '../components/ThreeKeycapBackground';
import { mechanicalAudio } from '../utils/mechanicalAudio';
import {
  LANDING_FAQ,
  LANDING_PROMPT,
  LANDING_LESSON_COUNT,
  LANDING_LEVEL_COUNT,
  LANDING_STAGES
} from '../utils/landingDemo';
import { cn } from '@/src/lib/utils';
import './landing.css';

interface LandingPageProps {
  onNavigate: (tab: NavTab) => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  isAuthenticated: boolean;
  highContrast: boolean;
  dyslexicFont: boolean;
}

// Interactive Drills for the 3D Hero Console
interface DrillDefinition {
  id: string;
  title: string;
  subtitle: string;
  sequence: string[];
}

const HERO_DRILLS: DrillDefinition[] = [
  {
    id: '01 / HOME ROW',
    title: 'Your first eight keys.',
    subtitle: 'Find F and J with your index fingers. Type the sequence below.',
    sequence: Array.from(LANDING_PROMPT)
  },
  {
    id: '02 / INDEX REACH',
    title: 'Expanding the center.',
    subtitle: 'Reach inward to G and H while keeping your home row anchor.',
    sequence: ['f', 'g', 'f', 'g', 'j', 'h', 'j', 'h']
  },
  {
    id: '03 / FULL HOME ROW',
    title: 'Master the middle cadence.',
    subtitle: 'Engage your middle and ring fingers across D, K, S, and L.',
    sequence: ['d', 'f', 'j', 'k', 's', 'd', 'k', 'l']
  },
  {
    id: '04 / RHYTHM FLOW',
    title: 'Alternating hand bursts.',
    subtitle: 'Build muscle synchronization with rapid alternating patterns.',
    sequence: ['f', 'j', 'd', 'k', 's', 'l', 'a', 'f']
  }
];

const KEYBOARD_ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm']
];

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="lp-brand">
        <span className="lp-brand-icon">
          <Keyboard size={19} strokeWidth={2.2} className="text-[#d9f938]" />
        </span>
        KeyCraft<span className="lp-brand-product">Typing</span>
      </span>
      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-[#d9f938]/15 text-[#d9f938] border border-[#d9f938]/30 font-semibold hidden sm:inline-block">
        3D Engine
      </span>
    </div>
  );
}

function PreviewKeyboard({ activeKey = 'j', hands = false }: { activeKey?: string | null; hands?: boolean }) {
  return (
    <div className={`lp-keyboard ${hands ? 'lp-keyboard-guided' : ''}`} aria-hidden="true">
      {['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map((row) => (
        <div className="lp-keyboard-row" key={row}>
          {Array.from(row).map((key) => (
            <span
              key={key}
              className={`lp-key ${key === activeKey ? 'lp-key-active' : ''} ${
                key === 'f' || key === 'j' ? 'lp-key-home' : ''
              }`}
            >
              {key}
            </span>
          ))}
        </div>
      ))}
      <div className="lp-keyboard-row">
        <span className={`lp-key lp-space ${activeKey === ' ' ? 'lp-key-active' : ''}`}>space</span>
      </div>
      {hands && (
        <svg className="lp-hand-lines" viewBox="0 0 480 132" fill="none">
          <path d="M65 125 47 82Q42 70 49 67Q55 65 63 77L73 88 64 45Q62 35 69 34Q76 33 80 45L89 72 83 23Q82 13 89 13Q97 13 99 25L105 68 108 17Q108 7 115 8Q123 9 122 21L122 70 132 33Q135 23 142 26Q149 29 145 41L137 88Q135 108 147 128" />
          <path d="M415 125 433 82Q438 70 431 67Q425 65 417 77L407 88 416 45Q418 35 411 34Q404 33 400 45L391 72 397 23Q398 13 391 13Q383 13 381 25L375 68 372 17Q372 7 365 8Q357 9 358 21L358 70 348 33Q345 23 338 26Q331 29 335 41L343 88Q345 108 333 128" />
          <path className="lp-finger-cue" d="M347 86 344 38Q342 29 348 27" />
        </svg>
      )}
    </div>
  );
}

interface InteractiveConsoleProps {
  onStart: (event: MouseEvent<HTMLAnchorElement>) => void;
  onKeyTyped: (key: string) => void;
  onTelemetryUpdate: (wpm: number, acc: number) => void;
}

function Interactive3DConsole({ onStart, onKeyTyped, onTelemetryUpdate }: InteractiveConsoleProps) {
  const [drillIndex, setDrillIndex] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [isCardFocused, setIsCardFocused] = useState(true);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [showDrillDropdown, setShowDrillDropdown] = useState(false);

  // 3D Perspective Tilt State
  const [cardTilt, setCardTilt] = useState({ rotateX: 3, rotateY: -4 });
  const cardRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();

  const currentDrill = HERO_DRILLS[drillIndex];
  const expectedKey = currentDrill.sequence[currentStep];

  const focusInput = () => {
    setIsCardFocused(true);
    inputRef.current?.focus();
  };

  const resetDrill = useCallback(() => {
    setCurrentStep(0);
    setStartTime(null);
    setTotalKeystrokes(0);
    setIsComplete(false);
    setErrorKey(null);
    onTelemetryUpdate(0, 100);
    focusInput();
  }, [onTelemetryUpdate]);

  const handleKeyAction = useCallback(
    (rawKey: string) => {
      if (isComplete) return;
      const key = rawKey.toLowerCase();
      if (!key) return;

      setPressedKey(key);
      onKeyTyped(key);
      setTimeout(() => setPressedKey(null), 150);

      const now = Date.now();
      const activeStart = startTime || now;
      if (!startTime) setStartTime(now);

      const newTotal = totalKeystrokes + 1;
      setTotalKeystrokes(newTotal);

      if (key === expectedKey) {
        mechanicalAudio.playKeyClick(true);
        setErrorKey(null);

        const nextStep = currentStep + 1;
        const elapsedMinutes = Math.max((now - activeStart) / 60000, 0.02);
        const computedWpm = Math.min(180, Math.round(nextStep / 5 / elapsedMinutes));
        const computedAcc = Math.min(100, Math.round((nextStep / newTotal) * 100));

        onTelemetryUpdate(computedWpm, computedAcc);

        if (nextStep >= currentDrill.sequence.length) {
          setCurrentStep(nextStep);
          setIsComplete(true);
        } else {
          setCurrentStep(nextStep);
        }
      } else {
        mechanicalAudio.playKeyClick(false);
        setErrorKey(key);
        const correctCount = currentStep;
        const computedAcc = Math.max(0, Math.round(((correctCount + 1) / (newTotal + 1)) * 100));
        onTelemetryUpdate(0, computedAcc);
        setTimeout(() => setErrorKey(null), 350);
      }
    },
    [currentDrill, currentStep, expectedKey, isComplete, onKeyTyped, onTelemetryUpdate, startTime, totalKeystrokes]
  );

  // Global typing listener while focused on hero
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        if (e.target !== inputRef.current) return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        handleKeyAction(' ');
        return;
      }
      if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        handleKeyAction(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleKeyAction]);

  // 3D Perspective Mouse Tilt Handler
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -6.5;
    const rotateY = ((x - centerX) / centerX) * 6.5;
    setCardTilt({ rotateX, rotateY });
  };

  const handleMouseLeave = () => {
    setCardTilt({ rotateX: 3, rotateY: -4 });
  };

  const nextDrill = () => {
    const nextIdx = (drillIndex + 1) % HERO_DRILLS.length;
    setDrillIndex(nextIdx);
    setCurrentStep(0);
    setStartTime(null);
    setTotalKeystrokes(0);
    setIsComplete(false);
    setShowDrillDropdown(false);
    onTelemetryUpdate(0, 100);
    focusInput();
  };

  return (
    <div className="perspective-stage w-full">
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={focusInput}
        style={{
          transform: `rotateX(${cardTilt.rotateX}deg) rotateY(${cardTilt.rotateY}deg)`
        }}
        className="preserve-3d relative rounded-3xl p-6 sm:p-8 border border-white/[0.09] bg-[#0b0c0e]/95 text-white shadow-[0_30px_70px_-15px_rgba(0,0,0,0.95),0_0_40px_rgba(217,249,56,0.06),inset_0_1px_0_rgba(255,255,255,0.1)] cursor-text select-none"
      >
        {/* Subtle Top Neon Accent Rim */}
        <div className="absolute inset-x-12 -top-[1px] h-[1px] bg-gradient-to-r from-transparent via-[#d9f938]/60 to-transparent" />

        {/* Card Header Bar */}
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-white/[0.07]">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#d9f938] shadow-[0_0_8px_#d9f938]" />
            <span className="text-xs font-mono tracking-widest uppercase text-zinc-400">
              {currentDrill.id}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[11px] font-mono tracking-wider uppercase text-zinc-400">
              TRY IT OUT
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                resetDrill();
              }}
              type="button"
              title="Reset sequence"
              aria-label="Reset sequence"
              className="w-8 h-8 rounded-lg border border-white/10 bg-[#14161a] text-zinc-300 hover:text-white hover:border-white/25 shadow-[0_2px_0_#000] flex items-center justify-center transition-all hover:rotate-[-45deg] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Lesson Title & Subtitle */}
        <div className="space-y-1 mb-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              {currentDrill.title}
            </h2>
            {isComplete && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#d9f938] bg-[#d9f938]/10 border border-[#d9f938]/30 px-2.5 py-1 rounded-full animate-bounce">
                <CheckCircle2 className="w-3.5 h-3.5" /> Complete!
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-zinc-400">{currentDrill.subtitle}</p>
        </div>

        {/* --- 8 TARGET SEQUENCE 3D KEYCAPS --- */}
        <div className="grid grid-cols-8 gap-2 sm:gap-2.5 mb-5" aria-hidden="true">
          {currentDrill.sequence.map((char, index) => {
            const isCurrent = index === currentStep && !isComplete;
            const isDone = index < currentStep || isComplete;
            const isErr = isCurrent && errorKey !== null;

            return (
              <button
                key={index}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleKeyAction(char);
                }}
                className={`h-12 sm:h-14 rounded-xl font-mono text-base sm:text-lg font-bold flex flex-col items-center justify-center relative select-none cursor-pointer ${
                  isErr
                    ? 'keycap-3d-error animate-pulse'
                    : isCurrent
                    ? 'keycap-3d-lime scale-[1.04] z-10'
                    : isDone
                    ? 'bg-[#131812] text-[#d9f938] border border-[#d9f938]/40 translate-y-[2px]'
                    : 'keycap-3d-dark text-zinc-200 border border-white/[0.08]'
                }`}
              >
                <span>{char === ' ' ? '␣' : char}</span>
                {/* Tactile homing bar for F and J */}
                {(char === 'f' || char === 'j') && (
                  <span
                    className={`w-2.5 h-[2px] rounded-full mt-0.5 ${
                      isCurrent ? 'bg-black/80' : isDone ? 'bg-[#d9f938]' : 'bg-zinc-500'
                    }`}
                  />
                )}
                {isDone && (
                  <Check className="w-3 h-3 text-[#d9f938] absolute top-1 right-1 opacity-70" />
                )}
              </button>
            );
          })}
        </div>

        {/* Hidden Input for Mobile Tap-to-Focus */}
        <label htmlFor={inputId} className="lp-sr-only">
          Type these characters: {currentDrill.sequence.join(', ')}
        </label>
        <input
          id={inputId}
          ref={inputRef}
          data-activity-input
          type="text"
          value=""
          onChange={() => {}}
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          className="opacity-0 pointer-events-none fixed top-0 left-0 w-0 h-0"
        />

        {/* --- INTERACTIVE PROMPT BAR --- */}
        <div
          onClick={focusInput}
          className={`w-full rounded-xl px-4 py-3 mb-3 border flex items-center justify-between transition-all ${
            isCardFocused
              ? 'bg-[#0e1014] border-[#d9f938]/50 shadow-[0_0_20px_rgba(217,249,56,0.08)]'
              : 'bg-[#0d0e11] border-white/10'
          }`}
        >
          <div className="flex items-center gap-2.5 text-xs sm:text-sm">
            <span
              className={`w-2 h-4 rounded-sm ${
                isComplete ? 'bg-emerald-400' : 'bg-[#d9f938] animate-pulse'
              }`}
            />
            {isComplete ? (
              <span className="text-[#d9f938] font-medium">
                Nice work! Sequence complete with tactile precision.
              </span>
            ) : currentStep === 0 ? (
              <span className="text-zinc-400">
                Click or tap here, or press{' '}
                <kbd className="px-1.5 py-0.5 text-xs font-mono rounded bg-white/10 text-[#d9f938]">
                  {expectedKey === ' ' ? 'SPACE' : expectedKey?.toUpperCase()}
                </kbd>{' '}
                on your keyboard
              </span>
            ) : (
              <span className="font-mono tracking-widest text-[#d9f938]">
                {currentDrill.sequence.slice(0, currentStep).map(c => c === ' ' ? '␣' : c).join(' ')}
              </span>
            )}
          </div>

          {isComplete && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  nextDrill();
                }}
                className="text-xs font-bold px-2.5 py-1 rounded-lg bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
              >
                Next Drill
              </button>
              <a
                href="/lessons"
                onClick={onStart}
                className="text-xs font-bold px-3 py-1 rounded-lg bg-[#d9f938] text-black hover:bg-[#e5ff54] transition cursor-pointer inline-flex items-center gap-1"
              >
                <span>Full Lessons</span>
                <ArrowRight size={12} />
              </a>
            </div>
          )}
        </div>

        {/* Progress Status Row */}
        <div className="flex items-center justify-between text-xs mb-4 px-0.5">
          <span className="text-zinc-400">
            {isComplete
              ? 'Sequence complete! Practice the full curriculum in lessons.'
              : `Type the highlighted key "${expectedKey === ' ' ? 'SPACE' : expectedKey?.toUpperCase()}"`}
          </span>
          <span className="font-mono text-zinc-300">
            {currentStep} of {currentDrill.sequence.length} keys
          </span>
        </div>

        {/* --- FULL 3D MECHANICAL KEYBOARD DECK --- */}
        <div className="rounded-2xl p-4 sm:p-5 border border-white/[0.06] bg-[#0f1014] shadow-inner mb-5">
          <div className="flex flex-col items-center gap-2">
            {KEYBOARD_ROWS.map((row, rowIndex) => (
              <div
                key={rowIndex}
                className="flex items-center justify-center gap-1.5 sm:gap-2 w-full"
                style={{
                  paddingLeft: rowIndex === 1 ? '10px' : rowIndex === 2 ? '24px' : '0px'
                }}
              >
                {row.map((keyChar) => {
                  const isExpected = !isComplete && expectedKey === keyChar;
                  const isCurrentlyPressed = pressedKey === keyChar;
                  const isWrong = errorKey === keyChar;
                  const isHomingKey = keyChar === 'f' || keyChar === 'j';

                  return (
                    <button
                      key={keyChar}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleKeyAction(keyChar);
                      }}
                      className={`w-7 h-8 sm:w-9 sm:h-10 rounded-lg font-mono text-xs sm:text-sm font-semibold flex flex-col items-center justify-center relative select-none cursor-pointer ${
                        isWrong
                          ? 'keycap-3d-error pressed'
                          : isExpected
                          ? `keycap-3d-lime ${isCurrentlyPressed ? 'pressed' : ''}`
                          : `keycap-3d-dark text-zinc-300 border border-white/[0.07] hover:border-white/20 ${
                              isCurrentlyPressed ? 'pressed !text-[#d9f938]' : ''
                            }`
                      }`}
                    >
                      <span>{keyChar}</span>
                      {isHomingKey && (
                        <span
                          className={`w-2.5 h-[2px] rounded-full mt-0.5 ${
                            isExpected ? 'bg-black' : 'bg-zinc-400'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            ))}

            {/* 3D Mechanical Spacebar Row */}
            <div className="pt-1 w-full flex justify-center">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleKeyAction(' ');
                }}
                className={`w-44 sm:w-56 h-8 sm:h-9 rounded-lg font-mono text-xs tracking-wider flex items-center justify-center cursor-pointer ${
                  pressedKey === ' '
                    ? 'keycap-3d-lime pressed'
                    : expectedKey === ' ' && !isComplete
                    ? 'keycap-3d-lime'
                    : 'keycap-3d-dark text-zinc-400 border border-white/[0.07] hover:text-white'
                }`}
              >
                space
              </button>
            </div>
          </div>
        </div>

        {/* --- CARD FOOTER: PRIVACY NOTE & DRILL SELECTOR --- */}
        <div className="flex items-center justify-between text-xs pt-1">
          <div className="flex items-center gap-1.5 text-zinc-500">
            <ShieldCheck className="w-4 h-4 text-zinc-500" />
            <span>Preview only. Nothing is saved.</span>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowDrillDropdown(!showDrillDropdown);
              }}
              className="inline-flex items-center gap-1.5 font-semibold text-zinc-200 hover:text-[#d9f938] transition-colors cursor-pointer"
            >
              <span>Choose drill</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            {/* Popover Drill Selector */}
            {showDrillDropdown && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 bottom-8 w-64 rounded-2xl p-2 border border-white/15 bg-[#12141a]/98 text-white shadow-2xl z-30 backdrop-blur-xl"
              >
                <div className="px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  Select Interactive Drill
                </div>
                {HERO_DRILLS.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setDrillIndex(idx);
                      setCurrentStep(0);
                      setIsComplete(false);
                      setShowDrillDropdown(false);
                      onTelemetryUpdate(0, 100);
                      focusInput();
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between transition cursor-pointer ${
                      idx === drillIndex
                        ? 'bg-[#d9f938] text-black font-bold'
                        : 'hover:bg-white/10 text-zinc-300'
                    }`}
                  >
                    <div>
                      <div className="font-mono text-[10px] opacity-75">{item.id}</div>
                      <div>{item.title}</div>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function FeaturePreview() {
  const [active, setActive] = useState<'guidance' | 'games' | 'progress'>('guidance');
  const panelId = useId();
  const tabs = ['guidance', 'games', 'progress'] as const;
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  return (
    <div className="lp-showcase">
      <div className="lp-showcase-tabs" role="tablist" aria-label="KeyCraft product previews">
        {tabs.map((tab, index) => (
          <button
            key={tab}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            id={`${panelId}-${tab}`}
            aria-controls={`${panelId}-panel`}
            role="tab"
            aria-selected={active === tab}
            tabIndex={active === tab ? 0 : -1}
            type="button"
            onClick={() => setActive(tab)}
            onKeyDown={(event) => {
              let next = index;
              if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
              else if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
              else if (event.key === 'Home') next = 0;
              else if (event.key === 'End') next = tabs.length - 1;
              else return;
              event.preventDefault();
              setActive(tabs[next]);
              tabRefs.current[next]?.focus();
            }}
          >
            {tab === 'guidance' ? 'Finger guides' : tab === 'games' ? 'Typing games' : 'Your progress'}
          </button>
        ))}
      </div>
      <div
        id={`${panelId}-panel`}
        role="tabpanel"
        aria-labelledby={`${panelId}-${active}`}
        tabIndex={0}
        className="lp-showcase-panel"
      >
        <div className="lp-preview-label">
          <span>KEYCRAFT / PRODUCT PREVIEW</span>
          <span className="lp-preview-dot" />
        </div>
        {active === 'guidance' ? (
          <>
            <div className="lp-guide-cue">
              <Hand size={20} />
              <span>
                Right index finger <b>→ J</b>
              </span>
            </div>
            <PreviewKeyboard activeKey="j" hands />
            <p className="lp-preview-caption">A clear cue for the key. A guide for the finger.</p>
          </>
        ) : active === 'games' ? (
          <>
            <div className="lp-game-preview" aria-hidden="true">
              {['f', 'j', 'f', '␣'].map((char, index) => (
                <div className="lp-game-lane" key={index}>
                  <span style={{ top: `${16 + ((index * 41) % 100)}px` }}>{char}</span>
                  <i />
                </div>
              ))}
            </div>
            <p className="lp-preview-caption">Catch the falling letters. Keep your accuracy in play.</p>
          </>
        ) : (
          <>
            <div className="lp-example-label">EXAMPLE PROGRESS</div>
            <div className="lp-progress-numbers">
              <div>
                <strong>
                  48 <small>WPM</small>
                </strong>
                <span>Speed</span>
              </div>
              <div>
                <strong>
                  96<small>%</small>
                </strong>
                <span>Accuracy</span>
              </div>
            </div>
            <svg
              key="progress-graph"
              viewBox="0 0 440 140"
              className="lp-progress-graph"
              role="img"
              aria-label="Illustrative speed trend increasing across practice sessions"
            >
              <path className="lp-graph-grid" d="M10 25H430M10 70H430M10 115H430" />
              <path className="lp-graph-fill" d="M10 115 80 98 150 103 220 66 290 75 360 36 430 18V130H10Z" />
              <path className="lp-graph-line" d="M10 115 80 98 150 103 220 66 290 75 360 36 430 18" pathLength={100} />
              <circle cx="430" cy="18" r="6" />
            </svg>
            <p className="lp-preview-caption">Illustrative data, not your account results.</p>
          </>
        )}
      </div>
    </div>
  );
}

export function LandingPage({
  onNavigate,
  onOpenAuth,
  isAuthenticated,
  highContrast,
  dyslexicFont
}: LandingPageProps) {
  const [lastTypedKey, setLastTypedKey] = useState<{ key: string; time: number } | null>(null);
  const [telemetry, setTelemetry] = useState({ wpm: 0, accuracy: 100 });
  const [isMuted, setIsMuted] = useState(() => mechanicalAudio.getMuted());

  const navigate = (tab: NavTab) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    onNavigate(tab);
  };
  const start = navigate('lessons');

  const handleKeyTyped = useCallback((key: string) => {
    setLastTypedKey({ key, time: Date.now() });
  }, []);

  const handleTelemetryUpdate = useCallback((wpm: number, accuracy: number) => {
    setTelemetry({ wpm, accuracy });
  }, []);

  return (
    <div
      className={cn(
        'landing-page relative',
        highContrast && 'lp-high-contrast',
        dyslexicFont && 'lp-dyslexic'
      )}
    >
      {/* 3D Floating Mechanical Keycaps Background */}
      <ThreeKeycapBackground lastTypedKey={lastTypedKey} isDarkMode={true} />

      {/* Ambient Radial Spotlight Backdrops */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-40 right-1/4 w-[550px] h-[550px] rounded-full blur-[150px] bg-[#d9f938]/[0.07]" />
        <div className="absolute top-1/2 -left-32 w-[480px] h-[480px] rounded-full blur-[160px] bg-emerald-500/[0.04]" />
      </div>

      <a className="lp-skip" href="#lp-main">
        Skip to content
      </a>

      {/* Header (Black surface) */}
      <header className="lp-header relative z-20">
        <div className="lp-container lp-header-inner">
          <a href="/" onClick={navigate('home')} className="lp-brand-link" aria-label="KeyCraft home">
            <Brand />
          </a>
          <div className="flex items-center gap-2.5">
            {/* Mechanical Audio Switcher */}
            <button
              type="button"
              onClick={() => {
                const next = mechanicalAudio.toggleMuted();
                setIsMuted(next);
              }}
              title={isMuted ? 'Unmute mechanical switch audio' : 'Mute switch audio'}
              className="px-3 py-2 rounded-xl border border-white/10 bg-[#111215] text-zinc-300 hover:border-white/25 hover:text-white flex items-center gap-2 text-xs font-medium cursor-pointer transition-colors shadow-[0_2px_0_#000]"
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-[#d9f938]" />}
              <span className="hidden md:inline">{isMuted ? 'Sound Off' : 'Switch Audio'}</span>
            </button>
            <ThemeSwitcher />
          </div>
        </div>
      </header>

      <main id="lp-main" tabIndex={-1} className="relative z-10">
        {/* Pure Black Hero Section with 3D Depth */}
        <section className="lp-hero-band" aria-labelledby="lp-hero-title">
          <div className="lp-container lp-hero">
            <div className="lp-hero-copy">
              {/* Eyebrow Badge */}
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border border-[#d9f938]/25 bg-[#d9f938]/[0.06] backdrop-blur-sm mb-4">
                <span className="w-2 h-2 rounded-full bg-[#d9f938] animate-pulse shadow-[0_0_8px_#d9f938]" />
                <span className="text-[11px] font-mono uppercase tracking-[0.2em] font-semibold text-zinc-300">
                  A SMALL HABIT. A LASTING SKILL.
                </span>
              </div>

              {/* 3D Extruded Headline */}
              <h1 id="lp-hero-title" className="text-3d-dark text-white">
                Better typing.
                <span className="block mt-1.5">
                  One <span className="text-3d-lime">key</span> at a time.
                </span>
              </h1>

              <p className="lp-hero-description">
                Build tactile muscle memory, master proper home-row finger placement, and
                type with effortless 3D spatial confidence.
              </p>

              {/* Hero Action Row: Single Lime Pill CTA + Live Telemetry */}
              <div className="lp-hero-actions flex flex-wrap items-center gap-4">
                <a href="/lessons" className="lp-button-lime" onClick={start}>
                  <span>Start typing now</span>
                  <ArrowRight size={18} />
                </a>

                {/* Live 3D Telemetry Pill */}
                <div className="px-4 py-3 rounded-2xl border flex items-center gap-4 backdrop-blur-md bg-white/[0.04] border-white/10 text-zinc-300">
                  <div className="flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-[#d9f938]" />
                    <span className="text-xs font-mono tabular-nums">
                      <strong className="text-white">{telemetry.wpm}</strong> WPM
                    </span>
                  </div>
                  <div className="h-3 w-[1px] bg-white/15" />
                  <div className="flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-xs font-mono tabular-nums">
                      <strong className="text-white">{telemetry.accuracy}%</strong> ACC
                    </span>
                  </div>
                </div>
              </div>

              {/* Login Note & Feature Indicator */}
              <div className="pt-2 flex items-center gap-6 text-xs text-zinc-500">
                {!isAuthenticated && (
                  <p className="lp-hero-note m-0">
                    Already have an account?{' '}
                    <button type="button" onClick={() => onOpenAuth('login')}>
                      Log in
                    </button>
                  </p>
                )}
                <span className="hidden sm:inline-flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-[#d9f938]" />
                  Interactive 3D Mechanical Switch Sim
                </span>
              </div>
            </div>

            {/* Elevated 3D Tilt Perspective Interactive Console */}
            <Interactive3DConsole
              onStart={start}
              onKeyTyped={handleKeyTyped}
              onTelemetryUpdate={handleTelemetryUpdate}
            />
          </div>
        </section>

        {/* Facts Strip */}
        <div className="lp-facts-band">
          <div className="lp-container lp-facts" aria-label="Curriculum at a glance">
            <div>
              <strong>{LANDING_LESSON_COUNT}</strong>
              <p>
                Guided lessons<span>Build the right foundation.</span>
              </p>
            </div>
            <div>
              <strong>{LANDING_LEVEL_COUNT}</strong>
              <p>
                Focused levels<span>Make progress at your pace.</span>
              </p>
            </div>
            <div>
              <strong>{LANDING_STAGES.length}</strong>
              <p>
                Learning stages<span>A clear path from the first key.</span>
              </p>
            </div>
          </div>
        </div>

        {/* Crisp Light Middle Sections (#FAFAFA) */}
        <div className="lp-middle-content">
          {/* 1. Curriculum Path */}
          <section id="curriculum" className="lp-section" aria-labelledby="lp-curriculum-title">
            <div className="lp-container">
              <div className="lp-section-heading">
                <div>
                  <p className="lp-eyebrow">YOUR LEARNING PATH</p>
                  <h2 id="lp-curriculum-title">One skill, built step by step.</h2>
                </div>
                <p>
                  Start with the home row. Add new keys as you gain confidence. Every lesson has a clear next step.
                </p>
              </div>
              <div className="lp-path">
                {LANDING_STAGES.map((stage, index) => (
                  <article className="lp-path-step" key={stage.name}>
                    <div className="lp-path-marker">
                      <span>0{index + 1}</span>
                      <span>
                        {stage.lessons} lessons · {stage.levels} levels
                      </span>
                    </div>
                    <h3>{stage.name}</h3>
                    <p>
                      {[
                        'Get comfortable with J, F, and Space. Give your fingers a dependable place to begin.',
                        'Reach new letter keys while returning to familiar anchors. Grow your range with each session.',
                        'Bring it together with punctuation, reviews, and more varied practice.',
                        'Master official GCC Typing MSBTE practical exercises, 30 classic proverbs, and exam speed passages.'
                      ][index]}
                    </p>
                    <a href="/lessons" onClick={start} aria-label={`Explore ${stage.name} lessons`}>
                      <span>Explore lessons</span> <ArrowRight size={16} />
                    </a>
                  </article>
                ))}
              </div>
              <p className="lp-path-note">Learn. Review. Practice. Play. Put it together.</p>
            </div>
          </section>

          {/* 2. Features & Guidance */}
          <section id="features" className="lp-section lp-section-surface" aria-labelledby="lp-features-title">
            <div className="lp-container">
              <div className="lp-section-heading">
                <div>
                  <p className="lp-eyebrow">PURPOSEFUL PRACTICE</p>
                  <h2 id="lp-features-title">Guidance when you need it.</h2>
                </div>
                <p>Know what to practice and see how you improve, with clear feedback along the way.</p>
              </div>
              <div className="lp-feature-layout">
                <FeaturePreview />
                <div className="lp-feature-list">
                  {[
                    {
                      icon: Hand,
                      title: 'Find the right finger',
                      copy: 'Animated hand guides connect each on-screen cue to the right finger and key.'
                    },
                    {
                      icon: Keyboard,
                      title: 'Build accuracy through practice',
                      copy: 'Focused drills and falling-letter games help turn deliberate keystrokes into a habit.'
                    },
                    {
                      icon: Target,
                      title: 'See what to work on next',
                      copy: 'Track speed and accuracy, identify difficult keys, and practice them in a focused drill.'
                    }
                  ].map(({ icon: Icon, title, copy }) => (
                    <article key={title}>
                      <span className="lp-feature-icon">
                        <Icon size={21} strokeWidth={1.7} />
                      </span>
                      <div>
                        <h3>{title}</h3>
                        <p>{copy}</p>
                      </div>
                    </article>
                  ))}
                  <a href="/lessons" className="lp-text-link" onClick={start}>
                    <span>Find your starting point</span> <ArrowRight size={17} />
                  </a>
                </div>
              </div>
            </div>
          </section>

          {/* 3. Comfort & Workspace */}
          <section id="comfort" className="lp-section" aria-labelledby="lp-comfort-title">
            <div className="lp-container">
              <div className="lp-comfort-layout">
                <div>
                  <p className="lp-eyebrow">YOUR PRACTICE SPACE</p>
                  <h2 id="lp-comfort-title">Comfort comes first.</h2>
                  <p>
                    Settle into a workspace that works for you, with thoughtful controls that stay out of your way.
                  </p>
                  <a href="/settings" className="lp-text-link" onClick={navigate('settings')}>
                    <span>Explore settings</span> <ArrowRight size={17} />
                  </a>
                </div>
                <div className="lp-comfort-grid">
                  {[
                    { icon: SunMoon, title: 'Light or dark', copy: 'One clean interface, in the mode you prefer.' },
                    { icon: Keyboard, title: 'Familiar guidance', copy: 'Choose your keyboard finish and hand guides.' },
                    { icon: Volume2, title: 'Your kind of quiet', copy: 'Five sound profiles, or silence when you need it.' },
                    { icon: Type, title: 'Easy to read', copy: 'Adjust practice text, contrast, and dyslexia support.' }
                  ].map(({ icon: Icon, title, copy }) => (
                    <article key={title}>
                      <Icon size={20} strokeWidth={1.7} />
                      <h3>{title}</h3>
                      <p>{copy}</p>
                    </article>
                  ))}
                </div>
              </div>
              <div className="lp-cloud-note">
                <Cloud size={28} strokeWidth={1.5} />
                <div>
                  <h3>Start here. Keep going anywhere.</h3>
                  <p>
                    Practice as a guest, with progress saved in this browser. Create a free account to sync your sessions and preferences across devices.
                  </p>
                </div>
                {isAuthenticated ? (
                  <a href="/lessons" className="lp-button-secondary" onClick={start}>
                    <span>Continue learning</span> <ArrowRight size={16} />
                  </a>
                ) : (
                  <button type="button" className="lp-button-secondary" onClick={() => onOpenAuth('signup')}>
                    <span>Create an account</span> <ArrowRight size={16} />
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* 4. FAQ */}
          <section id="faq" className="lp-section lp-section-surface" aria-labelledby="lp-faq-title">
            <div className="lp-container lp-faq-layout">
              <div>
                <p className="lp-eyebrow">GOOD TO KNOW</p>
                <h2 id="lp-faq-title">Before your first session.</h2>
                <p>A few answers to help you get started.</p>
                <a href="/contact" className="lp-text-link" onClick={navigate('contact')}>
                  <span>Get in touch</span> <ArrowUpRight size={16} />
                </a>
              </div>
              <div className="lp-faq-items">
                {LANDING_FAQ.map(([question, answer]) => (
                  <details key={question}>
                    <summary>
                      <span>{question}</span>
                      <ChevronDown size={18} />
                    </summary>
                    <p>{answer}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Pure Black Closing Band with Single Lime CTA */}
        <section className="lp-closing-band" aria-labelledby="lp-final-title">
          <div className="lp-container lp-closing-inner">
            <p className="lp-eyebrow lp-eyebrow-dark">MAKE YOUR NEXT KEYSTROKE COUNT</p>
            <h2 id="lp-final-title" className="lp-closing-title">
              A little practice goes a long way.
            </h2>
            <p className="lp-closing-description">Your first lesson is ready when you are.</p>
            <a href="/lessons" className="lp-button-lime lp-closing-cta" onClick={start}>
              <span>Start typing now</span>
              <ArrowRight size={18} />
            </a>
          </div>
        </section>
      </main>

      {/* Footer (Black Background) */}
      <footer className="lp-footer relative z-10">
        <div className="lp-container">
          <div className="lp-footer-top">
            <div>
              <a href="/" onClick={navigate('home')} className="lp-brand-link" aria-label="KeyCraft home">
                <Brand />
              </a>
              <p>Better typing, one session at a time.</p>
            </div>
            <nav aria-label="Learning links">
              <span>LEARN</span>
              <a href="/student" onClick={navigate('student')}>
                Student Home
              </a>
              <a href="/lessons" onClick={start}>
                Lessons
              </a>
              <a href="/typing-test" onClick={navigate('typing-test')}>
                Speed test
              </a>
              <a href="/passages" onClick={navigate('passages')}>
                Passages
              </a>
            </nav>
            <nav aria-label="KeyCraft information">
              <span>KEYCRAFT</span>
              <a href="/about" onClick={navigate('about')}>
                About
              </a>
              <a href="/contact" onClick={navigate('contact')}>
                Contact
              </a>
              <a href="/settings" onClick={navigate('settings')}>
                Settings
              </a>
            </nav>
            <nav aria-label="Legal links">
              <span>DETAILS</span>
              <a href="/privacy" onClick={navigate('privacy')}>
                Privacy policy
              </a>
              <a href="/terms" onClick={navigate('terms')}>
                Terms of use
              </a>
            </nav>
          </div>
          <div className="lp-footer-bottom">
            <span>© {new Date().getFullYear()} KeyCraft Typing</span>
            <span>Learn at your own pace.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
