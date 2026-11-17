import { useEffect, useState } from 'react';
import { Menu, Settings, Shield } from 'lucide-react';
import { CloudSyncStatus, NavTab, TypingStats, UserProfile } from '../types';
import { getPathForTab } from '../utils/seo';
import { AccountMenu } from './auth/AccountMenu';
import { ThemeSwitcher } from './ThemeSwitcher';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogTrigger } from './ui/dialog';
import { cn } from '@/src/lib/utils';

export const STUDIO_NAV_ITEMS: Array<{ tab: NavTab; label: string }> = [
  { tab: 'home', label: 'Studio' },
  { tab: 'lessons', label: 'Lessons' },
  { tab: 'passages', label: 'Passages' },
  { tab: 'typing-test', label: 'Speed test' },
  { tab: 'stats', label: 'Progress' }
];

function KeypadIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <rect x="3.5" y="3.5" width="4.5" height="4.5" rx="1.2" />
      <rect x="9.75" y="3.5" width="4.5" height="4.5" rx="1.2" />
      <rect x="16" y="3.5" width="4.5" height="4.5" rx="1.2" />
      <rect x="3.5" y="9.75" width="4.5" height="4.5" rx="1.2" />
      <rect x="9.75" y="9.75" width="4.5" height="4.5" rx="1.2" />
      <rect x="16" y="9.75" width="4.5" height="4.5" rx="1.2" />
      <rect x="3.5" y="16" width="4.5" height="4.5" rx="1.2" />
      <rect x="9.75" y="16" width="4.5" height="4.5" rx="1.2" />
      <rect x="16" y="16" width="4.5" height="4.5" rx="1.2" />
    </svg>
  );
}

interface HeaderProps {
  activeTab: NavTab;
  onActivitySettings: () => void;
  onAccountOpenChange: (open: boolean) => void;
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
  onNavigationMenuOpenChange?: (isOpen: boolean) => void;
}

const DEFAULT_SYNC: CloudSyncStatus = { state: 'idle', pendingCount: 0, lastSyncedAt: null, lastError: null };

