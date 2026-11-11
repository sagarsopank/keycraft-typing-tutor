import React from 'react';
import { Shield, Database, Activity, CheckCircle2, RefreshCw, Terminal } from 'lucide-react';
import { AdminSystemStatusResponse } from '../../services/adminService';
import { useTheme } from '../../context/ThemeContext';

interface AdminSettingsProps {
  data: AdminSystemStatusResponse | null;
  isLoading: boolean;
  error: string | null;
  onRefresh: () => void;
}

export const AdminSettings: React.FC<AdminSettingsProps> = ({
  data,
  isLoading,
  error,
  onRefresh
}) => {
  const { isDarkNeon } = useTheme();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between p-4 rounded-2xl glass-card shadow-xs">
        <div className="flex items-center gap-2 text-xs font-bold kc-title">
          <Database className="w-4 h-4 kc-accent-text" />
          <span>Backend Health & Database Diagnostics</span>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border kc-btn-secondary text-xs font-bold disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 kc-accent-text ${isLoading ? 'animate-spin' : ''}`} />
          <span>Run Health Check</span>
        </button>
      </div>

      {error && (
        <div
          className={`p-4 rounded-2xl border text-xs font-semibold ${
            isDarkNeon
              ? 'bg-rose-950/60 border-rose-500/40 text-rose-200'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {error}
        </div>
      )}

      {data && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Admin Identity & Service Health */}
          <div className="p-5 rounded-[24px] glass-card shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-sm font-extrabold kc-title">
              <Shield className="w-4 h-4 text-indigo-400" />
              <span>Verified Administrator Session</span>
            </div>
            <div className="p-3.5 rounded-xl kc-subpanel border text-xs space-y-1">
              <div>
                <span className="kc-muted">Email:</span>{' '}
                <strong className="kc-title">{data.adminUser.email}</strong>
              </div>
              <div>
                <span className="kc-muted">Role:</span>{' '}
                <span
                  className={`px-1.5 py-0.5 rounded font-bold uppercase text-[10px] ${
                    isDarkNeon
                      ? 'bg-indigo-500/20 text-indigo-300'
                      : 'bg-indigo-100 text-indigo-700'
                  }`}
                >
                  {data.adminUser.role}
                </span>
              </div>
              <div className="font-mono text-[11px] kc-muted break-all">
                ID: {data.adminUser.id}
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div
                className={`flex items-center justify-between p-2.5 rounded-xl border ${
                  isDarkNeon
                    ? 'bg-emerald-950/35 border-emerald-500/30'
                    : 'bg-emerald-50/70 border-emerald-200/70'
                }`}
              >
                <span className="font-semibold kc-text">PostgreSQL Connection</span>
                <span
                  className={`inline-flex items-center gap-1 font-bold ${
                    isDarkNeon ? 'text-[#00E59B]' : 'text-emerald-700'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {data.health.databaseConnected ? 'Connected' : 'Check Failed'}
                </span>
              </div>
              <div
                className={`flex items-center justify-between p-2.5 rounded-xl border ${
                  isDarkNeon
                    ? 'bg-emerald-950/35 border-emerald-500/30'
                    : 'bg-emerald-50/70 border-emerald-200/70'
                }`}
              >
                <span className="font-semibold kc-text">Admin Edge Function</span>
                <span
                  className={`inline-flex items-center gap-1 font-bold ${
                    isDarkNeon ? 'text-[#00E59B]' : 'text-emerald-700'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" /> Operational
                </span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl kc-badge-accent border">
                <span className="font-semibold kc-text">Visitor Analytics Endpoint</span>
                <span className="inline-flex items-center gap-1 kc-accent-text font-bold">
                  <Activity className="w-4 h-4" /> Active (Privacy-Safe)
                </span>
              </div>
            </div>
          </div>

          {/* Database Table Counts & Admin Promotion Guide */}
          <div className="p-5 rounded-[24px] glass-card shadow-sm space-y-4">
            <h3 className="text-sm font-extrabold kc-title">Cloud Table Row Counts</h3>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-xl kc-subpanel border">
                <div className="kc-muted text-[11px]">Profiles</div>
                <div className="text-lg font-extrabold kc-title">{data.tableCounts.profiles}</div>
              </div>
              <div className="p-3 rounded-xl kc-subpanel border">
                <div className="kc-muted text-[11px]">Practice Sessions</div>
                <div className="text-lg font-extrabold kc-title">
                  {data.tableCounts.practiceSessions}
                </div>
              </div>
              <div className="p-3 rounded-xl kc-subpanel border">
                <div className="kc-muted text-[11px]">User Settings</div>
                <div className="text-lg font-extrabold kc-title">
                  {data.tableCounts.userSettings}
                </div>
              </div>
              <div className="p-3 rounded-xl kc-subpanel border">
                <div className="kc-muted text-[11px]">Visitor Sessions / Views</div>
                <div className="text-lg font-extrabold kc-title">
                  {data.tableCounts.visitorSessions} / {data.tableCounts.pageViews}
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#040D22] border border-[#00BEFF]/25 text-sky-100 text-[11px] space-y-1.5 select-text">
              <div className="flex items-center gap-1.5 font-bold text-[#00F0FF]">
                <Terminal className="w-3.5 h-3.5" />
                <span>Granting Additional Admin Access (Supabase SQL Editor)</span>
              </div>
              <p className="text-slate-300">
                Admin roles are protected server-side and can only be assigned directly in the
                database:
              </p>
              <pre className="p-2 rounded-lg bg-slate-950/90 text-emerald-300 overflow-x-auto font-mono text-[10px]">
{`INSERT INTO public.user_roles (user_id, role)
VALUES ('<TARGET-USER-UUID>', 'admin')
ON CONFLICT (user_id) DO UPDATE SET role = 'admin';`}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
