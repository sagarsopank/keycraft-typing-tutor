import React, { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BarChart2,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  Eye,
  EyeOff,
  FileEdit,
  Flame,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Zap
} from 'lucide-react';
import {
  ActiveKeyInfo,
  AppSettings,
  CharacterStatus,
  NavTab,
  PassageDurationMinutes,
  PracticeSession
} from '../types';
import { getKeyInfoForChar } from '../data/keyboard';
import {
  PASSAGE_CATEGORIES,
  TYPING_PASSAGES,
  TypingPassage,
  getPassageFullText,
  getPassageWordCount
} from '../data/passages';
import { useTheme } from '../context/ThemeContext';
import { resolveLessonFontStyle } from '../utils/fontLoader';
import { soundEngine } from '../utils/soundEngine';
import { calculateTypingMetrics, countCorrectChars, getPerformanceRating, isPracticeSuspended } from '../utils/typingLogic';
import {
  PassageAnalysisResult,
  analyzePassageSession,
  buildPassageStream
} from '../utils/passageAnalysis';
import { KeyboardChassis } from '../components/KeyboardChassis';
import { Button } from '@/src/components/ui/button';
import { Badge } from '@/src/components/ui/badge';
import { cn } from '@/src/lib/utils';

const DURATION_OPTIONS: ReadonlyArray<PassageDurationMinutes> = [5, 10, 15];

interface PassagePracticePageProps {
  settings: AppSettings;
  interactionBlocked: boolean;
  setXp: Dispatch<SetStateAction<number>>;
  onReportTroubledKeys: (mistakes: Record<string, number>) => void;
  onCompleteSession: (session: PracticeSession) => void;
  onPracticeWeakKeys: () => void;
  onNavigate: (tab: NavTab) => void;
  onMenuOpenChange?: (isOpen: boolean) => void;
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export const PassagePracticePage: React.FC<PassagePracticePageProps> = ({
  settings,
  interactionBlocked,
  setXp,
  onReportTroubledKeys,
  onCompleteSession,
  onPracticeWeakKeys,
  onNavigate,
  onMenuOpenChange
}) => {
  const { isClay, isDark } = useTheme();
  const [selectedPassageId, setSelectedPassageId] = useState<string>(TYPING_PASSAGES[0].id);
  const [isCustomMode, setIsCustomMode] = useState<boolean>(false);
  const [customDraft, setCustomDraft] = useState<string>(
    'Practice steady accuracy first, keep your shoulders relaxed, and return your fingers gently to F and J after every word.'
  );
  const [showCustomEditor, setShowCustomEditor] = useState<boolean>(false);
  const [isPassageMenuOpen, setIsPassageMenuOpen] = useState<boolean>(false);
  const [durationMinutes, setDurationMinutes] = useState<PassageDurationMinutes>(5);
  const [showKeyboard, setShowKeyboard] = useState<boolean>(true);
  const [strictMode, setStrictMode] = useState<boolean>(settings.stopOnError);

  const [charStates, setCharStates] = useState<Record<number, CharacterStatus>>({});
  const [cursorIndex, setCursorIndex] = useState<number>(0);
  const [totalKeystrokes, setTotalKeystrokes] = useState<number>(0);
  const [errorCount, setErrorCount] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [passageMistakes, setPassageMistakes] = useState<Record<string, number>>({});
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isFocused, setIsFocused] = useState<boolean>(true);
  const [isHidden, setIsHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.visibilityState === 'hidden' : false
  );
  const [capsLockOn, setCapsLockOn] = useState<boolean>(false);
  const [pressedPhysicalKey, setPressedPhysicalKey] = useState<string | null>(null);
  const [keyPressSeq, setKeyPressSeq] = useState<number>(0);
  const [analysisResult, setAnalysisResult] = useState<PassageAnalysisResult | null>(null);
  const [earnedXp, setEarnedXp] = useState<number>(0);

  const selectedPassage: TypingPassage = useMemo(
    () => TYPING_PASSAGES.find((p) => p.id === selectedPassageId) ?? TYPING_PASSAGES[0],
    [selectedPassageId]
  );

  const basePassageText = useMemo(() => {
    if (isCustomMode) {
      const cleaned = customDraft.replace(/\s+/g, ' ').trim();
      return cleaned.length >= 12 ? cleaned : getPassageFullText(selectedPassage);
    }
    return getPassageFullText(selectedPassage);
  }, [isCustomMode, customDraft, selectedPassage]);

  const [streamText, setStreamText] = useState<string>(() => buildPassageStream(basePassageText, 550));

