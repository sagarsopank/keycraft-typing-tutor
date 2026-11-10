import React from 'react';
import {
  Keyboard,
  Home,
  BookOpen,
  BarChart2,
  Settings,
  Trophy,
  Zap,
  Shield
} from 'lucide-react';
import { CloudSyncStatus, NavTab, TypingStats, UserProfile } from '../types';
import { AccountMenu } from './auth/AccountMenu';

interface HeaderProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  stats: TypingStats;
  xpBonusAnim?: boolean;
  showLiveHud?: boolean;
  isAuthenticated?: boolean;
  isAuthLoading?: boolean;
  profile?: UserProfile | null;
  syncStatus?: CloudSyncStatus;
  onOpenAuthModal?: (mode: 'login' | 'signup') => void;
  onSignOut?: () => Promise<void> | void;
  onSyncNow?: () => Promise<void> | void;
  onUpdateDisplayName?: (name: string) => Promise<{ error: string | null }>;
}

const DEFAULT_SYNC_STATUS: CloudSyncStatus = {
  state: 'idle',
  pendingCount: 0,
  lastSyncedAt: null,
  lastError: null
};

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  stats,
  xpBonusAnim,
  showLiveHud = false,
  isAuthenticated = false,
  isAuthLoading = false,
  profile = null,
  syncStatus = DEFAULT_SYNC_STATUS,
  onOpenAuthModal,
  onSignOut,
  onSyncNow,
  onUpdateDisplayName
}) => {
  return (
    <header
      role="banner"
      className="w-full max-w-[1240px] mx-auto mt-3 sm:mt-4 px-5 sm:px-6 py-3 rounded-[26px] glass-header flex items-center justify-between z-30 select-none transition-all"
    >
      {/* Left: Brand Logo & Tagline */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#168bff] to-[#087bee] shadow-[0_4px_14px_rgba(22,139,255,0.45)] border border-white/20 flex items-center justify-center text-white shrink-0">
          <Keyboard className="w-5 h-5 drop-shadow-sm" />
        </div>
        <div className="flex flex-col justify-center">
          <div className="flex items-center gap-1.5 leading-none">
            <span className="text-white font-extrabold text-[18px] tracking-tight">Typing</span>
            <span className="text-[#38bdf8] font-extrabold text-[18px] tracking-tight">Tutor</span>
          </div>
          <span className="text-sky-200/70 text-[11px] font-medium tracking-wide mt-1 hidden sm:inline">
            Type • Learn • Improve
          </span>
        </div>
      </div>

      {/* Center: Segmented Navigation Pills */}
      <nav aria-label="Main Navigation" className="flex items-center">
        <div className="flex items-center gap-1 bg-[#04142b]/70 p-1 rounded-full border border-white/10 backdrop-blur-md">
          {/* Practice Tab */}
          <button
            type="button"
            onClick={() => onTabChange('practice')}
            className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 ${
              activeTab === 'practice'
                ? 'bg-gradient-to-r from-[#168bff] to-[#087bee] text-white shadow-[0_2px_12px_rgba(22,139,255,0.6)] border border-blue-400/30'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            <span>Practice</span>
          </button>

          {/* Lessons Tab */}
          <button
            type="button"
            onClick={() => onTabChange('lessons')}
            className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 ${
              activeTab === 'lessons'
                ? 'bg-gradient-to-r from-[#168bff] to-[#087bee] text-white shadow-[0_2px_12px_rgba(22,139,255,0.6)] border border-blue-400/30'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Lessons</span>
          </button>

          {/* Stats Tab */}
          <button
            type="button"
            onClick={() => onTabChange('stats')}
            className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 ${
              activeTab === 'stats'
                ? 'bg-gradient-to-r from-[#168bff] to-[#087bee] text-white shadow-[0_2px_12px_rgba(22,139,255,0.6)] border border-blue-400/30'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" />
            <span>Stats</span>
          </button>

          {/* Settings Tab */}
          <button
            type="button"
            onClick={() => onTabChange('settings')}
            className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 ${
              activeTab === 'settings'
                ? 'bg-gradient-to-r from-[#168bff] to-[#087bee] text-white shadow-[0_2px_12px_rgba(22,139,255,0.6)] border border-blue-400/30'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Settings</span>
          </button>

          {/* Admin Tab (Only visible for verified admins; backend always re-verifies) */}
          {profile?.role === 'admin' && (
            <button
              type="button"
              onClick={() => onTabChange('admin')}
              className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 ${
                activeTab === 'admin'
                  ? 'bg-gradient-to-r from-indigo-500 to-indigo-600 text-white shadow-[0_2px_12px_rgba(99,102,241,0.55)] border border-indigo-300/30'
                  : 'text-indigo-200 hover:text-white hover:bg-white/5'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Admin</span>
            </button>
          )}
        </div>
      </nav>

      {/* Right: Live HUD (optional), Gamification XP & Account Menu */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        {showLiveHud && activeTab === 'practice' && (
          <div
            title="Live WPM and Accuracy"
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-sm shadow-sm text-xs font-bold text-white"
          >
            <Zap className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span>{stats.wpm} WPM</span>
            <span className="text-white/40">•</span>
            <span className="text-emerald-300">{stats.accuracy}%</span>
          </div>
        )}

        {/* XP Pill Badge */}
        <div
          title="Experience Points earned through practice and accuracy"
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/15 backdrop-blur-sm shadow-sm transition-transform ${
            xpBonusAnim ? 'scale-110 ring-2 ring-amber-400' : ''
          }`}
        >
          <Trophy className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0 drop-shadow-sm" />
          <span className="text-white text-xs font-bold tracking-tight">
            XP <span className="text-amber-300 font-extrabold">{stats.xp}</span>
          </span>
        </div>

        {/* Account Menu / Sign In Trigger */}
        <AccountMenu
          isAuthenticated={isAuthenticated}
          isLoading={isAuthLoading}
          profile={profile}
          syncStatus={syncStatus}
          onOpenAuthModal={(mode) => onOpenAuthModal?.(mode)}
          onNavigate={onTabChange}
          onSignOut={() => onSignOut?.()}
          onSyncNow={() => onSyncNow?.()}
          onUpdateDisplayName={
            onUpdateDisplayName ?? (async () => ({ error: 'Not available' }))
          }
        />
      </div>
    </header>
  );
};

