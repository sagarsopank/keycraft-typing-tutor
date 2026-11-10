import React from 'react';
import {
  Users,
  Eye,
  Clock,
  Keyboard,
  RefreshCw,
  Calendar,
  TrendingUp,
  Award,
  Activity
} from 'lucide-react';
import { AdminOverviewData, DateRangePreset } from '../../services/adminService';

interface AdminOverviewProps {
  data: AdminOverviewData | null;
  isLoading: boolean;
  error: string | null;
  preset: DateRangePreset;
  customStart: string;
  customEnd: string;
  onChangePreset: (p: DateRangePreset) => void;
  onChangeCustomRange: (start: string, end: string) => void;
  onRefresh: () => void;
}

export function formatAdminDuration(totalSeconds: number): string {
  const sec = Math.max(0, Math.round(totalSeconds));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = sec % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${rem}s`;
  return `${rem}s`;
}

export const AdminDateRangeControls: React.FC<{
  preset: DateRangePreset;
  customStart: string;
  customEnd: string;
  onChangePreset: (p: DateRangePreset) => void;
  onChangeCustomRange: (start: string, end: string) => void;
  onRefresh: () => void;
  isLoading: boolean;
}> = ({
  preset,
  customStart,
  customEnd,
  onChangePreset,
  onChangeCustomRange,
  onRefresh,
  isLoading
}) => {
  const presets: Array<{ id: DateRangePreset; label: string }> = [
    { id: 'today', label: 'Today' },
    { id: '7d', label: '7 Days' },
    { id: '30d', label: '30 Days' },
    { id: '90d', label: '90 Days' },
    { id: 'custom', label: 'Custom' }
  ];

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl glass-card border border-white/95 shadow-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <Calendar className="w-4 h-4 text-[#087bee] mr-1" />
        {presets.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onChangePreset(p.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              preset === p.id
                ? 'bg-[#087bee] text-white shadow-xs'
                : 'bg-slate-100 text-[#15345C] hover:bg-slate-200/80'
            }`}
          >
            {p.label}
          </button>
        ))}

        {preset === 'custom' && (
          <div className="flex items-center gap-2 ml-1">
            <input
              type="date"
              value={customStart}
              onChange={(e) => onChangeCustomRange(e.target.value, customEnd)}
              className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs text-[#15345C]"
            />
            <span className="text-xs text-[#71839d]">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => onChangeCustomRange(customStart, e.target.value)}
              className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs text-[#15345C]"
            />
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onRefresh}
        disabled={isLoading}
        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-[#15345C] disabled:opacity-50 transition"
      >
        <RefreshCw className={`w-3.5 h-3.5 text-[#087bee] ${isLoading ? 'animate-spin' : ''}`} />
        <span>Refresh</span>
      </button>
    </div>
  );
};

export const AdminOverview: React.FC<AdminOverviewProps> = ({
  data,
  isLoading,
  error,
  preset,
  customStart,
  customEnd,
  onChangePreset,
  onChangeCustomRange,
  onRefresh
}) => {
  const trends = data?.dailyTrends ?? [];
  const maxVisitors = Math.max(1, ...trends.map((d) => Math.max(d.uniqueVisitors, d.visitSessions)));
  const maxActivity = Math.max(
    1,
    ...trends.map((d) => Math.max(d.newRegistrations, d.practiceSessions))
  );

  return (
    <div className="space-y-6">
      <AdminDateRangeControls
        preset={preset}
        customStart={customStart}
        customEnd={customEnd}
        onChangePreset={onChangePreset}
        onChangeCustomRange={onChangeCustomRange}
        onRefresh={onRefresh}
        isLoading={isLoading}
      />

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          {error}
        </div>
      )}

      {isLoading && !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-32 rounded-2xl glass-card animate-pulse bg-white/60" />
          ))}
        </div>
      ) : data ? (
        <>
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl glass-card border border-white/95 shadow-xs">
              <div className="flex items-center justify-between text-xs font-bold text-[#71839d] mb-2">
                <span>Registered Users</span>
                <Users className="w-4 h-4 text-[#087bee]" />
              </div>
              <div className="text-3xl font-extrabold text-[#15345C]">
                {data.userStats.totalRegisteredUsers}
              </div>
              <div className="text-[11px] text-[#64748b] mt-2 flex flex-wrap gap-x-2">
                <span>+{data.userStats.newToday} today</span>
                <span>•</span>
                <span>+{data.userStats.newWeek} 7d</span>
                <span>•</span>
                <span>{data.userStats.recentlyActiveUsers} active</span>
              </div>
            </div>

            <div className="p-5 rounded-2xl glass-card border border-white/95 shadow-xs">
              <div className="flex items-center justify-between text-xs font-bold text-[#71839d] mb-2">
                <span>Site Visits (Range)</span>
                <Eye className="w-4 h-4 text-sky-600" />
              </div>
              <div className="text-3xl font-extrabold text-[#087bee]">
                {data.websiteAnalytics.totalVisits}
              </div>
              <div className="text-[11px] text-[#64748b] mt-2">
                {data.websiteAnalytics.uniqueVisitors} unique visitors •{' '}
                {data.websiteAnalytics.totalPageViews} page views
              </div>
            </div>

            <div className="p-5 rounded-2xl glass-card border border-white/95 shadow-xs">
              <div className="flex items-center justify-between text-xs font-bold text-[#71839d] mb-2">
                <span>Active Time & Live</span>
                <Clock className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-3xl font-extrabold text-indigo-600">
                {formatAdminDuration(data.websiteAnalytics.avgActiveSeconds)}
              </div>
              <div className="text-[11px] text-[#64748b] mt-2 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-emerald-500" />
                <span>{data.websiteAnalytics.activeSessions} active sessions now</span>
              </div>
            </div>

            <div className="p-5 rounded-2xl glass-card border border-white/95 shadow-xs">
              <div className="flex items-center justify-between text-xs font-bold text-[#71839d] mb-2">
                <span>Cloud Practice</span>
                <Keyboard className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-3xl font-extrabold text-emerald-600">
                {data.practiceAnalytics.totalPracticeSessions}
              </div>
              <div className="text-[11px] text-[#64748b] mt-2">
                Avg {data.practiceAnalytics.avgWpm} WPM • {data.practiceAnalytics.avgAccuracy}% acc
              </div>
            </div>
          </div>

          {/* Trend Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Visitors & Visit Sessions Bar Chart */}
            <div className="p-5 rounded-[24px] glass-card border border-white/95 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-extrabold text-[#15345C]">
                    Daily Visitors & Visit Sessions
                  </h3>
                  <p className="text-[11px] text-[#71839d]">
                    Light blue = visits, Dark blue = unique visitors
                  </p>
                </div>
                <TrendingUp className="w-4 h-4 text-[#087bee]" />
              </div>

              {trends.length === 0 ? (
                <div className="h-44 flex items-center justify-center text-xs text-[#71839d]">
                  No data recorded in this date range yet.
                </div>
              ) : (
                <div className="bg-[#f8fbfe] rounded-2xl p-3 border border-blue-100/70">
                  <svg viewBox="0 0 600 180" className="w-full h-44">
                    <line x1="0" y1="155" x2="600" y2="155" stroke="#cbd5e1" strokeWidth="1" />
                    {trends.map((d, i) => {
                      const slotW = 600 / Math.max(1, trends.length);
                      const barW = Math.max(3, Math.min(18, slotW * 0.65));
                      const x = i * slotW + (slotW - barW) / 2;
                      const hVisits = (d.visitSessions / maxVisitors) * 135;
                      const hUnique = (d.uniqueVisitors / maxVisitors) * 135;
                      return (
                        <g key={d.date}>
                          <title>
                            {`${d.date}: ${d.visitSessions} visits, ${d.uniqueVisitors} unique visitors, ${d.pageViews} page views`}
                          </title>
                          <rect
                            x={x}
                            y={155 - hVisits}
                            width={barW}
                            height={Math.max(1, hVisits)}
                            rx="3"
                            fill="#93c5fd"
                          />
                          <rect
                            x={x}
                            y={155 - hUnique}
                            width={barW}
                            height={Math.max(1, hUnique)}
                            rx="3"
                            fill="#087bee"
                          />
                        </g>
                      );
                    })}
                  </svg>
                  <div className="flex justify-between text-[10px] text-[#71839d] mt-1 px-1">
                    <span>{trends[0]?.date}</span>
                    <span>{trends[Math.floor(trends.length / 2)]?.date}</span>
                    <span>{trends[trends.length - 1]?.date}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Practice & Registration Chart */}
            <div className="p-5 rounded-[24px] glass-card border border-white/95 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-extrabold text-[#15345C]">
                    Daily Practice Sessions & Signups
                  </h3>
                  <p className="text-[11px] text-[#71839d]">
                    Teal = practice sessions, Indigo = new signups
                  </p>
                </div>
                <Award className="w-4 h-4 text-emerald-600" />
              </div>

              {trends.length === 0 ? (
                <div className="h-44 flex items-center justify-center text-xs text-[#71839d]">
                  No activity recorded in this date range yet.
                </div>
              ) : (
                <div className="bg-[#f8fbfe] rounded-2xl p-3 border border-blue-100/70">
                  <svg viewBox="0 0 600 180" className="w-full h-44">
                    <line x1="0" y1="155" x2="600" y2="155" stroke="#cbd5e1" strokeWidth="1" />
                    {trends.map((d, i) => {
                      const slotW = 600 / Math.max(1, trends.length);
                      const halfW = Math.max(2, Math.min(10, slotW * 0.35));
                      const x = i * slotW + slotW / 2 - halfW;
                      const hPractice = (d.practiceSessions / maxActivity) * 135;
                      const hReg = (d.newRegistrations / maxActivity) * 135;
                      return (
                        <g key={d.date}>
                          <title>
                            {`${d.date}: ${d.practiceSessions} practice sessions, ${d.newRegistrations} signups`}
                          </title>
                          <rect
                            x={x}
                            y={155 - hPractice}
                            width={halfW}
                            height={Math.max(1, hPractice)}
                            rx="2"
                            fill="#10b981"
                          />
                          <rect
                            x={x + halfW + 1}
                            y={155 - hReg}
                            width={halfW}
                            height={Math.max(1, hReg)}
                            rx="2"
                            fill="#6366f1"
                          />
                        </g>
                      );
                    })}
                  </svg>
                  <div className="flex justify-between text-[10px] text-[#71839d] mt-1 px-1">
                    <span>{trends[0]?.date}</span>
                    <span>{trends[Math.floor(trends.length / 2)]?.date}</span>
                    <span>{trends[trends.length - 1]?.date}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Highlight Row */}
          <div className="p-5 rounded-[24px] glass-card border border-white/95 shadow-sm">
            <h3 className="text-sm font-extrabold text-[#15345C] mb-3">
              Most Practised Lessons (Selected Range)
            </h3>
            {data.practiceAnalytics.mostPractisedLessons.length === 0 ? (
              <p className="text-xs text-[#71839d]">
                No cloud-synced practice sessions in this time window yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {data.practiceAnalytics.mostPractisedLessons.map((item) => (
                  <div
                    key={item.lessonId}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80"
                  >
                    <div className="text-[11px] font-bold text-[#087bee]">
                      Lesson {item.lessonId}
                    </div>
                    <div className="text-xs font-bold text-[#15345C] truncate mt-0.5">
                      {item.title}
                    </div>
                    <div className="text-lg font-extrabold text-[#15345C] mt-1.5">
                      {item.count}{' '}
                      <span className="text-[11px] font-medium text-[#71839d]">sessions</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
};
