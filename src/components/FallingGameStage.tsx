import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { CharacterStatus, FlatChar } from '../types';
import { getKeyInfoForChar } from '../data/keyboard';
import {
  advanceFallingTileY,
  scoreFallingAdvance,
  FALLING_GROUND_Y,
  FALLING_INITIAL_SHIELDS,
  FALLING_STAGE_HEIGHT,
  FALLING_STAGE_WIDTH,
  FALLING_START_Y,
  FALLING_TILE_HEIGHT,
  FALLING_TILE_WIDTH,
  getDropSpeedPxPerSec
} from '../utils/fallingGameLogic';

export interface FallingHudSnapshot {
  score: number;
  combo: number;
  shields: number;
  caughtCount: number;
  isGameOver: boolean;
}

function renderTileGlyph(char: string): React.ReactNode {
  if (char === ' ') {
    return (
      <>
        <span className="sr-only">␣</span>
        <span
          aria-hidden="true"
          className="inline-block w-3.5 h-[5px] border-b-[2px] border-x-[2px] border-current rounded-b-[2px] opacity-85"
        />
      </>
    );
  }
  if (char === '\n') return '↵';
  return char;
}

interface FallingGameStageProps {
  flatChars: FlatChar[];
  charStates: Record<number, CharacterStatus>;
  cursorIndex: number;
  lessonId: number;
  levelNumber: number;
  isPlaying: boolean;
  isPaused: boolean;
  isScreenComplete: boolean;
  errorFlashIndex: number | null;
  scale: number;
  highContrast: boolean;
  
  isClay: boolean;
  fontFamilyStyle: React.CSSProperties;
  onGroundMiss: (expectedChar: string, targetGlobalIdx: number) => void;
  onGameOver: () => void;
  onRetryGame: () => void;
  onHudUpdate?: (hud: FallingHudSnapshot) => void;
}

// 4-lane track top coordinates: 3 slim queued lanes (0..2) + highlighted bottom Catch Lane 3
const WAITING_LANE_Y = [0, 29, 58] as const;
const CATCH_LANE_Y = 88;
const CATCH_LANE_HEIGHT = FALLING_STAGE_HEIGHT - CATCH_LANE_Y; // 56px active drop track
const WAITING_LANE_HEIGHT = 24;
const QUEUED_TILE_WIDTH = 34;
const QUEUED_TILE_HEIGHT = 22;

