import { useState, useEffect, useRef, useCallback } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  Gauge,
  Keyboard,
  Volume2,
  VolumeX
} from 'lucide-react';
import type { NavTab } from '../types';
import { mechanicalAudio } from '../utils/mechanicalAudio';
import { LANDING_FAQ } from '../utils/landingDemo';
import { cn } from '@/src/lib/utils';
import './landing.css';

interface LandingPageProps {
  onNavigate: (tab: NavTab) => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  isAuthenticated: boolean;
  highContrast: boolean;
  dyslexicFont: boolean;
  hasProgress?: boolean;
  activeLessonTitle?: string;
  onStartFirstLesson?: () => void;
}

export function LandingPage({
  onNavigate,
  onOpenAuth: _onOpenAuth,
  isAuthenticated: _isAuthenticated,
  highContrast,
  dyslexicFont,
  hasProgress = false,
  activeLessonTitle = 'J, F, and Space',
  onStartFirstLesson
}: LandingPageProps) {
  // Safe F/J Interactive Keycap Demo State
  const [demoStep, setDemoStep] = useState<1 | 2>(1);
  const [activePressed, setActivePressed] = useState<'f' | 'j' | null>(null);
  const [isDemoFocused, setIsDemoFocused] = useState(false);
  const [isMuted, setIsMuted] = useState(() => mechanicalAudio.getMuted());
  const [successFlash, setSuccessFlash] = useState(false);
  const demoRef = useRef<HTMLDivElement>(null);

  // Trigger Key Press in Demo
  const triggerDemoKey = useCallback(
    (keyChar: 'f' | 'j') => {
      setActivePressed(keyChar);
      setTimeout(() => setActivePressed(null), 160);

      if (demoStep === 1 && keyChar === 'f') {
        if (!isMuted) mechanicalAudio.playKeyClick(true);
        setDemoStep(2);
      } else if (demoStep === 2 && keyChar === 'j') {
        if (!isMuted) mechanicalAudio.playKeyClick(true);
        setSuccessFlash(true);
        setTimeout(() => {
          setSuccessFlash(false);
          setDemoStep(1);
        }, 1100);
      } else {
        if (!isMuted) mechanicalAudio.playKeyClick(false);
      }
    },
    [demoStep, isMuted]
  );

  // Safe global keydown listener ONLY while demo card is focused
  useEffect(() => {
    if (!isDemoFocused) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const lower = e.key.toLowerCase();
      if (lower === 'f' || lower === 'j') {
        e.preventDefault();
        triggerDemoKey(lower);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDemoFocused, triggerDemoKey]);

  return (
    <div
      className={cn(
        'w-full min-h-screen bg-[var(--kc-bg-main)] text-foreground overflow-x-hidden',
        highContrast && 'lp-high-contrast',
        dyslexicFont && 'lp-dyslexic'
      )}
    >
      <main className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-14 pb-20 flex flex-col gap-16 sm:gap-24">
        {/* =========================================================================
            1. HERO SECTION (2-Column Grid on Desktop, 1-Column Stack on Mobile)
           ========================================================================= */}
        <section aria-label="Touch typing studio overview" className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Editorial Headline & Actions */}
          <div className="lg:col-span-7 flex flex-col items-start text-left">
            <span className="kc-eyebrow mb-3">Touch Typing Studio</span>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-foreground leading-[1.12] mb-4">
              Find your typing <br />
              <span className="italic text-[var(--kc-studio-terracotta)] font-serif font-normal">rhythm.</span>
            </h1>

            <p className="text-muted-foreground text-base sm:text-lg max-w-lg mb-8 leading-relaxed">
              Learn the keys, build muscle memory, and find your natural pace with tactile, hands-on typing lessons designed for long-term speed.
            </p>

            {/* Dynamic CTA row: Returning vs New Learner */}
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              {hasProgress ? (
                <button
                  type="button"
                  onClick={() => {
                    if (onStartFirstLesson) onStartFirstLesson();
                    else onNavigate('practice');
                  }}
                  className="w-full sm:w-auto px-6 py-3.5 rounded-full bg-[var(--kc-studio-green)] hover:opacity-95 text-white font-semibold text-sm shadow-md transition-all inline-flex items-center justify-center gap-2"
                >
                  <span>Continue {activeLessonTitle} →</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (onStartFirstLesson) onStartFirstLesson();
                    else onNavigate('practice');
                  }}
                  className="w-full sm:w-auto px-6 py-3.5 rounded-full bg-[var(--kc-studio-green)] hover:opacity-95 text-white font-semibold text-sm shadow-md transition-all inline-flex items-center justify-center gap-2"
                >
                  <span>Start your first lesson →</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onNavigate('lessons')}
                className="w-full sm:w-auto px-5 py-3.5 rounded-full border border-border bg-card hover:bg-secondary text-foreground font-semibold text-sm transition-colors shadow-sm inline-flex items-center justify-center gap-1.5"
              >
                <span>Explore lessons</span>
              </button>
            </div>
          </div>

          {/* Right Column: Interactive 3D Chalkboard Keycap Stage */}
          <div className="lg:col-span-5 w-full flex justify-center">
            <div
              ref={demoRef}
              tabIndex={0}
              role="region"
              aria-label="Home row keycap study interactive stage"
              onFocus={() => setIsDemoFocused(true)}
              onBlur={() => setIsDemoFocused(false)}
              onClick={() => {
                demoRef.current?.focus();
                setIsDemoFocused(true);
              }}
              className={cn(
                'relative w-full max-w-[480px] h-[310px] rounded-[24px] p-6 text-white overflow-hidden shadow-xl border cursor-pointer select-none transition-all duration-200 outline-none',
                'bg-[#1A372B] dark:bg-[#12221A] border-[#2A4E3D]',
                isDemoFocused ? 'ring-2 ring-[var(--kc-studio-terracotta)]/70' : 'hover:border-[#386650]'
              )}
            >
              {/* Background Concentric Target Rings */}
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none opacity-20"
                viewBox="0 0 480 310"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="240" cy="155" r="75" stroke="#A4C69F" strokeWidth="1" strokeDasharray="3 3" />
                <circle cx="240" cy="155" r="130" stroke="#A4C69F" strokeWidth="1" />
                <circle cx="240" cy="155" r="190" stroke="#A4C69F" strokeWidth="1" strokeDasharray="4 4" />
              </svg>

              {/* Stage Top Bar */}
              <div className="relative z-10 flex items-center justify-between text-xs font-mono font-medium text-white/80 border-b border-white/10 pb-3 mb-6">
                <span className="inline-flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  HOME ROW STUDY
                </span>

                <div className="flex items-center gap-2.5">
                  <span className="text-[11px] font-semibold text-white/70">F / J</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const next = mechanicalAudio.toggleMuted();
                      setIsMuted(next);
                    }}
                    title={isMuted ? 'Unmute sound' : 'Mute sound'}
                    className="p-1 rounded hover:bg-white/10 text-white/75 hover:text-white transition-colors"
                  >
                    {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                  </button>
                </div>
              </div>

              {/* Center: Tactile Sculpted 3D Keycaps */}
              <div className="relative z-10 flex items-center justify-center gap-8 my-3">
                {/* F Keycap (Terracotta) */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    demoRef.current?.focus();
                    triggerDemoKey('f');
                  }}
                  aria-label="Keycap F"
                  className={cn(
                    'relative w-20 h-20 rounded-[18px] flex flex-col items-center justify-center font-serif text-3xl font-bold cursor-pointer transition-transform duration-100',
                    'bg-[#D46B38] text-[#1A120B]',
                    activePressed === 'f'
                      ? 'translate-y-[6px] shadow-[0_2px_0_#8F3A15]'
                      : 'shadow-[0_8px_0_#8F3A15,0_12px_20px_rgba(0,0,0,0.35)]'
                  )}
                >
                  <span>F</span>
                  {/* Tactile Homing Bump Bar */}
                  <span className="w-6 h-1 rounded-full bg-[#1A120B]/70 mt-1" />
                </button>

                {/* J Keycap (Pistachio Sage) */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    demoRef.current?.focus();
                    triggerDemoKey('j');
                  }}
                  aria-label="Keycap J"
                  className={cn(
                    'relative w-20 h-20 rounded-[18px] flex flex-col items-center justify-center font-serif text-3xl font-bold cursor-pointer transition-transform duration-100',
                    'bg-[#A4C69F] text-[#142617]',
                    activePressed === 'j'
                      ? 'translate-y-[6px] shadow-[0_2px_0_#5B7E56]'
                      : 'shadow-[0_8px_0_#5B7E56,0_12px_20px_rgba(0,0,0,0.35)]'
                  )}
                >
                  <span>J</span>
                  {/* Tactile Homing Bump Bar */}
                  <span className="w-6 h-1 rounded-full bg-[#142617]/70 mt-1" />
                </button>
              </div>

              {/* Stage Bottom Feedback Bar */}
              <div className="relative z-10 flex items-center justify-between text-xs font-mono font-medium text-white/80 pt-4 mt-6 border-t border-white/10">
                <span className="text-[12px] text-white font-medium">
                  {successFlash
                    ? '✓ Complete! Great rhythm.'
                    : demoStep === 1
                    ? 'Try F next.'
                    : 'Try J next.'}
                </span>

                <div className="flex items-center gap-2 text-[11px] text-white/60">
                  <span>Step {demoStep} of 2</span>
                  <div className="flex items-center gap-1">
                    <span
                      className={cn(
                        'w-3 h-1 rounded-full transition-colors',
                        demoStep >= 1 ? 'bg-white' : 'bg-white/30'
                      )}
                    />
                    <span
                      className={cn(
                        'w-3 h-1 rounded-full transition-colors',
                        demoStep >= 2 ? 'bg-white' : 'bg-white/30'
                      )}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================================
            2. CHOOSE YOUR PRACTICE SECTION (3 Pastel Studio Cards)
           ========================================================================= */}
        <section aria-label="Practice options">
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-foreground tracking-tight mb-6">
            Choose your practice
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Card 1: Guided Lessons (Sage Tint) */}
            <div
              onClick={() => onNavigate('lessons')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onNavigate('lessons');
                }
              }}
              className="group p-7 rounded-2xl bg-[#EBF2E8] dark:bg-[#1A2820] border border-[#D5E4D2] dark:border-[#273B2F] cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-md flex flex-col justify-between min-h-[190px]"
            >
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-full bg-white dark:bg-[#25392D] flex items-center justify-center text-foreground shadow-sm">
                  <Keyboard size={18} />
                </span>
                <span className="w-8 h-8 rounded-full border border-foreground/15 flex items-center justify-center text-foreground group-hover:bg-foreground group-hover:text-background transition-colors">
                  <ArrowUpRight size={15} />
                </span>
              </div>

              <div>
                <h3 className="font-serif text-2xl font-semibold text-foreground tracking-tight mb-1">
                  Guided lessons
                </h3>
                <p className="text-sm text-muted-foreground">
                  Learn each key with a real-time finger guide and structured exercises.
                </p>
              </div>
            </div>

            {/* Card 2: Passage Practice (Blush Terracotta Tint) */}
            <div
              onClick={() => onNavigate('passages')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onNavigate('passages');
                }
              }}
              className="group p-7 rounded-2xl bg-[#FBF0E7] dark:bg-[#28211B] border border-[#F2DDD0] dark:border-[#3B2F27] cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-md flex flex-col justify-between min-h-[190px]"
            >
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-full bg-white dark:bg-[#382C24] flex items-center justify-center text-foreground shadow-sm">
                  <BookOpen size={18} />
                </span>
                <span className="w-8 h-8 rounded-full border border-foreground/15 flex items-center justify-center text-foreground group-hover:bg-foreground group-hover:text-background transition-colors">
                  <ArrowUpRight size={15} />
                </span>
              </div>

              <div>
                <h3 className="font-serif text-2xl font-semibold text-foreground tracking-tight mb-1">
                  Passage practice
                </h3>
                <p className="text-sm text-muted-foreground">
                  Build a steady rhythm with natural literature and market stories.
                </p>
              </div>
            </div>

            {/* Card 3: Speed Test (Lavender Tint) */}
            <div
              onClick={() => onNavigate('typing-test')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onNavigate('typing-test');
                }
              }}
              className="group p-7 rounded-2xl bg-[#F0EFF9] dark:bg-[#22212E] border border-[#DDD9F2] dark:border-[#312F42] cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-md flex flex-col justify-between min-h-[190px]"
            >
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-full bg-white dark:bg-[#302D42] flex items-center justify-center text-foreground shadow-sm">
                  <Gauge size={18} />
                </span>
                <span className="w-8 h-8 rounded-full border border-foreground/15 flex items-center justify-center text-foreground group-hover:bg-foreground group-hover:text-background transition-colors">
                  <ArrowUpRight size={15} />
                </span>
              </div>

              <div>
                <h3 className="font-serif text-2xl font-semibold text-foreground tracking-tight mb-1">
                  Speed test
                </h3>
                <p className="text-sm text-muted-foreground">
                  Measure your raw speed and accuracy with clean live telemetry.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================================
            3. CURRICULUM HIGHLIGHTS
           ========================================================================= */}
        <section aria-label="Curriculum highlights" className="border-t border-border pt-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="kc-eyebrow mb-2">Curriculum</span>
              <h2 className="font-serif text-3xl font-semibold text-foreground">
                Built for complete finger independence
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('lessons')}
              className="self-start sm:self-auto text-sm font-semibold text-[var(--kc-studio-green)] dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
            >
              <span>View all 19 lessons</span>
              <ArrowRight size={15} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { num: '1', title: 'Starting Out', desc: 'Home row anchors, J, F, and Space muscle memory.' },
              { num: '2', title: 'Reaching Out', desc: 'Top and bottom row reach across letters and punctuation.' },
              { num: '3', title: 'Building Fluency', desc: 'Numbers, symbols, shift keys, and continuous flow.' },
              { num: '4', title: 'GCC TBC Drills & Exams', desc: 'Official government examination drills, proverbs, and timed passages.' }
            ].map((stage) => (
              <div key={stage.num} className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between">
                <div>
                  <span className="font-mono text-xs font-bold text-muted-foreground">STAGE {stage.num}</span>
                  <h3 className="font-semibold text-base text-foreground mt-1 mb-1.5">{stage.title}</h3>
                  <p className="text-xs text-muted-foreground">{stage.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* =========================================================================
            4. FREQUENTLY ASKED QUESTIONS (Accordion)
           ========================================================================= */}
        <section aria-label="Frequently Asked Questions" className="border-t border-border pt-12">
          <div className="mb-6">
            <span className="kc-eyebrow mb-2">Questions</span>
            <h2 className="font-serif text-3xl font-semibold text-foreground">
              Frequently asked questions
            </h2>
          </div>

          <div className="divide-y divide-border/60">
            {LANDING_FAQ.map(([q, a], idx) => (
              <details key={idx} className="group py-4 first:pt-0 last:pb-0">
                <summary className="flex items-center justify-between cursor-pointer list-none text-base font-semibold text-foreground hover:text-muted-foreground transition-colors select-none">
                  <span>{q}</span>
                  <ChevronDown size={16} className="transition-transform duration-200 group-open:rotate-180 text-muted-foreground" />
                </summary>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  {a}
                </p>
              </details>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
