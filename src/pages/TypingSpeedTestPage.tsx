import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction
} from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Gauge,
  RotateCcw,
  Sparkles,
  Target,
  Timer,
  Zap
} from 'lucide-react';
import { AppSettings, NavTab, PracticeSession } from '../types';
import { useTheme } from '../context/ThemeContext';
import { resolveLessonFontStyle } from '../utils/fontLoader';
import { soundEngine } from '../utils/soundEngine';
import { isPracticeSuspended } from '../utils/typingLogic';
import { formatMistakeCharLabel } from '../utils/passageAnalysis';
import {
  SpeedTestScoreSummary,
  evaluateSpeedTestWords,
  generateSpeedTestLines,
  generateSpeedTestWords
} from '../utils/speedTestWords';

const TEST_DURATION_SECONDS = 60;
const RECENT_LINES_STORAGE_KEY = 'keycraft_speedtest_recent_lines_v1';
const MAX_RECENT_LINE_HISTORY = 16;

function readRecentLineIds(): string[] {
  try {
    if (typeof sessionStorage === 'undefined') return [];
    const raw = sessionStorage.getItem(RECENT_LINES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function recordRecentLineId(prevIds: string[], id: string): string[] {
  const next = [id, ...prevIds.filter((item) => item !== id)].slice(0, MAX_RECENT_LINE_HISTORY);
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(RECENT_LINES_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage write restriction
  }
  return next;
}
const RING_RADIUS = 44;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const BENCHMARK_TIERS: ReadonlyArray<{
  label: string;
  range: string;
  minWpm: number;
}> = [
  { label: 'Warmup', range: '0 - 29 WPM', minWpm: 0 },
  { label: 'Steady', range: '30 - 44 WPM', minWpm: 30 },
  { label: 'Fluent', range: '45 - 64 WPM', minWpm: 45 },
  { label: 'Fast', range: '65 - 84 WPM', minWpm: 65 },
  { label: 'Pro', range: '85+ WPM', minWpm: 85 }
];

interface TypingSpeedTestPageProps {
  settings: AppSettings;
  interactionBlocked: boolean;
  setXp: Dispatch<SetStateAction<number>>;
  onReportTroubledKeys: (mistakes: Record<string, number>) => void;
  onCompleteSession: (session: PracticeSession) => void;
  onPracticeWeakKeys: () => void;
  onNavigate: (tab: NavTab) => void;
}

export const TypingSpeedTestPage: React.FC<TypingSpeedTestPageProps> = ({
  settings,
  interactionBlocked,
  setXp,
  onReportTroubledKeys,
  onCompleteSession,
  onPracticeWeakKeys,
  onNavigate
}) => {
  const { isDark } = useTheme();
  const [usePunctuation, setUsePunctuation] = useState(false);
  const [contentMode, setContentMode] = useState<'lines' | 'words'>('lines');

  const recentLineIdsRef = useRef<string[]>(readRecentLineIds());
  const initialLineBatchRef = useRef<{ words: string[]; leadPassageId: string; leadTopic: string } | null>(null);
  if (!initialLineBatchRef.current) {
    const batch = generateSpeedTestLines({
      targetWordCount: 190,
      punctuation: false,
      recentIds: recentLineIdsRef.current
    });
    recentLineIdsRef.current = recordRecentLineId(recentLineIdsRef.current, batch.leadPassageId);
    initialLineBatchRef.current = batch;
  }

  const [leadTopic, setLeadTopic] = useState<string>(initialLineBatchRef.current.leadTopic);
  const [words, setWords] = useState<string[]>(initialLineBatchRef.current.words);
  const [committedWords, setCommittedWords] = useState<string[]>([]);
  const [activeTyped, setActiveTyped] = useState('');
  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  const [errorCount, setErrorCount] = useState(0);
  const [troubledKeys, setTroubledKeys] = useState<Record<string, number>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isFocused, setIsFocused] = useState(true);
  const [isHidden, setIsHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.visibilityState === 'hidden' : false
  );
  const [isPaused, setIsPaused] = useState(false);
  const [finalResult, setFinalResult] = useState<SpeedTestScoreSummary | null>(null);
  const [earnedXp, setEarnedXp] = useState(0);
  const [tapeTranslateX, setTapeTranslateX] = useState(0);

  // Refs synced synchronously for timer & keydown safety
  const isRunningRef = useRef(false);
  isRunningRef.current = isRunning;
  const wordsRef = useRef<string[]>(words);
  const committedWordsRef = useRef<string[]>([]);
  const activeTypedRef = useRef('');
  const totalKeystrokesRef = useRef(0);
  const errorCountRef = useRef(0);
  const troubledKeysRef = useRef<Record<string, number>>({});
  const startTimeRef = useRef<number | null>(null);
  const finalResultRef = useRef<SpeedTestScoreSummary | null>(null);

  const hiddenInputRef = useRef<HTMLInputElement>(null);
  const isComposingRef = useRef(false);
  const tickerViewportRef = useRef<HTMLDivElement>(null);
  const activeWordRef = useRef<HTMLSpanElement>(null);
  const activePrefixMeasureRef = useRef<HTMLSpanElement>(null);

  const suspended = isPracticeSuspended({
    isFocused,
    isHidden,
    isPaused,
    interactionBlocked
  });

  // Track window focus/blur and tab visibility to pause countdown safely
  useEffect(() => {
    const handleWindowBlur = () => {
      setIsFocused(false);
      if (isRunningRef.current && !finalResultRef.current) {
        setIsPaused(true);
      }
    };
    const handleWindowFocus = () => {
      setIsFocused(true);
    };
    const handleVisibilityChange = () => {
      const hidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
      setIsHidden(hidden);
      if (hidden && isRunningRef.current && !finalResultRef.current) {
        setIsPaused(true);
      }
    };

    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const focusHiddenInput = useCallback(() => {
    if (interactionBlocked || finalResultRef.current) return;
    setIsFocused(true);
    setIsPaused(false);
    hiddenInputRef.current?.focus({ preventScroll: true });
  }, [interactionBlocked]);

  const resetTest = useCallback(
    (nextPunctuation = usePunctuation, nextContentMode = contentMode) => {
      let nextWords: string[];
      if (nextContentMode === 'lines') {
        const batch = generateSpeedTestLines({
          targetWordCount: 190,
          punctuation: nextPunctuation,
          recentIds: recentLineIdsRef.current
        });
        recentLineIdsRef.current = recordRecentLineId(recentLineIdsRef.current, batch.leadPassageId);
        nextWords = batch.words;
        setLeadTopic(batch.leadTopic);
      } else {
        nextWords = generateSpeedTestWords(160, { punctuation: nextPunctuation });
        setLeadTopic('Word Sprint');
      }

      wordsRef.current = nextWords;
      committedWordsRef.current = [];
      activeTypedRef.current = '';
      totalKeystrokesRef.current = 0;
      errorCountRef.current = 0;
      troubledKeysRef.current = {};
      startTimeRef.current = null;
      finalResultRef.current = null;

      setWords(nextWords);
      setCommittedWords([]);
      setActiveTyped('');
      setTotalKeystrokes(0);
      setErrorCount(0);
      setTroubledKeys({});
      setElapsedSeconds(0);
      setIsRunning(false);
      setIsFocused(true);
      setFinalResult(null);
      setEarnedXp(0);
      setTapeTranslateX(0);

      if (hiddenInputRef.current) {
        hiddenInputRef.current.value = '';
      }
    },
    [contentMode, usePunctuation]
  );

  const handleTogglePunctuation = useCallback(() => {
    const next = !usePunctuation;
    setUsePunctuation(next);
    resetTest(next, contentMode);
  }, [contentMode, resetTest, usePunctuation]);

  const handleToggleContentMode = useCallback(() => {
    const nextMode: 'lines' | 'words' = contentMode === 'lines' ? 'words' : 'lines';
    setContentMode(nextMode);
    resetTest(usePunctuation, nextMode);
  }, [contentMode, resetTest, usePunctuation]);

  const finalizeTest = useCallback(
    (finalElapsedSec: number) => {
      if (finalResultRef.current) return;

      const summary = evaluateSpeedTestWords({
        committedWords: committedWordsRef.current,
        targetWords: wordsRef.current,
        activeTyped: activeTypedRef.current,
        totalKeystrokes: totalKeystrokesRef.current,
        errorCount: errorCountRef.current,
        elapsedSeconds: Math.max(1, finalElapsedSec)
      });

      finalResultRef.current = summary;
      startTimeRef.current = null;
      setIsRunning(false);
      setElapsedSeconds(TEST_DURATION_SECONDS);
      setFinalResult(summary);

      const xpBonus =
        totalKeystrokesRef.current >= 15
          ? Math.max(12, Math.round(summary.correctChars * 0.25))
          : 0;
      setEarnedXp(xpBonus);
      if (xpBonus > 0) {
        setXp((prev) => prev + xpBonus);
      }

      if (Object.keys(troubledKeysRef.current).length > 0) {
        onReportTroubledKeys(troubledKeysRef.current);
      }

      if (totalKeystrokesRef.current >= 15) {
        onCompleteSession({
          id: `speedtest-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: Date.now(),
          lessonId: 1002,
          lessonTitle: '60s Quick Speed Test',
          wpm: summary.wpm,
          rawWpm: summary.rawWpm,
          accuracy: summary.accuracy,
          xpEarned: xpBonus,
          elapsedSeconds: TEST_DURATION_SECONDS,
          errorCount: summary.mistakes,
          correctChars: summary.correctChars,
          totalKeystrokes: Math.max(summary.correctChars, totalKeystrokesRef.current)
        });
      }
      if (settings.soundEnabled) {
        soundEngine.playSuccessChime();
      }
    },
    [onCompleteSession, onReportTroubledKeys, setXp, settings.soundEnabled]
  );

  // 60-second timer loop
  useEffect(() => {
    if (!isRunning || finalResult) return;

    if (suspended) {
      // Finish cleanly if user opens a modal mid-run? Instead pause countdown wall clock offset cleanly
      const pausedAt = Date.now();
      return () => {
        if (startTimeRef.current !== null) {
          startTimeRef.current += Date.now() - pausedAt;
        }
      };
    }

    if (startTimeRef.current === null) {
      startTimeRef.current = Date.now();
    }

    const interval = setInterval(() => {
      if (startTimeRef.current === null) return;
      const elapsed = (Date.now() - startTimeRef.current) / 1000;
      if (elapsed >= TEST_DURATION_SECONDS) {
        clearInterval(interval);
        finalizeTest(TEST_DURATION_SECONDS);
      } else {
        setElapsedSeconds(elapsed);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [isRunning, finalResult, suspended, finalizeTest]);

  // Append extra lines/words if user nears the end of the queue
  useEffect(() => {
    if (committedWords.length + 35 >= words.length) {
      const extra =
        contentMode === 'lines'
          ? generateSpeedTestLines({
              targetWordCount: 100,
              punctuation: usePunctuation,
              recentIds: recentLineIdsRef.current
            }).words
          : generateSpeedTestWords(80, { punctuation: usePunctuation });
      const merged = [...wordsRef.current, ...extra];
      wordsRef.current = merged;
      setWords(merged);
    }
  }, [committedWords.length, contentMode, words.length, usePunctuation]);

  const processCharInput = useCallback(
    (char: string) => {
      if (finalResultRef.current || interactionBlocked) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;

      // Resume timer if paused when user types
      if (isPaused) {
        setIsPaused(false);
      }
      setIsFocused(true);

      const currentIdx = committedWordsRef.current.length;
      const targetWord = wordsRef.current[currentIdx];
      if (!targetWord) return;

      if (char === 'Backspace') {
        const typed = activeTypedRef.current;
        if (typed.length > 0) {
          const updated = typed.slice(0, -1);
          activeTypedRef.current = updated;
          setActiveTyped(updated);
        }
        return;
      }

      if (char === ' ') {
        const typed = activeTypedRef.current;
        if (typed.length === 0) return; // Ignore leading double spaces before typing the word

        if (!isRunning) {
          startTimeRef.current = Date.now();
          setIsRunning(true);
        }

        const nextKeystrokes = totalKeystrokesRef.current + 1;
        totalKeystrokesRef.current = nextKeystrokes;
        setTotalKeystrokes(nextKeystrokes);

        // If user hit space before finishing targetWord, track missing char or mismatch
        if (typed === targetWord) {
          if (settings.soundEnabled) soundEngine.playKeyClick(settings.soundProfile);
        } else {
          const nextErrors = errorCountRef.current + 1;
          errorCountRef.current = nextErrors;
          setErrorCount(nextErrors);
          const expectedMissing = targetWord[typed.length];
          if (expectedMissing) {
            const nextTroubled = {
              ...troubledKeysRef.current,
              [expectedMissing]: (troubledKeysRef.current[expectedMissing] || 0) + 1
            };
            troubledKeysRef.current = nextTroubled;
            setTroubledKeys(nextTroubled);
          }
          if (settings.soundEnabled) soundEngine.playError();
        }

        const nextCommitted = [...committedWordsRef.current, typed];
        committedWordsRef.current = nextCommitted;
        activeTypedRef.current = '';
        setCommittedWords(nextCommitted);
        setActiveTyped('');
        if (hiddenInputRef.current) hiddenInputRef.current.value = '';
        return;
      }

      if (char.length !== 1) return;

      if (!isRunning) {
        startTimeRef.current = Date.now();
        setIsRunning(true);
      }

      const typed = activeTypedRef.current;
      // Cap runaway extra chars per word to targetWord.length + 6
      if (typed.length >= targetWord.length + 6) return;

      const expectedChar = targetWord[typed.length];
      const nextTyped = typed + char;
      activeTypedRef.current = nextTyped;
      setActiveTyped(nextTyped);

      const nextKeystrokes = totalKeystrokesRef.current + 1;
      totalKeystrokesRef.current = nextKeystrokes;
      setTotalKeystrokes(nextKeystrokes);

      if (expectedChar === char) {
        if (settings.soundEnabled) soundEngine.playKeyClick(settings.soundProfile);
      } else {
        const nextErrors = errorCountRef.current + 1;
        errorCountRef.current = nextErrors;
        setErrorCount(nextErrors);

        const mistakeKey = expectedChar ?? ' ';
        const nextTroubled = {
          ...troubledKeysRef.current,
          [mistakeKey]: (troubledKeysRef.current[mistakeKey] || 0) + 1
        };
        troubledKeysRef.current = nextTroubled;
        setTroubledKeys(nextTroubled);
        if (settings.soundEnabled) soundEngine.playError();
      }
    },
    [interactionBlocked, isPaused, isRunning, settings.soundEnabled, settings.soundProfile]
  );

  // Desktop physical keyboard capture
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (finalResultRef.current || interactionBlocked) return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || isComposingRef.current) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;

      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl?.tagName === 'INPUT' ||
        targetEl?.tagName === 'TEXTAREA' ||
        targetEl?.tagName === 'SELECT' ||
        targetEl?.isContentEditable ||
        targetEl?.closest?.('button, a, [role="button"], [role="dialog"]')
      ) {
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        resetTest();
        return;
      }

      if (e.key === 'Backspace') {
        e.preventDefault();
        processCharInput('Backspace');
        return;
      }

      if (e.key === ' ') {
        e.preventDefault();
        processCharInput(' ');
        return;
      }

      if (e.key.length === 1) {
        e.preventDefault();
        processCharInput(e.key);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [interactionBlocked, processCharInput, resetTest]);

  // Keep active typing caret anchored horizontally at the center/anchor marker inside the single-row ticker
  useLayoutEffect(() => {
    const viewport = tickerViewportRef.current;
    const activeWordEl = activeWordRef.current;
    if (!viewport || !activeWordEl) return;

    const anchorX = viewport.clientWidth * 0.44;
    const prefixWidth = activePrefixMeasureRef.current?.offsetWidth ?? 0;
    const caretX = activeWordEl.offsetLeft + prefixWidth;
    setTapeTranslateX(anchorX - caretX);
  }, [committedWords.length, activeTyped, words.length]);

  // Live metrics calculation
  const liveSummary = useMemo(() => {
    return evaluateSpeedTestWords({
      committedWords,
      targetWords: words,
      activeTyped,
      totalKeystrokes,
      errorCount,
      elapsedSeconds
    });
  }, [committedWords, words, activeTyped, totalKeystrokes, errorCount, elapsedSeconds]);

  const remainingSeconds = Math.max(0, Math.ceil(TEST_DURATION_SECONDS - elapsedSeconds));
  const ringProgress = Math.max(0, Math.min(1, (TEST_DURATION_SECONDS - elapsedSeconds) / TEST_DURATION_SECONDS));
  const ringOffset = RING_CIRCUMFERENCE * (1 - ringProgress);

  const fontStyle = useMemo(
    () => resolveLessonFontStyle(settings.fontFamily, settings.dyslexicFont),
    [settings.fontFamily, settings.dyslexicFont]
  );

  const tickerFontSizeClass =
    settings.fontSize === 'small'
      ? 'text-[22px] sm:text-[24px]'
      : settings.fontSize === 'standard'
      ? 'text-[24px] sm:text-[28px]'
      : settings.fontSize === 'large'
      ? 'text-[27px] sm:text-[31px]'
      : 'text-[29px] sm:text-[33px]';

  const topTroubledEntries = useMemo(() => {
    return Object.entries(troubledKeys)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [troubledKeys]);

  const surfaceCardClass = 'glass-card';
  const subtleCardClass = 'kc-subpanel';

  const renderWord = (word: string, idx: number) => {
    const activeIndex = committedWords.length;

    if (idx < activeIndex) {
      const typed = committedWords[idx] ?? '';
      const exactMatch = typed === word;
      return (
        <span
          key={`${idx}-${word}`}
          className={`inline-block mr-3 transition-colors duration-150 select-none ${
            exactMatch
              ? isDark
                ? 'text-emerald-400/75'
                : 'text-emerald-600/80'
              : 'text-[var(--kc-danger)] line-through decoration-rose-400/80'
          }`}
        >
          {word}
        </span>
      );
    }

    if (idx === activeIndex) {
      const prefixCorrectAndError: React.ReactNode[] = [];
      for (let i = 0; i < Math.max(word.length, activeTyped.length); i++) {
        const expected = word[i];
        const typed = activeTyped[i];
        if (typed !== undefined) {
          const isMatch = expected === typed;
          prefixCorrectAndError.push(
            <span
              key={i}
              className={
                isMatch
                  ? isDark
                    ? 'text-emerald-300'
                    : 'text-emerald-600'
                  : 'text-[var(--kc-danger)] underline decoration-rose-400'
              }
            >
              {expected ?? typed}
            </span>
          );
        } else {
          prefixCorrectAndError.push(
            <span
              key={i}
              className={
                i === activeTyped.length
                  ? isDark
                    ? 'text-white font-semibold'
                    : 'text-stone-900 font-semibold'
                  : isDark
                  ? 'text-zinc-200'
                  : 'text-stone-800'
              }
            >
              {expected}
            </span>
          );
        }
      }

      return (
        <span
          key={`${idx}-${word}`}
          ref={activeWordRef}
          className="relative inline-block mr-3 select-none"
        >
          {/* Hidden exact-width measurer for the typed portion of the active word */}
          <span
            ref={activePrefixMeasureRef}
            aria-hidden="true"
            className="invisible absolute left-0 top-0 pointer-events-none whitespace-pre"
          >
            {activeTyped.slice(0, word.length)}
            {activeTyped.length > word.length ? activeTyped.slice(word.length) : ''}
          </span>
          {prefixCorrectAndError}
        </span>
      );
    }

    return (
      <span
        key={`${idx}-${word}`}
        className={`inline-block mr-3 select-none ${
          isDark ? 'text-zinc-400' : 'text-stone-600'
        }`}
      >
        {word}
      </span>
    );
  };

  return (
    <div className="relative w-full max-w-5xl mx-auto px-4 sm:px-6 pt-4 flex flex-col gap-5 sm:gap-6 pb-12 overflow-hidden sm:overflow-visible">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kc-muted text-xs font-medium mb-2">One minute. Find your rhythm.</p>
          <h1 className="kc-title text-2xl sm:text-3xl font-semibold tracking-tight">Typing speed test</h1>
          <p className="kc-muted text-sm mt-2">Measure your speed and accuracy. The timer starts with your first keystroke.</p>
        </div>
        <span className="kc-badge-muted rounded-lg px-3 py-2 text-xs font-medium">{contentMode === 'lines' ? leadTopic : 'Word sprint'}</span>
      </header>

      {/* Main Content */}
      {!finalResult ? (
        <>
          {/* Circular Countdown Ring + Metric Cards Row */}
          <section
            aria-label="Live Speed Metrics"
            className="relative z-10 flex flex-wrap items-center justify-start gap-4 sm:gap-6"
          >
            {/* Circular 60s Countdown Ring */}
            <div className="relative flex items-center justify-center w-28 h-28 shrink-0">
              <svg
                className="w-28 h-28 -rotate-90"
                viewBox="0 0 100 100"
                role="img"
                aria-label={`${remainingSeconds} seconds remaining`}
              >
                <circle
                  cx="50"
                  cy="50"
                  r={RING_RADIUS}
                  fill="var(--kc-bg-card)"
                  stroke="var(--kc-border-color)"
                  strokeWidth="6"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={RING_RADIUS}
                  fill="transparent"
                  stroke={
                    remainingSeconds <= 10 && isRunning
                      ? 'var(--kc-warning)'
                      : 'var(--kc-text-primary)'
                  }
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={ringOffset}
                  className="transition-[stroke-dashoffset] duration-150 ease-linear"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="kc-title text-3xl font-semibold leading-none tabular-nums">
                  {remainingSeconds}
                </span>
                <span className="kc-muted text-[11px] font-semibold mt-0.5">seconds</span>
              </div>
            </div>

            {/* WPM / CPM / Accuracy / Mistakes Tiles */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 w-full sm:w-auto">
              <div className={`${surfaceCardClass} rounded-xl px-5 py-3.5 min-w-[112px] text-center`}>
                <div className="kc-title text-2xl sm:text-3xl font-semibold tabular-nums leading-tight">
                  {liveSummary.wpm}
                </div>
                <div className="kc-muted text-[11px] font-semibold mt-1">words/min</div>
              </div>

              <div className={`${surfaceCardClass} rounded-xl px-5 py-3.5 min-w-[112px] text-center`}>
                <div className="kc-title text-2xl sm:text-3xl font-semibold tabular-nums leading-tight">
                  {liveSummary.cpm}
                </div>
                <div className="kc-muted text-[11px] font-semibold mt-1">chars/min</div>
              </div>

              <div className={`${surfaceCardClass} rounded-xl px-5 py-3.5 min-w-[112px] text-center`}>
                <div className="kc-title text-2xl sm:text-3xl font-semibold tabular-nums leading-tight">
                  {liveSummary.accuracy}
                </div>
                <div className="kc-muted text-[11px] font-semibold mt-1">% accuracy</div>
              </div>

              <div className={`${surfaceCardClass} rounded-xl px-5 py-3.5 min-w-[112px] text-center`}>
                <div
                  className={`text-2xl sm:text-3xl font-semibold tabular-nums leading-tight ${
                    errorCount > 0 ? 'text-[var(--kc-danger)]' : 'kc-title'
                  }`}
                >
                  {errorCount}
                </div>
                <div className="kc-muted text-[11px] font-semibold mt-1">mistakes</div>
              </div>
            </div>
          </section>

          {/* Horizontal Word-Stream Tape */}
          <section className="relative z-10 mt-1">
            <p className="kc-muted text-xs mb-3" role="status">
              {!isRunning ? 'Start typing to begin' : suspended ? 'Paused — click the text to resume' : 'Press Space after each word'}
            </p>

            <div
              onClick={focusHiddenInput}
              className={`relative rounded-xl border overflow-hidden cursor-text transition-all ${surfaceCardClass} ${
                isFocused
                  ? 'ring-1 ring-[var(--kc-text-primary)]'
                  : 'opacity-90'
              }`}
            >
              {/* Hidden mobile / IME friendly input */}
              <input
                ref={hiddenInputRef}
                type="text"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                aria-label="60-second typing test input"
                onFocus={() => {
                  setIsFocused(true);
                  setIsPaused(false);
                }}
                onBlur={() => setIsFocused(false)}
                onCompositionStart={() => {
                  isComposingRef.current = true;
                }}
                onCompositionEnd={(e) => {
                  isComposingRef.current = false;
                  const val = e.data || (e.target as HTMLInputElement).value;
                  if (val) {
                    for (const ch of val) processCharInput(ch);
                    (e.target as HTMLInputElement).value = '';
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Backspace') {
                    e.preventDefault();
                    processCharInput('Backspace');
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    resetTest();
                  } else if (e.key === ' ') {
                    e.preventDefault();
                    processCharInput(' ');
                  }
                }}
                onChange={(e) => {
                  if (isComposingRef.current) return;
                  const val = e.target.value;
                  if (val.length > 0) {
                    for (const ch of val) {
                      processCharInput(ch);
                    }
                    e.target.value = '';
                  }
                }}
                className="sr-only"
              />

              {/* Single-Line Scrolling Viewport */}
              <div
                ref={tickerViewportRef}
                className="relative h-28 sm:h-36 flex items-center overflow-hidden px-4"
              >
                {/* Fixed Caret Line at 44% horizontal anchor */}
                <span
                  aria-hidden="true"
                  style={{ left: '44%' }}
                  className={`pointer-events-none absolute top-5 bottom-5 w-[2.5px] rounded-full z-20 ${
                    'bg-[var(--kc-text-primary)]'
                  }`}
                />

                {/* Moving Word Tape */}
                <div
                  style={{
                    transform: `translate3d(${tapeTranslateX}px, 0, 0)`,
                    ...fontStyle
                  }}
                  className={`whitespace-nowrap transition-transform duration-100 ease-out will-change-transform tracking-wide leading-none ${tickerFontSizeClass}`}
                >
                  {words.slice(0, Math.min(words.length, committedWords.length + 28)).map((word, idx) =>
                    renderWord(word, idx)
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Controls & Mode Bar */}
          <section className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => resetTest()}
                className="kc-btn-secondary inline-flex min-h-10 items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{contentMode === 'lines' ? 'New lines / Restart' : 'Restart test'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleContentMode}
                aria-pressed={contentMode === 'lines'}
                className="kc-btn-secondary inline-flex min-h-10 items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{contentMode === 'lines' ? 'Passage lines' : 'Random words'}</span>
              </button>
              <button
                type="button"
                onClick={handleTogglePunctuation}
                aria-pressed={usePunctuation}
                className={`inline-flex min-h-10 items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border ${usePunctuation ? 'kc-badge-accent' : 'kc-btn-secondary'}`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Punctuation &amp; capitals: {usePunctuation ? 'On' : 'Off'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('passages')}
              className="kc-muted hover:text-foreground inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Want 5, 10, or 15 min Passage Tests?</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </section>

          {/* Reference Speed Scale */}
          <section className={`${surfaceCardClass} rounded-xl p-4 sm:p-5`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="kc-title text-xs font-semibold uppercase tracking-[0.14em]">
                General Typing Speed Benchmarks
              </span>
              <span className="kc-muted text-xs">
                Words completed: <strong className="kc-title">{committedWords.length}</strong>
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {BENCHMARK_TIERS.map((tier) => {
                const isActiveTier =
                  isRunning &&
                  liveSummary.wpm >= tier.minWpm &&
                  (BENCHMARK_TIERS.find((t) => t.minWpm > tier.minWpm)?.minWpm ?? 999) >
                    liveSummary.wpm;

                return (
                  <div
                    key={tier.label}
                    className={`rounded-xl px-3 py-2 border text-center transition-colors ${
                      isActiveTier
                        ? 'bg-[var(--kc-accent-soft)] border-[var(--kc-text-primary)]'
                        : subtleCardClass
                    }`}
                  >
                    <div className="kc-title text-xs font-bold">{tier.label}</div>
                    <div className="kc-muted text-[11px] font-medium mt-0.5">{tier.range}</div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      ) : (
        /* Post-Test Results Screen */
        <section
          aria-label="60-Second Typing Test Results"
          className={`${surfaceCardClass} rounded-xl p-6 sm:p-8 flex flex-col gap-6`}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <div
                className="kc-status-success inline-flex items-center gap-2 px-3 py-1 rounded-lg border text-[11px] font-semibold uppercase tracking-[0.12em] w-fit"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>60s Sprint Complete</span>
              </div>
              <h2 className="kc-title text-2xl sm:text-3xl font-semibold tracking-tight tabular-nums">
                {finalResult.tierLabel} — {finalResult.wpm} WPM
              </h2>
              <p className="kc-muted text-sm max-w-2xl">{finalResult.tierHint}</p>
            </div>

            {earnedXp > 0 && (
              <div className="kc-badge-accent border rounded-xl px-4 py-2.5 flex items-center gap-2">
                <Award className="w-4 h-4" />
                <span className="text-sm font-semibold">+{earnedXp} XP Earned</span>
              </div>
            )}
          </div>

          {/* Result Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className={`${subtleCardClass} rounded-xl p-4`}>
              <div className="flex items-center gap-1.5 kc-muted text-xs font-semibold">
                <Zap className="w-3.5 h-3.5" />
                <span>Net WPM</span>
              </div>
              <div className="kc-title text-2xl sm:text-3xl font-semibold mt-1 tabular-nums">{finalResult.wpm}</div>
              <div className="kc-muted text-[11px] mt-0.5 tabular-nums">Raw {finalResult.rawWpm} WPM</div>
            </div>

            <div className={`${subtleCardClass} rounded-xl p-4`}>
              <div className="flex items-center gap-1.5 kc-muted text-xs font-semibold">
                <Gauge className="w-3.5 h-3.5" />
                <span>CPM</span>
              </div>
              <div className="kc-title text-2xl sm:text-3xl font-semibold mt-1 tabular-nums">{finalResult.cpm}</div>
              <div className="kc-muted text-[11px] mt-0.5">Chars per minute</div>
            </div>

            <div className={`${subtleCardClass} rounded-xl p-4`}>
              <div className="flex items-center gap-1.5 kc-muted text-xs font-semibold">
                <Target className="w-3.5 h-3.5" />
                <span>Accuracy</span>
              </div>
              <div className="kc-title text-2xl sm:text-3xl font-semibold mt-1 tabular-nums">
                {finalResult.accuracy}%
              </div>
              <div className="kc-muted text-[11px] mt-0.5 tabular-nums">
                {finalResult.correctChars}/{Math.max(1, finalResult.totalKeystrokes)} keys
              </div>
            </div>

            <div className={`${subtleCardClass} rounded-xl p-4`}>
              <div className="flex items-center gap-1.5 kc-muted text-xs font-semibold">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Mistakes</span>
              </div>
              <div
                className={`text-2xl sm:text-3xl font-semibold mt-1 tabular-nums ${
                  finalResult.mistakes > 0 ? 'text-[var(--kc-danger)]' : 'kc-title'
                }`}
              >
                {finalResult.mistakes}
              </div>
              <div className="kc-muted text-[11px] mt-0.5 tabular-nums">
                {finalResult.mistypedWords} mistyped words
              </div>
            </div>

            <div className={`${subtleCardClass} rounded-xl p-4 col-span-2 sm:col-span-1`}>
              <div className="flex items-center gap-1.5 kc-muted text-xs font-semibold">
                <Timer className="w-3.5 h-3.5" />
                <span>Words Typed</span>
              </div>
              <div className="kc-title text-2xl sm:text-3xl font-semibold mt-1 tabular-nums">
                {finalResult.correctWords}
              </div>
              <div className="kc-muted text-[11px] mt-0.5">Exact word matches</div>
            </div>
          </div>

          {/* Troubled Keys if any */}
          {topTroubledEntries.length > 0 && (
            <div className={`${subtleCardClass} rounded-xl p-4 flex flex-col gap-2.5`}>
              <h3 className="kc-title text-xs font-semibold uppercase tracking-[0.14em]">
                Keys That Slowed You Down
              </h3>
              <div className="flex flex-wrap gap-2">
                {topTroubledEntries.map(([ch, misses]) => (
                  <span
                    key={ch}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                      isDark
                        ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                        : 'bg-rose-50 border-rose-200 text-rose-700'
                    }`}
                  >
                    <kbd className="font-mono text-sm">{formatMistakeCharLabel(ch)}</kbd>
                    <span className="opacity-75">×{misses}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => resetTest()}
              className="kc-btn-primary inline-flex min-h-10 items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retake 60s Test</span>
            </button>

            {topTroubledEntries.length > 0 && (
              <button
                type="button"
                onClick={onPracticeWeakKeys}
                className="kc-btn-secondary inline-flex min-h-10 items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold cursor-pointer"
              >
                <Target className="w-4 h-4" />
                <span>Practice Weak Keys</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('passages')}
              className="kc-btn-secondary inline-flex min-h-10 items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>Try 5–15 min Passage Test</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
