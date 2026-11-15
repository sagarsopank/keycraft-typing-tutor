import { INPUT_ANCHOR, committedPassageInput } from '../utils/passageInput';
import { returnFocusToActiveTyping } from '../hooks/useActivityFocus';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BarChart2,
  BookOpen,
  Check,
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
  SlidersHorizontal,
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
import { saveSettingsToStorage } from '../utils/settingsStorage';

const DURATION_OPTIONS: ReadonlyArray<PassageDurationMinutes> = [5, 10, 15];

interface PassagePracticePageProps {
  settings: AppSettings;
  onUpdateSettings?: Dispatch<SetStateAction<AppSettings>>;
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
  onUpdateSettings,
  interactionBlocked,
  setXp,
  onReportTroubledKeys,
  onCompleteSession,
  onPracticeWeakKeys,
  onNavigate,
  onMenuOpenChange
}) => {
  const [selectedPassageId, setSelectedPassageId] = useState<string>(TYPING_PASSAGES[0].id);
  const [isCustomMode, setIsCustomMode] = useState<boolean>(false);
  const [customDraft, setCustomDraft] = useState<string>(
    'Practice steady accuracy first, keep your shoulders relaxed, and return your fingers gently to F and J after every word.'
  );
  const [showCustomEditor, setShowCustomEditor] = useState<boolean>(false);
  const [isPassageMenuOpen, setIsPassageMenuOpen] = useState<boolean>(false);
  const [isDurationMenuOpen, setIsDurationMenuOpen] = useState<boolean>(false);
  const [isOptionsMenuOpen, setIsOptionsMenuOpen] = useState<boolean>(false);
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

  // Dynamic line height calibration for exact whole-line text viewport (no sliced lines)
  const [lineHeight, setLineHeight] = useState<number>(() => {
    if (settings.fontSize === 'small') return 33.3;
    if (settings.fontSize === 'standard') return 38.85;
    if (settings.fontSize === 'large') return 43.7;
    return 47.5;
  });

  useLayoutEffect(() => {
    const updateLineHeight = () => {
      const container = scrollContainerRef.current;
      if (!container) return;

      // 1. Read actual computed line-height from CSS
      const computed = window.getComputedStyle(container);
      const parsedLh = parseFloat(computed.lineHeight);
      if (!Number.isNaN(parsedLh) && parsedLh > 20) {
        setLineHeight(parsedLh);
        return;
      }

      // 2. Measure actual rendered delta between first and second lines if spans exist
      const spans = container.querySelectorAll<HTMLElement>('[data-char-idx]');
      if (spans.length >= 2) {
        const top0 = spans[0].offsetTop;
        for (let i = 1; i < spans.length; i++) {
          const topN = spans[i].offsetTop;
          if (topN > top0 + 10) {
            const delta = topN - top0;
            if (delta > 20) {
              setLineHeight(delta);
              return;
            }
          }
        }
      }

      const fallback =
        settings.fontSize === 'small' ? 33.3 :
        settings.fontSize === 'standard' ? 38.85 :
        settings.fontSize === 'large' ? 43.7 : 47.5;
      setLineHeight(fallback);
    };

    updateLineHeight();

    const observer = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(updateLineHeight)
      : null;
    if (scrollContainerRef.current && observer) {
      observer.observe(scrollContainerRef.current);
    }

    window.addEventListener('resize', updateLineHeight);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateLineHeight);
    };
  }, [settings.fontSize, settings.fontFamily, settings.dyslexicFont]);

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
  const durationMenuRef = useRef<HTMLDivElement>(null);
  const optionsMenuRef = useRef<HTMLDivElement>(null);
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

  const durationSeconds = durationMinutes * 60;

  const anyMenuOpen = isPassageMenuOpen || isDurationMenuOpen || isOptionsMenuOpen;

  useEffect(() => {
    onMenuOpenChange?.(anyMenuOpen || showCustomEditor);
    return () => onMenuOpenChange?.(false);
  }, [anyMenuOpen, showCustomEditor, onMenuOpenChange]);

  useEffect(() => {
    return () => {
      if (keyPressTimeoutRef.current) clearTimeout(keyPressTimeoutRef.current);
    };
  }, []);

  // Outside click / Escape to close toolbar menus
  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (menuRef.current && !menuRef.current.contains(target)) {
        setIsPassageMenuOpen(false);
      }
      if (durationMenuRef.current && !durationMenuRef.current.contains(target)) {
        setIsDurationMenuOpen(false);
      }
      if (optionsMenuRef.current && !optionsMenuRef.current.contains(target)) {
        setIsOptionsMenuOpen(false);
      }
    };
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsPassageMenuOpen(false);
        setIsDurationMenuOpen(false);
        setIsOptionsMenuOpen(false);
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

  // Keep active line scrolled smoothly by whole lines into view
  useEffect(() => {
    const container = scrollContainerRef.current;
    const activeEl = activeCharRef.current;
    if (!container || !activeEl) return;
    const offsetTop = activeEl.offsetTop - container.offsetTop;
    const currentLine = Math.max(0, Math.floor((offsetTop + Math.max(2, lineHeight * 0.15)) / lineHeight));
    const targetScrollTop = currentLine >= 2 ? (currentLine - 1) * lineHeight : 0;
    if (Math.abs(container.scrollTop - targetScrollTop) > 2) {
      container.scrollTo({ top: targetScrollTop, behavior: 'smooth' });
    }
  }, [cursorIndex, lineHeight]);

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
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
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
    interactionBlocked: interactionBlocked || anyMenuOpen || showCustomEditor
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
      if (analysisResult || interactionBlocked || anyMenuOpen || showCustomEditor || isPaused || isHidden) return;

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
      isPaused,
      isHidden,
      anyMenuOpen,
      basePassageText,
      interactionBlocked,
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
      if (interactionBlocked || anyMenuOpen || showCustomEditor || analysisResult) return;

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
  }, [analysisResult, anyMenuOpen, handleCharacterInput, interactionBlocked, showCustomEditor]);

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

  const cardSurface = 'bg-card text-card-foreground border border-border shadow-sm';
  const dropdownSurface = 'bg-card text-card-foreground border-border';
  const durationDescriptions: Record<PassageDurationMinutes, string> = {
    5: 'Warmup endurance',
    10: 'Standard focus test',
    15: 'Deep stamina sprint'
  };

  const numVisibleLines = 4;
  const viewportHeight = Math.round(lineHeight * numVisibleLines);

  return (
    <div className="w-full max-w-[1000px] mx-auto px-4 sm:px-6 pt-2 pb-8 flex flex-col items-center gap-3">
      {/* 1. Aligned Focal Point Header: Title / Selector on left, Nearby Controls on right */}
      <div className="w-full max-w-[880px] flex flex-wrap items-center justify-between gap-3 mb-1">
        {/* Left: Passage Title as Selector + Category/Word count Subtitle */}
        <div className="relative min-w-0" ref={menuRef}>
          <button
            type="button"
            data-return-to-typing
            onClick={() => {
              setIsDurationMenuOpen(false);
              setIsOptionsMenuOpen(false);
              setIsPassageMenuOpen((open) => !open);
            }}
            aria-expanded={isPassageMenuOpen}
            aria-label="Choose a passage"
            className="group inline-flex items-center gap-2 text-left focus:outline-none focus-visible:ring-2 rounded-lg py-0.5 select-none"
          >
            <span className="text-xl sm:text-2xl font-bold tracking-tight text-foreground group-hover:text-primary transition-colors max-w-[280px] sm:max-w-[450px] truncate">
              {isCustomMode ? 'Custom Text' : selectedPassage.title}
            </span>
            <ChevronDown
              className={cn(
                'w-4 h-4 text-muted-foreground transition-transform duration-200 group-hover:text-primary shrink-0',
                isPassageMenuOpen && 'rotate-180'
              )}
            />
          </button>
          <div className="text-xs sm:text-[13px] font-medium text-muted-foreground mt-0.5">
            {isCustomMode
              ? `Custom Passage · ${getPassageWordCount({ paragraphs: [customDraft] })} words`
              : `${selectedPassage.category} · ${getPassageWordCount(selectedPassage)} words`}
          </div>

          {/* Passage Dropdown Picker */}
          {isPassageMenuOpen && (
            <div
              className={cn(
                'absolute left-0 top-full mt-2 w-[320px] sm:w-[380px] max-w-[calc(100vw-2rem)] max-h-[380px] overflow-y-auto rounded-xl p-2 z-50 border shadow-xl',
                dropdownSurface
              )}
            >
              <button
                type="button"
                data-return-to-typing
                onClick={() => {
                  setIsPassageMenuOpen(false);
                  setShowCustomEditor(true);
                  returnFocusToActiveTyping();
                }}
                className="w-full mb-2 px-3 py-2 rounded-xl border border-dashed border-primary/40 bg-primary/10 hover:bg-primary/15 transition-colors flex items-center justify-between text-xs font-medium"
              >
                <span className="inline-flex items-center gap-2">
                  <FileEdit className="w-3.5 h-3.5 kc-accent-text" />
                  <span>Use Custom Text...</span>
                </span>
                {isCustomMode && <Check className="w-3.5 h-3.5 kc-accent-text" />}
              </button>

              {PASSAGE_CATEGORIES.map((category) => (
                <div key={category} className="mb-2 last:mb-0">
                  <div className="px-2.5 py-1 text-xs font-semibold uppercase tracking-wider kc-muted">
                    {category}
                  </div>
                  <div className="flex flex-col gap-1">
                    {TYPING_PASSAGES.filter((p) => p.category === category).map((p) => {
                      const selected = !isCustomMode && p.id === selectedPassage.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          data-return-to-typing
                          onClick={() => {
                            setIsCustomMode(false);
                            setSelectedPassageId(p.id);
                            setIsPassageMenuOpen(false);
                            returnFocusToActiveTyping();
                          }}
                          className={cn(
                            'w-full text-left px-3 py-2 rounded-xl transition-colors flex items-start justify-between gap-2',
                            selected
                              ? 'bg-primary/15 border border-primary/35'
                              : 'hover:bg-muted/60 border border-transparent'
                          )}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-medium truncate">{p.title}</div>
                            <div className="text-[11px] kc-muted line-clamp-1">{p.summary}</div>
                          </div>
                          <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-muted shrink-0">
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

        {/* Right: Nearby Controls (Duration, Options, Pause, Restart, Finish) */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          {/* Duration Dropdown */}
          <div className="relative shrink-0" ref={durationMenuRef}>
            <button
              type="button"
              data-return-to-typing
              aria-label="Select passage practice duration"
              aria-expanded={isDurationMenuOpen}
              onClick={() => {
                setIsPassageMenuOpen(false);
                setIsOptionsMenuOpen(false);
                setIsDurationMenuOpen((o) => !o);
              }}
              className="inline-flex items-center gap-1.5 h-8 min-h-[32px] px-2.5 rounded-lg text-[12px] font-medium border border-border bg-card text-foreground transition-colors hover:bg-accent select-none whitespace-nowrap shadow-sm"
            >
              <Clock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              <span>{durationMinutes} min</span>
              <ChevronDown
                className={cn(
                  'w-3 h-3 ml-auto text-muted-foreground transition-transform shrink-0',
                  isDurationMenuOpen && 'rotate-180'
                )}
              />
            </button>

            {isDurationMenuOpen && (
              <div
                role="menu"
                aria-label="Duration presets"
                className={cn(
                  'absolute right-0 sm:left-0 top-full mt-1.5 w-[210px] max-w-[calc(100vw-2rem)] rounded-xl p-1.5 z-50 border shadow-lg flex flex-col gap-1',
                  dropdownSurface
                )}
              >
                {DURATION_OPTIONS.map((mins) => {
                  const active = durationMinutes === mins;
                  return (
                    <button
                      key={mins}
                      type="button"
                      role="menuitemradio"
                      data-return-to-typing
                      aria-checked={active}
                      onClick={() => {
                        setDurationMinutes(mins);
                        setIsDurationMenuOpen(false);
                        returnFocusToActiveTyping();
                      }}
                      className={cn(
                        'w-full text-left px-3 py-2 rounded-lg flex items-center justify-between gap-2 transition-colors',
                        active
                          ? 'bg-accent text-accent-foreground border border-border'
                          : 'hover:bg-muted/60 border border-transparent'
                      )}
                    >
                      <div>
                        <div className="text-xs font-medium">{mins} minutes</div>
                        <div className="text-[11px] kc-muted">{durationDescriptions[mins]}</div>
                      </div>
                      {active && <Check className="w-3.5 h-3.5 kc-accent-text shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Consolidated Options Dropdown */}
          <div className="relative shrink-0" ref={optionsMenuRef}>
            <button
              type="button"
              data-return-to-typing
              aria-label="Practice options"
              aria-expanded={isOptionsMenuOpen}
              onClick={() => {
                setIsPassageMenuOpen(false);
                setIsDurationMenuOpen(false);
                setIsOptionsMenuOpen((o) => !o);
              }}
              className="inline-flex items-center gap-1.5 h-8 min-h-[32px] px-2.5 rounded-lg text-[12px] font-medium border border-border bg-card text-foreground transition-colors hover:bg-accent select-none whitespace-nowrap shadow-sm"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              <span>Options</span>
              <ChevronDown
                className={cn(
                  'w-3 h-3 ml-auto text-muted-foreground transition-transform shrink-0',
                  isOptionsMenuOpen && 'rotate-180'
                )}
              />
            </button>

            {isOptionsMenuOpen && (
              <div
                className={cn(
                  'absolute right-0 top-full mt-1.5 w-[265px] max-w-[calc(100vw-2rem)] rounded-xl p-2 z-50 border shadow-lg flex flex-col gap-1',
                  dropdownSurface
                )}
              >
                {/* 1. Mode */}
                <button
                  type="button"
                  data-return-to-typing
                  onClick={() => {
                    setStrictMode((v) => !v);
                    returnFocusToActiveTyping();
                  }}
                  aria-pressed={strictMode}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-muted/60 transition-colors flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-medium">Typing Mode</div>
                    <div className="text-[11px] kc-muted">
                      {strictMode ? 'Must fix mistyped character' : 'Advance smoothly on error'}
                    </div>
                  </div>
                  <Badge variant={strictMode ? 'default' : 'secondary'} className="text-[11px] px-1.5 py-0 shrink-0">
                    {strictMode ? 'Strict' : 'Smooth'}
                  </Badge>
                </button>

                {/* 2. Show / Hide Keyboard */}
                <button
                  type="button"
                  data-return-to-typing
                  onClick={() => {
                    setShowKeyboard((v) => !v);
                    returnFocusToActiveTyping();
                  }}
                  aria-pressed={showKeyboard}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-muted/60 transition-colors flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2">
                    {showKeyboard ? <EyeOff className="w-3.5 h-3.5 kc-accent-text" /> : <Eye className="w-3.5 h-3.5 kc-accent-text" />}
                    <div>
                      <div className="text-xs font-medium">Virtual Keyboard</div>
                      <div className="text-[11px] kc-muted">On-screen key guide</div>
                    </div>
                  </div>
                  <Badge variant="secondary" className="text-[11px] px-1.5 py-0 shrink-0">
                    {showKeyboard ? 'On' : 'Off'}
                  </Badge>
                </button>

                {/* 3. Show / Hide Hands */}
                <button
                  type="button"
                  data-return-to-typing
                  onClick={() => {
                    const nextShowHands = !settings.showHands;
                    saveSettingsToStorage({ ...settings, showHands: nextShowHands });
                    onUpdateSettings?.((prev) => ({ ...prev, showHands: nextShowHands }));
                    returnFocusToActiveTyping();
                  }}
                  aria-pressed={settings.showHands}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-muted/60 transition-colors flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 kc-accent-text" />
                    <div>
                      <div className="text-xs font-medium">Hand Guide</div>
                      <div className="text-[11px] kc-muted">3D finger placement</div>
                    </div>
                  </div>
                  <Badge variant="secondary" className="text-[11px] px-1.5 py-0 shrink-0">
                    {settings.showHands ? 'On' : 'Off'}
                  </Badge>
                </button>

                {/* 4. Custom Text */}
                <button
                  type="button"
                  data-return-to-typing
                  onClick={() => {
                    setIsOptionsMenuOpen(false);
                    setShowCustomEditor((v) => !v);
                    returnFocusToActiveTyping();
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-muted/60 transition-colors flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2">
                    <FileEdit className="w-3.5 h-3.5 kc-accent-text" />
                    <div>
                      <div className="text-xs font-medium">Custom Text</div>
                      <div className="text-[11px] kc-muted">Paste or write own text</div>
                    </div>
                  </div>
                  {(showCustomEditor || isCustomMode) && (
                    <Check className="w-3.5 h-3.5 kc-accent-text shrink-0" />
                  )}
                </button>

                <div className="h-px bg-border my-1" />

                {/* 5. More Settings... opens the full Activity Settings modal */}
                <button
                  type="button"
                  data-return-to-typing
                  onClick={() => {
                    setIsOptionsMenuOpen(false);
                    onNavigate('settings');
                  }}
                  className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-muted/60 transition-colors flex items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>More Settings (Font, Sound, Themes)...</span>
                </button>
              </div>
            )}
          </div>

          {/* Pause / Resume */}
          {isPlaying && !analysisResult && (
            <button
              type="button"
              data-return-to-typing
              onClick={() => {
                setIsPaused((p) => !p);
                returnFocusToActiveTyping();
              }}
              className="inline-flex items-center gap-1.5 h-8 min-h-[32px] px-2.5 rounded-lg text-[12px] font-medium border border-border bg-card text-foreground transition-colors hover:bg-accent select-none whitespace-nowrap shrink-0 shadow-sm"
            >
              {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{isPaused ? 'Resume' : 'Pause'}</span>
            </button>
          )}

          {/* Restart */}
          <button
            type="button"
            data-return-to-typing
            onClick={() => {
              resetSession(basePassageText);
              returnFocusToActiveTyping();
            }}
            className="inline-flex items-center gap-1.5 h-8 min-h-[32px] px-2.5 rounded-lg text-[12px] font-medium border border-border bg-card text-foreground transition-colors hover:bg-accent select-none whitespace-nowrap shrink-0 shadow-sm"
            title="Restart passage"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart</span>
          </button>

          {/* Finish & Analyze */}
          {!analysisResult && totalKeystrokes >= 15 && (
            <Button
              type="button"
              size="sm"
              data-return-to-typing
              onClick={() => finalizeSession(Math.max(1, elapsedSeconds))}
              className="min-h-[32px] h-8 px-2.5 rounded-lg text-xs font-medium gap-1 whitespace-nowrap shrink-0 shadow-sm"
            >
              <span>Finish</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* Optional Custom Passage Drawer */}
      {showCustomEditor && (
        <div className={cn('w-full max-w-[880px] rounded-xl p-4 flex flex-col gap-2.5 mb-2', cardSurface)}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold kc-title">Paste or Write Custom Passage Text</span>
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
          <div className="flex items-center justify-between gap-2 flex-wrap">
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

      {/* Live Metrics Strip OR Completed Analysis View */}
      {!analysisResult ? (
        <div className="w-full max-w-[880px] flex flex-col items-center gap-3">
          {/* Live Metrics Row (Compact, shift-free) */}
          <div
            className={cn(
              'kc-passage-stats-bar w-full rounded-xl px-4 sm:px-6 py-2.5 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-2 items-center justify-between select-none',
              cardSurface
            )}
          >
            {/* WPM */}
            <div className="flex items-center justify-start sm:justify-center gap-2">
              <Zap className="w-4 h-4 text-muted-foreground shrink-0" />
              <div className="flex items-baseline gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">WPM</span>
                <span className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-foreground min-w-[3.5ch] text-right">
                  {totalKeystrokes === 0 ? '—' : liveMetrics.wpm}
                </span>
              </div>
            </div>

            {/* Accuracy */}
            <div className="flex items-center justify-start sm:justify-center gap-2">
              <Target className="w-4 h-4 text-[var(--kc-success)] shrink-0" />
              <div className="flex items-baseline gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Accuracy</span>
                <span className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-foreground min-w-[4.5ch] text-right">
                  {totalKeystrokes === 0 ? '—' : `${liveMetrics.accuracy}%`}
                </span>
              </div>
            </div>

            {/* Mistakes */}
            <div className="flex items-center justify-start sm:justify-center gap-2">
              <AlertCircle
                className={cn('w-4 h-4 shrink-0', errorCount > 0 ? 'text-[var(--kc-danger)]' : 'text-muted-foreground')}
              />
              <div className="flex items-baseline gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Mistakes</span>
                <span
                  className={cn(
                    'text-xl sm:text-2xl font-bold font-mono tabular-nums min-w-[2.5ch] text-right',
                    errorCount > 0 ? 'text-[var(--kc-danger)]' : 'text-foreground'
                  )}
                >
                  {errorCount}
                </span>
              </div>
            </div>

            {/* Time Left */}
            <div className="flex items-center justify-start sm:justify-center gap-2">
              <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
              <div className="flex items-baseline gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Time Left</span>
                <span
                  className={cn(
                    'text-xl sm:text-2xl font-bold font-mono tabular-nums min-w-[5.5ch] text-right',
                    isPlaying && timeLeftSeconds <= 30 ? 'text-[var(--kc-warning)] font-extrabold animate-pulse' : 'text-foreground'
                  )}
                >
                  {totalKeystrokes === 0 ? formatCountdown(durationSeconds) : formatCountdown(timeLeftSeconds)}
                </span>
              </div>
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

            <div className="flex flex-wrap items-center justify-between gap-1 text-[11.5px] font-semibold kc-muted mb-2.5">
              <div className="flex items-center gap-2">
                <span>Target pace: ~{selectedPassage.estimatedWpmGoal} WPM</span>
                <span className="text-border">•</span>
                <span className="text-muted-foreground font-normal">
                  {strictMode ? 'Strict mode' : 'Smooth mode'}
                </span>
              </div>
              <div>
                {totalKeystrokes === 0 ? (
                  <span className="text-primary font-semibold animate-pulse inline-flex items-center gap-1">
                    Start typing to begin
                  </span>
                ) : suspended ? (
                  <span className="text-[var(--kc-warning)] font-medium">Paused — click here to resume</span>
                ) : null}
              </div>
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
              onFocus={(event) => {
                const field = event.currentTarget;
                field.setSelectionRange(field.value.length, field.value.length);
              }}
              onCompositionStart={() => {
                composing.current = true;
              }}
              onCompositionEnd={(event) => {
                composing.current = false;
                for (const char of event.data ?? '') handleCharacterInput(char, null);
                event.currentTarget.value = INPUT_ANCHOR;
              }}
              onInput={(event) => {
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
              style={{
                ...fontFamilyStyle,
                height: `${viewportHeight}px`,
                maxHeight: `${viewportHeight}px`
              }}
              className={cn(
                'relative overflow-y-auto pr-1 select-none font-mono tracking-normal break-words whitespace-pre-wrap no-scrollbar',
                passageFontClass
              )}
            >
              {visibleSlice.map(({ index, char }) => {
                const status = charStates[index];
                const isCurrent = index === cursorIndex;
                let charClass = 'text-foreground/75';
                if (status === 'correct') {
                  charClass = 'text-[var(--kc-success)]';
                } else if (status === 'corrected') {
                  charClass = 'text-[var(--kc-warning)]';
                } else if (status === 'wrong' || status === 'error') {
                  charClass = 'kc-passage-error-char';
                }

                return (
                  <React.Fragment key={index}>
                    {isCurrent && (
                      <span
                        aria-hidden="true"
                        className="kc-passage-caret inline-block w-[2.5px] h-[1.15em] bg-primary align-middle -mr-[2.5px] relative z-10 rounded-full"
                      />
                    )}
                    <span
                      ref={isCurrent ? activeCharRef : undefined}
                      data-char-idx={index}
                      className={cn(
                        'relative transition-colors duration-75',
                        charClass,
                        isCurrent &&
                          'bg-primary/20 text-foreground font-semibold rounded-[3px] ring-1 ring-primary/40'
                      )}
                    >
                      {char === ' ' && (status === 'wrong' || status === 'error') ? '·' : char}
                    </span>
                  </React.Fragment>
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
            <div className="w-full max-w-[880px] mt-1 flex justify-center overflow-x-clip">
              <KeyboardChassis
                activeKeyInfo={activeKeyInfo}
                pressedPhysicalKey={pressedPhysicalKey}
                keyPressSeq={keyPressSeq}
                capsLockOn={capsLockOn}
                highlightBumps={false}
                settings={settings}
                onKeyClick={handleCharacterInput}
                onOpenSettings={() => onNavigate('settings')}
                onUpdateSettings={onUpdateSettings}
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
