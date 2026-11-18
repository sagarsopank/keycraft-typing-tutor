import React from 'react';
import { AppSettings, NavTab } from '../types';
import { useTypingEngine } from '../hooks/useTypingEngine';
import { PracticeToolbar } from '../components/PracticeToolbar';
import { TypingDisplay } from '../components/TypingDisplay';
import { KeyboardChassis } from '../components/KeyboardChassis';

interface PracticeViewProps {
  engine: ReturnType<typeof useTypingEngine>;
  settings: AppSettings;
  authModalOpen: boolean;
  setActiveTab: (tab: NavTab) => void;
  setIsToolbarMenuOpen: (open: boolean) => void;
}

export const PracticeView: React.FC<PracticeViewProps> = ({
  engine,
  settings,
  authModalOpen,
  setActiveTab,
  setIsToolbarMenuOpen
}) => {
  return (
    <>
      <PracticeToolbar
        lessons={engine.lessonsList}
        currentLesson={engine.currentLesson}
        currentLessonIdx={engine.currentLessonIdx}
        currentLevelIdx={engine.currentLevelIdx}
        timeLimit={engine.timeLimit}
        practiceMode={engine.practiceMode}
        onSelectLesson={(lessonIdx, lvlIdx = 0) => engine.loadLevel(lessonIdx, lvlIdx)}
        onSelectLevel={(lvlIdx) => engine.loadLevel(engine.currentLessonIdx, lvlIdx)}
        onSelectTimeLimit={engine.handleSelectTimeLimit}
        onSelectMode={engine.setPracticeMode}
        onOpenLessonsModal={() => setActiveTab('lessons')}
        onMenuOpenChange={setIsToolbarMenuOpen}
      />

      <div className="w-full max-w-[820px] flex flex-col items-center">
        <TypingDisplay
          lessonId={engine.currentLesson.id}
          currentLevel={engine.currentLevel}
          flatChars={engine.flatChars}
          charStates={engine.charStates}
          cursorIndex={engine.cursorIndex}
          errorFlashIndex={engine.errorFlashIndex}
          isPlaying={engine.isPlaying}
          isScreenComplete={engine.isScreenComplete}
          activeCharObj={engine.activeCharObj}
          displayStyle={engine.currentLevel.style}
          lessonTitle={engine.currentLesson.title}
          levelNumber={engine.currentLevel.levelNumber}
          totalLevels={engine.currentLesson.levels.length}
          elapsedSeconds={engine.stats.elapsedSeconds}
          minDurationSeconds={engine.currentLevel.minDurationSeconds}
          timeLimit={engine.timeLimit}
          fontSize={settings.fontSize}
          fontFamily={settings.fontFamily}
          highContrast={settings.highContrast}
          dyslexicFont={settings.dyslexicFont}
          isFocused={!authModalOpen && engine.isFocused}
          isPaused={engine.isPaused}
          isGameOver={engine.isGameOver}
          onFocusClick={engine.resumeTyping}
          onGroundMiss={engine.handleFallingMiss}
          onGameOver={engine.pauseForGameOver}
          onRetryGame={engine.restartCurrentLevel}
        />

        <KeyboardChassis
          activeKeyInfo={engine.activeKeyInfo}
          pressedPhysicalKey={engine.pressedPhysicalKey}
          keyPressSeq={engine.keyPressSeq}
          capsLockOn={engine.capsLockOn}
          highlightBumps={engine.currentLevel.step === 'learn'}
          settings={settings}
          onKeyClick={engine.handleCharacterInput}
          onOpenSettings={() => setActiveTab('settings')}
        />
      </div>
    </>
  );
};
