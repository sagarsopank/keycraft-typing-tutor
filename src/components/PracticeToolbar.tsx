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

  const pillClass =
    'kc-toolbar-control flex items-center gap-2 min-h-10 px-3.5 py-2 rounded-lg font-medium text-xs sm:text-sm focus:outline-none';

  const dropdownCardClass = 'kc-toolbar-menu z-40 p-1.5 animate-fadeIn';

  const dropdownHeaderClass = 'kc-toolbar-menu-heading px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider border-b';

  const getOptionClass = (isActive: boolean) =>
    `kc-toolbar-option ${isActive ? 'is-selected' : ''}`;

  const iconPrimaryClass = 'kc-toolbar-accent w-4 h-4 shrink-0';
  const iconMutedClass = 'kc-toolbar-muted w-4 h-4 shrink-0';
  const chevronClass = 'kc-toolbar-muted w-3.5 h-3.5 shrink-0';
  const checkClass = 'kc-toolbar-accent w-3.5 h-3.5 shrink-0';
  const subtitleClass = 'kc-toolbar-muted';

  return (
    <div
      data-toolbar="true"
      className="kc-practice-toolbar w-full max-w-[820px] flex flex-wrap items-center justify-between gap-2 px-1 py-1.5 mb-1 select-none"
    >
      {/* Left: Lesson Selector + 10-Level Selector */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Lesson Selector Pill */}
        <div className="relative" ref={lessonRef}>
          <button
            type="button"
            onClick={() => setIsLessonMenuOpen(!isLessonMenuOpen)}
            className={pillClass}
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
                className="kc-toolbar-divider p-1 border-t mt-1"
              >
                <button
                  type="button"
                  onClick={() => {
                    setIsLessonMenuOpen(false);
                    onOpenLessonsModal();
                  }}
                  className="kc-toolbar-accent w-full text-center py-1.5 text-xs font-semibold hover:underline"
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
            className={pillClass}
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
                    <div className="flex items-center gap-1.5">
                      <span>
                        Level {lvl.levelNumber} — {lvl.title}
                      </span>
                    </div>
                    <div className={`text-[10px] font-medium ${subtitleClass}`}>
                      {lvl.stepLabel} • {lvl.style === 'falling-game' ? 'Falling Game' : 'Key Tiles'} • 90s+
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
            className={pillClass}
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
                  className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between transition ${getOptionClass(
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
            className={pillClass}
          >
            <Keyboard className={iconMutedClass} />
            <span>Mode: {formatModeLabel(practiceMode)}</span>
            <ChevronDown className={chevronClass} />
          </button>

          {isModeMenuOpen && (
            <div className={`absolute right-0 top-full mt-2 w-60 ${dropdownCardClass}`}>
              <div className={dropdownHeaderClass}>Practice Behavior</div>
              {[
                { id: 'normal', label: 'Normal', desc: 'Follows your Stop-on-Error setting' },
                { id: 'strict', label: 'Strict', desc: 'Must fix every error before advancing' },
                { id: 'speed', label: 'Speed Rush', desc: 'Cursor advances continuously on errors' }
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    onSelectMode(m.id as PracticeMode);
                    setIsModeMenuOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 transition ${getOptionClass(
                    practiceMode === m.id
                  )}`}
                >
                  <div>
                    <div>{m.label}</div>
                    <div className={`text-[10px] font-medium ${subtitleClass}`}>{m.desc}</div>
                  </div>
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
