import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import {
  ActiveKeyInfo,
  AppSettings,
  CharacterStatus,
  CompletedLevelRecord,
  FlatChar,
  Lesson,
  LessonLevel,
  NavTab,
  PracticeMode,
  PracticeSession,
  TimeLimit,
  TypingStats
} from '../types';
import { LESSONS, generateTroubledKeyDrill } from '../data/lessons';
import { getKeyInfoForChar } from '../data/keyboard';
import { soundEngine } from '../utils/soundEngine';
import {
  calculateTypingMetrics,
  countCorrectChars,
  flattenLessonLines,
  isLineWrapSlackKeystroke,
  isPracticeSuspended
} from '../utils/typingLogic';
import {
  trackGA4LessonComplete,
  trackGA4LessonStart,
  trackGA4TypingTestComplete,
  trackGA4TypingTestStart
} from '../services/ga4Service';
import {
  clearStoredCompletedLevels,
  clearStoredTroubledKeys,
  getStoredCompletedLevels,
  getStoredTroubledKeys,
  mergeSessionsIntoCompletedLevels,
  recordCompletedLevel,
  saveTroubledKeys
} from '../utils/progressStorage';
import { getUserSessionsCache } from '../utils/cloudStorageCache';
import { getStoredSessions } from '../utils/historyStorage';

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

export interface UseTypingEngineParams {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  userId: string | null;
  settings: AppSettings;
  practiceHistory: PracticeSession[];
  xp: number;
  setXp: Dispatch<SetStateAction<number>>;
  authModalOpen: boolean;
  isToolbarMenuOpen: boolean;
  isThemeMenuOpen: boolean;
  persistCompletedSession: (session: PracticeSession) => Promise<PracticeSession[]>;
}

