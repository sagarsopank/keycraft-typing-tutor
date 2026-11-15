import React, { useState, useRef, useEffect } from 'react';
import {
  User,
  ChevronDown,
  LogOut,
  Cloud,
  CloudOff,
  RefreshCw,
  Shield,
  BarChart2,
  Settings,
  Pencil,
  Check,
  X,
  LogIn
} from 'lucide-react';
import { CloudSyncStatus, NavTab, UserProfile } from '../../types';

interface AccountMenuProps {
  isAuthenticated: boolean;
  compact?: boolean;
  onOpenChange?: (open: boolean) => void;
  isLoading: boolean;
  profile: UserProfile | null;
  syncStatus: CloudSyncStatus;
  onOpenAuthModal: (mode: 'login' | 'signup') => void;
  onNavigate: (tab: NavTab) => void;
  onSignOut: () => Promise<void> | void;
  onSyncNow: () => Promise<void> | void;
  onUpdateDisplayName: (name: string) => Promise<{ error: string | null }>;
}

export const AccountMenu: React.FC<AccountMenuProps> = ({
  isAuthenticated, compact = false, onOpenChange,
  isLoading,
  profile,
  syncStatus,
  onOpenAuthModal,
  onNavigate,
  onSignOut,
  onSyncNow,
  onUpdateDisplayName
}) => {
  
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    onOpenChange?.(menuOpen);
    return () => onOpenChange?.(false);
  }, [menuOpen, onOpenChange]);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setEditingName(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setEditingName(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  if (isLoading) {
    return (
      <div className="kc-account-loading h-9 px-3 rounded-full bg-white/10 border border-white/15 flex items-center gap-2 text-xs text-sky-200 animate-pulse">
        <div className="w-4 h-4 rounded-full bg-white/20" />
        <span className="hidden sm:inline">Loading...</span>
      </div>
    );
  }

  if (!isAuthenticated || !profile) {
    return (
      <button
        type="button"
        onClick={() => onOpenAuthModal('login')}
        className="kc-account-signin kc-btn-primary inline-flex h-10 items-center gap-1.5 px-3.5 rounded-lg text-xs font-semibold transition focus:outline-none focus-visible:ring-2"
      >
        <LogIn className="w-3.5 h-3.5" />
        <span>Log in</span>
      </button>
    );
  }

  const initial = (profile.displayName || profile.email || 'K').trim().charAt(0).toUpperCase();
  const statusDotColor =
    syncStatus.state === 'synced'
      ? 'bg-emerald-400'
      : syncStatus.state === 'syncing'
        ? 'bg-sky-400 animate-pulse'
        : syncStatus.state === 'offline'
          ? 'bg-amber-400'
          : syncStatus.state === 'error'
            ? 'bg-rose-400'
            : 'bg-slate-400';

  const statusLabel =
    syncStatus.state === 'synced'
      ? 'Synced with cloud'
      : syncStatus.state === 'syncing'
        ? 'Syncing progress...'
        : syncStatus.state === 'offline'
          ? `Offline (${syncStatus.pendingCount} queued)`
          : syncStatus.state === 'error'
            ? `Sync retry pending (${syncStatus.pendingCount})`
            : 'Cloud ready';

  const handleSaveName = async () => {
    setNameError(null);
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setNameError('Name cannot be empty.');
      return;
    }
    setSavingName(true);
    const res = await onUpdateDisplayName(trimmed);
    setSavingName(false);
    if (res.error) {
      setNameError(res.error);
      return;
    }
    setEditingName(false);
  };

  return (
    <div ref={containerRef} data-sync-state={syncStatus.state} className="kc-account relative">
      <button
        type="button"
        onClick={() => setMenuOpen((v) => !v)}
        aria-label="Open account menu"
        aria-expanded={menuOpen}
        className="kc-account-trigger flex h-10 items-center gap-2 pl-1.5 pr-2.5 rounded-lg border transition focus:outline-none focus-visible:ring-2"
      >
        <div className="kc-account-avatar relative w-7 h-7 rounded-md border flex items-center justify-center text-xs font-bold">
          {initial || <User className="w-4 h-4" />}
          <span
            title={statusLabel}
            className={`w-2.5 h-2.5 rounded-full border-2 border-[var(--kc-bg-card)] absolute -bottom-0.5 -right-0.5 ${statusDotColor}`}
          />
        </div>
        <span className="kc-account-name max-w-[110px] truncate text-xs font-semibold">
          {compact ? 'Account' : profile.displayName}
        </span>
        <ChevronDown
          className={`kc-account-chevron w-3.5 h-3.5 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {menuOpen && (
        <div className="kc-account-panel absolute right-0 mt-2 w-72 p-2.5 z-50 rounded-xl border select-text">
          {/* Profile Header */}
          <div className="kc-account-profile px-2.5 py-2 rounded-lg border mb-2">
            {editingName ? (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    maxLength={60}
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="kc-account-input kc-input flex-1 min-w-0 px-2 py-1 text-xs rounded-lg border focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="button"
                    disabled={savingName}
                    onClick={handleSaveName}
                    aria-label="Save display name"
                    className="kc-account-save kc-btn-primary p-1.5 rounded-lg disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingName(false);
                      setNameError(null);
                    }}
                    aria-label="Cancel display name edit"
                    className="kc-account-cancel kc-btn-secondary p-1.5 rounded-lg border"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                {nameError && <p className="kc-account-error text-[11px]">{nameError}</p>}
              </div>
            ) : (
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="kc-account-name text-xs font-bold truncate">
                      {profile.displayName}
                    </span>
                    {profile.role === 'admin' && (
                      <span className="kc-account-admin px-1.5 py-0.5 rounded-md text-[10px] font-semibold border">
                        Admin
                      </span>
                    )}
                  </div>
                  <div className="kc-account-email text-[11px] truncate">
                    {profile.email}
                  </div>
                </div>
                <button
                  type="button"
                  title="Edit display name"
                  aria-label="Edit display name"
                  onClick={() => {
                    setNameInput(profile.displayName);
                    setNameError(null);
                    setEditingName(true);
                  }}
                  className={`kc-account-edit p-1 rounded-lg transition shrink-0 ${
                    ('text-slate-400 hover:text-[#087bee] hover:bg-white')
                  }`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Cloud Sync Status Strip */}
            <div
              className={`kc-account-sync mt-2 pt-2 border-t flex items-center justify-between text-[11px] ${
                ('border-slate-200/80')
              }`}
            >
              <div
                className={`kc-account-sync-label flex items-center gap-1.5 ${
                  ('text-[#526580]')
                }`}
              >
                {syncStatus.state === 'offline' ? (
                  <CloudOff className="w-3.5 h-3.5 text-amber-500" />
                ) : (
                  <Cloud
                    className={`w-3.5 h-3.5 ${
                      syncStatus.state === 'error'
                        ? 'text-rose-500'
                        : ('text-[#087bee]')
                    }`}
                  />
                )}
                <span>{statusLabel}</span>
              </div>
              <button
                type="button"
                onClick={() => onSyncNow()}
                disabled={syncStatus.state === 'syncing'}
                title="Sync now"
                aria-label="Sync now"
                className={`kc-account-sync-button p-1 rounded-md disabled:opacity-50 transition ${
                  ('text-[#087bee] hover:bg-blue-50')
                }`}
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${
                    syncStatus.state === 'syncing' ? 'animate-spin' : ''
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Menu Navigation Actions */}
          <div className="space-y-0.5">
            {profile.role === 'admin' && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onNavigate('admin');
                }}
                className={`kc-account-admin-action w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition ${
                  'text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100/80'
                }`}
              >
                <Shield className="w-4 h-4" />
                <span>Admin Dashboard</span>
              </button>
            )}

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onNavigate('stats');
                }}
                className={`kc-account-action w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition ${
                  ('text-[#15345C] hover:bg-slate-100')
                }`}
              >
                <BarChart2
                  className={`w-4 h-4 ${
                    ('text-[#087bee]')
                  }`}
                />
                <span>Practice Statistics</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onNavigate('settings');
                }}
                className={`kc-account-action w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition ${
                  ('text-[#15345C] hover:bg-slate-100')
                }`}
              >
                <Settings
                  className={`w-4 h-4 ${
                    ('text-[#087bee]')
                  }`}
                />
                <span>Account & Preferences</span>
              </button>

            <div
              className={`kc-account-divider my-1.5 border-t ${'border-slate-100'}`}
            />

            <button
              type="button"
              onClick={async () => {
                setMenuOpen(false);
                await onSignOut();
              }}
              className={`kc-account-signout w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition ${
                'text-rose-600 hover:bg-rose-50'
              }`}
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
