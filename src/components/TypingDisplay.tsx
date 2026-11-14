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
      onFocus={onFocusClick}
      role="region"
      aria-label="Typing Practice Area"
      data-high-contrast={highContrast ? 'true' : undefined}
      data-paused={!isFocused || isPaused ? 'true' : undefined}
      data-activity-input
      tabIndex={0}
      className={`kc-typing-display relative w-full max-w-[820px] rounded-xl transition-all duration-150 ${
        displayStyle === 'falling-game' ? 'z-10 pt-2.5 pb-2.5' : 'pt-3 pb-3.5'
      } px-4 sm:px-8 mb-2 cursor-text outline-none select-none ${
        (!isFocused || isPaused) && !isScreenComplete && !isGameOver
          ? 'ring-2 ring-[var(--kc-warning)]/60'
          : ''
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
              ('bg-[#dceeff] text-[#0369A1] border-[#b4dbff]')
            }`}
          >
            Level {levelNumber} / {totalLevels}
          </span>
          <span
            className={`kc-practice-lesson text-xs font-bold leading-snug ${
              ('text-[#15345C]')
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
                ('bg-amber-100 text-amber-900 border-amber-300')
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
                  ('bg-[#eef4fb] border-white/90')
                }`}
              >
                {Array.from({ length: FALLING_INITIAL_SHIELDS }).map((_, idx) => (
                  <Shield
                    key={idx}
                    data-available={idx < fallingHud.shields ? 'true' : undefined}
                    className={`w-3 h-3 ${
                      idx < fallingHud.shields
                        ? ('text-[#0369A1] fill-[#bae6fd]')
                        : 'text-slate-300'
                    }`}
                  />
                ))}
              </div>
              {fallingHud.combo >= 2 && (
                <span
                  className={`kc-game-combo inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-extrabold font-mono ${
                    ('bg-amber-100 text-amber-800 border border-amber-200')
                  }`}
                >
                  <Flame className="w-3 h-3" />
                  {fallingHud.combo}x
                </span>
              )}
              <span
                className={`kc-game-score text-[11px] font-extrabold font-mono px-2.5 py-0.5 rounded-full border ${
                  ('text-[#0369A1] bg-[#dceeff] border-[#b4dbff]')
                }`}
              >
                {fallingHud.score} PTS
              </span>
            </>
          )}

          <span
            title="Level time progress (minimum 90s per level)"
            className={`kc-practice-clock inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border ${
              ('text-[#15345C] bg-[#eef4fb] border-white/90')
            }`}
          >
            <Clock
              className={`w-3.5 h-3.5 ${
                ('text-[#0369A1]')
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
                ('text-[#475569] bg-[#f1f5f9]')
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
              'bg-card border-border text-foreground shadow-sm';

            if (isCurrent) {
              if (isErrorFlash) {
                tileStyle =
                  'bg-[var(--kc-danger)] border-[var(--kc-danger)] text-white shadow-md scale-[1.03] outline outline-2 outline-[var(--kc-danger)]';
              } else {
                tileStyle =
                  'bg-[var(--kc-accent-primary)] border-[var(--kc-accent-primary)] text-[var(--kc-on-accent)] shadow-md scale-[1.03] outline outline-2 outline-[var(--kc-on-accent)]';
              }
            } else if (status === 'correct' || status === 'corrected') {
              tileStyle =
                'bg-[var(--kc-success-soft)] border-[var(--kc-success)] text-[var(--kc-success)]';
            } else if (status === 'wrong' || status === 'error') {
              tileStyle =
                'bg-[var(--kc-danger-soft)] border-[var(--kc-danger)] text-[var(--kc-danger)] underline';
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
                        ? 'border-t-[var(--kc-danger)]'
                        : 'border-t-[var(--kc-accent-primary)]'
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
                        ? 'text-white/95'
                        : status === 'correct' || status === 'corrected'
                        ? ('text-emerald-600')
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
          className="kc-practice-progress w-full overflow-hidden h-1.5 rounded-full"
          role="progressbar"
          aria-valuenow={Math.round(progressPercent)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full transition-all duration-150"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    </div>
  );
};