  const menuRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const activeCharRef = useRef<HTMLSpanElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);
  const startTimeRef = useRef<number | null>(null);
  const pausedElapsedMsRef = useRef<number>(0);
  const keyPressTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cursorIndexRef = useRef(cursorIndex);
  cursorIndexRef.current = cursorIndex;
  const charStatesRef = useRef(charStates);
  charStatesRef.current = charStates;
  const totalKeystrokesRef = useRef(totalKeystrokes);
  totalKeystrokesRef.current = totalKeystrokes;
  const errorCountRef = useRef(errorCount);
  errorCountRef.current = errorCount;
  const passageMistakesRef = useRef(passageMistakes);
  passageMistakesRef.current = passageMistakes;
  const streamTextRef = useRef(streamText);
  streamTextRef.current = streamText;

  const durationSeconds = durationMinutes * 60;

  useEffect(() => {
    onMenuOpenChange?.(isPassageMenuOpen || showCustomEditor);
  }, [isPassageMenuOpen, showCustomEditor, onMenuOpenChange]);

  useEffect(() => {
    return () => {
      if (keyPressTimeoutRef.current) clearTimeout(keyPressTimeoutRef.current);
    };
  }, []);

  // Outside click / Escape to close passage menu
  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsPassageMenuOpen(false);
      }
    };
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsPassageMenuOpen(false);
        setShowCustomEditor(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onEscape);
    };
  }, []);

  // Keep active line scrolled smoothly into view inside the passage viewport
  useEffect(() => {
    const container = scrollContainerRef.current;
    const activeEl = activeCharRef.current;
    if (!container || !activeEl) return;
    const offsetTop = activeEl.offsetTop - container.offsetTop;
    const desiredTop = Math.max(0, offsetTop - container.clientHeight * 0.38);
    container.scrollTo({ top: desiredTop, behavior: 'smooth' });
  }, [cursorIndex]);

  const resetSession = useCallback(
    (nextBaseText = basePassageText) => {
      const nextStream = buildPassageStream(nextBaseText, 550);
      startTimeRef.current = null;
      pausedElapsedMsRef.current = 0;
      cursorIndexRef.current = 0;
      charStatesRef.current = {};
      totalKeystrokesRef.current = 0;
      errorCountRef.current = 0;
      passageMistakesRef.current = {};
      streamTextRef.current = nextStream;

      setStreamText(nextStream);
      setCharStates({});
      setCursorIndex(0);
      setTotalKeystrokes(0);
      setErrorCount(0);
      setElapsedSeconds(0);
      setPassageMistakes({});
      setIsPlaying(false);
      setIsPaused(false);
      setIsFocused(true);
      setAnalysisResult(null);
      setEarnedXp(0);
    },
    [basePassageText]
  );

  // Sync basePassageText changes when user picks another passage or saves custom text
  useEffect(() => {
    resetSession(basePassageText);
  }, [basePassageText, durationMinutes, resetSession]);

  const finalizeSession = useCallback(
    (finalDurationSec: number) => {
      if (analysisResult) return;
      startTimeRef.current = null;
      setIsPlaying(false);
      setIsPaused(false);

      const safeDuration = Math.max(1, Math.round(finalDurationSec));
      const correctChars = countCorrectChars(charStatesRef.current);
      const summary = analyzePassageSession({
        streamText: streamTextRef.current,
        cursorIndex: cursorIndexRef.current,
        correctChars,
        totalKeystrokes: totalKeystrokesRef.current,
        errorCount: errorCountRef.current,
        elapsedSeconds: safeDuration,
        troubledKeys: passageMistakesRef.current
      });

      const xpBonus = totalKeystrokesRef.current >= 20 ? Math.max(15, Math.round(correctChars * 0.25)) : 0;
      if (xpBonus > 0) {
        setXp((prev) => prev + xpBonus);
      }
      if (Object.keys(passageMistakesRef.current).length > 0) {
        onReportTroubledKeys(passageMistakesRef.current);
      }

      if (totalKeystrokesRef.current >= 15) {
        const title = isCustomMode ? 'Passage: Custom Text' : `Passage: ${selectedPassage.title}`;
        onCompleteSession({
          id: `passage-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          lessonId: 1001,
          lessonTitle: `${title} (${durationMinutes}m)`,
          wpm: summary.netWpm,
          rawWpm: summary.rawWpm,
          accuracy: summary.accuracy,
          errorCount: summary.errorCount,
          elapsedSeconds: safeDuration,
          correctChars: summary.correctChars,
          totalKeystrokes: summary.totalKeystrokes,
          timestamp: Date.now(),
          xpEarned: xpBonus
        });
      }

      if (settings.soundEnabled) {
        soundEngine.playSuccessChime();
      }
      setEarnedXp(xpBonus);
      setElapsedSeconds(safeDuration);
      setAnalysisResult(summary);
    },
    [
      analysisResult,
      durationMinutes,
      isCustomMode,
      onCompleteSession,
      onReportTroubledKeys,
      selectedPassage.title,
      setXp,
      settings.soundEnabled
    ]
  );

  // Track window blur & tab visibility
  useEffect(() => {
    const onBlur = () => setIsFocused(false);
    const onFocus = () => setIsFocused(true);
    const onVis = () => setIsHidden(document.visibilityState === 'hidden');
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const suspended = isPracticeSuspended({
    isFocused,
    isHidden,
    isPaused,
    interactionBlocked: interactionBlocked || isPassageMenuOpen || showCustomEditor
  });

  // Countdown & elapsed clock
  useEffect(() => {
    if (!isPlaying || analysisResult || suspended) {
      if (startTimeRef.current !== null) {
        pausedElapsedMsRef.current += Date.now() - startTimeRef.current;
        startTimeRef.current = null;
      }
      return;
    }

    if (startTimeRef.current === null) {
      startTimeRef.current = Date.now();
    }

    const interval = setInterval(() => {
      const activeMs = startTimeRef.current !== null ? Date.now() - startTimeRef.current : 0;
      const elapsed = (pausedElapsedMsRef.current + activeMs) / 1000;
      setElapsedSeconds(elapsed);

      if (elapsed >= durationSeconds) {
        clearInterval(interval);
        finalizeSession(durationSeconds);
      }
    }, 200);

    return () => clearInterval(interval);
  }, [isPlaying, analysisResult, suspended, durationSeconds, finalizeSession]);

  const handleCharacterInput = useCallback(
    (typedChar: string, code: string | null = null) => {
      if (analysisResult || interactionBlocked || isPassageMenuOpen || showCustomEditor) return;

      const idx = cursorIndexRef.current;
      let currentStream = streamTextRef.current;
      // Extend repeating stream smoothly so long 10/15-min runs never hit a wall
      if (currentStream.length - idx < 120) {
        const cleanRepeat = basePassageText.replace(/\s+/g, ' ').trim();
        if (cleanRepeat) {
          currentStream = `${currentStream} ${cleanRepeat}`;
          streamTextRef.current = currentStream;
          setStreamText(currentStream);
        }
      }

      const expectedChar = currentStream[idx];
      if (!expectedChar) return;

      setIsFocused(true);
      setIsPaused(false);

      if (typedChar === 'Backspace') {
        if (charStatesRef.current[idx] === 'error') {
          const cleaned = { ...charStatesRef.current };
          delete cleaned[idx];
          charStatesRef.current = cleaned;
          setCharStates(cleaned);
        } else if (idx > 0) {
          const prevIdx = idx - 1;
          const nextStates = { ...charStatesRef.current };
          delete nextStates[prevIdx];
          charStatesRef.current = nextStates;
          setCharStates(nextStates);
          cursorIndexRef.current = prevIdx;
          setCursorIndex(prevIdx);
        }
        if (settings.soundEnabled) soundEngine.playKeyClick(settings.soundProfile);
        if (code) {
          if (keyPressTimeoutRef.current) clearTimeout(keyPressTimeoutRef.current);
          setPressedPhysicalKey(code);
          setKeyPressSeq((n) => n + 1);
          keyPressTimeoutRef.current = setTimeout(() => setPressedPhysicalKey(null), 90);
        }
        return;
      }

      if (typedChar.length !== 1) return;

      if (startTimeRef.current === null) {
        startTimeRef.current = Date.now();
      }
      if (!isPlaying) {
        setIsPlaying(true);
      }

      const nextTotal = totalKeystrokesRef.current + 1;
      totalKeystrokesRef.current = nextTotal;
      setTotalKeystrokes(nextTotal);

      if (typedChar === expectedChar) {
        if (settings.soundEnabled) soundEngine.playKeyClick(settings.soundProfile);
        const prevStatus = charStatesRef.current[idx];
        const nextStatus: CharacterStatus = prevStatus === 'error' ? 'corrected' : 'correct';
        const nextStates = { ...charStatesRef.current, [idx]: nextStatus };
        charStatesRef.current = nextStates;
        setCharStates(nextStates);

        const nextIdx = idx + 1;
        cursorIndexRef.current = nextIdx;
        setCursorIndex(nextIdx);
      } else {
        if (settings.soundEnabled) soundEngine.playError();
        const nextErrors = errorCountRef.current + 1;
        errorCountRef.current = nextErrors;
        setErrorCount(nextErrors);

        const nextMistakes = {
          ...passageMistakesRef.current,
          [expectedChar]: (passageMistakesRef.current[expectedChar] || 0) + 1
        };
        passageMistakesRef.current = nextMistakes;
        setPassageMistakes(nextMistakes);

        if (strictMode) {
          const nextStates = { ...charStatesRef.current, [idx]: 'error' as CharacterStatus };
          charStatesRef.current = nextStates;
          setCharStates(nextStates);
        } else {
          const nextStates = { ...charStatesRef.current, [idx]: 'wrong' as CharacterStatus };
          charStatesRef.current = nextStates;
          setCharStates(nextStates);
          const nextIdx = idx + 1;
          cursorIndexRef.current = nextIdx;
          setCursorIndex(nextIdx);
        }
      }

      if (code) {
        if (keyPressTimeoutRef.current) clearTimeout(keyPressTimeoutRef.current);
        setPressedPhysicalKey(code);
        setKeyPressSeq((n) => n + 1);
        keyPressTimeoutRef.current = setTimeout(() => setPressedPhysicalKey(null), 90);
      }
    },
    [
      analysisResult,
      basePassageText,
      interactionBlocked,
      isPassageMenuOpen,
      isPlaying,
      settings.soundEnabled,
      settings.soundProfile,
      showCustomEditor,
      strictMode
    ]
  );

  // Global physical keyboard listener
  useEffect(() => {
    const syncCaps = (e: KeyboardEvent) => {
      if (typeof e.getModifierState === 'function') {
        setCapsLockOn(e.getModifierState('CapsLock'));
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      syncCaps(e);
      if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (interactionBlocked || isPassageMenuOpen || showCustomEditor || analysisResult) return;

      const targetEl = e.target as HTMLElement | null;
      const isMobileField = targetEl === mobileInputRef.current;
      if (
        !isMobileField &&
        (targetEl?.tagName === 'INPUT' ||
          targetEl?.tagName === 'TEXTAREA' ||
          targetEl?.tagName === 'SELECT' ||
          targetEl?.isContentEditable ||
          targetEl?.closest?.('button, a, [role="button"], [role="dialog"]'))
      ) {
        return;
      }

      if (e.key === 'Tab') return;
      if (e.key === 'Unidentified') return;
      if (e.key.length > 1 && e.key !== 'Backspace') return;

      if (e.key === ' ' || e.key === 'Backspace' || e.key === "'" || e.key === '/') {
        e.preventDefault();
      }
      handleCharacterInput(e.key, e.code);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', syncCaps);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', syncCaps);
    };
  }, [analysisResult, handleCharacterInput, interactionBlocked, isPassageMenuOpen, showCustomEditor]);

  const correctCharsCount = useMemo(() => countCorrectChars(charStates), [charStates]);
  const liveMetrics = useMemo(
    () => calculateTypingMetrics(correctCharsCount, totalKeystrokes, errorCount, elapsedSeconds),
    [correctCharsCount, totalKeystrokes, errorCount, elapsedSeconds]
  );

  const timeLeftSeconds = Math.max(0, durationSeconds - elapsedSeconds);
  const timeProgressPercent = Math.min(100, (elapsedSeconds / durationSeconds) * 100);
  const expectedChar = streamText[cursorIndex] ?? '';
  const activeKeyInfo: ActiveKeyInfo = useMemo(() => getKeyInfoForChar(expectedChar), [expectedChar]);
  const fontFamilyStyle = resolveLessonFontStyle(settings.fontFamily, settings.dyslexicFont);

  const passageFontClass =
    settings.fontSize === 'small'
      ? 'text-[16px] sm:text-[18px] leading-[1.85]'
      : settings.fontSize === 'standard'
      ? 'text-[18px] sm:text-[21px] leading-[1.85]'
      : settings.fontSize === 'large'
      ? 'text-[20px] sm:text-[23px] leading-[1.9]'
      : 'text-[22px] sm:text-[25px] leading-[1.9]';

  // Render windowed slice of characters to keep DOM ultra-fast even on 15-min runs
  const renderStart = Math.max(0, cursorIndex - 180);
  const renderEnd = Math.min(streamText.length, cursorIndex + 420);
  const visibleSlice = useMemo(() => {
    const items: Array<{ index: number; char: string }> = [];
    for (let i = renderStart; i < renderEnd; i++) {
      items.push({ index: i, char: streamText[i] });
    }
    return items;
  }, [renderStart, renderEnd, streamText]);

  const cardSurface = settings.highContrast
    ? 'bg-white border-2 border-slate-900 text-slate-900 shadow-md'
    : isClay
    ? 'clay-card text-[#1F2937]'
    : 'glass-card';

  const pillBtnClass = isClay
    ? 'clay-pill-press bg-white/75 border-2 border-white text-[#1F2937] font-bold'
    : 'kc-subpanel hover:opacity-95 transition-all';

  return (
    <div className="w-full max-w-[1000px] mx-auto px-3 sm:px-4 pt-2 pb-8 flex flex-col items-center animate-fadeIn overflow-x-clip">
      {/* Page Header & Setup Bar */}
      <div className="w-full max-w-[880px] flex flex-col gap-3 mb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest kc-accent-text">
              Endurance &amp; Comprehension
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold kc-title tracking-tight">
              Passage Typing Practice
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Time Selector Pills (5 / 10 / 15 min) */}
            <div
              role="group"
              aria-label="Select passage practice duration"
              className={cn(
                'inline-flex items-center p-1 rounded-full border gap-1',
                isClay
                  ? 'bg-white/60 border-white/80 shadow-sm'
                  : 'kc-subpanel'
              )}
            >
              <Clock className="w-3.5 h-3.5 ml-2 mr-0.5 kc-accent-text shrink-0" />
              {DURATION_OPTIONS.map((mins) => {
                const active = durationMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDurationMinutes(mins)}
                    className={cn(
                      'px-2.5 sm:px-3 py-1 rounded-full text-xs font-bold transition-all',
                      active
                        ? 'kc-btn-primary shadow-sm'
                        : 'kc-muted hover:opacity-90'
                    )}
                  >
                    {mins} min
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowKeyboard((v) => !v)}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all',
                pillBtnClass
              )}
              title="Toggle 3D hands & keyboard guide"
            >
              {showKeyboard ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{showKeyboard ? 'Hide Keyboard' : 'Show Keyboard'}</span>
            </button>
          </div>
        </div>

        {/* Passage Selector & Controls Strip */}
        <div className={cn('w-full rounded-2xl p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2', cardSurface)}>
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setIsPassageMenuOpen((o) => !o)}
              aria-expanded={isPassageMenuOpen}
              className={cn(
                'inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-all',
                pillBtnClass
              )}
            >
              <BookOpen className="w-4 h-4 kc-accent-text shrink-0" />
              <span className="max-w-[200px] sm:max-w-[300px] truncate">
                {isCustomMode ? 'Custom Text Passage' : selectedPassage.title}
              </span>
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 hidden sm:inline-flex">
                {isCustomMode ? `${getPassageWordCount({ paragraphs: [customDraft] })}w` : `${getPassageWordCount(selectedPassage)}w`}
              </Badge>
              <ChevronDown className={cn('w-3.5 h-3.5 transition-transform', isPassageMenuOpen && 'rotate-180')} />
            </button>

            {isPassageMenuOpen && (
              <div
                className={cn(
                  'absolute left-0 top-full mt-2 w-[310px] sm:w-[380px] max-h-[380px] overflow-y-auto rounded-2xl p-2 z-50 border shadow-2xl',
                  isClay
                    ? 'bg-[#E6E6FA] border-white text-[#1F2937]'
                    : isDark
                    ? 'bg-[#1B1E25] border-[#393F4C] text-[#F4F3EE]'
                    : 'bg-white border-slate-200 text-slate-900'
                )}
              >
                {PASSAGE_CATEGORIES.map((category) => (
                  <div key={category} className="mb-2 last:mb-0">
                    <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider kc-muted">
                      {category}
                    </div>
                    <div className="flex flex-col gap-1">
                      {TYPING_PASSAGES.filter((p) => p.category === category).map((p) => {
                        const selected = !isCustomMode && p.id === selectedPassage.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setIsCustomMode(false);
                              setSelectedPassageId(p.id);
                              setIsPassageMenuOpen(false);
                            }}
                            className={cn(
                              'w-full text-left px-3 py-2 rounded-xl transition-colors flex items-start justify-between gap-2',
                              selected
                                ? 'bg-primary/15 border border-primary/35'
                                : 'hover:bg-muted/60 border border-transparent'
                            )}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold truncate">{p.title}</div>
                              <div className="text-[11px] kc-muted line-clamp-1">{p.summary}</div>
                            </div>
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-muted shrink-0">
                              {p.difficulty}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowCustomEditor((v) => !v)}
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all',
                showCustomEditor || isCustomMode ? 'kc-badge-accent' : pillBtnClass
              )}
            >
              <FileEdit className="w-3.5 h-3.5" />
              <span>Custom Text</span>
            </button>

            <button
              type="button"
              onClick={() => setStrictMode((v) => !v)}
              aria-pressed={strictMode}
              className={cn(
                'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all',
                strictMode ? 'kc-badge-accent' : pillBtnClass
              )}
              title="Strict mode requires fixing a mistyped character before advancing"
            >
              <span>{strictMode ? 'Strict' : 'Smooth'}</span>
            </button>

            {isPlaying && !analysisResult && (
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                className={cn('inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border', pillBtnClass)}
              >
                {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{isPaused ? 'Resume' : 'Pause'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => resetSession(basePassageText)}
              className={cn('inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border', pillBtnClass)}
              title="Restart passage"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Restart</span>
            </button>

            {!analysisResult && totalKeystrokes >= 15 && (
              <Button
                type="button"
                size="sm"
                onClick={() => finalizeSession(Math.max(1, elapsedSeconds))}
                className="h-8 text-xs font-bold gap-1"
              >
                <span>Finish &amp; Analyze</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        </div>

        {/* Optional Custom Passage Drawer */}
        {showCustomEditor && (
          <div className={cn('w-full rounded-2xl p-4 flex flex-col gap-2.5', cardSurface)}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold kc-title">Paste or Write Custom Passage Text</span>
              <button
                type="button"
                onClick={() => setShowCustomEditor(false)}
                className="text-xs font-semibold kc-muted hover:underline"
              >
                Close
              </button>
            </div>
            <textarea
              value={customDraft}
              onChange={(e) => setCustomDraft(e.target.value.slice(0, 4000))}
              rows={3}
              placeholder="Paste any paragraph you want to practice..."
              className="w-full rounded-xl p-3 text-xs sm:text-sm border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] kc-muted">Minimum 12 characters • Stored locally for this session</span>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  if (customDraft.trim().length < 12) return;
                  setIsCustomMode(true);
                  setShowCustomEditor(false);
                }}
              >
                Load Custom Passage
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Live Metrics Strip OR Completed Analysis View */}
      {!analysisResult ? (
        <div className="w-full max-w-[880px] flex flex-col items-center gap-3">
          {/* Live Metrics HUD */}
          <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className={cn('rounded-2xl px-4 py-2.5 flex items-center justify-between', cardSurface)}>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider kc-muted">WPM</div>
                <div className="text-2xl font-extrabold kc-title tabular-nums">{liveMetrics.wpm}</div>
              </div>
              <Zap className="w-5 h-5 kc-accent-text opacity-85" />
            </div>
            <div className={cn('rounded-2xl px-4 py-2.5 flex items-center justify-between', cardSurface)}>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider kc-muted">Accuracy</div>
                <div className="text-2xl font-extrabold kc-title tabular-nums">{liveMetrics.accuracy}%</div>
              </div>
              <Target className="w-5 h-5 text-emerald-500 opacity-90" />
            </div>
            <div className={cn('rounded-2xl px-4 py-2.5 flex items-center justify-between', cardSurface)}>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider kc-muted">Mistakes</div>
                <div className={cn('text-2xl font-extrabold tabular-nums', errorCount > 0 ? 'text-rose-500' : 'kc-title')}>
                  {errorCount}
                </div>
              </div>
              <AlertCircle className={cn('w-5 h-5 opacity-85', errorCount > 0 ? 'text-rose-500' : 'kc-muted')} />
            </div>
            <div className={cn('rounded-2xl px-4 py-2.5 flex items-center justify-between', cardSurface)}>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider kc-muted">Time Left</div>
                <div
                  className={cn(
                    'text-2xl font-extrabold tabular-nums',
                    timeLeftSeconds <= 30 && isPlaying ? 'text-amber-500' : 'kc-title'
                  )}
                >
                  {formatCountdown(timeLeftSeconds)}
                </div>
              </div>
              <Clock className="w-5 h-5 kc-accent-text opacity-85" />
            </div>
          </div>

          {/* Interactive Multi-Line Passage Reading Frame */}
          <div
            role="region"
            aria-label="Passage Typing Area"
            onClick={() => {
              setIsFocused(true);
              setIsPaused(false);
              mobileInputRef.current?.focus();
            }}
            className={cn(
              'relative w-full rounded-[24px] px-5 sm:px-8 pt-4 pb-5 cursor-text transition-all overflow-hidden',
              cardSurface
            )}
          >
            {/* Top Progress Strip */}
            <div className="w-full h-1.5 rounded-full bg-muted/80 overflow-hidden mb-3">
              <div
                className="h-full rounded-full transition-all duration-200 bg-primary"
                style={{ width: `${Math.max(isPlaying ? 1.5 : 0, timeProgressPercent)}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-semibold kc-muted mb-2.5">
              <span>
                {isCustomMode ? 'Custom Passage' : `${selectedPassage.category} • ${selectedPassage.title}`}
              </span>
              <span>
                {!isPlaying
                  ? 'Start typing anytime — timer begins on first keystroke'
                  : suspended
                  ? 'Paused — click here to resume'
                  : `Target pace: ~${selectedPassage.estimatedWpmGoal} WPM`}
              </span>
            </div>

            {/* Mobile Virtual Keyboard Fallback Input */}
            <input
              ref={mobileInputRef}
              type="text"
              aria-label="Type the passage characters"
              autoCapitalize="none"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              className="sr-only"
              onChange={(e) => {
                const val = e.target.value;
                if (val) {
                  for (const ch of val) handleCharacterInput(ch, null);
                  e.target.value = '';
                }
              }}
            />

            <div
              ref={scrollContainerRef}
              style={fontFamilyStyle}
              className={cn(
                'relative max-h-[210px] overflow-y-auto pr-1 select-none font-mono tracking-normal break-words whitespace-pre-wrap',
                passageFontClass
              )}
            >
              {visibleSlice.map(({ index, char }) => {
                const status = charStates[index];
                const isCurrent = index === cursorIndex;
                let charClass = settings.highContrast
                  ? 'text-slate-700'
                  : isDark
                  ? 'text-slate-400/90'
                  : 'text-slate-500';

                if (status === 'correct') {
                  charClass = settings.highContrast
                    ? 'text-emerald-800 font-bold'
                    : isDark
                    ? 'text-emerald-300'
                    : 'text-emerald-700';
                } else if (status === 'corrected') {
                  charClass = isDark ? 'text-amber-300' : 'text-amber-700';
                } else if (status === 'wrong' || status === 'error') {
                  charClass = isDark
                    ? 'text-rose-300 bg-rose-500/25 rounded-[3px] underline decoration-rose-400'
                    : 'text-rose-700 bg-rose-100 rounded-[3px] underline decoration-rose-500';
                }

                return (
                  <span
                    key={index}
                    ref={isCurrent ? activeCharRef : undefined}
                    className={cn(
                      'relative transition-colors duration-75',
                      charClass,
                      isCurrent &&
                        (isDark
                          ? 'bg-[#E3B66F]/25 text-[#F4F3EE] rounded-[4px] border-b-[2.5px] border-[#E3B66F]'
                          : 'bg-primary/15 text-foreground rounded-[4px] border-b-[2.5px] border-primary')
                    )}
                  >
                    {char === ' ' && (status === 'wrong' || status === 'error') ? '·' : char}
                  </span>
                );
              })}
            </div>

            {suspended && isPlaying && (
              <div className="absolute inset-0 backdrop-blur-[2px] bg-background/60 flex items-center justify-center z-10">
                <Button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsFocused(true);
                    setIsPaused(false);
                    mobileInputRef.current?.focus();
                  }}
                  className="gap-2 rounded-full px-6"
                >
                  <Play className="w-4 h-4" />
                  <span>Click to Resume Passage</span>
                </Button>
              </div>
            )}
          </div>

          {/* 3D Animated Hand Guide & Interactive Keyboard Chassis */}
          {showKeyboard && (
            <div className="w-full max-w-[820px] mt-1 flex justify-center overflow-x-clip">
              <KeyboardChassis
                activeKeyInfo={activeKeyInfo}
                pressedPhysicalKey={pressedPhysicalKey}
                keyPressSeq={keyPressSeq}
                capsLockOn={capsLockOn}
                highlightBumps={false}
                settings={settings}
                onKeyClick={handleCharacterInput}
                onOpenSettings={() => onNavigate('settings')}
              />
            </div>
          )}
        </div>
      ) : (
        /* Post-Test Result, Analysis & Personalized Improvement Tips */
        <div className={cn('w-full max-w-[880px] rounded-3xl p-5 sm:p-7 flex flex-col gap-5 animate-scaleUp', cardSurface)}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="size-12 rounded-2xl kc-badge-accent flex items-center justify-center shrink-0">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="secondary" className="text-[11px] font-bold">
                    {getPerformanceRating(analysisResult.netWpm, analysisResult.accuracy).title}
                  </Badge>
                  {earnedXp > 0 && (
                    <Badge className="text-[11px] font-bold gap-1">
                      <Sparkles className="w-3 h-3" />+{earnedXp} XP
                    </Badge>
                  )}
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold kc-title mt-1">
                  Passage Analysis &amp; Coaching
                </h2>
              </div>
            </div>

            <div className="text-xs font-semibold kc-muted">
              {isCustomMode ? 'Custom Text' : selectedPassage.title} • {Math.round(analysisResult.elapsedSeconds)}s
            </div>
          </div>

          {/* Core Summary Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <div className="rounded-2xl kc-subpanel p-3.5 text-center">
              <div className="text-[11px] font-semibold kc-muted">Net WPM</div>
              <div className="text-2xl font-extrabold kc-accent-text tabular-nums">{analysisResult.netWpm}</div>
            </div>
            <div className="rounded-2xl kc-subpanel p-3.5 text-center">
              <div className="text-[11px] font-semibold kc-muted">Raw WPM</div>
              <div className="text-2xl font-extrabold kc-title tabular-nums">{analysisResult.rawWpm}</div>
            </div>
            <div className="rounded-2xl kc-subpanel p-3.5 text-center">
              <div className="text-[11px] font-semibold kc-muted">CPM</div>
              <div className="text-2xl font-extrabold kc-title tabular-nums">{analysisResult.cpm}</div>
            </div>
            <div className="rounded-2xl kc-subpanel p-3.5 text-center">
              <div className="text-[11px] font-semibold kc-muted">Accuracy</div>
              <div className="text-2xl font-extrabold text-emerald-500 tabular-nums">{analysisResult.accuracy}%</div>
            </div>
            <div className="rounded-2xl kc-subpanel p-3.5 text-center col-span-2 sm:col-span-1">
              <div className="text-[11px] font-semibold kc-muted">Mistakes</div>
              <div className={cn('text-2xl font-extrabold tabular-nums', analysisResult.errorCount > 0 ? 'text-rose-500' : 'kc-title')}>
                {analysisResult.errorCount}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Troubled Keys & Row Distribution */}
            <div className="rounded-2xl kc-subpanel p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold kc-title flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-rose-500" />
                  <span>Mistake Breakdown</span>
                </h3>
                <span className="text-[11px] kc-muted">{analysisResult.wordsCompleted} words typed</span>
              </div>

              {analysisResult.topWeakKeys.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {analysisResult.topWeakKeys.map((item) => (
                    <div
                      key={item.char}
                      className="px-2.5 py-1.5 rounded-xl border border-border bg-background/70 flex items-center gap-2 text-xs"
                    >
                      <span className="font-mono font-extrabold text-rose-500">{item.displayLabel}</span>
                      <span className="kc-muted text-[11px]">×{item.errors} · {item.fingerName}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs font-semibold text-emerald-500 flex items-center gap-1.5 py-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Zero mistakes recorded in this passage run!</span>
                </div>
              )}

              {/* Category Bars */}
              <div className="flex flex-col gap-1.5 pt-1">
                {(
                  [
                    ['Home Row', analysisResult.errorBreakdown.home],
                    ['Top Row', analysisResult.errorBreakdown.top],
                    ['Bottom Row', analysisResult.errorBreakdown.bottom],
                    ['Capitals (Shift)', analysisResult.errorBreakdown.uppercase],
                    ['Punctuation & Space', analysisResult.errorBreakdown.punctuation + analysisResult.errorBreakdown.other]
                  ] as const
                ).map(([label, count]) => {
                  const pct =
                    analysisResult.errorCount > 0
                      ? Math.round((count / analysisResult.errorCount) * 100)
                      : 0;
                  return (
                    <div key={label} className="flex items-center gap-2 text-[11px]">
                      <span className="w-32 shrink-0 kc-muted">{label}</span>
                      <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                        <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-8 text-right font-mono font-bold kc-title">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Improvement Tips */}
            <div className="rounded-2xl kc-subpanel p-4 flex flex-col gap-2.5">
              <h3 className="text-sm font-bold kc-title flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4 kc-accent-text" />
                <span>Personalized Improvement Tips</span>
              </h3>
              <ul className="flex flex-col gap-2">
                {analysisResult.tips.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs leading-relaxed kc-text">
                    <span className="size-5 rounded-full bg-primary/15 kc-accent-text font-bold text-[10px] grid place-items-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                onClick={() => resetSession(basePassageText)}
                className="gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Retry Passage</span>
              </Button>

              {analysisResult.topWeakKeys.length > 0 && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={onPracticeWeakKeys}
                  className="gap-1.5"
                >
                  <Target className="w-4 h-4" />
                  <span>Practice Weak Keys</span>
                </Button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsPassageMenuOpen(true)}
                className="gap-1.5"
              >
                <BookOpen className="w-4 h-4" />
                <span>Choose Passage</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => onNavigate('stats')}
                className="gap-1.5"
              >
                <BarChart2 className="w-4 h-4" />
                <span>View Stats</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
