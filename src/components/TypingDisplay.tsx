import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { Clock, Flame, Shield } from 'lucide-react';
import {
  CharacterStatus,
  FlatChar,
  FontFamilyPreference,
  FontSizePreference,
  LessonLevel,
  LevelDisplayStyle
} from '../types';
import { useTheme } from '../context/ThemeContext';
import { resolveLessonFontStyle } from '../utils/fontLoader';
import type { FallingHudSnapshot } from './FallingGameStage';
import { FALLING_INITIAL_SHIELDS, FALLING_STAGE_HEIGHT } from '../utils/fallingGameLogic';

const FallingGameStage = React.lazy(() => import('./FallingGameStage'));

interface TypingDisplayProps {
  lessonId: number;
  currentLevel: LessonLevel;
  flatChars: FlatChar[];
  charStates: Record<number, CharacterStatus>;
  cursorIndex: number;
  errorFlashIndex: number | null;
  isPlaying: boolean;
  isScreenComplete: boolean;
  activeCharObj: FlatChar | null;
  displayStyle: LevelDisplayStyle;
  lessonTitle: string;
  levelNumber: number;
  totalLevels: number;
  elapsedSeconds: number;
  minDurationSeconds: number;
  timeLimit: number;
  fontSize: FontSizePreference;
  fontFamily: FontFamilyPreference;
  highContrast: boolean;
  dyslexicFont: boolean;
  isFocused: boolean;
  isPaused?: boolean;
  isGameOver?: boolean;
  onFocusClick: () => void;
  onGroundMiss: (expectedChar: string, targetGlobalIdx: number) => void;
  onGameOver: () => void;
  onRetryGame: () => void;
}

const TILES_PER_ROW = 8;

function formatTileGlyph(char: string): string {
  if (char === ' ') return '␣';
  if (char === '\n') return '↵';
  return char;
}

