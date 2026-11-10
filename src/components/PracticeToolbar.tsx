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
            className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/85 backdrop-blur-xl border border-white/95 shadow-[0_4px_16px_rgba(8,123,238,0.08)] hover:shadow-[0_6px_20px_rgba(8,123,238,0.14)] text-[#15345C] font-semibold text-xs sm:text-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#168bff]"
          >
            <FileText className="w-4 h-4 text-[#087bee]" />
            <span>
              {currentLesson.id === 999
                ? 'Custom – Weak Keys'
                : `${currentLesson.id}. ${currentLesson.title}`}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[#71839d]" />
          </button>

          {isLessonMenuOpen && (
            <div className="absolute left-0 top-full mt-2 w-72 max-h-80 overflow-y-auto bg-white/95 backdrop-blur-2xl rounded-2xl shadow-[0_16px_36px_rgba(8,37,75,0.16)] border border-white/90 z-40 p-1.5 animate-fadeIn">
              <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#71839d] border-b border-slate-100">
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
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition ${
                      idx === currentLessonIdx
                        ? 'bg-[#dceeff] text-[#087bee]'
                        : 'text-[#15345c] hover:bg-slate-50'
                    }`}
                  >
                    <div className="truncate pr-2">
                      <div className="truncate">
                        {isCustom ? lessonItem.title : `${lessonItem.id}. ${lessonItem.title}`}
                      </div>
                      <div className="text-[10px] font-medium text-[#71839d]">
                        {lessonItem.section} • {lessonItem.levels.length} Levels
                      </div>
                    </div>
                    {idx === currentLessonIdx && <Check className="w-3.5 h-3.5 text-[#087bee] shrink-0" />}
                  </button>
                );
              })}
              <div className="p-1 border-t border-slate-100 mt-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsLessonMenuOpen(false);
                    onOpenLessonsModal();
                  }}
                  className="w-full text-center py-1.5 text-xs text-[#087bee] font-bold hover:underline"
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
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/85 backdrop-blur-xl border border-white/95 shadow-[0_4px_16px_rgba(8,123,238,0.08)] hover:shadow-[0_6px_20px_rgba(8,123,238,0.14)] text-[#15345C] font-semibold text-xs sm:text-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#168bff]"
          >
            <Layers className="w-4 h-4 text-[#087bee]" />
            <span>
              Level {activeLevel?.levelNumber ?? currentLevelIdx + 1} / {levels.length}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[#71839d]" />
          </button>

          {isLevelMenuOpen && (
            <div className="absolute left-0 top-full mt-2 w-64 max-h-72 overflow-y-auto bg-white/95 backdrop-blur-2xl rounded-2xl shadow-[0_16px_36px_rgba(8,37,75,0.16)] border border-white/90 z-40 p-1.5 animate-fadeIn">
              <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#71839d] border-b border-slate-100">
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
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition ${
                    idx === currentLevelIdx
                      ? 'bg-[#dceeff] text-[#087bee]'
                      : 'text-[#15345c] hover:bg-slate-50'
                  }`}
                >
                  <div className="truncate pr-2">
                    <div>
                      Level {lvl.levelNumber} — {lvl.title}
                    </div>
                    <div className="text-[10px] text-[#71839d] font-medium">
                      {lvl.style === 'column-drop' ? 'Column Drop Lanes' : 'Key Tile Strip'} • 90s+
                    </div>
                  </div>
                  {idx === currentLevelIdx && <Check className="w-3.5 h-3.5 text-[#087bee] shrink-0" />}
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
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/85 backdrop-blur-xl border border-white/95 shadow-[0_4px_16px_rgba(8,123,238,0.08)] hover:shadow-[0_6px_20px_rgba(8,123,238,0.14)] text-[#15345C] font-semibold text-xs sm:text-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#168bff]"
          >
            <Clock className="w-4 h-4 text-[#71839d]" />
            <span>Time: {formatTimeLabel(timeLimit)}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#71839d]" />
          </button>

          {isTimeMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-44 bg-white/95 backdrop-blur-2xl rounded-2xl shadow-[0_16px_36px_rgba(8,37,75,0.16)] border border-white/90 z-40 p-1.5 animate-fadeIn">
              {[90, 120, 180, 0].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => {
                    onSelectTimeLimit(sec as TimeLimit);
                    setIsTimeMenuOpen(false);
                  }}
                  className={`w-full text-left px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center justify-between transition ${
                    timeLimit === sec
                      ? 'bg-[#dceeff] text-[#087bee]'
                      : 'text-[#15345c] hover:bg-slate-50'
                  }`}
                >
                  <span>{formatTimeLabel(sec as TimeLimit)}</span>
                  {timeLimit === sec && <Check className="w-3.5 h-3.5 text-[#087bee]" />}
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
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/85 backdrop-blur-xl border border-white/95 shadow-[0_4px_16px_rgba(8,123,238,0.08)] hover:shadow-[0_6px_20px_rgba(8,123,238,0.14)] text-[#15345C] font-semibold text-xs sm:text-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#168bff]"
          >
            <Keyboard className="w-4 h-4 text-[#71839d]" />
            <span>Mode: {formatModeLabel(practiceMode)}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#71839d]" />
          </button>

          {isModeMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-44 bg-white/95 backdrop-blur-2xl rounded-2xl shadow-[0_16px_36px_rgba(8,37,75,0.16)] border border-white/90 z-40 p-1.5 animate-fadeIn">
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
                  className={`w-full text-left px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center justify-between transition ${
                    practiceMode === m.id
                      ? 'bg-[#dceeff] text-[#087bee]'
                      : 'text-[#15345c] hover:bg-slate-50'
                  }`}
                >
                  <span>{m.label}</span>
                  {practiceMode === m.id && <Check className="w-3.5 h-3.5 text-[#087bee]" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
