import React from 'react';
import { Shield, Database, Activity, CheckCircle2, RefreshCw, Terminal } from 'lucide-react';
import { AdminSystemStatusResponse } from '../../services/adminService';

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
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between p-4 rounded-2xl glass-card border border-white/95 shadow-xs">
        <div className="flex items-center gap-2 text-xs font-bold text-[#15345C]">
          <Database className="w-4 h-4 text-[#087bee]" />
          <span>Backend Health & Database Diagnostics</span>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-[#15345C] disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#087bee] ${isLoading ? 'animate-spin' : ''}`} />
          <span>Run Health Check</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          {error}
        </div>
      )}

      {data && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Admin Identity & Service Health */}
          <div className="p-5 rounded-[24px] glass-card border border-white/95 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#15345C]">
              <Shield className="w-4 h-4 text-indigo-600" />
              <span>Verified Administrator Session</span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <div>
                <span className="text-[#64748b]">Email:</span>{' '}
                <strong className="text-[#15345C]">{data.adminUser.email}</strong>
              </div>
              <div>
                <span className="text-[#64748b]">Role:</span>{' '}
                <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 font-bold uppercase text-[10px]">
                  {data.adminUser.role}
                </span>
              </div>
              <div className="font-mono text-[11px] text-[#64748b] break-all">
                ID: {data.adminUser.id}
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70">
                <span className="font-semibold text-[#15345C]">PostgreSQL Connection</span>
                <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                  {data.health.databaseConnected ? 'Connected' : 'Check Failed'}
                </span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70">
                <span className="font-semibold text-[#15345C]">Admin Edge Function</span>
                <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                  <CheckCircle2 className="w-4 h-4" /> Operational
                </span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-sky-50/70 border border-sky-200/70">
                <span className="font-semibold text-[#15345C]">Visitor Analytics Endpoint</span>
                <span className="inline-flex items-center gap-1 text-[#087bee] font-bold">
                  <Activity className="w-4 h-4" /> Active (Privacy-Safe)
                </span>
              </div>
            </div>
          </div>

          {/* Database Table Counts & Admin Promotion Guide */}
          <div className="p-5 rounded-[24px] glass-card border border-white/95 shadow-sm space-y-4">
            <h3 className="text-sm font-extrabold text-[#15345C]">Cloud Table Row Counts</h3>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[#64748b] text-[11px]">Profiles</div>
                <div className="text-lg font-extrabold text-[#15345C]">{data.tableCounts.profiles}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[#64748b] text-[11px]">Practice Sessions</div>
                <div className="text-lg font-extrabold text-[#15345C]">
                  {data.tableCounts.practiceSessions}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[#64748b] text-[11px]">User Settings</div>
                <div className="text-lg font-extrabold text-[#15345C]">
                  {data.tableCounts.userSettings}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[#64748b] text-[11px]">Visitor Sessions / Views</div>
                <div className="text-lg font-extrabold text-[#15345C]">
                  {data.tableCounts.visitorSessions} / {data.tableCounts.pageViews}
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-900 text-sky-100 text-[11px] space-y-1.5 select-text">
              <div className="flex items-center gap-1.5 font-bold text-sky-300">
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