function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export const TypingDisplay: React.FC<TypingDisplayProps> = ({
  lessonId,
  flatChars,
  charStates,
  cursorIndex,
  errorFlashIndex,
  isPlaying,
  isScreenComplete,
  activeCharObj,
  displayStyle,
  lessonTitle,
  levelNumber,
  totalLevels,
  elapsedSeconds,
  minDurationSeconds,
  timeLimit,
  fontSize,
  fontFamily,
  highContrast,
  dyslexicFont,
  isFocused,
  isPaused = false,
  isGameOver = false,
  onFocusClick,
  onGroundMiss,
  onGameOver,
  onRetryGame
}) => {
  const { isClay } = useTheme();
  const [scale, setScale] = useState(1);
  const [fallingHud, setFallingHud] = useState<FallingHudSnapshot>({
    score: 0,
    combo: 0,
    shields: FALLING_INITIAL_SHIELDS,
    caughtCount: 0,
    isGameOver: false
  });

  const handleHudUpdate = useCallback((hud: FallingHudSnapshot) => {
    setFallingHud(hud);
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (typeof window === 'undefined') return;
      const width = window.innerWidth;
      if (width < 780) {
        setScale(Math.min(1, Math.max(0.32, (width - 32) / 744)));
      } else {
        setScale(1);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const targetSeconds = Math.max(minDurationSeconds, timeLimit > 0 ? timeLimit : 0);
  const timeProgress = targetSeconds > 0 ? Math.min(100, (elapsedSeconds / targetSeconds) * 100) : 0;
  const charProgress = flatChars.length > 0 ? Math.min(100, (cursorIndex / flatChars.length) * 100) : 0;
  const progressPercent = targetSeconds > 0 ? Math.min(100, Math.max(timeProgress, charProgress * 0.25)) : charProgress;

  // 8-tile row chunk calculation
  const safeIdx = Math.min(cursorIndex, Math.max(0, flatChars.length - 1));
  const chunkStart = Math.floor(safeIdx / TILES_PER_ROW) * TILES_PER_ROW;
  const activeTiles = flatChars.slice(chunkStart, chunkStart + TILES_PER_ROW);
  const totalChunks = Math.max(1, Math.ceil(flatChars.length / TILES_PER_ROW));
  const currentChunkDisplay = Math.min(totalChunks, Math.floor(safeIdx / TILES_PER_ROW) + 1);

  const fontFamilyStyle = resolveLessonFontStyle(fontFamily, dyslexicFont);

  const tileGlyphSizeClass =
    fontSize === 'small'
      ? 'text-[22px] sm:text-[26px]'
      : fontSize === 'standard'
      ? 'text-[26px] sm:text-[30px]'
      : fontSize === 'large'
      ? 'text-[28px] sm:text-[34px]'
      : 'text-[30px] sm:text-[38px]';

  return (
    <div
      onClick={onFocusClick}
      role="region"
      aria-label="Typing Practice Area"
      data-high-contrast={highContrast ? 'true' : undefined}
      data-paused={!isFocused || isPaused ? 'true' : undefined}
      tabIndex={0}
      className={`kc-typing-display relative w-full max-w-[820px] rounded-[28px] transition-all duration-150 ${
        displayStyle === 'falling-game' ? 'z-10 pt-2.5 pb-2.5' : 'pt-3 pb-3.5'
      } px-4 sm:px-8 mb-2 cursor-text outline-none select-none ${
        highContrast
          ? 'bg-white border-2 border-slate-900 shadow-md text-slate-900'
          : (isClay
          ? 'clay-card text-[#374151]'
          : 'bg-white/85 backdrop-blur-2xl border border-white/95 shadow-[0_14px_36px_rgba(15,70,140,0.08),inset_0_1px_2px_rgba(255,255,255,0.95)]')
      } ${
        (!isFocused || isPaused) && !isScreenComplete && !isGameOver
          ? (isClay
            ? 'ring-3 ring-[#6D28D9]/55'
            : 'ring-2 ring-amber-400/50')
          : (isClay
          ? 'focus:ring-3 focus:ring-[#6D28D9]'
          : 'focus:ring-2 focus:ring-[#168bff]/40')
      }`}
    >
      {/* Screen reader live announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {!isScreenComplete && activeCharObj
          ? `Current character: ${
              activeCharObj.char === ' '
                ? 'Space'
                : activeCharObj.char === '\n'
                ? 'Enter'
                : activeCharObj.char
            }, position ${activeCharObj.globalIdx + 1}`
          : 'Drill completed'}
      </div>

      {/* Top Metadata Row: Clean Lesson/Level + Game HUD (if Play) + Timer + Set */}
      <div className={`flex flex-wrap items-center justify-between gap-2 ${displayStyle === 'falling-game' ? 'mb-1.5' : 'mb-2.5'}`}>
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span
            className={`kc-practice-label text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border shrink-0 ${
              (isClay && !highContrast
                ? 'bg-[#ADD8E6] text-[#1F2937] border-2 border-white/75 shadow-[inset_-2px_-2px_4px_rgba(0,0,0,0.08),3px_3px_6px_rgba(0,0,0,0.08)]'
                : 'bg-[#dceeff] text-[#0369A1] border-[#b4dbff]')
            }`}
          >
            Level {levelNumber} / {totalLevels}
          </span>
          <span
            className={`kc-practice-lesson text-xs font-bold leading-snug ${
              (isClay && !highContrast
                ? 'text-[#1F2937]'
                : 'text-[#15345C]')
            }`}
          >
            {lessonTitle}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0 ml-auto">
          {isPaused && !isScreenComplete && !isGameOver && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onFocusClick();
              }}
              className={`kc-practice-pause text-[11px] font-bold px-2.5 py-1 rounded-full border transition cursor-pointer ${
                (isClay && !highContrast
                  ? 'bg-[#FDBCB4] text-[#5B21B6] border-2 border-white/80'
                  : 'bg-amber-100 text-amber-900 border-amber-300')
              }`}
              title="Timer paused while unfocused — click or type any key to resume"
            >
              Paused • Resume
            </button>
          )}

          {/* Compact Shields + Combo + Score Pills cleanly inline for Play rounds */}
          {displayStyle === 'falling-game' && (
            <>
              <div
                aria-label={`${fallingHud.shields} shields remaining`}
                className={`kc-game-shields inline-flex items-center gap-0.5 px-2 py-1 rounded-full border ${
                  (isClay && !highContrast
                    ? 'bg-white/75 border-2 border-white/80'
                    : 'bg-[#eef4fb] border-white/90')
                }`}
              >
                {Array.from({ length: FALLING_INITIAL_SHIELDS }).map((_, idx) => (
                  <Shield
                    key={idx}
                    data-available={idx < fallingHud.shields ? 'true' : undefined}
                    className={`w-3 h-3 ${
                      idx < fallingHud.shields
                        ? (isClay
                          ? 'text-[#EC4899] fill-[#FDBCB4]'
                          : 'text-[#0369A1] fill-[#bae6fd]')
                        : 'text-slate-300'
                    }`}
                  />
                ))}
              </div>
              {fallingHud.combo >= 2 && (
                <span
                  className={`kc-game-combo inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-extrabold font-mono ${
                    (isClay && !highContrast
                      ? 'bg-[#FDBCB4] text-[#831843] border-2 border-white/80'
                      : 'bg-amber-100 text-amber-800 border border-amber-200')
                  }`}
                >
                  <Flame className="w-3 h-3" />
                  {fallingHud.combo}x
                </span>
              )}
              <span
                className={`kc-game-score text-[11px] font-extrabold font-mono px-2.5 py-0.5 rounded-full border ${
                  (isClay && !highContrast
                    ? 'text-[#065F46] bg-[#98FF98] border-2 border-white/80'
                    : 'text-[#0369A1] bg-[#dceeff] border-[#b4dbff]')
                }`}
              >
                {fallingHud.score} PTS
              </span>
            </>
          )}

          <span
            title="Level time progress (minimum 90s per level)"
            className={`kc-practice-clock inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border ${
              (isClay && !highContrast
                ? 'text-[#1F2937] bg-[#B5EAD7] border-2 border-white/75 shadow-[inset_-2px_-2px_4px_rgba(0,0,0,0.08),3px_3px_6px_rgba(0,0,0,0.08)]'
                : 'text-[#15345C] bg-[#eef4fb] border-white/90')
            }`}
          >
            <Clock
              className={`w-3.5 h-3.5 ${
                (isClay && !highContrast
                  ? 'text-[#065F46]'
                  : 'text-[#0369A1]')
              }`}
            />
            <span className="font-mono">
              {formatClock(elapsedSeconds)}
              {targetSeconds > 0 ? ` / ${formatClock(targetSeconds)}` : ''}
            </span>
          </span>
          {displayStyle === 'tiles' && (
            <span
              className={`kc-practice-set hidden sm:inline-block text-[11px] font-bold px-2.5 py-1 rounded-full ${
                (isClay && !highContrast
                  ? 'text-[#374151] bg-white/65 border-2 border-white/80 shadow-[inset_-1px_-1px_3px_rgba(0,0,0,0.06)]'
                  : 'text-[#475569] bg-[#f1f5f9]')
              }`}
            >
              Set {currentChunkDisplay} / {totalChunks}
            </span>
          )}
        </div>
      </div>

      {/* STYLE 1: 8-TILE HORIZONTAL CARD STRIP */}
      {displayStyle === 'tiles' && (
        <div
          className="flex items-center justify-center gap-1 sm:gap-2.5 py-3 sm:py-4 min-h-[104px]"
          style={fontFamilyStyle}
        >
          {activeTiles.map((tile) => {
            const status = charStates[tile.globalIdx];
            const isCurrent = tile.globalIdx === cursorIndex && !isScreenComplete;
            const isErrorFlash = errorFlashIndex === tile.globalIdx;
            const isSpace = tile.char === ' ';
            const isEnter = tile.char === '\n';

            let tileStyle =
              (isClay && !highContrast
                ? 'bg-[#FFFDFD] border-[3px] border-white/80 text-[#374151] shadow-[inset_-3px_-3px_6px_rgba(0,0,0,0.08),6px_6px_14px_rgba(0,0,0,0.12)]'
                : 'bg-white border-slate-200/90 text-[#1e293b] shadow-[0_2px_6px_rgba(15,23,42,0.04)]');

            if (isCurrent) {
              if (isErrorFlash) {
                tileStyle =
                  (isClay && !highContrast
                    ? 'bg-[#FDA4AF] border-[3px] border-white/85 text-[#881337] shadow-[inset_-3px_-3px_6px_rgba(0,0,0,0.12),6px_6px_14px_rgba(236,72,153,0.28)] scale-[1.04]'
                    : 'bg-red-500 border-red-600 text-white shadow-[0_6px_16px_rgba(239,68,68,0.35)] scale-[1.03]');
              } else {
                tileStyle =
                  (isClay && !highContrast
                    ? 'bg-[#FDBCB4] border-[3px] border-white/85 text-[#1F2937] shadow-[inset_-3px_-3px_7px_rgba(0,0,0,0.1),8px_8px_16px_rgba(0,0,0,0.16)] scale-[1.05]'
                    : 'bg-[#1c92e6] border-[#0c7bd1] text-white shadow-[0_6px_18px_rgba(28,146,230,0.35)] scale-[1.03]');
              }
            } else if (status === 'correct' || status === 'corrected') {
              tileStyle =
                (isClay && !highContrast
                  ? 'bg-[#98FF98] border-[3px] border-white/75 text-[#065F46] shadow-[inset_-2px_-2px_5px_rgba(0,0,0,0.08),4px_4px_10px_rgba(0,0,0,0.1)]'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-700');
            } else if (status === 'wrong' || status === 'error') {
              tileStyle =
                (isClay && !highContrast
                  ? 'bg-[#FFD1DC] border-[3px] border-white/75 text-[#9F1239] shadow-[inset_-2px_-2px_5px_rgba(0,0,0,0.08)]'
                  : 'bg-red-100 border-red-300 text-red-700');
            }

            return (
              <div
                key={tile.globalIdx}
                id={`char-cell-${tile.globalIdx}`}
                aria-current={isCurrent ? 'true' : undefined}
                data-tile-state={isCurrent ? isErrorFlash ? 'error' : 'current' : status === 'correct' || status === 'corrected' ? 'correct' : status === 'wrong' || status === 'error' ? 'wrong' : 'idle'}
                className={`kc-practice-tile relative w-[35px] h-[40px] sm:w-[74px] sm:h-[74px] shrink-0 rounded-lg sm:rounded-2xl border flex flex-col items-center justify-center font-medium leading-none transition-[transform,box-shadow] duration-150 ${tileStyle}`}
              >
                {isCurrent && (
                  <span
                    aria-hidden="true"
                    className={`kc-practice-tile-arrow absolute -top-[8px] left-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-r-[6px] border-t-[7px] border-l-transparent border-r-transparent ${
                      isErrorFlash
                        ? 'border-t-rose-500'
                        : (isClay && !highContrast
                        ? 'border-t-[#6D28D9]'
                        : 'border-t-[#5b6470]')
                    }`}
                  />
                )}

                <span className={`${tileGlyphSizeClass} select-none`}>
                  {formatTileGlyph(tile.char)}
                </span>

                {(isSpace || isEnter) && (
                  <span
                    className={`kc-practice-glyph-label text-[8px] sm:text-[10px] font-bold uppercase tracking-wider mt-0.5 ${
                      isCurrent
                        ? isClay && !highContrast
                          ? 'text-[#374151]'
                          : 'text-white/95'
                        : status === 'correct' || status === 'corrected'
                        ? (isClay && !highContrast
                          ? 'text-[#065F46]'
                          : 'text-emerald-600')
                        : 'text-slate-500'
                    }`}
                  >
                    {isSpace ? 'space' : 'enter'}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* STYLE 2: 4-LANE FALLING LETTERS GAME (Lazy-loaded, reference 4-lane design) */}
      {displayStyle === 'falling-game' && (
        <Suspense
          fallback={
            <div
              style={{ width: Math.round(744 * scale), height: Math.round(FALLING_STAGE_HEIGHT * scale) }}
              className="mx-auto my-0.5 rounded-xl border kc-subpanel flex items-center justify-center text-xs font-semibold kc-muted"
            >
              Loading track...
            </div>
          }
        >
          <FallingGameStage
            flatChars={flatChars}
            charStates={charStates}
            cursorIndex={cursorIndex}
            lessonId={lessonId}
            levelNumber={levelNumber}
            isPlaying={isPlaying}
            isPaused={isPaused}
            isScreenComplete={isScreenComplete}
            errorFlashIndex={errorFlashIndex}
            scale={scale}
            highContrast={highContrast}
            
            isClay={isClay}
            fontFamilyStyle={fontFamilyStyle}
            onGroundMiss={onGroundMiss}
            onGameOver={onGameOver}
            onRetryGame={onRetryGame}
            onHudUpdate={handleHudUpdate}
          />
        </Suspense>
      )}

      {/* Bottom Progress Bar */}
      <div className={`w-full ${displayStyle === 'falling-game' ? 'mt-2' : 'mt-3 pt-1'}`}>
        <div
          className={`kc-practice-progress w-full overflow-hidden ${
            (isClay && !highContrast
              ? 'progress clay-progress'
              : 'h-1.5 rounded-full bg-[#e6edf6]')
          }`}
          role="progressbar"
          aria-valuenow={Math.round(progressPercent)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          {isClay && !highContrast ? (
            <span className="transition-all duration-200" style={{ width: `${progressPercent}%` }} />
          ) : (
            <div
              className={`h-full rounded-full transition-all duration-150 ${
                'bg-gradient-to-r from-[#087bee] to-[#168bff]'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          )}
        </div>
      </div>
    </div>
  );
};
