import { INPUT_ANCHOR, committedPassageInput } from '../utils/passageInput';
import { returnFocusToActiveTyping } from '../hooks/useActivityFocus';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart2,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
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
  const [passagePhase, setPassagePhase] = useState<'setup' | 'typing'>('setup');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedPassageId, setSelectedPassageId] = useState<string>(TYPING_PASSAGES[0].id);
  const [isCustomMode, setIsCustomMode] = useState<boolean>(false);
  const [customDraft, setCustomDraft] = useState<string>(
    'Practice steady accuracy first, keep your shoulders relaxed, and return your fingers gently to F and J after every word.'
  );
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
  const [headerSlot, setHeaderSlot] = useState<HTMLElement | null>(() =>
    typeof document !== 'undefined' ? document.getElementById('kc-header-activity-slot') : null
  );

  useLayoutEffect(() => {
    const bind = () => {
      const el = document.getElementById('kc-header-activity-slot');
      if (el) {
        setHeaderSlot(el);
        return true;
      }
      return false;
    };

    if (bind()) return;

    let frameId: number;
    let attempts = 0;
    const poll = () => {
      if (bind() || attempts++ > 30) return;
      frameId = requestAnimationFrame(poll);
    };
    frameId = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(frameId);
  }, []);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const activeCharRef = useRef<HTMLSpanElement>(null);
  const composing = useRef(false);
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
  const lastBackspaceTimeRef = useRef<number>(0);
  const prevBlockedRef = useRef(interactionBlocked);

  useEffect(() => {
    if (prevBlockedRef.current && !interactionBlocked) {
      setIsFocused(true);
      mobileInputRef.current?.focus();
    }
    prevBlockedRef.current = interactionBlocked;
  }, [interactionBlocked]);

  useEffect(() => {
    onMenuOpenChange?.(false);
  }, [onMenuOpenChange]);

  const durationSeconds = durationMinutes * 60;

  useEffect(() => {
    return () => {
      if (keyPressTimeoutRef.current) clearTimeout(keyPressTimeoutRef.current);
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

  const startPassagePractice = useCallback(() => {
    if (isCustomMode && customDraft.trim().length < 12) return;
    resetSession(basePassageText);
    setPassagePhase('typing');
    requestAnimationFrame(() => {
      mobileInputRef.current?.focus();
    });
  }, [basePassageText, customDraft, isCustomMode, resetSession]);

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
    interactionBlocked: interactionBlocked || passagePhase === 'setup'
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
      if (passagePhase !== 'typing' || analysisResult || interactionBlocked || isPaused || isHidden) return;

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
      isHidden,
      isPaused,
      isPlaying,
      passagePhase,
      settings.soundEnabled,
      settings.soundProfile,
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

      if (passagePhase === 'setup') {
        if (e.key === 'Enter') {
          const targetEl = e.target as HTMLElement | null;
          if (targetEl?.tagName === 'TEXTAREA') return;
          e.preventDefault();
          startPassagePractice();
        }
        return;
      }

      if (interactionBlocked || analysisResult) return;

      const targetEl = e.target as HTMLElement | null;
      const isMobileField = targetEl === mobileInputRef.current;
      if (
        !isMobileField &&
        (targetEl?.tagName === 'INPUT' ||
          targetEl?.tagName === 'TEXTAREA' ||
          targetEl?.tagName === 'SELECT' ||
          targetEl?.isContentEditable ||
          targetEl?.closest?.('[role="dialog"]'))
      ) {
        return;
      }

      // Preserve native keyboard activation (Enter) and navigation (Tab) for UI controls.
      // If a student types a character while focus is on an interface button (e.g. after clicking
      // the appearance toggle or toolbar), blur the button, focus the passage input, and continue typing.
      if (targetEl?.closest?.('button, a, [role="button"]')) {
        if (e.key === 'Enter' || (e.key === ' ' && targetEl.closest('a'))) return;
        if (e.key.length === 1 || e.key === 'Backspace') {
          targetEl.blur?.();
          mobileInputRef.current?.focus();
        } else {
          return;
        }
      }

      if (e.key === 'Tab') return;
      if (e.key === 'Unidentified') return;
      if (e.key === 'Backspace') {
        lastBackspaceTimeRef.current = Date.now();
      }
      // Text input handles printable characters through input events, including IME input.
      if (isMobileField && e.key.length === 1) return;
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
  }, [analysisResult, handleCharacterInput, interactionBlocked, passagePhase, startPassagePractice]);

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

  const cardSurface = 'bg-card border border-border rounded-[16px] shadow-none';
  const durationDescriptions: Record<PassageDurationMinutes, string> = {
    5: 'Warmup endurance', 10: 'Standard focus test', 15: 'Deep stamina sprint'
  };

  const headerActionsNode = passagePhase === 'setup' ? (
    <div className="flex items-center gap-2">
      <div className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-[10px] text-xs font-medium border border-border bg-card text-muted-foreground select-none">
        <BookOpen className="w-3.5 h-3.5 text-foreground shrink-0" />
        <span>Passage Setup</span>
      </div>
    </div>
  ) : (
    <div className="flex items-center gap-2 min-w-0">
      {/* 1. Change Passage button (returns to setup) */}
      <Button
        type="button"
        variant="outline"
        size="sm"
        data-return-to-typing
        onClick={() => setPassagePhase('setup')}
        className="kc-header-btn h-8 min-h-[32px] px-2.5 rounded-[10px] text-xs font-medium gap-1.5 shrink-0"
        title="Change passage, timer, or options"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Change Passage</span>
        <span className="sm:hidden">Change</span>
      </Button>

      {/* 2. Compact info badge */}
      <div className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-[10px] text-xs font-medium border border-border bg-card text-foreground max-w-[150px] sm:max-w-[220px] truncate select-none">
        <BookOpen className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
        <span className="truncate">{isCustomMode ? 'Custom' : selectedPassage.title}</span>
        <span className="text-[11px] text-muted-foreground shrink-0 hidden sm:inline">· {durationMinutes}m</span>
      </div>

      {/* 3. Pause / Resume */}
      {isPlaying && !analysisResult && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          data-return-to-typing
          onClick={() => {
            setIsPaused((p) => !p);
            returnFocusToActiveTyping();
          }}
          className="kc-header-btn h-8 min-h-[32px] px-2.5 rounded-[10px] text-xs font-medium gap-1.5 shrink-0"
        >
          {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{isPaused ? 'Resume' : 'Pause'}</span>
        </Button>
      )}

      {/* 4. Restart */}
      <Button
        type="button"
        variant="outline"
        size="sm"
        data-return-to-typing
        onClick={() => {
          resetSession(basePassageText);
          returnFocusToActiveTyping();
        }}
        className="kc-header-btn h-8 min-h-[32px] px-2.5 rounded-[10px] text-xs font-medium gap-1.5 shrink-0"
        title="Restart passage"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Restart</span>
      </Button>

      {/* 5. Finish (if keystrokes >= 15) */}
      {!analysisResult && totalKeystrokes >= 15 && (
        <Button
          type="button"
          size="sm"
          data-return-to-typing
          onClick={() => finalizeSession(Math.max(1, elapsedSeconds))}
          className="kc-header-btn min-h-[32px] h-8 px-2.5 rounded-[10px] text-xs font-medium gap-1 whitespace-nowrap shrink-0"
        >
          <span>Finish</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Button>
      )}
    </div>
  );

  return (
    <div className="w-full max-w-[1000px] mx-auto px-4 sm:px-6 pt-2 pb-8 flex flex-col items-center gap-4">
      {headerSlot && createPortal(headerActionsNode, headerSlot)}
      {passagePhase === 'setup' ? (
        /* ================= PHASE 1: DEDICATED SETUP SCREEN ================= */
        <div className="w-full max-w-[920px] mx-auto py-2 sm:py-4 flex flex-col gap-6">
          <div className="rounded-[22px] bg-card border border-border p-5 sm:p-7 flex flex-col gap-6 shadow-none">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-5">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[10px] bg-muted text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                  <BookOpen className="w-3.5 h-3.5 text-primary" />
                  <span>Timed Passage Practice</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold kc-title tracking-tight">Passage Practice Setup</h1>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                  Choose a curated passage or enter custom text, select your endurance timer, and build steady typing stamina.
                </p>
              </div>
            </div>

            {/* 1. Passage Selection Mode: Curated vs Custom */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  1. Select Passage Material
                </label>
                <div className="inline-flex p-0.5 rounded-[10px] bg-muted border border-border text-xs">
                  <button
                    type="button"
                    onClick={() => setIsCustomMode(false)}
                    className={cn(
                      'px-3 py-1 rounded-[8px] font-medium transition-all',
                      !isCustomMode ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    Curated Passages
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCustomMode(true)}
                    className={cn(
                      'px-3 py-1 rounded-[8px] font-medium transition-all',
                      isCustomMode ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    Custom Text
                  </button>
                </div>
              </div>

              {!isCustomMode ? (
                <div className="flex flex-col gap-3">
                  {/* Category filter pills */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {['All', ...PASSAGE_CATEGORIES].map((category) => (
                      <button
                        key={category}
                        type="button"
                        onClick={() => setSelectedCategory(category)}
                        className={cn(
                          'px-3 py-1 rounded-[10px] text-xs font-medium transition-colors border',
                          selectedCategory === category
                            ? 'bg-foreground text-background border-foreground'
                            : 'bg-muted/50 text-muted-foreground border-border hover:bg-muted hover:text-foreground'
                        )}
                      >
                        {category}
                      </button>
                    ))}
                  </div>

                  {/* Passage Cards Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[340px] overflow-y-auto no-scrollbar pr-0.5">
                    {TYPING_PASSAGES.filter((p) => selectedCategory === 'All' || p.category === selectedCategory).map((p) => {
                      const isSelected = !isCustomMode && p.id === selectedPassage.id;
                      const wordCount = getPassageWordCount(p);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setIsCustomMode(false);
                            setSelectedPassageId(p.id);
                          }}
                          className={cn(
                            'text-left p-3.5 rounded-[16px] border transition-all flex flex-col justify-between gap-2.5',
                            isSelected
                              ? 'border-foreground bg-accent/60 shadow-sm ring-1 ring-foreground/20'
                              : 'border-border bg-card hover:bg-muted/40 hover:border-border/80'
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                                <span>{p.title}</span>
                                {isSelected && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
                              </div>
                              <div className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2 leading-relaxed">
                                {p.summary}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 pt-1 border-t border-border/40 text-[10px] text-muted-foreground font-medium">
                            <span className="px-1.5 py-0.5 rounded-[6px] bg-muted/80">{wordCount} words</span>
                            <span className="px-1.5 py-0.5 rounded-[6px] bg-muted/80">{p.difficulty}</span>
                            <span className="ml-auto">~{p.estimatedWpmGoal} WPM target</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* Custom Text Editor */
                <div className="flex flex-col gap-2 rounded-[16px] border border-border p-4 bg-muted/20">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">Paste or type your own practice text</span>
                    <span className={cn('font-mono text-[11px]', customDraft.trim().length < 12 ? 'text-destructive font-semibold' : 'text-muted-foreground')}>
                      {customDraft.trim().length} chars (min 12)
                    </span>
                  </div>
                  <textarea
                    value={customDraft}
                    onChange={(e) => setCustomDraft(e.target.value.slice(0, 5000))}
                    rows={4}
                    placeholder="Paste any article, excerpt, code notes, or text you'd like to practice..."
                    className="w-full rounded-[10px] p-3 text-xs sm:text-sm border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-ring font-mono leading-relaxed"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Custom text is preserved in this browser session. The practice repeats seamlessly if completed before your timer expires.
                  </p>
                </div>
              )}
            </div>

            {/* 2. Duration Selector */}
            <div className="flex flex-col gap-2.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                2. Select Timer Duration
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {DURATION_OPTIONS.map((mins) => {
                  const active = durationMinutes === mins;
                  return (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setDurationMinutes(mins)}
                      className={cn(
                        'p-3.5 rounded-[16px] border text-left transition-all flex items-center justify-between gap-3',
                        active
                          ? 'border-foreground bg-accent/60 shadow-sm ring-1 ring-foreground/20'
                          : 'border-border bg-card hover:bg-muted/40 hover:border-border/80'
                      )}
                    >
                      <div>
                        <div className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                          <Clock className="w-4 h-4 text-muted-foreground" />
                          <span>{mins} Minutes</span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {durationDescriptions[mins]}
                        </div>
                      </div>
                      {active && <Check className="w-4 h-4 text-primary shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Practice Options */}
            <div className="flex flex-col gap-2.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                3. Practice Options
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Strict vs Smooth Mode */}
                <div className="p-3.5 rounded-[16px] border border-border bg-card flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-foreground">Typing Mode</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      {strictMode ? 'Must fix errors before moving forward' : 'Advance through errors smoothly'}
                    </div>
                  </div>
                  <div className="inline-flex p-0.5 rounded-[10px] bg-muted border border-border text-xs shrink-0">
                    <button
                      type="button"
                      onClick={() => setStrictMode(true)}
                      className={cn(
                        'px-2.5 py-1 rounded-[8px] font-medium transition-all',
                        strictMode ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      Strict
                    </button>
                    <button
                      type="button"
                      onClick={() => setStrictMode(false)}
                      className={cn(
                        'px-2.5 py-1 rounded-[8px] font-medium transition-all',
                        !strictMode ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      Smooth
                    </button>
                  </div>
                </div>

                {/* Keyboard Guide Toggle */}
                <div className="p-3.5 rounded-[16px] border border-border bg-card flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-foreground">Keyboard &amp; Hands Guide</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      {showKeyboard ? '3D hands & finger positioning shown' : 'Distraction-free text only'}
                    </div>
                  </div>
                  <div className="inline-flex p-0.5 rounded-[10px] bg-muted border border-border text-xs shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowKeyboard(true)}
                      className={cn(
                        'px-2.5 py-1 rounded-[8px] font-medium transition-all',
                        showKeyboard ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      Show
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowKeyboard(false)}
                      className={cn(
                        'px-2.5 py-1 rounded-[8px] font-medium transition-all',
                        !showKeyboard ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      Hide
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 4. Action Bar / CTA */}
            <div className="pt-2 border-t border-border/60 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-muted-foreground text-center sm:text-left">
                <span className="font-semibold text-foreground">
                  {isCustomMode ? 'Custom Text' : selectedPassage.title}
                </span>
                <span> · {durationMinutes} min · {strictMode ? 'Strict' : 'Smooth'} · Keyboard {showKeyboard ? 'On' : 'Off'}</span>
              </div>
              <Button
                type="button"
                onClick={startPassagePractice}
                disabled={isCustomMode && customDraft.trim().length < 12}
                className="w-full sm:w-auto h-12 px-8 rounded-[10px] text-sm font-semibold flex items-center justify-center gap-2 bg-primary text-primary-foreground hover:opacity-90 shadow-sm transition-all"
              >
                <span>Start Passage Practice</span>
                <ArrowRight className="w-4 h-4" />
                <kbd className="hidden sm:inline-block ml-1 px-1.5 py-0.5 text-[10px] font-mono rounded bg-primary-foreground/20 text-primary-foreground">
                  ↵
                </kbd>
              </Button>
            </div>
          </div>
        </div>
      ) : (
        /* ================= PHASE 2: ACTIVE TYPING & RESULTS ================= */
        <>

      {/* Live Metrics Strip OR Completed Analysis View */}
      {!analysisResult ? (
        <div className="w-full max-w-[880px] flex flex-col items-center gap-3">
          {/* Live Metrics HUD */}
          <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className={cn('rounded-xl px-4 py-2.5 flex items-center justify-between', cardSurface)}>
              <div>
                <div className="text-xs font-medium uppercase tracking-wider kc-muted">WPM</div>
                <div className="text-2xl font-semibold kc-title tabular-nums">{liveMetrics.wpm}</div>
              </div>
              <Zap className="w-5 h-5 kc-accent-text opacity-85" />
            </div>
            <div className={cn('rounded-xl px-4 py-2.5 flex items-center justify-between', cardSurface)}>
              <div>
                <div className="text-xs font-medium uppercase tracking-wider kc-muted">Accuracy</div>
                <div className="text-2xl font-semibold kc-title tabular-nums">{liveMetrics.accuracy}%</div>
              </div>
              <Target className="w-5 h-5 text-[var(--kc-success)] opacity-90" />
            </div>
            <div className={cn('rounded-xl px-4 py-2.5 flex items-center justify-between', cardSurface)}>
              <div>
                <div className="text-xs font-medium uppercase tracking-wider kc-muted">Mistakes</div>
                <div className={cn('text-2xl font-semibold tabular-nums', errorCount > 0 ? 'text-[var(--kc-danger)]' : 'kc-title')}>
                  {errorCount}
                </div>
              </div>
              <AlertCircle className={cn('w-5 h-5 opacity-85', errorCount > 0 ? 'text-[var(--kc-danger)]' : 'kc-muted')} />
            </div>
            <div className={cn('rounded-xl px-4 py-2.5 flex items-center justify-between', cardSurface)}>
              <div>
                <div className="text-xs font-medium uppercase tracking-wider kc-muted">Time Left</div>
                <div
                  className={cn(
                    'text-2xl font-semibold tabular-nums',
                    timeLeftSeconds <= 30 && isPlaying ? 'text-[var(--kc-warning)]' : 'kc-title'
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
              if (!isPaused) mobileInputRef.current?.focus();
            }}
            className={cn(
              'relative w-full rounded-xl px-5 sm:px-8 pt-4 pb-5 cursor-text transition-colors overflow-hidden',
              cardSurface
            )}
          >
            {/* Top Progress Strip */}
            <div className="w-full h-1.5 rounded-full bg-muted/80 overflow-hidden mb-3">
              <div
                className="h-full rounded-full transition-colors duration-200 bg-primary"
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
              data-activity-input
              ref={mobileInputRef}
              type="text"
              aria-label="Type the passage characters"
              autoCapitalize="none"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              className="sr-only"
              defaultValue={INPUT_ANCHOR}
              onFocus={event => {
                const field = event.currentTarget;
                field.setSelectionRange(field.value.length, field.value.length);
              }}
              onCompositionStart={() => { composing.current = true; }}
              onCompositionEnd={event => {
                composing.current = false;
                for (const char of event.data ?? '') handleCharacterInput(char, null);
                event.currentTarget.value = INPUT_ANCHOR;
              }}
              onInput={event => {
                const input = event.nativeEvent as InputEvent;
                if (composing.current || input.isComposing) return;
                const field = event.currentTarget;
                if (input.inputType === 'deleteContentBackward') {
                  if (Date.now() - lastBackspaceTimeRef.current < 80) {
                    field.value = INPUT_ANCHOR;
                    return;
                  }
                }
                const text = committedPassageInput(field.value, input.inputType);
                field.value = INPUT_ANCHOR;
                for (const char of text) handleCharacterInput(char, null);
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
                let charClass = 'text-[var(--kc-text-secondary)]';
                if (status === 'correct') {
                  charClass = 'text-[var(--kc-success)]';
                } else if (status === 'corrected') {
                  charClass = 'text-[var(--kc-warning)]';
                } else if (status === 'wrong' || status === 'error') {
                  charClass = 'text-[var(--kc-danger)] bg-[var(--kc-danger-soft)] rounded-[3px] underline';
                }

                return (
                  <span
                    key={index}
                    ref={isCurrent ? activeCharRef : undefined}
                    className={cn(
                      'relative transition-colors duration-75',
                      charClass,
                      isCurrent &&
                        'bg-[var(--kc-accent-soft)] text-foreground rounded-[4px] border-b-2 border-foreground'
                    )}
                  >
                    {char === ' ' && (status === 'wrong' || status === 'error') ? '·' : char}
                  </span>
                );
              })}
            </div>

            {isPlaying && (isPaused || (!isFocused && !interactionBlocked)) && (
              <div className="absolute inset-0 bg-background/85 flex items-center justify-center z-10">
                <Button
                  type="button"
                  data-return-to-typing
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsFocused(true);
                    setIsPaused(false);
                    mobileInputRef.current?.focus();
                  }}
                  className="gap-2 rounded-lg min-h-10 px-5"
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
        <div className={cn('w-full max-w-[880px] rounded-xl p-5 sm:p-7 flex flex-col gap-5 ', cardSurface)}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="size-12 rounded-xl kc-badge-accent flex items-center justify-center shrink-0">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="secondary" className="text-[11px] font-medium">
                    {getPerformanceRating(analysisResult.netWpm, analysisResult.accuracy).title}
                  </Badge>
                  {earnedXp > 0 && (
                    <Badge className="text-[11px] font-medium gap-1">
                      <Sparkles className="w-3 h-3" />+{earnedXp} XP
                    </Badge>
                  )}
                </div>
                <h2 className="text-xl sm:text-2xl font-semibold kc-title mt-1">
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
            <div className="rounded-xl kc-subpanel p-3.5 text-center">
              <div className="text-[11px] font-semibold kc-muted">Net WPM</div>
              <div className="text-2xl font-semibold kc-accent-text tabular-nums">{analysisResult.netWpm}</div>
            </div>
            <div className="rounded-xl kc-subpanel p-3.5 text-center">
              <div className="text-[11px] font-semibold kc-muted">Raw WPM</div>
              <div className="text-2xl font-semibold kc-title tabular-nums">{analysisResult.rawWpm}</div>
            </div>
            <div className="rounded-xl kc-subpanel p-3.5 text-center">
              <div className="text-[11px] font-semibold kc-muted">CPM</div>
              <div className="text-2xl font-semibold kc-title tabular-nums">{analysisResult.cpm}</div>
            </div>
            <div className="rounded-xl kc-subpanel p-3.5 text-center">
              <div className="text-[11px] font-semibold kc-muted">Accuracy</div>
              <div className="text-2xl font-semibold text-[var(--kc-success)] tabular-nums">{analysisResult.accuracy}%</div>
            </div>
            <div className="rounded-xl kc-subpanel p-3.5 text-center col-span-2 sm:col-span-1">
              <div className="text-[11px] font-semibold kc-muted">Mistakes</div>
              <div className={cn('text-2xl font-semibold tabular-nums', analysisResult.errorCount > 0 ? 'text-[var(--kc-danger)]' : 'kc-title')}>
                {analysisResult.errorCount}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Troubled Keys & Row Distribution */}
            <div className="rounded-xl kc-subpanel p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium kc-title flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-[var(--kc-danger)]" />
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
                      <span className="font-mono font-semibold text-[var(--kc-danger)]">{item.displayLabel}</span>
                      <span className="kc-muted text-[11px]">×{item.errors} · {item.fingerName}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs font-semibold text-[var(--kc-success)] flex items-center gap-1.5 py-1">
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
                      <span className="w-8 text-right font-mono font-medium kc-title">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Improvement Tips */}
            <div className="rounded-xl kc-subpanel p-4 flex flex-col gap-2.5">
              <h3 className="text-sm font-medium kc-title flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4 kc-accent-text" />
                <span>Personalized Improvement Tips</span>
              </h3>
              <ul className="flex flex-col gap-2">
                {analysisResult.tips.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs leading-relaxed kc-text">
                    <span className="size-5 rounded-full bg-primary/15 kc-accent-text font-medium text-xs grid place-items-center shrink-0 mt-0.5">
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
                data-return-to-typing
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
                onClick={() => setPassagePhase('setup')}
                className="gap-1.5"
              >
                <BookOpen className="w-4 h-4" />
                <span>Choose Another Passage</span>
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
        </>
      )}
    </div>
  );
};