export function useTypingEngine(params: UseTypingEngineParams) {
  const {
    activeTab,
    setActiveTab,
    userId,
    settings,
    practiceHistory,
    xp,
    setXp,
    authModalOpen,
    isToolbarMenuOpen,
    isThemeMenuOpen,
    persistCompletedSession
  } = params;

  const [practiceMode, setPracticeMode] = useState<PracticeMode>('normal');
  const [timeLimit, setTimeLimit] = useState<TimeLimit>(90);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const [lessonsList, setLessonsList] = useState<Lesson[]>(LESSONS);
  const [currentLessonIdx, setCurrentLessonIdx] = useState(0);
  const [currentLevelIdx, setCurrentLevelIdx] = useState(0);
  const [activeLines, setActiveLines] = useState<string[]>(() => LESSONS[0].levels[0].lines);

  const [charStates, setCharStates] = useState<Record<number, CharacterStatus>>({});
  const [cursorIndex, setCursorIndex] = useState(0);
  const [errorFlashIndex, setErrorFlashIndex] = useState<number | null>(null);
  const [pressedPhysicalKey, setPressedPhysicalKey] = useState<string | null>(null);
  const [keyPressSeq, setKeyPressSeq] = useState<number>(0);
  const [capsLockOn, setCapsLockOn] = useState<boolean>(false);

  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  const [errorCount, setErrorCount] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);

  const [troubledKeys, setTroubledKeys] = useState<Record<string, number>>(() =>
    getStoredTroubledKeys(userId)
  );
  const [screenTroubledKeys, setScreenTroubledKeys] = useState<Record<string, number>>({});
  const [completedLevels, setCompletedLevels] = useState<Record<string, CompletedLevelRecord>>(() =>
    mergeSessionsIntoCompletedLevels(practiceHistory, getStoredCompletedLevels(userId), userId)
  );

  const [xpBonusAnim, setXpBonusAnim] = useState<boolean>(false);
  const [isScreenComplete, setIsScreenComplete] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isFocused, setIsFocused] = useState(true);
  const [isHidden, setIsHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.visibilityState === 'hidden' : false
  );
  const [isPaused, setIsPaused] = useState<boolean>(false);

  // Sync persistent scope caches when user switches between Guest and Cloud account
  const prevScopeRef = useRef<string | null>(userId);
  useEffect(() => {
    if (prevScopeRef.current !== userId) {
      prevScopeRef.current = userId;
      setTroubledKeys(getStoredTroubledKeys(userId));
      setCompletedLevels(
        mergeSessionsIntoCompletedLevels(userId ? getUserSessionsCache(userId) : getStoredSessions(), getStoredCompletedLevels(userId), userId)
      );
    } else if (practiceHistory.length > 0) {
      setCompletedLevels((prev) => mergeSessionsIntoCompletedLevels(practiceHistory, prev, userId));
    }
  }, [userId, practiceHistory]);

  const scopeIdRef = useRef<string | null>(userId);
  scopeIdRef.current = userId;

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

  const isPlayingRef = useRef<boolean>(isPlaying);
  isPlayingRef.current = isPlaying;
  const isScreenCompleteRef = useRef<boolean>(isScreenComplete);
  isScreenCompleteRef.current = isScreenComplete;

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

  useEffect(() => {
    return () => {
      if (keyPressTimeoutRef.current) clearTimeout(keyPressTimeoutRef.current);
      if (xpAnimTimeoutRef.current) clearTimeout(xpAnimTimeoutRef.current);
    };
  }, []);

  const flatChars = useMemo(() => flattenLessonLines(activeLines), [activeLines]);
  const flatCharsRef = useRef<FlatChar[]>(flatChars);
  flatCharsRef.current = flatChars;

  const activeCharObj = flatChars[cursorIndex] || null;
  const activeKeyInfo: ActiveKeyInfo = useMemo(
    () => getKeyInfoForChar(activeCharObj?.char),
    [activeCharObj]
  );

  const triggerXpBonusAnim = useCallback((durationMs: number) => {
    if (xpAnimTimeoutRef.current) clearTimeout(xpAnimTimeoutRef.current);
    setXpBonusAnim(true);
    xpAnimTimeoutRef.current = setTimeout(() => {
      setXpBonusAnim(false);
      xpAnimTimeoutRef.current = null;
    }, durationMs);
  }, []);

  const recordCompletedSession = useCallback(
    (
      wpm: number,
      rawWpm: number,
      accuracy: number,
      timeSec: number,
      errors: number,
      earnedXp: number,
      correctChars: number,
      keystrokesTotal: number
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
      void persistCompletedSession(newSession);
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
    [persistCompletedSession]
  );

  /**
   * Single unified completion handler covering all 3 completion triggers
   * so XP, character totals, and persistent level pass records stay consistent.
   */
  const finalizeDrillCompletion = useCallback(
    (finalDurSec: number, bonusXp: number) => {
      const finalDur = Math.max(0.1, finalDurSec);
      pausedElapsedMsRef.current = finalDur * 1000;
      startTimeRef.current = null;

      setElapsedSeconds(finalDur);
      setIsScreenComplete(true);
      setIsPlaying(false);
      setIsPaused(false);
      if (soundEnabledRef.current) soundEngine.playSuccessChime();

      if (bonusXp > 0) {
        sessionXpRef.current += bonusXp;
        setXp((x) => x + bonusXp);
        triggerXpBonusAnim(1200);
      }

      const { wpm, rawWpm, accuracy } = calculateTypingMetrics(
        correctCountRef.current,
        totalKeystrokesRef.current,
        errorCountRef.current,
        finalDur
      );
      const lessonSnapshot = currentLessonRef.current;
      const levelSnapshot = currentLevelRef.current;

      setCompletedLevels((prev) =>
        recordCompletedLevel(
          prev,
          {
            lessonId: lessonSnapshot.id,
            levelNumber: levelSnapshot.levelNumber,
            wpm,
            accuracy
          },
          scopeIdRef.current
        )
      );

      recordCompletedSession(
        wpm,
        rawWpm,
        accuracy,
        finalDur,
        errorCountRef.current,
        sessionXpRef.current,
        correctCountRef.current,
        totalKeystrokesRef.current
      );
    },
    [recordCompletedSession, setXp, triggerXpBonusAnim]
  );

  const interactionBlocked = authModalOpen || isToolbarMenuOpen || isThemeMenuOpen;
  const suspended = isPracticeSuspended({ isFocused, isHidden, isPaused, interactionBlocked });

  // Input, timer, and falling tiles share the same suspension policy.
  useEffect(() => {
    if (!isPlaying || isScreenComplete || activeTab !== 'practice' || suspended) {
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

      if (timeLimit > 0 && elapsed >= timeLimit) {
        clearInterval(interval);
        finalizeDrillCompletion(elapsed, 0);
      }
    }, 200);

    return () => clearInterval(interval);
  }, [isPlaying, isScreenComplete, activeTab, suspended, timeLimit, finalizeDrillCompletion]);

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
      maxStreakRef.current = 0;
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
      setIsPaused(false);
      setTotalKeystrokes(0);
      setErrorCount(0);
      setElapsedSeconds(0);
      setCurrentStreak(0);
      setMaxStreak(0);
      setScreenTroubledKeys({});
      setIsScreenComplete(false);
      setIsGameOver(false);
      setIsFocused(true);
    },
    [lessonsList]
  );

  const drillScopeRef = useRef(userId);
  useEffect(() => {
    if (drillScopeRef.current === userId) return;
    const previousUser = drillScopeRef.current;
    drillScopeRef.current = userId;
    if (previousUser === null && userId && activeTab === 'practice') return;
    resetDrillState(currentLessonIdx, currentLevelIdx, lessonsList);
  }, [userId, activeTab, currentLessonIdx, currentLevelIdx, lessonsList, resetDrillState]);

  const loadLevel = useCallback(
    (lessonIdx: number, levelIdx = 0) => {
      const boundedLessonIdx = Math.max(0, Math.min(lessonsList.length - 1, lessonIdx));
      resetDrillState(boundedLessonIdx, levelIdx, lessonsList);
    },
    [lessonsList, resetDrillState]
  );

  const advanceToNextLevelOrLesson = useCallback(() => {
    if (currentLevelIdx < currentLesson.levels.length - 1) {
      loadLevel(currentLessonIdx, currentLevelIdx + 1);
    } else if (currentLessonIdx < lessonsList.length - 1) {
      loadLevel(currentLessonIdx + 1, 0);
    } else {
      loadLevel(0, 0);
    }
  }, [currentLesson.levels.length, currentLessonIdx, currentLevelIdx, lessonsList.length, loadLevel]);

  const handlePracticeWeakKeys = useCallback(() => {
    const drill = generateTroubledKeyDrill(troubledKeys);
    const nextLessons = [...lessonsList.filter((l) => l.id !== 999), drill];
    setLessonsList(nextLessons);
    resetDrillState(nextLessons.length - 1, 0, nextLessons);
  }, [troubledKeys, lessonsList, resetDrillState]);

  const handleSelectTimeLimit = useCallback(
    (limit: TimeLimit) => {
      setTimeLimit(limit);
      if (startTimeRef.current !== null || pausedElapsedMsRef.current > 0) {
        resetDrillState(currentLessonIdx, currentLevelIdx, lessonsList);
      }
    },
    [currentLessonIdx, currentLevelIdx, lessonsList, resetDrillState]
  );

  const resetProgressCaches = useCallback(() => {
    clearStoredTroubledKeys(scopeIdRef.current);
    clearStoredCompletedLevels(scopeIdRef.current);
    setTroubledKeys({});
    setCompletedLevels({});
  }, []);

  const recordExternalTroubledKeys = useCallback((mistakes: Record<string, number>) => {
    const entries = Object.entries(mistakes).filter(([, count]) => count > 0);
    if (entries.length === 0) return;
    setTroubledKeys((prev) => {
      const next = { ...prev };
      for (const [key, count] of entries) {
        next[key] = (next[key] || 0) + count;
      }
      saveTroubledKeys(next, scopeIdRef.current);
      return next;
    });
  }, []);

  const resumeTyping = useCallback(() => {
    if (isGameOver) return;
    setIsFocused(true);
    setIsPaused(false);
  }, [isGameOver]);

  const pauseForGameOver = useCallback(() => {
    setIsGameOver(true);
    setIsPaused(true);
  }, []);

  const restartCurrentLevel = useCallback(() => {
    resetDrillState(currentLessonIdx, currentLevelIdx, lessonsList);
  }, [currentLessonIdx, currentLevelIdx, lessonsList, resetDrillState]);

  // Append repeated lines incrementally rather than re-flattening from index 0
  const ensureQueueBuffer = useCallback(
    (nextIdx: number, elapsedSec: number): FlatChar[] => {
      const level = currentLevelRef.current;
      const requiredMinSec = Math.max(level.minDurationSeconds, timeLimit > 0 ? timeLimit : 0);
      if (
        flatCharsRef.current.length - nextIdx <= 16 &&
        elapsedSec < requiredMinSec &&
        level.repeatBlocks.length > 0
      ) {
        const prevLines = activeLinesRef.current;
        const nextLines = [...prevLines, ...level.repeatBlocks];
        const appendedFlat = flattenLessonLines(
          level.repeatBlocks,
          prevLines.length,
          flatCharsRef.current.length
        );
        const nextFlat = [...flatCharsRef.current, ...appendedFlat];
        activeLinesRef.current = nextLines;
        flatCharsRef.current = nextFlat;
        setActiveLines(nextLines);
        return nextFlat;
      }
      return flatCharsRef.current;
    },
    [timeLimit]
  );

  const handleFallingMiss = useCallback(
    (expectedChar: string, targetGlobalIdx: number) => {
      if (isScreenComplete || isGameOver || interactionBlocked || activeTab !== 'practice') return;
      if (cursorIndexRef.current !== targetGlobalIdx) return;

      const nextTotal = totalKeystrokesRef.current + 1;
      totalKeystrokesRef.current = nextTotal;
      setTotalKeystrokes(nextTotal);

      const nextErrors = errorCountRef.current + 1;
      errorCountRef.current = nextErrors;
      setErrorCount(nextErrors);

      currentStreakRef.current = 0;
      setCurrentStreak(0);

      setTroubledKeys((prev) => {
        const next = { ...prev, [expectedChar]: (prev[expectedChar] || 0) + 1 };
        saveTroubledKeys(next, scopeIdRef.current);
        return next;
      });
      setScreenTroubledKeys((prev) => ({
        ...prev,
        [expectedChar]: (prev[expectedChar] || 0) + 1
      }));

      if (soundEnabledRef.current) soundEngine.playError();

      const nextStates = { ...charStatesRef.current, [targetGlobalIdx]: 'wrong' as CharacterStatus };
      charStatesRef.current = nextStates;
      setCharStates(nextStates);

      const nextIdx = targetGlobalIdx + 1;
      cursorIndexRef.current = nextIdx;
      setCursorIndex(nextIdx);
      setErrorFlashIndex(null);

      const activeMsNow = startTimeRef.current !== null ? Date.now() - startTimeRef.current : 0;
      const dur = (pausedElapsedMsRef.current + activeMsNow) / 1000;
      const updatedFlat = ensureQueueBuffer(nextIdx, dur);

      if (nextIdx >= updatedFlat.length) {
        finalizeDrillCompletion(dur, 50);
      }
    },
    [isScreenComplete, isGameOver, interactionBlocked, activeTab, ensureQueueBuffer, finalizeDrillCompletion]
  );

  const handleCharacterInput = useCallback(
    (typedChar: string, code: string | null = null) => {
      if (isScreenComplete || isGameOver || interactionBlocked || activeTab !== 'practice') return;

      const idx = cursorIndexRef.current;
      const targetCharObj = flatCharsRef.current[idx] || null;
      if (!targetCharObj) return;

      if (
        typedChar === '\n' &&
        targetCharObj.char !== '\n' &&
        !currentLevelRef.current.targetKeys.includes('\n')
      ) {
        return;
      }

      if (
        isLineWrapSlackKeystroke(
          targetCharObj,
          typedChar,
          Date.now() - lastLineWrapTimeRef.current
        )
      ) {
        return;
      }

      setIsFocused(true);
      setIsPaused(false);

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
            setKeyPressSeq((n) => n + 1);
            keyPressTimeoutRef.current = setTimeout(() => {
              setPressedPhysicalKey(null);
              keyPressTimeoutRef.current = null;
            }, 90);
          }
        }
        return;
      }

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

        if (xpDelta > 0) {
          sessionXpRef.current += xpDelta;
          setXp((x) => x + xpDelta);
        }

        const nextIdx = idx + 1;
        cursorIndexRef.current = nextIdx;
        setCursorIndex(nextIdx);
        setErrorFlashIndex(null);

        const activeMsNow = startTimeRef.current !== null ? Date.now() - startTimeRef.current : 0;
        const dur = (pausedElapsedMsRef.current + activeMsNow) / 1000;
        const updatedFlat = ensureQueueBuffer(nextIdx, dur);

        if (nextIdx >= updatedFlat.length) {
          finalizeDrillCompletion(dur, 50);
        }
      } else {
        const newErrorCount = errorCountRef.current + 1;
        errorCountRef.current = newErrorCount;
        setErrorCount(newErrorCount);

        currentStreakRef.current = 0;
        setCurrentStreak(0);

        setTroubledKeys((prev) => {
          const next = { ...prev, [expectedChar]: (prev[expectedChar] || 0) + 1 };
          saveTroubledKeys(next, scopeIdRef.current);
          return next;
        });
        setScreenTroubledKeys((prev) => ({
          ...prev,
          [expectedChar]: (prev[expectedChar] || 0) + 1
        }));

        if (settings.soundEnabled) soundEngine.playError();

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
            finalizeDrillCompletion(dur, 50);
          }
        }
      }

      if (code) {
        if (keyPressTimeoutRef.current) clearTimeout(keyPressTimeoutRef.current);
        setPressedPhysicalKey(code);
        setKeyPressSeq((n) => n + 1);
        keyPressTimeoutRef.current = setTimeout(() => {
          setPressedPhysicalKey(null);
          keyPressTimeoutRef.current = null;
        }, 90);
      }
    },
    [
      isScreenComplete,
      isGameOver,
      interactionBlocked,
      activeTab,
      isPlaying,
      settings.soundEnabled,
      settings.soundProfile,
      settings.stopOnError,
      practiceMode,
      ensureQueueBuffer,
      triggerXpBonusAnim,
      setXp,
      finalizeDrillCompletion
    ]
  );

  // Global physical keyboard listener
  useEffect(() => {
    const syncCapsLock = (e: KeyboardEvent) => {
      if (typeof e.getModifierState === 'function') {
        setCapsLockOn(e.getModifierState('CapsLock'));
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      syncCapsLock(e);

      if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;

      if (authModalOpen) return;
      // The marketing demo owns its own input; no practice shortcuts run here.
      if (activeTab !== 'practice') return;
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

      if (isScreenComplete) {
        if (e.key === 'Enter') {
          if (targetEl?.closest?.('button, a, input, select, textarea')) return;
          e.preventDefault();
          advanceToNextLevelOrLesson();
        } else if (e.key.toLowerCase() === 'r') {
          e.preventDefault();
          loadLevel(currentLessonIdx, currentLevelIdx);
        }
        return;
      }

      if (isGameOver && activeTab === 'practice') {
        if (e.key === 'Enter' || e.key.toLowerCase() === 'r') {
          if (targetEl?.closest?.('button, a, input, select, textarea')) return;
          e.preventDefault();
          restartCurrentLevel();
        }
        return;
      }

      if (isToolbarMenuOpen || isThemeMenuOpen) {
        return;
      }

      if (e.key === 'Tab') return;

      // Preserve native keyboard activation (Enter) and navigation (Tab) for UI controls.
      // If a student types a character while focus is on an interface button (e.g. after clicking
      // the appearance toggle or toolbar), blur the button, focus the drill, and continue typing.
      if (targetEl?.closest?.('button, a, [role="button"]')) {
        if (e.key === 'Enter' || (e.key === ' ' && targetEl.closest('a'))) return;
        if (e.key.length === 1 || e.key === 'Backspace') {
          targetEl.blur?.();
          document.querySelector<HTMLElement>('[data-activity-input]')?.focus({ preventScroll: true });
        } else {
          return;
        }
      }

      if (IGNORED_NON_TYPING_KEYS.has(e.key) || /^F\d{1,2}$/.test(e.key)) {
        return;
      }

      if (
        e.key === ' ' ||
        e.key === 'Backspace' ||
        e.key === 'Enter' ||
        e.key === "'" ||
        e.key === '/'
      ) {
        e.preventDefault();
      }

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
    isGameOver,
    activeTab,
    isToolbarMenuOpen,
    isThemeMenuOpen,
    authModalOpen,
    currentLessonIdx,
    currentLevelIdx,
    advanceToNextLevelOrLesson,
    loadLevel,
    restartCurrentLevel,
    setActiveTab
  ]);

  // Pause immediately on blur or tab visibility hide
  useEffect(() => {
    const handleBlur = () => {
      setIsFocused(false);
      if (isPlayingRef.current && !isScreenCompleteRef.current) {
        setIsPaused(true);
      }
    };
    const handleFocus = () => setIsFocused(true);
    const handleVisibilityChange = () => {
      const hidden = document.visibilityState === 'hidden';
      setIsHidden(hidden);
      if (hidden && isPlayingRef.current && !isScreenCompleteRef.current) {
        setIsPaused(true);
      }
    };

    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const hasNextLevelOrLesson =
    currentLevelIdx < currentLesson.levels.length - 1 ||
    currentLessonIdx < lessonsList.length - 1;

  return {
    practiceMode,
    setPracticeMode,
    timeLimit,
    handleSelectTimeLimit,
    isPlaying,
    lessonsList,
    currentLessonIdx,
    currentLevelIdx,
    currentLesson,
    currentLevel,
    flatChars,
    charStates,
    cursorIndex,
    errorFlashIndex,
    pressedPhysicalKey,
    keyPressSeq,
    capsLockOn,
    activeCharObj,
    activeKeyInfo,
    stats,
    troubledKeys,
    screenTroubledKeys,
    completedLevels,
    xpBonusAnim,
    isScreenComplete,
    isGameOver,
    setIsScreenComplete,
    isFocused,
    isPaused: suspended,
    hasNextLevelOrLesson,
    loadLevel,
    advanceToNextLevelOrLesson,
    handlePracticeWeakKeys,
    handleCharacterInput,
    handleFallingMiss,
    pauseForGameOver,
    restartCurrentLevel,
    resumeTyping,
    resetProgressCaches,
    recordExternalTroubledKeys
  };
}
