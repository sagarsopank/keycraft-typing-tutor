import { useEffect, useState } from 'react';
import { Keyboard, Menu, Settings, Shield } from 'lucide-react';
import { CloudSyncStatus, NavTab, TypingStats, UserProfile } from '../types';
import { getPathForTab } from '../utils/seo';
import { AccountMenu } from './auth/AccountMenu';
import { ThemeSwitcher } from './ThemeSwitcher';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogTrigger } from './ui/dialog';

const NAV_ITEMS: Array<{ tab: NavTab; label: string }> = [
  { tab: 'student', label: 'Student Home' }, { tab: 'lessons', label: 'Lessons' },
  { tab: 'passages', label: 'Passages' }, { tab: 'typing-test', label: 'Speed Test' },
  { tab: 'stats', label: 'Stats' }
];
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
export function Header({ activeTab, onTabChange, stats, onActivitySettings, onAccountOpenChange, isAuthenticated = false,
  isAuthLoading = false, profile = null, syncStatus = DEFAULT_SYNC, onOpenAuthModal,
  onSignOut, onSyncNow, onUpdateDisplayName, onNavigationMenuOpenChange }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => { onNavigationMenuOpenChange?.(menuOpen); return () => onNavigationMenuOpenChange?.(false); }, [menuOpen, onNavigationMenuOpenChange]);
  useEffect(() => { setMenuOpen(false); }, [activeTab]);
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    const close = () => { if (media.matches) setMenuOpen(false); };
    media.addEventListener('change', close);
    return () => media.removeEventListener('change', close);
  }, []);
  const navLink = (tab: NavTab, label: string) => <a key={tab} href={getPathForTab(tab)}
    aria-current={activeTab === tab ? 'page' : undefined}
    className="kc-nav-link" onClick={(event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault(); setMenuOpen(false); onTabChange(tab);
    }}>{label}</a>;
  const focused = activeTab === 'practice' || activeTab === 'passages' || activeTab === 'typing-test';
  const accountControl = <AccountMenu isAuthenticated={isAuthenticated} isLoading={isAuthLoading} profile={profile}
          syncStatus={syncStatus} onOpenAuthModal={(mode) => onOpenAuthModal?.(mode)} onOpenChange={onAccountOpenChange} compact={focused} onNavigate={tab => focused && tab === 'settings' ? onActivitySettings() : onTabChange(tab)}
          onSignOut={() => onSignOut?.()} onSyncNow={() => onSyncNow?.()}
          onUpdateDisplayName={onUpdateDisplayName ?? (async () => ({ error: 'Not available' }))} />;
  if (focused) return <header className="kc-focus-header"><div>
    <div id="kc-header-activity-slot" className="kc-focus-header-activity-slot" />
    <div className="kc-focus-header-right">
      <button className="kc-focus-settings" onClick={onActivitySettings}><Settings size={15}/>Settings</button>
      <ThemeSwitcher />{accountControl}
    </div>
  </div></header>;
  return <header className="kc-topbar">
    <div className="kc-topbar-inner">
      <a className="kc-brand" href="/" aria-label="KeyCraft home" onClick={(event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault(); onTabChange('home');
      }}><Keyboard size={23} strokeWidth={1.7} /><span>keycraft<span className="kc-brand-dot">.</span></span></a>
      <nav className="kc-desktop-nav" aria-label="Main navigation">{NAV_ITEMS.map(({ tab, label }) => navLink(tab, label))}</nav>
      <div className="kc-topbar-actions">

        <a className="kc-icon-button kc-desktop-setting" href="/settings" aria-label="Settings" aria-current={activeTab === 'settings' ? 'page' : undefined} onClick={(event) => {
          if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault(); onTabChange('settings');
        }}><Settings size={18} /></a>
        <ThemeSwitcher />
        {accountControl}
        <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
          <DialogTrigger asChild><button type="button" className="kc-mobile-menu-button" aria-label="Open navigation menu"><Menu size={18} /><span>Menu</span></button></DialogTrigger>
          <DialogContent className="kc-nav-drawer">
            <DialogTitle>Explore KeyCraft</DialogTitle>
            <DialogDescription>Build your typing skills, one session at a time.</DialogDescription>
            <nav aria-label="Mobile navigation">{NAV_ITEMS.map(({ tab, label }) => navLink(tab, label))}{navLink('settings', 'Settings')}
              {profile?.role === 'admin' && navLink('admin', 'Admin dashboard')}
            </nav>
            <p className="kc-nav-progress">{stats.xp.toLocaleString()} XP earned</p>
          </DialogContent>
        </Dialog>
        {profile?.role === 'admin' && <a className="kc-icon-button kc-desktop-setting" href="/admin" aria-label="Admin dashboard" onClick={(e) => { if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); onTabChange('admin'); }}><Shield size={18} /></a>}
      </div>
    </div>
  </header>;
}