const FallingGameStage: React.FC<FallingGameStageProps> = ({ flatChars, charStates, cursorIndex, lessonId, levelNumber, isPlaying, isPaused, isScreenComplete, errorFlashIndex, scale, highContrast, isClay, fontFamilyStyle, onGroundMiss, onGameOver, onRetryGame, onHudUpdate }) => {
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [caughtCount, setCaughtCount] = useState(0);
  const [shields, setShields] = useState(FALLING_INITIAL_SHIELDS);
  const [isGameOver, setIsGameOver] = useState(false);
  const [groundFlash, setGroundFlash] = useState(false);
  const [dangerActive, setDangerActive] = useState(false);

  const activeTileElRef = useRef<HTMLDivElement>(null);
  const tileYRef = useRef<number>(FALLING_START_Y);
  const prevCursorRef = useRef<number>(cursorIndex);
  const rewardedTilesRef = useRef(new Set<number>());
  const missedIdxRef = useRef<number | null>(null);
  const shieldsRef = useRef<number>(FALLING_INITIAL_SHIELDS);
  shieldsRef.current = shields;

  const comboRef = useRef<number>(combo);
  comboRef.current = combo;

  const groundTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isCycleTwo = levelNumber >= 6;
  const speedPxPerSec = getDropSpeedPxPerSec(caughtCount, isCycleTwo);

  // Sync telemetry HUD cleanly up to TypingDisplay header strip
  useEffect(() => {
    onHudUpdate?.({
      score,
      combo,
      shields,
      caughtCount,
      isGameOver
    });
  }, [score, combo, shields, caughtCount, isGameOver, onHudUpdate]);

  useEffect(() => {
    tileYRef.current = FALLING_START_Y;
    prevCursorRef.current = cursorIndex;
    rewardedTilesRef.current.clear();
    missedIdxRef.current = null;
    setScore(0);
    setCombo(0);
    setBestCombo(0);
    setCaughtCount(0);
    setShields(FALLING_INITIAL_SHIELDS);
    setIsGameOver(false);
    setGroundFlash(false);
    setDangerActive(false);
  }, [lessonId, levelNumber]);

  useEffect(() => {
    if (cursorIndex === 0 && !isPlaying && !isScreenComplete) {
      tileYRef.current = FALLING_START_Y;
      prevCursorRef.current = 0;
      rewardedTilesRef.current.clear();
      missedIdxRef.current = null;
      setScore(0);
      setCombo(0);
      setBestCombo(0);
      setCaughtCount(0);
      setShields(FALLING_INITIAL_SHIELDS);
      setIsGameOver(false);
      setGroundFlash(false);
      setDangerActive(false);
    }
  }, [cursorIndex, isPlaying, isScreenComplete]);

  useEffect(() => {
    return () => {
      if (groundTimerRef.current) clearTimeout(groundTimerRef.current);
    };
  }, []);

  // Cursor advancement alone is not proof of a catch (Speed Rush skips mistakes).
  useEffect(() => {
    const prevIdx = prevCursorRef.current;
    prevCursorRef.current = cursorIndex;

    if (cursorIndex !== prevIdx) {
      tileYRef.current = FALLING_START_Y;
      setDangerActive(false);
      missedIdxRef.current = null;
    }

    const result = scoreFallingAdvance(prevIdx, cursorIndex, charStates, rewardedTilesRef.current, comboRef.current);
    comboRef.current = result.combo;
    setCombo(result.combo);
    setBestCombo((b) => Math.max(b, result.bestCombo));
    setCaughtCount((c) => c + result.catches);
    setScore((s) => s + result.points);
  }, [cursorIndex, charStates]);

  const activeCharObj = flatChars[cursorIndex] || null;
  const activeKeyInfo = activeCharObj ? getKeyInfoForChar(activeCharObj.char) : null;
  const activeCenterX = activeKeyInfo?.targetKey?.x ?? FALLING_STAGE_WIDTH / 2;
  const activeLeftX = Math.max(
    4,
    Math.min(FALLING_STAGE_WIDTH - FALLING_TILE_WIDTH - 4, activeCenterX - FALLING_TILE_WIDTH / 2)
  );

  // Waiting queued tiles rendered cleanly in Lanes 0, 1, 2 aligned to their keyboard X coordinate
  const queuedPreviewLanes = [
    { offset: 3, laneY: WAITING_LANE_Y[0] },
    { offset: 2, laneY: WAITING_LANE_Y[1] },
    { offset: 1, laneY: WAITING_LANE_Y[2] }
  ]
    .map(({ offset, laneY }): { charObj: FlatChar; laneY: number; leftX: number } | null => {
      const charObj = flatChars[cursorIndex + offset];
      if (!charObj) return null;
      const keyInfo = getKeyInfoForChar(charObj.char);
      const centerX = keyInfo?.targetKey?.x ?? FALLING_STAGE_WIDTH / 2;
      const leftX = Math.max(
        4,
        Math.min(FALLING_STAGE_WIDTH - QUEUED_TILE_WIDTH - 4, centerX - QUEUED_TILE_WIDTH / 2)
      );
      return { charObj, laneY, leftX };
    })
    .filter((item): item is { charObj: FlatChar; laneY: number; leftX: number } => item !== null);

  useEffect(() => {
    if (activeTileElRef.current) {
      activeTileElRef.current.style.transform = `translate3d(${activeLeftX}px, ${tileYRef.current}px, 0)`;
    }
  }, [activeLeftX, cursorIndex]);

  useEffect(() => {
    if (!isPlaying || isPaused || isScreenComplete || isGameOver || !activeCharObj) {
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const effectiveSpeed = prefersReducedMotion ? speedPxPerSec * 0.65 : speedPxPerSec;

    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;

      const { nextY, hitGround } = advanceFallingTileY(tileYRef.current, dt, effectiveSpeed);
      tileYRef.current = nextY;

      if (activeTileElRef.current) {
        activeTileElRef.current.style.transform = `translate3d(${activeLeftX}px, ${Math.round(
          nextY
        )}px, 0)`;
      }

      const travelSpan = Math.max(1, FALLING_GROUND_Y - FALLING_TILE_HEIGHT - FALLING_START_Y);
      const progress = (nextY - FALLING_START_Y) / travelSpan;
      setDangerActive(progress >= 0.72);

      if (hitGround && missedIdxRef.current !== activeCharObj.globalIdx) {
        missedIdxRef.current = activeCharObj.globalIdx;
        const nextShields = Math.max(0, shieldsRef.current - 1);
        setShields(nextShields);
        setCombo(0);
        setGroundFlash(true);
        if (groundTimerRef.current) clearTimeout(groundTimerRef.current);
        groundTimerRef.current = setTimeout(() => setGroundFlash(false), 320);

        if (nextShields <= 0) {
          setIsGameOver(true);
          onGameOver();
        } else {
          tileYRef.current = FALLING_START_Y;
          onGroundMiss(activeCharObj.char, activeCharObj.globalIdx);
        }
        return;
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [
    isPlaying,
    isPaused,
    isScreenComplete,
    isGameOver,
    activeCharObj,
    activeLeftX,
    speedPxPerSec,
    onGroundMiss,
    onGameOver
  ]);

  const isErrorFlash = errorFlashIndex === cursorIndex && !isScreenComplete;
  const isDangerOrError = isErrorFlash || dangerActive || groundFlash;

  return (
    <div
      role="region"
      aria-label="Falling letters catch game"
      style={{
        width: Math.round(FALLING_STAGE_WIDTH * scale),
        height: Math.round(FALLING_STAGE_HEIGHT * scale)
      }}
      data-high-contrast={highContrast ? 'true' : undefined}
      className="kc-falling-stage relative mx-auto overflow-visible my-0.5"
    >
      <div
        style={{
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          width: FALLING_STAGE_WIDTH,
          height: FALLING_STAGE_HEIGHT,
          ...fontFamilyStyle
        }}
        className="relative overflow-visible"
      >
        {/* Top 3 Approaching Horizontal Track Lanes (matching reference visual language) */}
        {WAITING_LANE_Y.map((laneTop, idx) => (
          <div
            key={idx}
            style={{ top: laneTop, height: WAITING_LANE_HEIGHT }}
            className={`kc-game-lane absolute left-0 right-0 rounded-xl transition-colors ${
              highContrast
                ? 'bg-slate-200 border border-slate-400'
                : (isClay
                ? 'bg-white/60 border-2 border-white/75'
                : 'bg-[#f1f4f8] border border-slate-200/70')
            }`}
          />
        ))}

        {/* Lane 4 (Bottom Highlighted Active Catch / Ground Track) */}
        <div
          data-danger={isDangerOrError ? 'true' : undefined}
          style={{ top: CATCH_LANE_Y, height: CATCH_LANE_HEIGHT }}
          className={`kc-game-catch-lane absolute left-0 right-0 rounded-xl border transition-colors duration-150 ${
            isDangerOrError
              ? (isClay && !highContrast
                ? 'bg-[#FFD1DC] border-[3px] border-white/80'
                : 'bg-red-100/90 border-red-300')
              : highContrast
              ? 'bg-sky-100 border-2 border-slate-900'
              : (isClay
              ? 'bg-[#ADD8E6]/90 border-[3px] border-white/80 shadow-[inset_2px_2px_4px_rgba(0,0,0,0.06)]'
              : 'bg-[#cde6fa] border-[#b4daf8]')
          }`}
        >
          {/* Crisp bottom Ground Line threshold inside Lane 4 */}
          <div
            aria-label="Ground Line"
            className={`kc-game-ground absolute bottom-0 left-0 right-0 h-[3px] rounded-b-xl transition-colors ${
              isDangerOrError
                ? 'bg-rose-500'
                : (isClay && !highContrast
                ? 'bg-[#EC4899]/55'
                : 'bg-[#087bee]/40')
            }`}
          />
        </div>

        {/* Queued Key Tiles in Upper 3 Lanes (exact keyboard X column alignment) */}
        {!isGameOver &&
          !isScreenComplete &&
          queuedPreviewLanes.map(({ charObj, laneY, leftX }) => (
            <div
              key={charObj.globalIdx}
              style={{
                width: QUEUED_TILE_WIDTH,
                height: QUEUED_TILE_HEIGHT,
                transform: `translate3d(${leftX}px, ${laneY + 1}px, 0)`
              }}
              className={`kc-game-queued-tile pointer-events-none absolute top-0 left-0 rounded-lg border flex items-center justify-center leading-none select-none z-10 ${
                highContrast
                  ? 'bg-white border-slate-900 text-slate-950'
                  : (isClay
                  ? 'bg-[#FFFDFD] border-2 border-white/85 text-[#374151] shadow-xs'
                  : 'bg-white border-slate-300/90 text-[#1e293b] shadow-2xs')
              }`}
            >
              <span className="text-[14px] font-semibold flex items-center justify-center">
                {renderTileGlyph(charObj.char)}
              </span>
            </div>
          ))}

        {/* Vertical Light Beam streaming down from Active Falling Tile onto the Keyboard Key below */}
        {activeCharObj && !isGameOver && !isScreenComplete && (
          <div
            aria-hidden="true"
            style={{
              left: activeLeftX,
              top: CATCH_LANE_Y + 6,
              width: FALLING_TILE_WIDTH,
              height: Math.round(138)
            }}
            className={`kc-game-beam pointer-events-none absolute z-0 rounded-t-lg ${
              isDangerOrError
                ? 'bg-gradient-to-b from-rose-400/35 to-transparent'
                : (isClay && !highContrast
                ? 'bg-gradient-to-b from-[#EC4899]/32 via-[#FDBCB4]/16 to-transparent'
                : 'bg-gradient-to-b from-[#1c92e6]/34 via-[#38bdf8]/16 to-transparent')
            }`}
          />
        )}

        {/* Active Falling Target Tile inside Lane 4 (rAF physics) */}
        {activeCharObj && !isGameOver && !isScreenComplete && (
          <div
            ref={activeTileElRef}
            id={`char-cell-${activeCharObj.globalIdx}`}
            data-danger={isDangerOrError ? 'true' : undefined}
            style={{
              width: FALLING_TILE_WIDTH,
              height: FALLING_TILE_HEIGHT,
              transform: `translate3d(${activeLeftX}px, ${FALLING_START_Y}px, 0)`
            }}
            className={`kc-game-active-tile pointer-events-none absolute top-0 left-0 rounded-xl border flex flex-col items-center justify-center leading-none select-none z-20 ${
              isDangerOrError
                ? (isClay && !highContrast
                  ? 'bg-[#FDA4AF] border-[3px] border-white/85 text-[#881337] shadow-md'
                  : 'bg-red-500 border-red-600 text-white shadow-md')
                : (isClay && !highContrast
                ? 'bg-[#FDBCB4] border-[3px] border-white/90 text-[#1F2937] shadow-[inset_-2px_-2px_4px_rgba(0,0,0,0.08),5px_5px_12px_rgba(0,0,0,0.16)]'
                : 'bg-[#1c92e6] border-[#0c7bd1] text-white shadow-[0_4px_14px_rgba(28,146,230,0.35)]')
            }`}
          >
            <span className="text-[18px] font-bold leading-none flex items-center justify-center">
              {renderTileGlyph(activeCharObj.char)}
            </span>
            {(activeCharObj.char === ' ' || activeCharObj.char === '\n') && (
              <span className="text-[6.5px] font-extrabold uppercase mt-0.5 opacity-95">
                {activeCharObj.char === ' ' ? 'space' : 'enter'}
              </span>
            )}
          </div>
        )}

        {/* Inline Game-Over Retry Card */}
        {isGameOver && (
          <div className="kc-game-over absolute inset-0 z-30 rounded-2xl flex flex-col items-center justify-center bg-slate-950/75 backdrop-blur-sm text-white px-4 text-center animate-fadeIn">
            <div className="text-sm font-extrabold mb-1">Shields Down!</div>
            <p className="text-xs text-slate-200 mb-3">
              Score: <strong className="kc-game-result-score text-[#00F0FF]">{score}</strong> • Caught{' '}
              <strong>{caughtCount}</strong> • Best Combo <strong>{bestCombo}x</strong>
            </p>
            <button
              type="button"
              onClick={onRetryGame}
              className="kc-game-retry inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#00F0FF] to-[#087BFF] text-slate-950 text-xs font-extrabold shadow-md hover:brightness-110 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Play Again</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default FallingGameStage;
