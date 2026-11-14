import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  Check
} from 'lucide-react';
import { Lesson, PracticeMode, TimeLimit } from '../types';
import { returnFocusToActiveTyping } from '../hooks/useActivityFocus';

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
    return () => onMenuOpenChange?.(false);
  }, [isAnyMenuOpen, onMenuOpenChange]);

  // Close dropdowns on outside click or Escape
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      let closedAny = false;
      if (lessonRef.current && !lessonRef.current.contains(e.target as Node)) {
        if (isLessonMenuOpen) { setIsLessonMenuOpen(false); closedAny = true; }
      }
      if (levelRef.current && !levelRef.current.contains(e.target as Node)) {
        if (isLevelMenuOpen) { setIsLevelMenuOpen(false); closedAny = true; }
      }
      if (timeRef.current && !timeRef.current.contains(e.target as Node)) {
        if (isTimeMenuOpen) { setIsTimeMenuOpen(false); closedAny = true; }
      }
      if (modeRef.current && !modeRef.current.contains(e.target as Node)) {
        if (isModeMenuOpen) { setIsModeMenuOpen(false); closedAny = true; }
      }
      if (closedAny) {
        returnFocusToActiveTyping();
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isAnyMenuOpen) {
        setIsLessonMenuOpen(false);
        setIsLevelMenuOpen(false);
        setIsTimeMenuOpen(false);
        setIsModeMenuOpen(false);
        returnFocusToActiveTyping();
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isAnyMenuOpen, isLessonMenuOpen, isLevelMenuOpen, isModeMenuOpen, isTimeMenuOpen]);

  const formatTimeLabel = (limit: TimeLimit) => {
    if (limit === 0) return 'Open';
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
    'kc-toolbar-control flex items-center justify-between gap-1.5 min-h-[32px] h-8 px-2.5 rounded-[10px] border border-border bg-card text-foreground text-[12.5px] font-medium transition-colors hover:bg-accent/60 hover:border-[var(--kc-border-firm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring select-none';

  const dropdownCardClass = 'kc-toolbar-menu z-40 p-1.5 animate-fadeIn rounded-[16px] border border-[var(--kc-border-firm)] bg-card shadow-none';
  const dropdownHeaderClass = 'kc-toolbar-menu-heading px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider border-b border-border/70 text-muted-foreground';

  const getOptionClass = (isActive: boolean) =>
    `kc-toolbar-option ${isActive ? 'is-selected bg-accent text-accent-foreground' : 'hover:bg-muted/60'}`;

  const chevronClass = 'kc-toolbar-muted w-3 h-3 ml-auto text-muted-foreground shrink-0';
  const checkClass = 'kc-toolbar-accent w-3.5 h-3.5 shrink-0';
  const subtitleClass = 'kc-toolbar-muted text-muted-foreground';

  return (
    <div
      data-toolbar="true"
      className="kc-practice-toolbar w-full max-w-[820px] mb-1 select-none"
    >
      <div className="kc-toolbar-row kc-toolbar-row-primary">
        {/* 1. Lesson Selector Pill */}
        <div className="relative kc-toolbar-item-lesson min-w-0" ref={lessonRef}>
          <button
            type="button"
            data-return-to-typing
            aria-expanded={isLessonMenuOpen}
            onClick={() => {
              setIsLevelMenuOpen(false);
              setIsTimeMenuOpen(false);
              setIsModeMenuOpen(false);
              setIsLessonMenuOpen(!isLessonMenuOpen);
            }}
            className={`${pillClass} w-full`}
            title={currentLesson.id === 999 ? 'Custom – Weak Keys' : `${currentLesson.id}. ${currentLesson.title}`}
          >
            <span className="truncate pr-1">
              {currentLesson.id === 999
                ? 'Custom – Weak Keys'
                : `${currentLesson.id}. ${currentLesson.title}`}
            </span>
            <ChevronDown className={chevronClass} />
          </button>

          {isLessonMenuOpen && (
            <div className={`absolute left-0 top-full mt-1.5 w-72 max-h-80 overflow-y-auto ${dropdownCardClass}`}>
              <div className={dropdownHeaderClass}>
                Learn the Keys 1 ({lessons.length} Lessons)
              </div>
              {lessons.map((lessonItem, idx) => {
                const isCustom = lessonItem.id === 999;
                return (
                  <button
                    key={lessonItem.id}
                    type="button"
                    data-return-to-typing
                    onClick={() => {
                      onSelectLesson(idx, 0);
                      setIsLessonMenuOpen(false);
                      returnFocusToActiveTyping();
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition ${getOptionClass(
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
              <div className="kc-toolbar-divider p-1 border-t border-border/70 mt-1">
                <button
                  type="button"
                  data-return-to-typing
                  onClick={() => {
                    setIsLessonMenuOpen(false);
                    onOpenLessonsModal();
                    returnFocusToActiveTyping();
                  }}
                  className="kc-toolbar-accent w-full text-center py-1.5 text-xs font-semibold hover:underline"
                >
                  View All Sections &amp; Levels →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 2. Level Selector Pill */}
        <div className="relative kc-toolbar-item-level min-w-0" ref={levelRef}>
          <button
            type="button"
            data-return-to-typing
            aria-expanded={isLevelMenuOpen}
            onClick={() => {
              setIsLessonMenuOpen(false);
              setIsTimeMenuOpen(false);
              setIsModeMenuOpen(false);
              setIsLevelMenuOpen(!isLevelMenuOpen);
            }}
            className={`${pillClass} w-full`}
          >
            <span className="truncate pr-1">
              Level {activeLevel?.levelNumber ?? currentLevelIdx + 1} / {levels.length}
            </span>
            <ChevronDown className={chevronClass} />
          </button>

          {isLevelMenuOpen && (
            <div className={`absolute left-0 sm:left-auto sm:right-0 top-full mt-1.5 w-64 max-h-72 overflow-y-auto ${dropdownCardClass}`}>
              <div className={dropdownHeaderClass}>
                Select Level ({levels.length} Levels)
              </div>
              {levels.map((lvl, idx) => (
                <button
                  key={lvl.levelNumber}
                  type="button"
                  data-return-to-typing
                  onClick={() => {
                    onSelectLevel(idx);
                    setIsLevelMenuOpen(false);
                    returnFocusToActiveTyping();
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition ${getOptionClass(
                    idx === currentLevelIdx
                  )}`}
                >
                  <div className="truncate pr-2">
                    <div className="truncate">
                      Level {lvl.levelNumber} — {lvl.title}
                    </div>
                    <div className={`text-[10px] font-medium ${subtitleClass}`}>
                      {lvl.stepLabel} • {lvl.style === 'falling-game' ? 'Falling Game' : 'Key Tiles'}
                    </div>
                  </div>
                  {idx === currentLevelIdx && <Check className={checkClass} />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="kc-toolbar-row kc-toolbar-row-secondary">
        {/* 3. Time Selector Pill */}
        <div className="relative kc-toolbar-item-time min-w-0" ref={timeRef}>
          <button
            type="button"
            data-return-to-typing
            aria-expanded={isTimeMenuOpen}
            onClick={() => {
              setIsLessonMenuOpen(false);
              setIsLevelMenuOpen(false);
              setIsModeMenuOpen(false);
              setIsTimeMenuOpen(!isTimeMenuOpen);
            }}
            className={`${pillClass} w-full`}
          >
            <span className="truncate pr-1">Time: {formatTimeLabel(timeLimit)}</span>
            <ChevronDown className={chevronClass} />
          </button>

          {isTimeMenuOpen && (
            <div className={`absolute right-0 top-full mt-1.5 w-44 ${dropdownCardClass}`}>
              {[90, 120, 180, 0].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  data-return-to-typing
                  onClick={() => {
                    onSelectTimeLimit(sec as TimeLimit);
                    setIsTimeMenuOpen(false);
                    returnFocusToActiveTyping();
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

        {/* 4. Mode Selector Pill */}
        <div className="relative kc-toolbar-item-mode min-w-0" ref={modeRef}>
          <button
            type="button"
            data-return-to-typing
            aria-expanded={isModeMenuOpen}
            onClick={() => {
              setIsLessonMenuOpen(false);
              setIsLevelMenuOpen(false);
              setIsTimeMenuOpen(false);
              setIsModeMenuOpen(!isModeMenuOpen);
            }}
            className={`${pillClass} w-full`}
          >
            <span className="truncate pr-1">Mode: {formatModeLabel(practiceMode)}</span>
            <ChevronDown className={chevronClass} />
          </button>

          {isModeMenuOpen && (
            <div className={`absolute right-0 top-full mt-1.5 w-60 ${dropdownCardClass}`}>
              <div className={dropdownHeaderClass}>Practice Behavior</div>
              {[
                { id: 'normal', label: 'Normal', desc: 'Follows Stop-on-Error' },
                { id: 'strict', label: 'Strict', desc: 'Must fix mistake before advancing' },
                { id: 'speed', label: 'Speed Rush', desc: 'Advances continuously on errors' }
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  data-return-to-typing
                  onClick={() => {
                    onSelectMode(m.id as PracticeMode);
                    setIsModeMenuOpen(false);
                    returnFocusToActiveTyping();
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between gap-2 transition ${getOptionClass(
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
