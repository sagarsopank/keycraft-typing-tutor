import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CharacterStatus,
  FlatChar,
  FontSizePreference,
  LevelDisplayStyle
} from '../types';
import { getKeyInfoForChar } from '../data/keyboard';

interface TypingDisplayProps {
  flatChars: FlatChar[];
  charStates: Record<number, CharacterStatus>;
  cursorIndex: number;
  errorFlashIndex: number | null;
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
  highContrast: boolean;
  dyslexicFont: boolean;
  isFocused: boolean;
  onFocusClick: () => void;
}

const TILES_PER_ROW = 8;
const LANE_TOP_Y = [3, 59, 115, 171];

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
  flatChars,
  charStates,
  cursorIndex,
  errorFlashIndex,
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
  highContrast,
  dyslexicFont,
  isFocused,
  onFocusClick
}) => {
  const [scale, setScale] = useState(1);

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

  // 4-lane column-drop queue (top lane = +3, bottom active lane = current)
  const laneOffsets = [3, 2, 1, 0];
  const visibleDropTiles = laneOffsets
    .map((offset) => {
      const idx = cursorIndex + offset;
      const charObj = flatChars[idx];
      if (!charObj) return null;
      return {
        charObj,
        laneIdx: 3 - offset,
        isActive: offset === 0 && !isScreenComplete
      };
    })
    .filter(
      (item): item is { charObj: FlatChar; laneIdx: number; isActive: boolean } => item !== null
    );
  const isActiveError = errorFlashIndex === cursorIndex && !isScreenComplete;

  const fontFamilyStyle = dyslexicFont
    ? { fontFamily: '"Comic Sans MS", "Chalkboard SE", "Trebuchet MS", sans-serif' }
    : { fontFamily: '"Plus Jakarta Sans", "JetBrains Mono", system-ui, sans-serif' };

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
      tabIndex={0}
      className={`relative w-full max-w-[820px] rounded-[28px] transition-all duration-150 pt-3.5 pb-4 px-4 sm:px-8 mb-3 cursor-text outline-none select-none ${
        highContrast
          ? 'bg-white border-2 border-slate-900 shadow-md'
          : 'bg-white/85 backdrop-blur-2xl border border-white/95 shadow-[0_14px_36px_rgba(15,70,140,0.08),inset_0_1px_2px_rgba(255,255,255,0.95)]'
      } ${!isFocused && !isScreenComplete ? 'ring-2 ring-amber-400/50' : 'focus:ring-2 focus:ring-[#168bff]/40'}`}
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

      {/* Top Metadata Row: Lesson/Level + 90s Timer */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#dceeff] text-[#087bee] border border-[#b4dbff] shrink-0">
            Level {levelNumber} / {totalLevels}
          </span>
          <span className="text-xs font-bold text-[#15345C] truncate">{lessonTitle}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            title="Level time progress (minimum 90s per level)"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#15345C] bg-[#eef4fb] px-3 py-1 rounded-full border border-white/90"
          >
            <Clock className="w-3.5 h-3.5 text-[#087bee]" />
            <span className="font-mono">
              {formatClock(elapsedSeconds)}
              {targetSeconds > 0 ? ` / ${formatClock(targetSeconds)}` : ''}
            </span>
          </span>
          {displayStyle === 'tiles' && (
            <span className="hidden sm:inline-block text-[11px] font-bold text-[#71839d] bg-[#f1f5f9] px-2.5 py-1 rounded-full">
              Set {currentChunkDisplay} / {totalChunks}
            </span>
          )}
        </div>
      </div>

      {/* STYLE 1: 8-TILE HORIZONTAL CARD STRIP (Screenshots 1 & 2) */}
      {displayStyle === 'tiles' && (
        <div
          className="flex items-center justify-center gap-1.5 sm:gap-2.5 py-3 sm:py-4 min-h-[104px]"
          style={fontFamilyStyle}
        >
          {activeTiles.map((tile) => {
            const status = charStates[tile.globalIdx];
            const isCurrent = tile.globalIdx === cursorIndex && !isScreenComplete;
            const isErrorFlash = errorFlashIndex === tile.globalIdx;
            const isSpace = tile.char === ' ';
            const isEnter = tile.char === '\n';

            let tileStyle =
              'bg-white border-slate-200/90 text-[#1e293b] shadow-[0_2px_6px_rgba(15,23,42,0.04)]';

            if (isCurrent) {
              if (isErrorFlash) {
                tileStyle =
                  'bg-red-500 border-red-600 text-white shadow-[0_6px_16px_rgba(239,68,68,0.35)] scale-[1.03]';
              } else {
                tileStyle =
                  'bg-[#1c92e6] border-[#0c7bd1] text-white shadow-[0_6px_18px_rgba(28,146,230,0.35)] scale-[1.03]';
              }
            } else if (status === 'correct' || status === 'corrected') {
              tileStyle = 'bg-emerald-50 border-emerald-200 text-emerald-700';
            } else if (status === 'wrong' || status === 'error') {
              tileStyle = 'bg-red-100 border-red-300 text-red-700';
            }

            return (
              <div
                key={tile.globalIdx}
                id={`char-cell-${tile.globalIdx}`}
                aria-current={isCurrent ? 'true' : undefined}
                className={`relative w-[38px] h-[44px] sm:w-[74px] sm:h-[74px] rounded-xl border flex flex-col items-center justify-center font-medium leading-none transition-all duration-100 ${tileStyle}`}
              >
                {/* Downward caret indicator above active tile (Screenshot 1) */}
                {isCurrent && (
                  <span
                    aria-hidden="true"
                    className={`absolute -top-[8px] left-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-r-[6px] border-t-[7px] border-l-transparent border-r-transparent ${
                      isErrorFlash ? 'border-t-red-600' : 'border-t-[#5b6470]'
                    }`}
                  />
                )}

                <span className={`${tileGlyphSizeClass} select-none`}>
                  {formatTileGlyph(tile.char)}
                </span>

                {(isSpace || isEnter) && (
                  <span
                    className={`text-[8px] sm:text-[10px] font-bold uppercase tracking-wider mt-0.5 ${
                      isCurrent ? 'text-white/90' : 'text-slate-400'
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

      {/* STYLE 2: 4-LANE COLUMN-ALIGNED KEY DROP (Screenshot 3) */}
      {displayStyle === 'column-drop' && (
        <div
          style={{
            width: Math.round(744 * scale),
            height: Math.round(216 * scale)
          }}
          className="relative mx-auto overflow-visible my-1"
        >
          <div
            style={{
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
              width: 744,
              height: 216,
              ...fontFamilyStyle
            }}
            className="relative"
          >
            {/* Background 4 Static Horizontal Lane Tracks */}
            <div className="flex flex-col justify-between gap-[8px] w-full h-full">
              {[0, 1, 2, 3].map((laneIdx) => {
                const isBottomLane = laneIdx === 3;
                return (
                  <div
                    key={laneIdx}
                    className={`w-full h-[48px] rounded-xl transition-colors duration-150 ${
                      isBottomLane
                        ? isActiveError
                          ? 'bg-red-100/90 border border-red-300'
                          : 'bg-[#cde6fa] border border-[#b4daf8]'
                        : 'bg-[#eff2f5] border border-slate-200/70'
                    }`}
                  />
                );
              })}
            </div>

            {/* Animated Falling Key Tiles Layer (keyed by globalIdx so tiles fall down row-by-row) */}
            <div className="pointer-events-none absolute inset-0 overflow-visible">
              <AnimatePresence initial={false} key={`${lessonTitle}-${levelNumber}`}>
                {visibleDropTiles.map(({ charObj, laneIdx, isActive }) => {
                  const isErrorFlash = isActive && isActiveError;
                  const keyInfo = getKeyInfoForChar(charObj.char);
                  const tileCenterX = keyInfo?.targetKey?.x ?? 372;
                  const targetY = LANE_TOP_Y[laneIdx] ?? 171;

                  return (
                    <motion.div
                      key={charObj.globalIdx}
                      id={isActive ? `char-cell-${charObj.globalIdx}` : undefined}
                      initial={{ opacity: 0, y: -32, scale: 0.92 }}
                      animate={{
                        opacity: 1,
                        y: targetY,
                        scale: isActive ? 1.04 : 1,
                        x: isErrorFlash ? [0, -5, 5, -3, 3, 0] : 0
                      }}
                      exit={{
                        opacity: 0,
                        y: 204,
                        scale: 0.85,
                        transition: { duration: 0.14, ease: 'easeIn' }
                      }}
                      transition={{
                        y: { type: 'spring', stiffness: 520, damping: 36, mass: 0.8 },
                        opacity: { duration: 0.16 },
                        scale: { type: 'spring', stiffness: 520, damping: 36 },
                        x: { duration: 0.22, ease: 'easeInOut' }
                      }}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: tileCenterX - 23
                      }}
                      className={`w-[46px] h-[42px] rounded-xl border flex flex-col items-center justify-center leading-none transition-colors duration-150 ${
                        isActive
                          ? isErrorFlash
                            ? 'bg-red-500 border-red-600 text-white shadow-[0_4px_14px_rgba(239,68,68,0.35)] z-20'
                            : 'bg-[#1c92e6] border-[#0c7bd1] text-white shadow-[0_4px_14px_rgba(28,146,230,0.35)] z-20'
                          : 'bg-white border-slate-300/90 text-[#1e293b] shadow-2xs z-10'
                      }`}
                    >
                      <span className="text-[20px] font-semibold">
                        {formatTileGlyph(charObj.char)}
                      </span>
                      {(charObj.char === ' ' || charObj.char === '\n') && (
                        <span
                          className={`text-[7px] font-bold uppercase leading-none ${
                            isActive ? 'text-white/90' : 'text-slate-400'
                          }`}
                        >
                          {charObj.char === ' ' ? 'space' : 'enter'}
                        </span>
                      )}

                      {/* Translucent vertical column beam connecting active tile to keyboard key below */}
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute top-full left-1/2 -translate-x-1/2 w-[42px] h-[38px] ${
                            isErrorFlash
                              ? 'bg-gradient-to-b from-red-400/25 to-transparent'
                              : 'bg-gradient-to-b from-[#1c92e6]/25 to-transparent'
                          }`}
                        />
                      )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Progress Bar */}
      <div className="w-full mt-3 pt-1">
        <div
          className="w-full h-1.5 bg-[#e6edf6] rounded-full overflow-hidden"
          role="progressbar"
          aria-valuenow={Math.round(progressPercent)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-gradient-to-r from-[#087bee] to-[#168bff] rounded-full transition-all duration-150"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    </div>
  );
};
