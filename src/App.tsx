import React, { useState, useEffect, useRef, useMemo, useCallback, lazy, Suspense } from 'react';
import {
  AppSettings,
  CharacterStatus,
  FlatChar,
  Lesson,
  LessonLevel,
  NavTab,
  PracticeMode,
  TimeLimit,
  TypingStats,
  PracticeSession
} from './types';
import { LESSONS, generateTroubledKeyDrill } from './data/lessons';
import { getKeyInfoForChar } from './data/keyboard';
import { soundEngine } from './utils/soundEngine';
import {
  flattenLessonLines,
  calculateTypingMetrics,
  isLineWrapSlackKeystroke,
  countCorrectChars
} from './utils/typingLogic';
import { CheckCircle2, Cloud, X } from 'lucide-react';
import { getStoredSessions } from './utils/historyStorage';
import {
  DEFAULT_SETTINGS,
  getStoredSettings
} from './utils/settingsStorage';
import { getGuestGenuineSessions } from './utils/cloudStorageCache';
import { calculateCumulativeXp } from './services/syncService';
import { useAuth } from './hooks/useAuth';
import { useCloudSync } from './hooks/useCloudSync';
import { useVisitorAnalytics } from './hooks/useVisitorAnalytics';
import { useTheme } from './context/ThemeContext';
import {
  applyPageSeo,
  getPathForTab,
  resolveTabFromLocation
} from './utils/seo';
import {
  initGA4,
  trackGA4LessonComplete,
  trackGA4LessonStart,
  trackGA4PageView,
  trackGA4TypingTestComplete,
  trackGA4TypingTestStart
} from './services/ga4Service';
import { Header } from './components/Header';
import { PracticeToolbar } from './components/PracticeToolbar';
import { TypingDisplay } from './components/TypingDisplay';
import { KeyboardChassis } from './components/KeyboardChassis';
import { DarkNeonMascotCard, DarkNeonTipsCard } from './components/PracticeSidePanels';
import { CompletionModal } from './components/CompletionModal';
import { AuthModal, AuthModalMode } from './components/auth/AuthModal';

