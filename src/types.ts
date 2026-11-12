import type { FontFamilyPreference } from './utils/fontRegistry';
export type { FontFamilyPreference } from './utils/fontRegistry';

export type FingerId =
  | 'L_PINKY'
  | 'L_RING'
  | 'L_MIDDLE'
  | 'L_INDEX'
  | 'L_THUMB'
  | 'R_THUMB'
  | 'R_INDEX'
  | 'R_MIDDLE'
  | 'R_RING'
  | 'R_PINKY';

export interface KeyDefinition {
  id: string;
  label?: string;
  top?: string;
  bottom?: string;
  width: string;
  finger: FingerId;
  bump?: boolean;
  align?: 'bottom-left' | 'bottom-right' | 'center';
  x: number;
  y: number;
  ariaLabel?: string;
}

export interface ActiveKeyInfo {
  keyId: string | null;
  shiftId: 'ShiftLeft' | 'ShiftRight' | null;
  finger: FingerId | null;
  targetKey: KeyDefinition | null;
}

export type CurriculumSection =
  | 'Starting Out'
  | 'Reaching Out'
  | 'The Home Stretch'
  | 'Custom Drills';

export type LessonStepType =
  | 'learn'
  | 'review'
  | 'practice'
  | 'play'
  | 'section-review';

export type LevelDisplayStyle = 'tiles' | 'falling-game';

export interface LessonLevel {
  levelNumber: number;
  title: string;
  step: LessonStepType;
  stepNumber: 1 | 2 | 3 | 4 | 5;
  stepLabel: string;
  focusKeys: string[];
  guideHint: string;
  style: LevelDisplayStyle;
  targetKeys: string[];
  minDurationSeconds: number;
  lines: string[];
  repeatBlocks: string[];
}

export interface Lesson {
  id: number;
  title: string;
  section: CurriculumSection;
  keysLabel: string;
  description?: string;
  levels: LessonLevel[];
}

export type CharacterStatus = 'correct' | 'corrected' | 'wrong' | 'error';

export interface FlatChar {
  char: string;
  lineIdx: number;
  cIdx: number;
  globalIdx: number;
  isLastInLine: boolean;
}

export type SoundProfile = 'tactile' | 'clicky' | 'thock' | 'gentle' | 'soft';
export type HandSkinTone = 'medium-light' | 'fair' | 'golden' | 'deep' | 'cyber';
export type FontSizePreference = 'small' | 'standard' | 'large' | 'extralarge';
export type KeyboardStyle = 'glass' | 'marble' | 'classic';
export type AppTheme = 'obsidian-gold' | 'claymorphism' | 'porcelain-violet';

export interface ThemeOption {
  id: AppTheme;
  name: string;
  subtitle: string;
  badge: string;
  previewBg: string;
  previewAccent: string;
  colorScheme: 'light' | 'dark';
  browserColor: string;
}

export interface AppSettings {
  showHands: boolean;
  handOpacity: number;
  skinTone: HandSkinTone;
  soundEnabled: boolean;
  soundVolume: number;
  soundProfile: SoundProfile;
  colorCodedKeys: boolean;
  stopOnError: boolean;
  showLiveHud: boolean;
  fontSize: FontSizePreference;
  fontFamily: FontFamilyPreference;
  highContrast: boolean;
  dyslexicFont: boolean;
  keyboardStyle: KeyboardStyle;
}

export type NavTab =
  | 'home'
  | 'practice'
  | 'lessons'
  | 'passages'
  | 'typing-test'
  | 'stats'
  | 'settings'
  | 'about'
  | 'privacy'
  | 'terms'
  | 'contact'
  | 'admin'
  | 'reset-password'
  | 'not-found';
export type PracticeMode = 'normal' | 'strict' | 'speed';
export type TimeLimit = 90 | 120 | 180 | 0;
export type PassageDurationMinutes = 5 | 10 | 15;

export interface TypingStats {
  wpm: number;
  accuracy: number;
  rawWpm: number;
  typedCount: number;
  errorCount: number;
  elapsedSeconds: number;
  currentStreak: number;
  maxStreak: number;
  troubledKeys: Record<string, number>;
  xp: number;
}

export interface PracticeSession {
  id: string;
  lessonId: number;
  levelNumber?: number;
  lessonTitle: string;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  errorCount: number;
  elapsedSeconds: number;
  correctChars?: number;
  totalKeystrokes?: number;
  timestamp: number;
  xpEarned: number;
}

export type UserRole = 'user' | 'admin';

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  emailVerified: boolean;
  createdAt?: string;
}

export interface CompletedLevelRecord {
  lessonId: number;
  levelNumber: number;
  bestWpm: number;
  bestAccuracy: number;
  completedAt: number;
}

export type SyncStatusState = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

export interface CloudSyncStatus {
  state: SyncStatusState;
  pendingCount: number;
  lastSyncedAt: number | null;
  lastError: string | null;
}

