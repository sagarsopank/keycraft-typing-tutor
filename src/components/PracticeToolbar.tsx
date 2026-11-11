import React, { useState, useRef, useEffect } from 'react';
import {
  FileText,
  Layers,
  Clock,
  Keyboard,
  ChevronDown,
  Check
} from 'lucide-react';
import { Lesson, PracticeMode, TimeLimit } from '../types';
import { useTheme } from '../context/ThemeContext';

interface PracticeToolbarProps {
  currentLesson: Lesson;
  lessons: Lesson[];
  currentLessonIdx: number;
  currentLevelIdx: number;
  timeLimit: TimeLimit;
  practiceMode: PracticeMode;
  onSelectLesson: (lessonIdx: number, levelIdx?: number) => void;
  onSelectLevel: (levelIdx: number) => void;
  onSelectTimeLimit: (limit: TimeLimit) => void;
  onSelectMode: (mode: PracticeMode) => void;
  onOpenLessonsModal: () => void;
  onMenuOpenChange?: (isOpen: boolean) => void;
}

export const PracticeToolbar: React.FC<PracticeToolbarProps> = ({
  currentLesson,
  lessons,
  currentLessonIdx,
  currentLevelIdx,
  timeLimit,
  practiceMode,
  onSelectLesson,
  onSelectLevel,
  onSelectTimeLimit,
  onSelectMode,
  onOpenLessonsModal,
  onMenuOpenChange
}) => {
  const { isDarkNeon, isClay } = useTheme();
  const [isLessonMenuOpen, setIsLessonMenuOpen] = useState(false);
  const [isLevelMenuOpen, setIsLevelMenuOpen] = useState(false);
  const [isTimeMenuOpen, setIsTimeMenuOpen] = useState(false);
  const [isModeMenuOpen, setIsModeMenuOpen] = useState(false);

  const lessonRef = useRef<HTMLDivElement>(null);
  const levelRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef<HTMLDivElement>(null);

  const isAnyMenuOpen =
    isLessonMenuOpen || isLevelMenuOpen || isTimeMenuOpen || isModeMenuOpen;

  useEffect(() => {
    onMenuOpenChange?.(isAnyMenuOpen);
  }, [isAnyMenuOpen, onMenuOpenChange]);

  // Close dropdowns on outside click or Escape
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (lessonRef.current && !lessonRef.current.contains(e.target as Node)) {
        setIsLessonMenuOpen(false);
      }
      if (levelRef.current && !levelRef.current.contains(e.target as Node)) {
        setIsLevelMenuOpen(false);
      }
      if (timeRef.current && !timeRef.current.contains(e.target as Node)) {
        setIsTimeMenuOpen(false);
      }
      if (modeRef.current && !modeRef.current.contains(e.target as Node)) {
        setIsModeMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsLessonMenuOpen(false);
        setIsLevelMenuOpen(false);
        setIsTimeMenuOpen(false);
        setIsModeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const formatTimeLabel = (limit: TimeLimit) => {
    if (limit === 0) return 'Min 90s (Open)';
    const mins = Math.floor(limit / 60);
    const secs = limit % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatModeLabel = (mode: PracticeMode) => {
    if (mode === 'strict') return 'Strict';
    if (mode === 'speed') return 'Speed Rush';
    return 'Normal';
  };

  const levels = currentLesson.levels || [];
  const activeLevel = levels[currentLevelIdx] || levels[0];

  const getPillClass = (clayBgClass: string) =>
    isDarkNeon
      ? 'flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#07132B]/90 backdrop-blur-xl border border-[rgba(0,190,255,0.28)] shadow-[0_6px_18px_rgba(2,8,28,0.5),0_0_14px_rgba(0,184,255,0.12)] hover:border-[#00F0FF]/60 hover:shadow-[0_0_20px_rgba(0,240,255,0.22)] text-white font-semibold text-xs sm:text-sm transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00F0FF]'
      : isClay
      ? `clay-pill-press flex items-center gap-2 px-3.5 py-2 rounded-2xl ${clayBgClass} border-[3px] border-white/75 shadow-[inset_-3px_-3px_6px_rgba(0,0,0,0.08),5px_5px_12px_rgba(0,0,0,0.12)] text-[#1F2937] font-bold text-xs sm:text-sm`
      : 'flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/85 backdrop-blur-xl border border-white/95 shadow-[0_4px_16px_rgba(8,123,238,0.08)] hover:shadow-[0_6px_20px_rgba(8,123,238,0.14)] text-[#15345C] font-semibold text-xs sm:text-sm transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#168bff]';

  const dropdownCardClass = isDarkNeon
    ? 'bg-[#0B1835]/95 backdrop-blur-2xl rounded-2xl shadow-[0_20px_48px_rgba(2,6,23,0.85),0_0_24px_rgba(0,184,255,0.18)] border border-[rgba(0,190,255,0.3)] z-40 p-1.5 animate-scaleUp text-white'
    : isClay
    ? 'bg-[#E6E6FA] rounded-3xl border-[4px] border-white/65 shadow-[inset_-4px_-4px_8px_rgba(0,0,0,0.1),8px_8px_18px_rgba(0,0,0,0.16)] z-40 p-2 animate-scaleUp text-[#374151]'
    : 'bg-white/95 backdrop-blur-2xl rounded-2xl shadow-[0_16px_36px_rgba(8,37,75,0.16)] border border-white/90 z-40 p-1.5 animate-fadeIn text-[#15345C]';

  const dropdownHeaderClass = isDarkNeon
    ? 'px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#9FB2D0] border-b border-[#00B8FF]/15'
    : isClay
    ? 'px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#4B5563] border-b border-[#6D28D9]/15 mb-1'
    : 'px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#71839d] border-b border-slate-100';

  const getOptionClass = (isActive: boolean) =>
    isDarkNeon
      ? isActive
        ? 'bg-[#00B8FF]/20 text-[#00F0FF] border border-[#00F0FF]/35'
        : 'text-white hover:bg-white/5 border border-transparent'
      : isClay
      ? isActive
        ? 'bg-[#FDBCB4] text-[#1F2937] font-bold border-2 border-white/80 shadow-[inset_-2px_-2px_4px_rgba(0,0,0,0.08),3px_3px_8px_rgba(0,0,0,0.1)]'
        : 'text-[#374151] hover:bg-[#ADD8E6]/55 border-2 border-transparent font-semibold'
      : isActive
      ? 'bg-[#dceeff] text-[#087bee]'
      : 'text-[#15345c] hover:bg-slate-50';

  const iconPrimaryClass = isDarkNeon
    ? 'w-4 h-4 text-[#00F0FF]'
    : isClay
    ? 'w-4 h-4 text-[#6D28D9]'
    : 'w-4 h-4 text-[#087bee]';
  const iconMutedClass = isDarkNeon
    ? 'w-4 h-4 text-[#00B8FF]'
    : isClay
    ? 'w-4 h-4 text-[#374151]'
    : 'w-4 h-4 text-[#71839d]';
  const chevronClass = isDarkNeon
    ? 'w-3.5 h-3.5 text-[#9FB2D0]'
    : isClay
    ? 'w-3.5 h-3.5 text-[#374151]'
    : 'w-3.5 h-3.5 text-[#71839d]';
  const checkClass = isDarkNeon
    ? 'w-3.5 h-3.5 text-[#00F0FF] shrink-0'
    : isClay
    ? 'w-3.5 h-3.5 text-[#065F46] shrink-0'
    : 'w-3.5 h-3.5 text-[#087bee] shrink-0';
  const subtitleClass = isDarkNeon
    ? 'text-[#9FB2D0]'
    : isClay
    ? 'text-[#4B5563]'
    : 'text-[#71839d]';

  return (
    <div
      data-toolbar="true"
      className="w-full max-w-[820px] flex flex-wrap items-center justify-between gap-2.5 px-1 py-2.5 mb-1.5 select-none"
    >
      {/* Left: Lesson Selector + 10-Level Selector */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Lesson Selector Pill */}
        <div className="relative" ref={lessonRef}>
          <button
            type="button"
            onClick={() => setIsLessonMenuOpen(!isLessonMenuOpen)}
            className={getPillClass('bg-[#E6E6FA]')}
          >
            <FileText className={iconPrimaryClass} />
            <span>
              {currentLesson.id === 999
                ? 'Custom – Weak Keys'
                : `${currentLesson.id}. ${currentLesson.title}`}
            </span>
            <ChevronDown className={chevronClass} />
          </button>

          {isLessonMenuOpen && (
            <div className={`absolute left-0 top-full mt-2 w-72 max-h-80 overflow-y-auto ${dropdownCardClass}`}>
              <div className={dropdownHeaderClass}>
                Learn the Keys 1 ({lessons.length} Lessons)
              </div>
              {lessons.map((lessonItem, idx) => {
                const isCustom = lessonItem.id === 999;
                return (
                  <button
                    key={lessonItem.id}
                    type="button"
                    onClick={() => {
                      onSelectLesson(idx, 0);
                      setIsLessonMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition ${getOptionClass(
                      idx === currentLessonIdx
                    )}`}
                  >
                    <div className="truncate pr-2">
                      <div className="truncate">
                        {isCustom ? lessonItem.title : `${lessonItem.id}. ${lessonItem.title}`}
                      </div>
                      <div className={`text-[10px] font-medium ${subtitleClass}`}>
                        {lessonItem.section} • {lessonItem.levels.length} Levels
                      </div>
                    </div>
                    {idx === currentLessonIdx && <Check className={checkClass} />}
                  </button>
                );
              })}
              <div
                className={`p-1 border-t mt-1 ${
                  isDarkNeon
                    ? 'border-[#00B8FF]/15'
                    : isClay
                    ? 'border-[#6D28D9]/15'
                    : 'border-slate-100'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setIsLessonMenuOpen(false);
                    onOpenLessonsModal();
                  }}
                  className={`w-full text-center py-1.5 text-xs font-bold hover:underline ${
                    isDarkNeon ? 'text-[#00F0FF]' : isClay ? 'text-[#6D28D9]' : 'text-[#087bee]'
                  }`}
                >
                  View All Sections & Levels →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Level (1..10) Selector Pill */}
        <div className="relative" ref={levelRef}>
          <button
            type="button"
            onClick={() => setIsLevelMenuOpen(!isLevelMenuOpen)}
            className={getPillClass('bg-[#ADD8E6]')}
          >
            <Layers className={iconPrimaryClass} />
            <span>
              Level {activeLevel?.levelNumber ?? currentLevelIdx + 1} / {levels.length}
            </span>
            <ChevronDown className={chevronClass} />
          </button>

          {isLevelMenuOpen && (
            <div className={`absolute left-0 top-full mt-2 w-64 max-h-72 overflow-y-auto ${dropdownCardClass}`}>
              <div className={dropdownHeaderClass}>
                Select Level (90s+ each)
              </div>
              {levels.map((lvl, idx) => (
                <button
                  key={lvl.levelNumber}
                  type="button"
                  onClick={() => {
                    onSelectLevel(idx);
                    setIsLevelMenuOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition ${getOptionClass(
                    idx === currentLevelIdx
                  )}`}
                >
                  <div className="truncate pr-2">
                    <div>
                      Level {lvl.levelNumber} — {lvl.title}
                    </div>
                    <div className={`text-[10px] font-medium ${subtitleClass}`}>
                      {lvl.style === 'column-drop' ? 'Column Drop Lanes' : 'Key Tile Strip'} • 90s+
                    </div>
                  </div>
                  {idx === currentLevelIdx && <Check className={checkClass} />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: Time & Mode Dropdown Pills */}
      <div className="flex items-center gap-2">
        {/* Time Selector */}
        <div className="relative" ref={timeRef}>
          <button
            type="button"
            onClick={() => setIsTimeMenuOpen(!isTimeMenuOpen)}
            className={getPillClass('bg-[#B5EAD7]')}
          >
            <Clock className={iconMutedClass} />
            <span>Time: {formatTimeLabel(timeLimit)}</span>
            <ChevronDown className={chevronClass} />
          </button>

          {isTimeMenuOpen && (
            <div className={`absolute right-0 top-full mt-2 w-44 ${dropdownCardClass}`}>
              {[90, 120, 180, 0].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => {
                    onSelectTimeLimit(sec as TimeLimit);
                    setIsTimeMenuOpen(false);
                  }}
                  className={`w-full text-left px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center justify-between transition ${getOptionClass(
                    timeLimit === sec
                  )}`}
                >
                  <span>{formatTimeLabel(sec as TimeLimit)}</span>
                  {timeLimit === sec && <Check className={checkClass} />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Mode Selector */}
        <div className="relative" ref={modeRef}>
          <button
            type="button"
            onClick={() => setIsModeMenuOpen(!isModeMenuOpen)}
            className={getPillClass('bg-[#FFD1DC]')}
          >
            <Keyboard className={iconMutedClass} />
            <span>Mode: {formatModeLabel(practiceMode)}</span>
            <ChevronDown className={chevronClass} />
          </button>

          {isModeMenuOpen && (
            <div className={`absolute right-0 top-full mt-2 w-44 ${dropdownCardClass}`}>
              {[
                { id: 'normal', label: 'Normal' },
                { id: 'strict', label: 'Strict (Require Key)' },
                { id: 'speed', label: 'Speed Rush' }
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    onSelectMode(m.id as PracticeMode);
                    setIsModeMenuOpen(false);
                  }}
                  className={`w-full text-left px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center justify-between transition ${getOptionClass(
                    practiceMode === m.id
                  )}`}
                >
                  <span>{m.label}</span>
                  {practiceMode === m.id && <Check className={checkClass} />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
