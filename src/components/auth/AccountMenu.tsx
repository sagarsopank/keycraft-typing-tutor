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
import { useTheme } from '../../context/ThemeContext';

interface AccountMenuProps {
  isAuthenticated: boolean;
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
  isAuthenticated,
  isLoading,
  profile,
  syncStatus,
  onOpenAuthModal,
  onNavigate,
  onSignOut,
  onSyncNow,
  onUpdateDisplayName
}) => {
  const { isClay } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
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
        className={`kc-account-signin flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1 sm:py-2 rounded-full text-[11px] sm:text-xs font-bold transition focus:outline-none focus-visible:ring-2 ${
          (isClay
            ? 'clay-pill-press bg-[#98FF98] text-[#1F2937] border-2 sm:border-[3px] border-white/75 shadow-[inset_-3px_-3px_6px_rgba(0,0,0,0.08),5px_5px_12px_rgba(0,0,0,0.12)]'
            : 'text-white bg-gradient-to-r from-[#168bff] to-[#087bee] hover:brightness-110 border border-blue-300/30 shadow-[0_4px_14px_rgba(22,139,255,0.4)] focus-visible:ring-[#38bdf8]')
        }`}
      >
        <LogIn className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
        <span>Sign In</span>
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
        className={`kc-account-trigger flex items-center gap-2 pl-1 pr-2.5 py-0.5 rounded-full transition focus:outline-none focus-visible:ring-2 ${
          (isClay
            ? 'clay-pill-press bg-[#ADD8E6] border-[3px] border-white/75 text-[#1F2937] shadow-[inset_-2px_-2px_5px_rgba(0,0,0,0.08),4px_4px_10px_rgba(0,0,0,0.1)]'
            : 'bg-white/10 hover:bg-white/15 border border-white/15 focus-visible:ring-[#168bff]')
        }`}
      >
        <div
          className={`kc-account-avatar relative w-8 h-8 rounded-full border shadow-sm flex items-center justify-center text-xs font-extrabold ${
            (isClay
              ? 'text-[#1F2937] border-white/80 bg-[#FDBCB4]'
              : 'text-white border-white/40 bg-gradient-to-tr from-[#168bff] to-[#087bee]')
          }`}
        >
          {initial || <User className="w-4 h-4" />}
          <span
            title={statusLabel}
            className={`w-2.5 h-2.5 rounded-full border-2 ${
              isClay ? 'border-white' : 'border-[#081b36]'
            } absolute -bottom-0.5 -right-0.5 ${statusDotColor}`}
          />
        </div>
        <span
          className={`kc-account-name hidden md:inline max-w-[110px] truncate text-xs font-semibold ${
            isClay ? 'text-[#1F2937] font-bold' : 'text-white'
          }`}
        >
          {profile.displayName}
        </span>
        <ChevronDown
          className={`kc-account-chevron w-3.5 h-3.5 transition-transform ${
            isClay ? 'text-[#374151]' : 'text-white/75'
          } ${menuOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {menuOpen && (
        <div
          className={`kc-account-panel absolute right-0 mt-2.5 w-72 p-2.5 z-50 select-text ${
            (isClay
              ? 'rounded-3xl bg-[#E6E6FA] border-[4px] border-white/65 shadow-[inset_-4px_-4px_8px_rgba(0,0,0,0.1),8px_8px_18px_rgba(0,0,0,0.16)] text-[#374151]'
              : 'rounded-2xl backdrop-blur-xl bg-white/98 border border-slate-200 shadow-[0_18px_45px_rgba(12,35,66,0.28)] text-[#15345C]')
          }`}
        >
          {/* Profile Header */}
          <div
            className={`kc-account-profile px-2.5 py-2 rounded-xl border mb-2 ${
              (isClay
                ? 'kc-subpanel'
                : 'bg-slate-50 border-slate-200/80')
            }`}
          >
            {editingName ? (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    maxLength={60}
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className={`kc-account-input flex-1 min-w-0 px-2 py-1 text-xs rounded-lg border focus:outline-none focus:ring-2 ${
                      'border-slate-300 bg-white focus:ring-[#087bee]'
                    }`}
                    autoFocus
                  />
                  <button
                    type="button"
                    disabled={savingName}
                    onClick={handleSaveName}
                    aria-label="Save display name"
                    className="kc-account-save p-1.5 rounded-lg bg-[#087bee] text-white hover:brightness-110 disabled:opacity-50"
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
                    className={`kc-account-cancel p-1.5 rounded-lg ${
                      'bg-slate-200 text-slate-600 hover:bg-slate-300'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                {nameError && <p className="kc-account-error text-[11px] text-rose-500">{nameError}</p>}
              </div>
            ) : (
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`kc-account-name text-xs font-extrabold truncate ${
                        'text-[#15345C]'
                      }`}
                    >
                      {profile.displayName}
                    </span>
                    {profile.role === 'admin' && (
                      <span
                        className={`kc-account-admin px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                          'bg-indigo-100 text-indigo-700'
                        }`}
                      >
                        Admin
                      </span>
                    )}
                  </div>
                  <div
                    className={`kc-account-email text-[11px] truncate ${
                      (isClay ? 'text-[#4B5563]' : 'text-[#64748b]')
                    }`}
                  >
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
                    (isClay
                      ? 'text-[#4B5563] hover:text-[#6D28D9] hover:bg-white/70'
                      : 'text-slate-400 hover:text-[#087bee] hover:bg-white')
                  }`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Cloud Sync Status Strip */}
            <div
              className={`kc-account-sync mt-2 pt-2 border-t flex items-center justify-between text-[11px] ${
                (isClay
                  ? 'border-[#6D28D9]/15'
                  : 'border-slate-200/80')
              }`}
            >
              <div
                className={`kc-account-sync-label flex items-center gap-1.5 ${
                  (isClay ? 'text-[#374151]' : 'text-[#526580]')
                }`}
              >
                {syncStatus.state === 'offline' ? (
                  <CloudOff className="w-3.5 h-3.5 text-amber-500" />
                ) : (
                  <Cloud
                    className={`w-3.5 h-3.5 ${
                      syncStatus.state === 'error'
                        ? 'text-rose-500'
                        : (isClay
                        ? 'text-[#6D28D9]'
                        : 'text-[#087bee]')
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
                  (isClay
                    ? 'text-[#6D28D9] hover:bg-white/70'
                    : 'text-[#087bee] hover:bg-blue-50')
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
                  (isClay
                    ? 'text-[#1F2937] hover:bg-[#ADD8E6]/65'
                    : 'text-[#15345C] hover:bg-slate-100')
                }`}
              >
                <BarChart2
                  className={`w-4 h-4 ${
                    (isClay ? 'text-[#6D28D9]' : 'text-[#087bee]')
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
                  (isClay
                    ? 'text-[#1F2937] hover:bg-[#FDBCB4]/65'
                    : 'text-[#15345C] hover:bg-slate-100')
                }`}
              >
                <Settings
                  className={`w-4 h-4 ${
                    (isClay ? 'text-[#6D28D9]' : 'text-[#087bee]')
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