const LessonsPage = lazy(() =>
  import('./pages/LessonsPage').then((m) => ({ default: m.LessonsPage }))
);
const StatsPage = lazy(() =>
  import('./pages/StatsPage').then((m) => ({ default: m.StatsPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const ResetPasswordPage = lazy(() =>
  import('./pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const PrivacyPolicyPage = lazy(() =>
  import('./pages/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const TermsPage = lazy(() =>
  import('./pages/TermsPage').then((m) => ({ default: m.TermsPage }))
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

const IGNORED_NON_TYPING_KEYS = new Set([
  'Shift',
  'CapsLock',
  'Control',
  'Alt',
  'Meta',
  'OS',
  'ContextMenu',
  'Escape',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Home',
  'End',
  'PageUp',
  'PageDown',
  'Insert',
  'Delete',
  'NumLock',
  'ScrollLock',
  'Pause',
  'PrintScreen',
  'Process',
  'Dead'
]);

export default function App() {
  // Navigation tabs ('practice' | 'lessons' | 'stats' | 'settings' | 'about' | 'privacy' | 'terms' | 'contact' | 'admin' | 'reset-password' | 'not-found')
  const getInitialTab = (): NavTab => {
    try {
      return resolveTabFromLocation(
        window.location.pathname,
        window.location.hash,
        window.location.search
      );
    } catch {
      return 'practice';
    }
  };

  const [activeTab, setActiveTabState] = useState<NavTab>(getInitialTab);

  // Authentication & Auth Modal state
  const { isDarkNeon, isClay } = useTheme();
  const auth = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('login');
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState<boolean>(false);

  // Sync activeTab with clean URL path & browser history
  const setActiveTab = useCallback((tab: NavTab) => {
    setActiveTabState(tab);
    try {
      const targetPath = getPathForTab(tab);
      const currentFull = `${window.location.pathname}${window.location.hash}`;
      if (tab !== 'not-found' && currentFull !== targetPath) {
        window.history.pushState({ tab }, '', targetPath);
      }
      if (window.scrollY > 24) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch {
      // ignore
    }
  }, []);

  // Automatically route to password reset screen when Supabase triggers recovery flow
  useEffect(() => {
    if (auth.isRecoveryMode && activeTab !== 'reset-password') {
      setActiveTab('reset-password');
    }
  }, [auth.isRecoveryMode, activeTab, setActiveTab]);

  // Listen for browser Back and Forward navigation buttons
  useEffect(() => {
    const handlePopState = () => {
      try {
        setActiveTabState(
          resolveTabFromLocation(
            window.location.pathname,
            window.location.hash,
            window.location.search
          )
        );
      } catch {
        setActiveTabState('practice');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Initialize optional GA4 telemetry once on mount (strictly no-op when unconfigured or opted out)
  useEffect(() => {
    initGA4();
  }, []);

  // Keep document title, meta tags, canonical link, and GA4 page_view in sync with active route
  useEffect(() => {
    const seoMeta = applyPageSeo(activeTab);
    const trackedPath =
      activeTab === 'not-found' ? window.location.pathname || '/404' : seoMeta.path;
    trackGA4PageView(trackedPath, seoMeta.title);
  }, [activeTab]);

  // Practice Modes & Time (default 90s = 01:30 minimum per level)
  const [practiceMode, setPracticeMode] = useState<PracticeMode>('normal');
  const [timeLimit, setTimeLimit] = useState<TimeLimit>(90);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  // Curriculum State (11 Lessons x 10 Levels)
  const [lessonsList, setLessonsList] = useState<Lesson[]>(LESSONS);
  const [currentLessonIdx, setCurrentLessonIdx] = useState(0);
  const [currentLevelIdx, setCurrentLevelIdx] = useState(0);
  const [activeLines, setActiveLines] = useState<string[]>(() => LESSONS[0].levels[0].lines);

  // Practice History State
  const [practiceHistory, setPracticeHistory] = useState<PracticeSession[]>(() =>
    getStoredSessions()
  );

  // Typing Characters State
  const [charStates, setCharStates] = useState<Record<number, CharacterStatus>>({});
  const [cursorIndex, setCursorIndex] = useState(0);
  const [errorFlashIndex, setErrorFlashIndex] = useState<number | null>(null);
  const [pressedPhysicalKey, setPressedPhysicalKey] = useState<string | null>(null);
  const [capsLockOn, setCapsLockOn] = useState<boolean>(false);
  const [isToolbarMenuOpen, setIsToolbarMenuOpen] = useState<boolean>(false);

  // Metrics & Gamification (starts with baseline 250 XP)
  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  const [errorCount, setErrorCount] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [troubledKeys, setTroubledKeys] = useState<Record<string, number>>({});
  const [screenTroubledKeys, setScreenTroubledKeys] = useState<Record<string, number>>({});
  const [xp, setXp] = useState<number>(() =>
    calculateCumulativeXp(getGuestGenuineSessions(), 250)
  );
  const [xpBonusAnim, setXpBonusAnim] = useState<boolean>(false);
  const [isScreenComplete, setIsScreenComplete] = useState(false);
  const [isFocused, setIsFocused] = useState(true);

  // User Settings - loaded & persisted via localStorage (and synced when authenticated)
  const [settings, setSettings] = useState<AppSettings>(() => getStoredSettings());

  const cloudSync = useCloudSync({
    userId: auth.user?.id ?? null,
    isAuthLoading: auth.isLoading,
    onApplyHistory: setPracticeHistory,
    onApplySettings: setSettings,
    onApplyXp: setXp
  });

  useVisitorAnalytics({
    pagePath: authModalOpen ? 'auth' : activeTab,
    accessToken: auth.session?.access_token ?? null
  });

  // Synchronous refs for stable timer ticks & fast-typing concurrency safety
  const startTimeRef = useRef<number | null>(null);
  const pausedElapsedMsRef = useRef<number>(0);
  const cursorIndexRef = useRef<number>(0);
  const charStatesRef = useRef<Record<number, CharacterStatus>>({});
  const correctCountRef = useRef<number>(0);
  const totalKeystrokesRef = useRef<number>(0);
  const errorCountRef = useRef<number>(0);
  const currentStreakRef = useRef<number>(0);
  const maxStreakRef = useRef<number>(0);
  const sessionXpRef = useRef<number>(0);
  const awardedIndicesRef = useRef<Set<number>>(new Set());
  const awardedLinesRef = useRef<Set<number>>(new Set());
  const lastAwardedStreakMilestoneRef = useRef<number>(0);
  const lastLineWrapTimeRef = useRef<number>(0);
  const keyPressTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const xpAnimTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionSeqRef = useRef<number>(0);
  const hasTrackedSessionStartRef = useRef<boolean>(false);

  const currentLesson = lessonsList[currentLessonIdx] || lessonsList[0];
  const currentLevel = currentLesson.levels[currentLevelIdx] || currentLesson.levels[0];
  const currentLessonRef = useRef<Lesson>(currentLesson);
  currentLessonRef.current = currentLesson;
  const currentLevelRef = useRef<LessonLevel>(currentLevel);
  currentLevelRef.current = currentLevel;
  const activeLinesRef = useRef<string[]>(activeLines);
  activeLinesRef.current = activeLines;
  const soundEnabledRef = useRef<boolean>(settings.soundEnabled);
  soundEnabledRef.current = settings.soundEnabled;
  const practiceModeRef = useRef<PracticeMode>(practiceMode);
  practiceModeRef.current = practiceMode;
  const timeLimitRef = useRef<TimeLimit>(timeLimit);
  timeLimitRef.current = timeLimit;

  // Sync audio engine & persist settings whenever settings change
  useEffect(() => {
    soundEngine.setEnabled(settings.soundEnabled);
    soundEngine.setVolume(settings.soundVolume);
    cloudSync.persistSettingsChange(settings);
  }, [settings, cloudSync.persistSettingsChange]);

  // Cleanup active animation timers on unmount
  useEffect(() => {
    return () => {
      if (keyPressTimeoutRef.current) clearTimeout(keyPressTimeoutRef.current);
      if (xpAnimTimeoutRef.current) clearTimeout(xpAnimTimeoutRef.current);
    };
  }, []);

  // Flatten lines of current level
  const flatChars = useMemo(() => {
    return flattenLessonLines(activeLines);
  }, [activeLines]);
  const flatCharsRef = useRef<FlatChar[]>(flatChars);
  flatCharsRef.current = flatChars;

  // Active target character
  const activeCharObj = flatChars[cursorIndex] || null;

  // Active key info & finger mapping
  const activeKeyInfo = useMemo(() => {
    return getKeyInfoForChar(activeCharObj?.char);
  }, [activeCharObj]);

  const triggerXpBonusAnim = useCallback((durationMs: number) => {
    if (xpAnimTimeoutRef.current) {
      clearTimeout(xpAnimTimeoutRef.current);
    }
    setXpBonusAnim(true);
    xpAnimTimeoutRef.current = setTimeout(() => {
      setXpBonusAnim(false);
      xpAnimTimeoutRef.current = null;
    }, durationMs);
  }, []);

  // Record a completed drill to local history and cloud sync queue
  const recordCompletedSession = useCallback(
    (
      wpm: number,
      rawWpm: number,
      accuracy: number,
      timeSec: number,
      errors: number,
      earnedXp: number,
      correctChars = 0,
      keystrokesTotal = 0
    ) => {
      sessionSeqRef.current += 1;
      const lessonSnapshot = currentLessonRef.current;
      const levelSnapshot = currentLevelRef.current;
      const suffix = Math.random().toString(36).slice(2, 7);
      const newSession: PracticeSession = {
        id: `sess-${Date.now()}-${sessionSeqRef.current}-${suffix}`,
        lessonId: lessonSnapshot.id,
        levelNumber: levelSnapshot.levelNumber,
        lessonTitle: lessonSnapshot.title,
        wpm,
        rawWpm,
        accuracy,
        errorCount: errors,
        elapsedSeconds: Math.max(1, Math.round(timeSec)),
        correctChars: Math.max(0, Math.round(correctChars)),
        totalKeystrokes: Math.max(0, Math.round(keystrokesTotal)),
        timestamp: Date.now(),
        xpEarned: Math.max(0, earnedXp)
      };
      cloudSync.persistCompletedSession(newSession);
      trackGA4LessonComplete({
        lessonId: lessonSnapshot.id,
        levelNumber: levelSnapshot.levelNumber,
        lessonTitle: lessonSnapshot.title,
        wpm,
        rawWpm,
        accuracy,
        elapsedSeconds: newSession.elapsedSeconds
      });
      trackGA4TypingTestComplete({
        practiceMode: practiceModeRef.current,
        wpm,
        rawWpm,
        accuracy,
        errorCount: errors,
        elapsedSeconds: newSession.elapsedSeconds
      });
    },
    [cloudSync.persistCompletedSession]
  );

  // Timer interval for real-time WPM & countdown mode (pauses when leaving practice tab)
  useEffect(() => {
    if (!isPlaying || isScreenComplete || activeTab !== 'practice') {
      if (startTimeRef.current !== null) {
        pausedElapsedMsRef.current += Date.now() - startTimeRef.current;
        startTimeRef.current = null;
      }
      return;
    }

    const interval = setInterval(() => {
      const activeMs = startTimeRef.current !== null ? Date.now() - startTimeRef.current : 0;
      const elapsed = (pausedElapsedMsRef.current + activeMs) / 1000;
      setElapsedSeconds(elapsed);

      // Check if timeLimit expired
      if (timeLimit > 0 && elapsed >= timeLimit) {
        pausedElapsedMsRef.current = elapsed * 1000;
        startTimeRef.current = null;
        setIsPlaying(false);
        setIsScreenComplete(true);
        if (soundEnabledRef.current) soundEngine.playSuccessChime();

        const { wpm, rawWpm, accuracy } = calculateTypingMetrics(
          correctCountRef.current,
          totalKeystrokesRef.current,
          errorCountRef.current,
          elapsed
        );
        recordCompletedSession(
          wpm,
          rawWpm,
          accuracy,
          elapsed,
          errorCountRef.current,
          sessionXpRef.current,
          correctCountRef.current,
          totalKeystrokesRef.current
        );
      }
    }, 200);

    return () => clearInterval(interval);
  }, [isPlaying, isScreenComplete, activeTab, timeLimit, recordCompletedSession]);

  // Derived stats
  const correctCharsCount = useMemo(() => countCorrectChars(charStates), [charStates]);

  const stats: TypingStats = useMemo(() => {
    const { wpm, rawWpm, accuracy } = calculateTypingMetrics(
      correctCharsCount,
      totalKeystrokes,
      errorCount,
      elapsedSeconds
    );
    return {
      wpm,
      rawWpm,
      accuracy,
      typedCount: cursorIndex,
      errorCount,
      elapsedSeconds,
      currentStreak,
      maxStreak,
      troubledKeys,
      xp
    };
  }, [
    correctCharsCount,
    cursorIndex,
    totalKeystrokes,
    errorCount,
    elapsedSeconds,
    currentStreak,
    maxStreak,
    troubledKeys,
    xp
  ]);

  // Reset all drill state and refs for a specific lesson and level index
  const resetDrillState = useCallback(
    (targetLessonIdx: number, targetLevelIdx: number, lessonPool: Lesson[] = lessonsList) => {
      const targetLesson = lessonPool[targetLessonIdx] || lessonPool[0];
      const boundedLevelIdx = Math.max(
        0,
        Math.min(targetLesson.levels.length - 1, targetLevelIdx)
      );
      const targetLevel = targetLesson.levels[boundedLevelIdx] || targetLesson.levels[0];

      if (keyPressTimeoutRef.current) {
        clearTimeout(keyPressTimeoutRef.current);
        keyPressTimeoutRef.current = null;
      }
      startTimeRef.current = null;
      pausedElapsedMsRef.current = 0;
      hasTrackedSessionStartRef.current = false;
      cursorIndexRef.current = 0;
      charStatesRef.current = {};
      correctCountRef.current = 0;
      totalKeystrokesRef.current = 0;
      errorCountRef.current = 0;
      currentStreakRef.current = 0;
      sessionXpRef.current = 0;
      awardedIndicesRef.current = new Set();
      awardedLinesRef.current = new Set();
      lastAwardedStreakMilestoneRef.current = 0;
      lastLineWrapTimeRef.current = 0;

      activeLinesRef.current = targetLevel.lines;
      flatCharsRef.current = flattenLessonLines(targetLevel.lines);

      setCurrentLessonIdx(targetLessonIdx);
      setCurrentLevelIdx(boundedLevelIdx);
      setActiveLines(targetLevel.lines);
      setCharStates({});
      setCursorIndex(0);
      setErrorFlashIndex(null);
      setPressedPhysicalKey(null);
      setIsPlaying(false);
      setTotalKeystrokes(0);
      setErrorCount(0);
      setElapsedSeconds(0);
      setCurrentStreak(0);
      setScreenTroubledKeys({});
      setIsScreenComplete(false);
      setIsFocused(true);
    },
    [lessonsList]
  );

  // Switch lesson and/or level
  const loadLevel = useCallback(
    (lessonIdx: number, levelIdx = 0) => {
      const boundedLessonIdx = Math.max(0, Math.min(lessonsList.length - 1, lessonIdx));
      resetDrillState(boundedLessonIdx, levelIdx, lessonsList);
    },
    [lessonsList, resetDrillState]
  );

  // Advance to next level, or first level of next lesson
  const advanceToNextLevelOrLesson = useCallback(() => {
    if (currentLevelIdx < currentLesson.levels.length - 1) {
      loadLevel(currentLessonIdx, currentLevelIdx + 1);
    } else if (currentLessonIdx < lessonsList.length - 1) {
      loadLevel(currentLessonIdx + 1, 0);
    } else {
      loadLevel(0, 0);
    }
  }, [currentLesson.levels.length, currentLessonIdx, currentLevelIdx, lessonsList.length, loadLevel]);

  // Switch to custom practice drill focusing on troubled keys
  const handlePracticeWeakKeys = useCallback(() => {
    const drill = generateTroubledKeyDrill(troubledKeys);
    const nextLessons = [...lessonsList.filter((l) => l.id !== 999), drill];
    setLessonsList(nextLessons);
    resetDrillState(nextLessons.length - 1, 0, nextLessons);
  }, [troubledKeys, lessonsList, resetDrillState]);

  // Change time limit cleanly (reset active drill if already started)
  const handleSelectTimeLimit = useCallback(
    (limit: TimeLimit) => {
      setTimeLimit(limit);
      if (startTimeRef.current !== null || pausedElapsedMsRef.current > 0) {
        resetDrillState(currentLessonIdx, currentLevelIdx, lessonsList);
      }
    },
    [currentLessonIdx, currentLevelIdx, lessonsList, resetDrillState]
  );

  // Reset settings to defaults
  const handleResetSettings = useCallback(() => {
    setSettings({ ...DEFAULT_SETTINGS });
    soundEngine.setEnabled(DEFAULT_SETTINGS.soundEnabled);
    soundEngine.setVolume(DEFAULT_SETTINGS.soundVolume);
  }, []);

  // Clear history callback (guest only; cloud accounts retain synced records)
  const handleClearHistory = useCallback(() => {
    cloudSync.handleClearHistory();
  }, [cloudSync.handleClearHistory]);

  // Extend queue dynamically when approaching end before 90s / selected timeLimit
  const ensureQueueBuffer = useCallback(
    (nextIdx: number, elapsedSec: number): FlatChar[] => {
      const level = currentLevelRef.current;
      const requiredMinSec = Math.max(level.minDurationSeconds, timeLimit > 0 ? timeLimit : 0);
      if (
        flatCharsRef.current.length - nextIdx <= 16 &&
        elapsedSec < requiredMinSec &&
        level.repeatBlocks.length > 0
      ) {
        const nextLines = [...activeLinesRef.current, ...level.repeatBlocks];
        activeLinesRef.current = nextLines;
        const nextFlat = flattenLessonLines(nextLines);
        flatCharsRef.current = nextFlat;
        setActiveLines(nextLines);
        return nextFlat;
      }
      return flatCharsRef.current;
    },
    [timeLimit]
  );

  // Process a typed character using synchronous refs to avoid fast-typing/closure races
  const handleCharacterInput = useCallback(
    (typedChar: string, code: string | null = null) => {
      if (isScreenComplete || activeTab !== 'practice') return;

      const idx = cursorIndexRef.current;
      const targetCharObj = flatCharsRef.current[idx] || null;
      if (!targetCharObj) return;

      // Ignore virtual Enter clicks when the active level does not use Enter
      if (
        typedChar === '\n' &&
        targetCharObj.char !== '\n' &&
        !currentLevelRef.current.targetKeys.includes('\n')
      ) {
        return;
      }

      // Check line wrap slack keystroke (Space/Enter) before starting clock
      if (
        isLineWrapSlackKeystroke(
          targetCharObj,
          typedChar,
          Date.now() - lastLineWrapTimeRef.current
        )
      ) {
        return;
      }

      // Handle Backspace
      if (typedChar === 'Backspace') {
        setErrorFlashIndex(null);
        if (charStatesRef.current[idx] === 'error') {
          const cleaned = { ...charStatesRef.current };
          delete cleaned[idx];
          charStatesRef.current = cleaned;
          setCharStates(cleaned);
        }

        if (idx > 0) {
          const prevIdx = idx - 1;
          const prevStatus = charStatesRef.current[prevIdx];
          if (prevStatus === 'correct' || prevStatus === 'corrected') {
            correctCountRef.current = Math.max(0, correctCountRef.current - 1);
          }
          const nextStates = { ...charStatesRef.current };
          delete nextStates[prevIdx];
          charStatesRef.current = nextStates;
          setCharStates(nextStates);

          cursorIndexRef.current = prevIdx;
          setCursorIndex(prevIdx);

          const nextStreak = Math.max(0, currentStreakRef.current - 1);
          currentStreakRef.current = nextStreak;
          setCurrentStreak(nextStreak);

          if (settings.soundEnabled) soundEngine.playKeyClick(settings.soundProfile);
          if (code) {
            if (keyPressTimeoutRef.current) clearTimeout(keyPressTimeoutRef.current);
            setPressedPhysicalKey(code);
            keyPressTimeoutRef.current = setTimeout(() => {
              setPressedPhysicalKey(null);
              keyPressTimeoutRef.current = null;
            }, 90);
          }
        }
        return;
      }

      // Only printable single characters (including '\n') start/advance the drill
      if (typedChar.length !== 1) return;

      if (startTimeRef.current === null) {
        startTimeRef.current = Date.now();
        if (!hasTrackedSessionStartRef.current) {
          hasTrackedSessionStartRef.current = true;
          trackGA4LessonStart({
            lessonId: currentLessonRef.current.id,
            levelNumber: currentLevelRef.current.levelNumber,
            lessonTitle: currentLessonRef.current.title,
            displayStyle: currentLevelRef.current.style
          });
          trackGA4TypingTestStart({
            practiceMode: practiceModeRef.current,
            timeLimitSeconds: timeLimitRef.current
          });
        }
      }
      if (!isPlaying) {
        setIsPlaying(true);
      }

      const newTotalKeystrokes = totalKeystrokesRef.current + 1;
      totalKeystrokesRef.current = newTotalKeystrokes;
      setTotalKeystrokes(newTotalKeystrokes);

      const expectedChar = targetCharObj.char;

      if (typedChar === expectedChar) {
        // Correct key!
        if (settings.soundEnabled) soundEngine.playKeyClick(settings.soundProfile);

        let xpDelta = 0;

        if (targetCharObj.isLastInLine) {
          lastLineWrapTimeRef.current = Date.now();
          if (!awardedLinesRef.current.has(targetCharObj.lineIdx)) {
            awardedLinesRef.current.add(targetCharObj.lineIdx);
            xpDelta += 5;
          }
        }

        if (!awardedIndicesRef.current.has(idx)) {
          awardedIndicesRef.current.add(idx);
          xpDelta += 1;
        }

        const prevStatus = charStatesRef.current[idx];
        const nextStatus: CharacterStatus = prevStatus === 'error' ? 'corrected' : 'correct';
        if (prevStatus !== 'correct' && prevStatus !== 'corrected') {
          correctCountRef.current += 1;
        }
        const nextStates = { ...charStatesRef.current, [idx]: nextStatus };
        charStatesRef.current = nextStates;
        setCharStates(nextStates);

        const nextStreak = currentStreakRef.current + 1;
        currentStreakRef.current = nextStreak;
        setCurrentStreak(nextStreak);
        if (nextStreak > maxStreakRef.current) {
          maxStreakRef.current = nextStreak;
          setMaxStreak(nextStreak);
        }

        if (
          nextStreak > 0 &&
          nextStreak % 20 === 0 &&
          nextStreak > lastAwardedStreakMilestoneRef.current
        ) {
          lastAwardedStreakMilestoneRef.current = nextStreak;
          xpDelta += 10;
          triggerXpBonusAnim(800);
        }

        const nextIdx = idx + 1;
        cursorIndexRef.current = nextIdx;
        setCursorIndex(nextIdx);
        setErrorFlashIndex(null);

        const activeMsNow = startTimeRef.current !== null ? Date.now() - startTimeRef.current : 0;
        const dur = (pausedElapsedMsRef.current + activeMsNow) / 1000;
        const updatedFlat = ensureQueueBuffer(nextIdx, dur);

        // Check completion (only after >= minDurationSeconds / buffer exhausted)
        if (nextIdx >= updatedFlat.length) {
          const finalDur = Math.max(0.1, dur);
          pausedElapsedMsRef.current = finalDur * 1000;
          startTimeRef.current = null;

          setElapsedSeconds(finalDur);
          setIsScreenComplete(true);
          setIsPlaying(false);

          xpDelta += 50;
          triggerXpBonusAnim(1200);
          if (settings.soundEnabled) soundEngine.playSuccessChime();

          sessionXpRef.current += xpDelta;
          if (xpDelta > 0) setXp((x) => x + xpDelta);

          const { wpm, rawWpm, accuracy } = calculateTypingMetrics(
            correctCountRef.current,
            newTotalKeystrokes,
            errorCountRef.current,
            finalDur
          );
          recordCompletedSession(
            wpm,
            rawWpm,
            accuracy,
            finalDur,
            errorCountRef.current,
            sessionXpRef.current
          );
        } else if (xpDelta > 0) {
          sessionXpRef.current += xpDelta;
          setXp((x) => x + xpDelta);
        }
      } else {
        // Mistake
        const newErrorCount = errorCountRef.current + 1;
        errorCountRef.current = newErrorCount;
        setErrorCount(newErrorCount);

        currentStreakRef.current = 0;
        setCurrentStreak(0);

        setTroubledKeys((prev) => ({
          ...prev,
          [expectedChar]: (prev[expectedChar] || 0) + 1
        }));
        setScreenTroubledKeys((prev) => ({
          ...prev,
          [expectedChar]: (prev[expectedChar] || 0) + 1
        }));

        if (settings.soundEnabled) soundEngine.playError();

        // Precedence: Strict always pauses on error, Speed Rush always advances, Normal obeys setting
        const shouldStopOnError =
          practiceMode === 'strict'
            ? true
            : practiceMode === 'speed'
            ? false
            : settings.stopOnError;

        if (shouldStopOnError) {
          setErrorFlashIndex(idx);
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
          setErrorFlashIndex(null);

          const activeMsNow = startTimeRef.current !== null ? Date.now() - startTimeRef.current : 0;
          const dur = (pausedElapsedMsRef.current + activeMsNow) / 1000;
          const updatedFlat = ensureQueueBuffer(nextIdx, dur);

          if (nextIdx >= updatedFlat.length) {
            const finalDur = Math.max(0.1, dur);
            pausedElapsedMsRef.current = finalDur * 1000;
            startTimeRef.current = null;

            setElapsedSeconds(finalDur);
            setIsScreenComplete(true);
            setIsPlaying(false);
            if (settings.soundEnabled) soundEngine.playSuccessChime();

            const { wpm, rawWpm, accuracy } = calculateTypingMetrics(
              correctCountRef.current,
              newTotalKeystrokes,
              newErrorCount,
              finalDur
            );
            recordCompletedSession(
              wpm,
              rawWpm,
              accuracy,
              finalDur,
              newErrorCount,
              sessionXpRef.current,
              correctCountRef.current,
              newTotalKeystrokes
            );
          }
        }
      }

      // Visual physical key feedback with overlap-safe timer
      if (code) {
        if (keyPressTimeoutRef.current) clearTimeout(keyPressTimeoutRef.current);
        setPressedPhysicalKey(code);
        keyPressTimeoutRef.current = setTimeout(() => {
          setPressedPhysicalKey(null);
          keyPressTimeoutRef.current = null;
        }, 90);
      }
    },
    [
      isScreenComplete,
      activeTab,
      isPlaying,
      settings.soundEnabled,
      settings.soundProfile,
      settings.stopOnError,
      practiceMode,
      ensureQueueBuffer,
      triggerXpBonusAnim,
      recordCompletedSession
    ]
  );

  // Global Physical Keyboard Listener
  useEffect(() => {
    const syncCapsLock = (e: KeyboardEvent) => {
      if (typeof e.getModifierState === 'function') {
        setCapsLockOn(e.getModifierState('CapsLock'));
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      syncCapsLock(e);

      if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;

      // Never intercept typing when an auth modal, dialog, or form input is active
      if (authModalOpen) return;
      const targetEl = e.target as HTMLElement | null;
      const targetTag = targetEl?.tagName;
      if (
        targetTag === 'INPUT' ||
        targetTag === 'TEXTAREA' ||
        targetTag === 'SELECT' ||
        targetEl?.isContentEditable ||
        targetEl?.closest?.('[role="dialog"]')
      ) {
        return;
      }

      // Completion screen shortcuts
      if (isScreenComplete) {
        if (e.key === 'Enter') {
          // Allow focused modal buttons (Redo, Stats, Lessons, Drill) to trigger normally
          if (targetEl?.closest?.('button, a, input, select, textarea')) return;
          e.preventDefault();
          advanceToNextLevelOrLesson();
        } else if (e.key.toLowerCase() === 'r') {
          e.preventDefault();
          loadLevel(currentLessonIdx, currentLevelIdx);
        }
        return;
      }

      // When in dedicated non-practice page, let normal typing and selects work
      if (activeTab !== 'practice') {
        if (e.key === 'Escape' && activeTab !== 'reset-password' && !isThemeMenuOpen) {
          setActiveTab('practice');
        }
        return;
      }

      // Ignore drill input while a PracticeToolbar or ThemeSwitcher dropdown is open
      if (isToolbarMenuOpen || isThemeMenuOpen) {
        return;
      }

      // Quick restart shortcut: Tab (preserve Shift+Tab and Tab navigation inside header/toolbar)
      if (e.key === 'Tab') {
        const activeEl = document.activeElement as HTMLElement | null;
        if (!e.shiftKey && !activeEl?.closest?.('header, [data-toolbar="true"]')) {
          e.preventDefault();
          loadLevel(currentLessonIdx, currentLevelIdx);
        }
        return;
      }

      if (IGNORED_NON_TYPING_KEYS.has(e.key) || /^F\d{1,2}$/.test(e.key)) {
        return;
      }

      // Prevent scrolling while actively typing in practice mode
      if (
        e.key === ' ' ||
        e.key === 'Backspace' ||
        e.key === 'Enter' ||
        e.key === "'" ||
        e.key === '/'
      ) {
        e.preventDefault();
      }

      setIsFocused(true);

      let keyToProcess = e.key;
      const activeTarget = flatCharsRef.current[cursorIndexRef.current]?.char;
      if (
        e.key === 'Enter' &&
        (activeTarget === '\n' || currentLevelRef.current.targetKeys.includes('\n'))
      ) {
        keyToProcess = '\n';
      }

      handleCharacterInput(keyToProcess, e.code);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      syncCapsLock(e);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [
    handleCharacterInput,
    isScreenComplete,
    activeTab,
    isToolbarMenuOpen,
    isThemeMenuOpen,
    authModalOpen,
    currentLessonIdx,
    currentLevelIdx,
    advanceToNextLevelOrLesson,
    loadLevel,
    setActiveTab
  ]);

  // Window focus listeners
  useEffect(() => {
    const handleBlur = () => setIsFocused(false);
    const handleFocus = () => setIsFocused(true);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  const hasNextLevelOrLesson =
    currentLevelIdx < currentLesson.levels.length - 1 ||
    currentLessonIdx < lessonsList.length - 1;

  return (
    <div
      className={`min-h-screen w-full flex flex-col items-center select-none overflow-x-hidden font-sans relative ${
        settings.highContrast
          ? 'bg-slate-200 text-slate-950'
          : isDarkNeon
          ? 'ambient-mesh-bg text-white'
          : isClay
          ? 'ambient-mesh-bg text-[#374151]'
          : 'ambient-mesh-bg text-[#15345C]'
      }`}
    >
      {/* Decorative ambient background elements matching active theme */}
      {!settings.highContrast &&
        (isDarkNeon ? (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
          >
            {/* Glowing neon orbs */}
            <div className="absolute -top-32 -left-24 w-[34rem] h-[34rem] rounded-full bg-[#00B8FF]/20 blur-3xl animate-neon-glow" />
            <div className="absolute top-[12%] -right-28 w-[36rem] h-[36rem] rounded-full bg-[#8B35FF]/22 blur-3xl animate-neon-glow" />
            <div className="absolute -bottom-36 left-[12%] w-[32rem] h-[32rem] rounded-full bg-[#087BFF]/18 blur-3xl" />

            {/* Subtle curved neon ribbon lines (GPU SVG) */}
            <svg
              viewBox="0 0 1440 900"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full opacity-55"
            >
              <defs>
                <linearGradient id="neonRibbonLeft" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#00F0FF" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#8B35FF" stopOpacity="0.15" />
                </linearGradient>
                <linearGradient id="neonRibbonRight" x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#8B35FF" stopOpacity="0.7" />
                  <stop offset="100%" stopColor="#00B8FF" stopOpacity="0.2" />
                </linearGradient>
              </defs>
              <path
                d="M -60 720 C 120 640, 260 830, 480 860"
                stroke="url(#neonRibbonLeft)"
                strokeWidth="2.5"
                fill="none"
              />
              <path
                d="M 1180 180 C 1340 210, 1430 380, 1480 510"
                stroke="url(#neonRibbonRight)"
                strokeWidth="3"
                fill="none"
              />
              <circle cx="84" cy="190" r="145" stroke="#00B8FF" strokeOpacity="0.18" strokeWidth="2" fill="none" />
              <circle cx="1360" cy="790" r="185" stroke="#8B35FF" strokeOpacity="0.22" strokeWidth="2.5" fill="none" />
            </svg>
          </div>
        ) : isClay ? (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
          >
            {/* Fluffy pastel clay spheres */}
            <div className="absolute -top-24 -left-24 w-[28rem] h-[28rem] rounded-full bg-[#FDBCB4]/45 border-[6px] border-white/40 blur-sm shadow-[inset_-12px_-12px_24px_rgba(0,0,0,0.06)]" />
            <div className="absolute top-[16%] -right-28 w-[30rem] h-[30rem] rounded-full bg-[#ADD8E6]/45 border-[6px] border-white/45 blur-sm shadow-[inset_-12px_-12px_24px_rgba(0,0,0,0.06)]" />
            <div className="absolute -bottom-28 left-[14%] w-[26rem] h-[26rem] rounded-full bg-[#B5EAD7]/45 border-[6px] border-white/40 blur-sm shadow-[inset_-10px_-10px_20px_rgba(0,0,0,0.06)]" />
            <div className="absolute bottom-[10%] right-[10%] w-[18rem] h-[18rem] rounded-full bg-[#FFD1DC]/45 border-[6px] border-white/40 blur-sm" />
          </div>
        ) : (
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none">
            <div className="absolute -top-28 -left-28 w-[36rem] h-[36rem] rounded-full bg-gradient-to-br from-sky-200/45 to-blue-200/30 blur-2xl" />
            <div className="absolute top-[20%] -right-32 w-[42rem] h-[42rem] rounded-full bg-gradient-to-tl from-blue-200/40 to-sky-100/30 blur-3xl" />
            <div className="absolute -bottom-32 -left-24 w-[36rem] h-[36rem] rounded-full bg-gradient-to-tr from-sky-100/60 to-blue-100/40 blur-2xl" />
            <div className="absolute top-[10%] -left-28 w-[480px] h-[580px] rounded-[120px] border border-white/50 bg-white/15 -rotate-12 backdrop-blur-[1px]" />
            <div className="absolute top-[32%] -right-32 w-[540px] h-[640px] rounded-full border border-white/50 bg-white/15 backdrop-blur-[1px]" />
          </div>
        ))}

      {/* ------------------------------------------------------------------ */}
      {/* TOP FLOATING DARK NAVY GLASS HEADER                                */}
      {/* ------------------------------------------------------------------ */}
      <div className="w-full px-4 sm:px-6 relative z-20">
        <Header
          activeTab={activeTab}
          onTabChange={setActiveTab}
          stats={stats}
          xpBonusAnim={xpBonusAnim}
          showLiveHud={settings.showLiveHud}
          isAuthenticated={auth.isAuthenticated}
          isAuthLoading={auth.isLoading}
          profile={auth.profile}
          syncStatus={cloudSync.syncStatus}
          onOpenAuthModal={(mode) => {
            setAuthModalMode(mode);
            setAuthModalOpen(true);
          }}
          onSignOut={async () => {
            await auth.signOut();
            if (activeTab === 'admin' || activeTab === 'reset-password') {
              setActiveTab('practice');
            }
          }}
          onSyncNow={() => cloudSync.manualSyncNow()}
          onUpdateDisplayName={(name) => auth.saveDisplayName(name)}
          onThemeMenuOpenChange={setIsThemeMenuOpen}
        />
      </div>

      {/* Subtle Cloud Sync / Auth Notification Toast */}
      {(auth.authNotice || cloudSync.syncNotice) && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-40 max-w-sm px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 animate-scaleUp ${
            isClay
              ? 'bg-[#E6E6FA] text-[#1F2937] border-[4px] border-white/75 shadow-[inset_-3px_-3px_6px_rgba(0,0,0,0.08),8px_8px_16px_rgba(0,0,0,0.14)]'
              : 'bg-[#08254B] text-white border border-white/20'
          }`}
        >
          {cloudSync.syncNotice ? (
            <Cloud className={`w-4 h-4 shrink-0 ${isClay ? 'text-[#6D28D9]' : 'text-sky-300'}`} />
          ) : (
            <CheckCircle2 className={`w-4 h-4 shrink-0 ${isClay ? 'text-[#047857]' : 'text-emerald-400'}`} />
          )}
          <span className="text-xs font-semibold flex-1">
            {auth.authNotice || cloudSync.syncNotice}
          </span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => {
              auth.clearAuthNotice();
              cloudSync.clearSyncNotice();
            }}
            className={`p-1 rounded-full ${
              isClay ? 'text-[#4B5563] hover:text-[#1F2937] hover:bg-white/60' : 'text-sky-200 hover:text-white hover:bg-white/10'
            }`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* FULL-PAGE VIEW 1: PRACTICE WORKSPACE                               */}
      {/* ------------------------------------------------------------------ */}
      {activeTab === 'practice' && (
        <main
          className={`w-full ${
            isDarkNeon ? 'max-w-[1360px]' : 'max-w-[1000px]'
          } flex-1 flex flex-col items-center px-4 pt-3 pb-14 relative z-10 animate-fadeIn`}
        >
          <h1 className="sr-only">KeyCraft — Free Interactive Touch Typing Tutor</h1>
          {/* Secondary Toolbar: Lesson, Level (1-10), Time, Mode */}
          <PracticeToolbar
            currentLesson={currentLesson}
            lessons={lessonsList}
            currentLessonIdx={currentLessonIdx}
            currentLevelIdx={currentLevelIdx}
            timeLimit={timeLimit}
            practiceMode={practiceMode}
            onSelectLesson={(lessonIdx, lvlIdx = 0) => loadLevel(lessonIdx, lvlIdx)}
            onSelectLevel={(lvlIdx) => loadLevel(currentLessonIdx, lvlIdx)}
            onSelectTimeLimit={handleSelectTimeLimit}
            onSelectMode={setPracticeMode}
            onOpenLessonsModal={() => setActiveTab('lessons')}
            onMenuOpenChange={setIsToolbarMenuOpen}
          />

          <div
            className={`w-full flex flex-col items-center justify-center ${
              isDarkNeon ? 'xl:flex-row xl:items-center gap-6 xl:gap-7' : ''
            }`}
          >
            {isDarkNeon && <DarkNeonMascotCard />}

            <div className="w-full max-w-[820px] flex flex-col items-center">
              {/* Screenshot-Style Typing Display (8-Tile Strip or 4-Lane Column Drop) */}
              <TypingDisplay
                flatChars={flatChars}
                charStates={charStates}
                cursorIndex={cursorIndex}
                errorFlashIndex={errorFlashIndex}
                isScreenComplete={isScreenComplete}
                activeCharObj={activeCharObj}
                displayStyle={currentLevel.style}
                lessonTitle={currentLesson.title}
                levelNumber={currentLevel.levelNumber}
                totalLevels={currentLesson.levels.length}
                elapsedSeconds={elapsedSeconds}
                minDurationSeconds={currentLevel.minDurationSeconds}
                timeLimit={timeLimit}
                fontSize={settings.fontSize}
                highContrast={settings.highContrast}
                dyslexicFont={settings.dyslexicFont}
                isFocused={!authModalOpen && isFocused}
                onFocusClick={() => {
                  setIsFocused(true);
                }}
              />

              {/* Modern Chiclet Keyboard Chassis with Realistic Translucent Hands */}
              <KeyboardChassis
                activeKeyInfo={activeKeyInfo}
                pressedPhysicalKey={pressedPhysicalKey}
                capsLockOn={capsLockOn}
                settings={settings}
                onKeyClick={handleCharacterInput}
                onOpenSettings={() => setActiveTab('settings')}
              />
            </div>

            {isDarkNeon && (
              <DarkNeonTipsCard
                activeKeyInfo={activeKeyInfo}
                accuracy={stats.accuracy}
                wpm={stats.wpm}
                isPlaying={isPlaying}
              />
            )}
          </div>
        </main>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* FULL-PAGE VIEWS 2-11: LAZY-LOADED CURRICULUM, STATS, LEGAL & 404   */}
      {/* ------------------------------------------------------------------ */}
      {activeTab !== 'practice' && (
        <main className="w-full flex-1 relative z-10">
          <Suspense
            fallback={
              <div className="w-full max-w-[1000px] mx-auto px-4 py-12 text-center">
                <div
                  className={`inline-flex items-center px-5 py-3 rounded-2xl glass-card text-xs font-semibold ${
                    isDarkNeon ? 'text-[#9FB2D0]' : isClay ? 'text-[#374151]' : 'border border-white/95 text-[#526580]'
                  }`}
                >
                  Loading view...
                </div>
              </div>
            }
          >
            {activeTab === 'lessons' && (
              <LessonsPage
                lessons={lessonsList}
                currentLessonIdx={currentLessonIdx}
                currentLevelIdx={currentLevelIdx}
                troubledKeys={troubledKeys}
                practiceHistory={practiceHistory}
                onSelectScreen={(lessonIdx, levelIdx = 0) => {
                  loadLevel(lessonIdx, levelIdx);
                  setActiveTab('practice');
                }}
                onSelectWeakKeysDrill={() => {
                  handlePracticeWeakKeys();
                  setActiveTab('practice');
                }}
                onNavigateToPractice={() => setActiveTab('practice')}
              />
            )}

            {activeTab === 'stats' && (
              <StatsPage
                stats={stats}
                practiceHistory={practiceHistory}
                onPracticeWeakKeys={() => {
                  handlePracticeWeakKeys();
                  setActiveTab('practice');
                }}
                onNavigateToPractice={() => setActiveTab('practice')}
                onClearHistory={!auth.isAuthenticated ? handleClearHistory : undefined}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsPage
                settings={settings}
                onUpdateSettings={setSettings}
                onResetSettings={handleResetSettings}
                onNavigateToPractice={() => setActiveTab('practice')}
                onAnalyticsPreferenceChange={() => {
                  if (auth.user) {
                    cloudSync.persistSettingsChange({ ...settings });
                  }
                }}
              />
            )}

            {activeTab === 'admin' && (
              <AdminPage
                isAuthLoading={auth.isLoading}
                isAuthenticated={auth.isAuthenticated}
                profile={auth.profile}
                onOpenSignIn={() => {
                  setAuthModalMode('login');
                  setAuthModalOpen(true);
                }}
                onNavigateToPractice={() => setActiveTab('practice')}
              />
            )}

            {activeTab === 'reset-password' && (
              <ResetPasswordPage
                isAuthenticated={auth.isAuthenticated}
                onSuccessComplete={() => {
                  auth.clearRecoveryMode();
                  setActiveTab('practice');
                }}
                onBackToPractice={() => {
                  auth.clearRecoveryMode();
                  setActiveTab('practice');
                }}
                onOpenAuthModal={() => {
                  setAuthModalMode('forgot');
                  setAuthModalOpen(true);
                }}
              />
            )}

            {activeTab === 'about' && <AboutPage onNavigate={setActiveTab} />}
            {activeTab === 'privacy' && <PrivacyPolicyPage onNavigate={setActiveTab} />}
            {activeTab === 'terms' && <TermsPage onNavigate={setActiveTab} />}
            {activeTab === 'contact' && <ContactPage onNavigate={setActiveTab} />}
            {activeTab === 'not-found' && <NotFoundPage onNavigate={setActiveTab} />}
          </Suspense>
        </main>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* AUTHENTICATION MODAL (Sign In / Create Account / Forgot Password)  */}
      {/* ------------------------------------------------------------------ */}
      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        isConfigured={auth.isConfigured}
        onClose={() => setAuthModalOpen(false)}
      />

      {/* ------------------------------------------------------------------ */}
      {/* COMPLETION CELEBRATION (Triggered on drill finish)                 */}
      {/* ------------------------------------------------------------------ */}
      <CompletionModal
        isOpen={isScreenComplete}
        lesson={currentLesson}
        levelNumber={currentLevel.levelNumber}
        totalLevels={currentLesson.levels.length}
        hasNextLevelOrLesson={hasNextLevelOrLesson}
        stats={stats}
        screenTroubledKeys={screenTroubledKeys}
        onNextScreen={advanceToNextLevelOrLesson}
        onRedoScreen={() => loadLevel(currentLessonIdx, currentLevelIdx)}
        onPracticeWeakKeys={
          Object.keys(screenTroubledKeys).length > 0 ? handlePracticeWeakKeys : undefined
        }
        onNavigateToStats={() => {
          setIsScreenComplete(false);
          setActiveTab('stats');
        }}
        onNavigateToLessons={() => {
          setIsScreenComplete(false);
          setActiveTab('lessons');
        }}
      />
    </div>
  );
}
