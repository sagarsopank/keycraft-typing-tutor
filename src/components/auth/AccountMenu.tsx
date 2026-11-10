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
      <div className="h-9 px-3 rounded-full bg-white/10 border border-white/15 flex items-center gap-2 text-xs text-sky-200 animate-pulse">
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
        className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-gradient-to-r from-[#168bff] to-[#087bee] hover:brightness-110 text-white text-xs font-bold border border-blue-300/30 shadow-[0_4px_14px_rgba(22,139,255,0.4)] transition focus:outline-none focus:ring-2 focus:ring-[#38bdf8]"
      >
        <LogIn className="w-3.5 h-3.5" />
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
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setMenuOpen((v) => !v)}
        aria-label="Open account menu"
        aria-expanded={menuOpen}
        className="flex items-center gap-2 pl-1 pr-2.5 py-0.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 transition focus:outline-none focus:ring-2 focus:ring-[#168bff]"
      >
        <div className="relative w-8 h-8 rounded-full bg-gradient-to-tr from-[#168bff] to-[#087bee] border border-white/40 shadow-sm flex items-center justify-center text-white text-xs font-extrabold">
          {initial || <User className="w-4 h-4" />}
          <span
            title={statusLabel}
            className={`w-2.5 h-2.5 rounded-full border-2 border-[#081b36] absolute -bottom-0.5 -right-0.5 ${statusDotColor}`}
          />
        </div>
        <span className="hidden md:inline max-w-[110px] truncate text-xs font-semibold text-white">
          {profile.displayName}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-white/75 transition-transform ${
            menuOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {menuOpen && (
        <div className="absolute right-0 mt-2.5 w-72 rounded-2xl bg-white/98 backdrop-blur-xl border border-slate-200 shadow-[0_18px_45px_rgba(12,35,66,0.28)] p-2.5 text-[#15345C] z-50 select-text">
          {/* Profile Header */}
          <div className="px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200/80 mb-2">
            {editingName ? (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    maxLength={60}
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="flex-1 min-w-0 px-2 py-1 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#087bee]"
                    autoFocus
                  />
                  <button
                    type="button"
                    disabled={savingName}
                    onClick={handleSaveName}
                    aria-label="Save display name"
                    className="p-1.5 rounded-lg bg-[#087bee] text-white hover:brightness-110 disabled:opacity-50"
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
                    className="p-1.5 rounded-lg bg-slate-200 text-slate-600 hover:bg-slate-300"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                {nameError && <p className="text-[11px] text-rose-600">{nameError}</p>}
              </div>
            ) : (
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold text-[#15345C] truncate">
                      {profile.displayName}
                    </span>
                    {profile.role === 'admin' && (
                      <span className="px-1.5 py-0.5 rounded-md bg-indigo-100 text-indigo-700 text-[10px] font-bold">
                        Admin
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#64748b] truncate">{profile.email}</div>
                </div>
                <button
                  type="button"
                  title="Edit display name"
                  onClick={() => {
                    setNameInput(profile.displayName);
                    setNameError(null);
                    setEditingName(true);
                  }}
                  className="p-1 rounded-lg text-slate-400 hover:text-[#087bee] hover:bg-white transition shrink-0"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Cloud Sync Status Strip */}
            <div className="mt-2 pt-2 border-t border-slate-200/80 flex items-center justify-between text-[11px]">
              <div className="flex items-center gap-1.5 text-[#526580]">
                {syncStatus.state === 'offline' ? (
                  <CloudOff className="w-3.5 h-3.5 text-amber-500" />
                ) : (
                  <Cloud
                    className={`w-3.5 h-3.5 ${
                      syncStatus.state === 'error' ? 'text-rose-500' : 'text-[#087bee]'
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
                className="p-1 rounded-md text-[#087bee] hover:bg-blue-50 disabled:opacity-50 transition"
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
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100/80 transition"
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
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#15345C] hover:bg-slate-100 transition"
            >
              <BarChart2 className="w-4 h-4 text-[#087bee]" />
              <span>Practice Statistics</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onNavigate('settings');
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#15345C] hover:bg-slate-100 transition"
            >
              <Settings className="w-4 h-4 text-[#087bee]" />
              <span>Account & Preferences</span>
            </button>

            <div className="my-1.5 border-t border-slate-100" />

            <button
              type="button"
              onClick={async () => {
                setMenuOpen(false);
                await onSignOut();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition"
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
