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
import { getPathForTab } from '../utils/seo';
import { useTheme } from '../context/ThemeContext';
import { AccountMenu } from './auth/AccountMenu';
import { ThemeSwitcher } from './ThemeSwitcher';

const PRIMARY_NAV_ITEMS: ReadonlyArray<{
  tab: Extract<NavTab, 'practice' | 'lessons' | 'stats' | 'settings'>;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { tab: 'practice', label: 'Practice', Icon: Home },
  { tab: 'lessons', label: 'Lessons', Icon: BookOpen },
  { tab: 'stats', label: 'Stats', Icon: BarChart2 },
  { tab: 'settings', label: 'Settings', Icon: Settings }
];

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
  onThemeMenuOpenChange?: (isOpen: boolean) => void;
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
  onUpdateDisplayName,
  onThemeMenuOpenChange
}) => {
  const { isDarkNeon, isClay } = useTheme();

  return (
    <header
      role="banner"
      className="w-full max-w-[1240px] mx-auto mt-3 sm:mt-4 px-4 sm:px-6 py-2.5 sm:py-3 rounded-[26px] glass-header flex flex-wrap items-center justify-between gap-2.5 z-30 select-none transition-all"
    >
      {/* Left: Brand Logo & Tagline */}
      <div className="flex items-center gap-3 order-1">
        <div
          className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
            isDarkNeon
              ? 'text-white bg-gradient-to-br from-[#00F0FF] via-[#00B8FF] to-[#087BFF] shadow-[0_0_20px_rgba(0,184,255,0.55)] border border-cyan-300/40'
              : isClay
              ? 'text-[#1F2937] bg-[#FDBCB4] border-[3px] border-white/75 shadow-[inset_-3px_-3px_6px_rgba(0,0,0,0.1),5px_5px_12px_rgba(0,0,0,0.14)]'
              : 'text-white bg-gradient-to-br from-[#168bff] to-[#087bee] shadow-[0_4px_14px_rgba(22,139,255,0.45)] border border-white/20'
          }`}
        >
          <Keyboard className="w-5 h-5 drop-shadow-sm" />
        </div>
        <div className="flex flex-col justify-center">
          <div className="flex items-center gap-1.5 leading-none font-display">
            <span
              className={`font-extrabold text-[18px] tracking-tight ${
                isClay ? 'text-[#1F2937]' : 'text-white'
              }`}
            >
              Typing
            </span>
            <span
              className={`font-extrabold text-[18px] tracking-tight ${
                isDarkNeon ? 'text-[#00F0FF]' : isClay ? 'text-[#6D28D9]' : 'text-[#38bdf8]'
              }`}
            >
              Tutor
            </span>
          </div>
          <span
            className={`text-[11px] font-medium tracking-wide mt-1 hidden sm:inline ${
              isDarkNeon
                ? 'text-[#9FB2D0]'
                : isClay
                ? 'text-[#4B5563] font-semibold'
                : 'text-sky-200/70'
            }`}
          >
            Type • Learn • Improve
          </span>
        </div>
      </div>

      {/* Center: Segmented Navigation Pills + Themes Switcher right of Settings */}
      <nav
        aria-label="Main Navigation"
        className="order-3 w-full md:w-auto md:order-2 flex items-center justify-center"
      >
        <div
          className={`flex flex-wrap items-center justify-center gap-1 p-1 rounded-full backdrop-blur-md ${
            isDarkNeon
              ? 'bg-[#030817]/80 border border-[rgba(0,190,255,0.22)] shadow-[inset_0_1px_1px_rgba(0,240,255,0.08)]'
              : isClay
              ? 'bg-white/55 border-[3px] border-white/70 shadow-[inset_2px_2px_6px_rgba(0,0,0,0.06)]'
              : 'bg-[#04142b]/70 border border-white/10'
          }`}
        >
          {PRIMARY_NAV_ITEMS.map(({ tab, label, Icon }) => {
            const isActive = activeTab === tab;
            return (
              <a
                key={tab}
                href={getPathForTab(tab)}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  onTabChange(tab);
                }}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 ${
                  isDarkNeon
                    ? isActive
                      ? 'bg-gradient-to-r from-[#00B8FF] to-[#087BFF] text-white shadow-[0_0_18px_rgba(0,184,255,0.65)] border border-cyan-300/40'
                      : 'text-[#9FB2D0] hover:text-white hover:bg-[#00B8FF]/15'
                    : isClay
                    ? isActive
                      ? 'clay-pill-press bg-[#FDBCB4] text-[#1F2937] font-bold border-[3px] border-white/75 shadow-[inset_-3px_-3px_6px_rgba(0,0,0,0.08),4px_4px_10px_rgba(0,0,0,0.12)]'
                      : 'clay-pill-press text-[#374151] hover:text-[#1F2937] hover:bg-[#ADD8E6]/65 border-[3px] border-transparent font-bold'
                    : isActive
                    ? 'bg-gradient-to-r from-[#168bff] to-[#087bee] text-white shadow-[0_2px_12px_rgba(22,139,255,0.6)] border border-blue-400/30'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </a>
            );
          })}

          {/* Themes Switcher Button (Right side of Settings) */}
          <ThemeSwitcher onMenuOpenChange={onThemeMenuOpenChange} />

          {/* Admin Tab (Only visible for verified admins; backend always re-verifies) */}
          {profile?.role === 'admin' && (
            <button
              type="button"
              onClick={() => onTabChange('admin')}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 ${
                activeTab === 'admin'
                  ? isClay
                    ? 'bg-[#B5EAD7] text-[#1F2937] font-bold border-[3px] border-white/75 shadow-[inset_-3px_-3px_6px_rgba(0,0,0,0.08),4px_4px_10px_rgba(0,0,0,0.12)]'
                    : 'bg-gradient-to-r from-[#8B35FF] to-indigo-600 text-white shadow-[0_0_16px_rgba(139,53,255,0.6)] border border-purple-300/40'
                  : isClay
                  ? 'text-[#6D28D9] hover:bg-[#FFD1DC]/70 font-bold border-[3px] border-transparent'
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
      <div className="flex items-center gap-2 sm:gap-2.5 order-2 md:order-3">
        {showLiveHud && activeTab === 'practice' && (
          <div
            title="Live WPM and Accuracy"
            className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full backdrop-blur-sm shadow-sm text-xs font-bold ${
              isDarkNeon
                ? 'bg-[#07132B]/85 border border-[rgba(0,190,255,0.28)] text-white'
                : isClay
                ? 'bg-[#ADD8E6] border-[3px] border-white/75 text-[#1F2937] shadow-[inset_-2px_-2px_5px_rgba(0,0,0,0.08),4px_4px_10px_rgba(0,0,0,0.1)]'
                : 'bg-white/10 border border-white/15 text-white'
            }`}
          >
            <Zap
              className={`w-3.5 h-3.5 shrink-0 ${
                isDarkNeon ? 'text-[#00F0FF]' : isClay ? 'text-[#6D28D9]' : 'text-sky-300'
              }`}
            />
            <span>{stats.wpm} WPM</span>
            <span className={isClay ? 'text-[#4B5563]' : 'text-white/40'}>•</span>
            <span
              className={
                isDarkNeon ? 'text-[#00E59B]' : isClay ? 'text-[#065F46]' : 'text-emerald-300'
              }
            >
              {stats.accuracy}%
            </span>
          </div>
        )}

        {/* XP Pill Badge */}
        <div
          title="Experience Points earned through practice and accuracy"
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full backdrop-blur-sm shadow-sm transition-transform ${
            isDarkNeon
              ? 'bg-[#07132B]/85 border border-[rgba(0,190,255,0.28)]'
              : isClay
              ? 'bg-[#FFD1DC] border-[3px] border-white/75 shadow-[inset_-2px_-2px_5px_rgba(0,0,0,0.08),4px_4px_10px_rgba(0,0,0,0.1)]'
              : 'bg-white/5 border border-white/15'
          } ${xpBonusAnim ? 'scale-110 ring-2 ring-[#EC4899]' : ''}`}
        >
          <Trophy
            className={`w-4 h-4 shrink-0 drop-shadow-sm ${
              isDarkNeon
                ? 'text-[#FFD43B] fill-[#FFD43B]'
                : isClay
                ? 'text-[#B45309] fill-[#FBBF24]'
                : 'text-amber-400 fill-amber-400'
            }`}
          />
          <span
            className={`text-xs font-bold tracking-tight ${
              isClay ? 'text-[#1F2937]' : 'text-white'
            }`}
          >
            XP{' '}
            <span
              className={`font-extrabold ${
                isDarkNeon ? 'text-[#FFD43B]' : isClay ? 'text-[#831843]' : 'text-amber-300'
              }`}
            >
              {stats.xp}
            </span>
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