export function Header({
  activeTab,
  onTabChange,
  stats,
  onActivitySettings,
  onAccountOpenChange,
  isAuthenticated = false,
  isAuthLoading = false,
  profile = null,
  syncStatus = DEFAULT_SYNC,
  onOpenAuthModal,
  onSignOut,
  onSyncNow,
  onUpdateDisplayName,
  onNavigationMenuOpenChange
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    onNavigationMenuOpenChange?.(menuOpen);
    return () => onNavigationMenuOpenChange?.(false);
  }, [menuOpen, onNavigationMenuOpenChange]);

  useEffect(() => {
    setMenuOpen(false);
  }, [activeTab]);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    const close = () => { if (media.matches) setMenuOpen(false); };
    media.addEventListener('change', close);
    return () => media.removeEventListener('change', close);
  }, []);

  const isTabActive = (itemTab: NavTab) => {
    if (activeTab === itemTab) return true;
    if (itemTab === 'lessons' && activeTab === 'practice') return true;
    if (itemTab === 'stats' && activeTab === 'student') return true;
    return false;
  };

  const navLink = (tab: NavTab, label: string) => (
    <a
      key={tab}
      href={getPathForTab(tab)}
      aria-current={isTabActive(tab) ? 'page' : undefined}
      className={cn('kc-segmented-pill', isTabActive(tab) && 'kc-segmented-pill-active')}
      onClick={(event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        setMenuOpen(false);
        onTabChange(tab);
      }}
    >
      {label}
    </a>
  );

  const accountControl = (
    <AccountMenu
      isAuthenticated={isAuthenticated}
      isLoading={isAuthLoading}
      profile={profile}
      syncStatus={syncStatus}
      onOpenAuthModal={(mode) => onOpenAuthModal?.(mode)}
      onOpenChange={onAccountOpenChange}
      compact={false}
      onNavigate={onTabChange}
      onSignOut={() => onSignOut?.()}
      onSyncNow={() => onSyncNow?.()}
      onUpdateDisplayName={onUpdateDisplayName ?? (async () => ({ error: 'Not available' }))}
    />
  );

  return (
    <header className="kc-topbar">
      <div className="kc-topbar-inner">
        {/* Brand */}
        <a
          className="kc-brand"
          href="/"
          aria-label="KeyCraft Studio Home"
          onClick={(event) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            onTabChange('home');
          }}
        >
          <span className="text-foreground inline-flex items-center justify-center p-1 rounded-md bg-secondary border border-border">
            <KeypadIcon className="w-[18px] h-[18px]" />
          </span>
          <span className="font-serif text-[20px] font-semibold tracking-tight text-foreground">
            KeyCraft<span className="text-terracotta">.</span>
          </span>
        </a>

        {/* Center Segmented Floating Pill Bar (Desktop) */}
        <nav className="kc-desktop-nav kc-segmented-nav" aria-label="Main navigation">
          {STUDIO_NAV_ITEMS.map(({ tab, label }) => navLink(tab, label))}
        </nav>

        {/* Right Topbar Actions */}
        <div className="kc-topbar-actions">
          <button
            type="button"
            className="kc-icon-round-btn"
            aria-label="Settings"
            onClick={onActivitySettings}
          >
            <Settings size={17} />
          </button>
          <ThemeSwitcher />
          {accountControl}

          {/* Mobile Drawer */}
          <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
            <DialogTrigger asChild>
              <button
                type="button"
                className="kc-mobile-menu-button"
                aria-label="Open navigation menu"
              >
                <Menu size={18} />
                <span>Menu</span>
              </button>
            </DialogTrigger>
            <DialogContent className="kc-nav-drawer">
              <DialogTitle className="font-serif text-lg font-semibold">KeyCraft Studio</DialogTitle>
              <DialogDescription>Select your practice path.</DialogDescription>
              <nav aria-label="Mobile navigation" className="flex flex-col gap-1.5 mt-3">
                {STUDIO_NAV_ITEMS.map(({ tab, label }) => (
                  <a
                    key={tab}
                    href={getPathForTab(tab)}
                    aria-current={isTabActive(tab) ? 'page' : undefined}
                    className={cn(
                      'px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors',
                      isTabActive(tab)
                        ? 'bg-[var(--kc-active-tab-bg)] text-[var(--kc-active-tab-text)] font-semibold'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                    )}
                    onClick={(e) => {
                      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                      e.preventDefault();
                      setMenuOpen(false);
                      onTabChange(tab);
                    }}
                  >
                    {label}
                  </a>
                ))}
                <button
                  type="button"
                  className="px-3.5 py-2.5 rounded-lg text-sm font-medium text-left text-muted-foreground hover:text-foreground hover:bg-muted/50 flex items-center gap-2"
                  onClick={() => {
                    setMenuOpen(false);
                    onActivitySettings();
                  }}
                >
                  <Settings size={16} />
                  Settings
                </button>
                {profile?.role === 'admin' && (
                  <a
                    href="/admin"
                    className="px-3.5 py-2.5 rounded-lg text-sm font-medium text-left text-muted-foreground hover:text-foreground hover:bg-muted/50 flex items-center gap-2"
                    onClick={(e) => {
                      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                      e.preventDefault();
                      setMenuOpen(false);
                      onTabChange('admin');
                    }}
                  >
                    <Shield size={16} />
                    Admin dashboard
                  </a>
                )}
              </nav>
              <p className="kc-nav-progress font-mono text-xs text-muted-foreground mt-3 pt-3 border-t border-border">
                {stats.xp.toLocaleString()} XP earned
              </p>
            </DialogContent>
          </Dialog>

          {profile?.role === 'admin' && (
            <a
              className="kc-icon-round-btn hidden lg:inline-flex"
              href="/admin"
              aria-label="Admin dashboard"
              onClick={(e) => {
                if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                onTabChange('admin');
              }}
            >
              <Shield size={17} />
            </a>
          )}
        </div>
      </div>
    </header>
  );
}


