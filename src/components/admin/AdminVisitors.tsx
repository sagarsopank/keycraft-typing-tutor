import React from 'react';
import { Globe, UserCheck, Users, Eye, Clock, Info } from 'lucide-react';
import { AdminVisitorAnalyticsResponse, DateRangePreset } from '../../services/adminService';
import { AdminDateRangeControls, formatAdminDuration } from './AdminOverview';
import { useTheme } from '../../context/ThemeContext';

interface AdminVisitorsProps {
  data: AdminVisitorAnalyticsResponse | null;
  isLoading: boolean;
  error: string | null;
  preset: DateRangePreset;
  customStart: string;
  customEnd: string;
  onChangePreset: (p: DateRangePreset) => void;
  onChangeCustomRange: (start: string, end: string) => void;
  onRefresh: () => void;
}

export const AdminVisitors: React.FC<AdminVisitorsProps> = ({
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
  const { isDarkNeon } = useTheme();
  const maxPageViews = Math.max(1, ...(data?.pageTraffic.map((p) => p.views) ?? [1]));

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

      {/* Measurement Transparency Note */}
      <div className="p-4 rounded-2xl kc-badge-accent border text-xs flex items-start gap-2.5">
        <Info className="w-4 h-4 kc-accent-text shrink-0 mt-0.5" />
        <div className="kc-text">
          <span className="font-bold">How Visitor Analytics Works:</span> Visits and browsing time
          are privacy-safe estimates based on random browser IDs (no fingerprinting), active-tab
          30-second heartbeats while typing/browsing, and pagehide updates. Users who enable Do Not
          Track or opt out in Settings are excluded.
        </div>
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
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="p-4 rounded-2xl glass-card shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-bold kc-muted mb-1">
                <Globe className="w-4 h-4 kc-accent-text" />
                <span>Total Visits</span>
              </div>
              <div className="text-2xl font-extrabold kc-title">
                {data.summary.totalVisits}
              </div>
            </div>

            <div className="p-4 rounded-2xl glass-card shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-bold kc-muted mb-1">
                <Users className="w-4 h-4 text-indigo-400" />
                <span>Unique Visitors</span>
              </div>
              <div
                className={`text-2xl font-extrabold ${
                  isDarkNeon ? 'text-indigo-300' : 'text-indigo-600'
                }`}
              >
                {data.summary.uniqueVisitors}
              </div>
            </div>

            <div className="p-4 rounded-2xl glass-card shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-bold kc-muted mb-1">
                <UserCheck className="w-4 h-4 text-emerald-400" />
                <span>Guest / Signed-In</span>
              </div>
              <div
                className={`text-2xl font-extrabold ${
                  isDarkNeon ? 'text-[#00E59B]' : 'text-emerald-600'
                }`}
              >
                {data.summary.guestVisitors} / {data.summary.registeredVisitors}
              </div>
            </div>

            <div className="p-4 rounded-2xl glass-card shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-bold kc-muted mb-1">
                <Eye className="w-4 h-4 text-sky-400" />
                <span>Page Views</span>
              </div>
              <div className="text-2xl font-extrabold kc-accent-text">
                {data.summary.totalPageViews}
              </div>
            </div>

            <div className="p-4 rounded-2xl glass-card shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-bold kc-muted mb-1">
                <Clock className="w-4 h-4 text-amber-400" />
                <span>Avg Active Time</span>
              </div>
              <div
                className={`text-2xl font-extrabold ${
                  isDarkNeon ? 'text-[#FFD43B]' : 'text-amber-600'
                }`}
              >
                {formatAdminDuration(data.summary.avgActiveSeconds)}
              </div>
              <div className="text-[11px] kc-muted mt-1">
                Total est: {formatAdminDuration(data.summary.totalEstimatedActiveSeconds)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Page Traffic Breakdown */}
            <div className="p-5 rounded-[24px] glass-card shadow-sm">
              <h3 className="text-sm font-extrabold kc-title mb-3">
                Most Visited Sections
              </h3>
              {data.pageTraffic.length === 0 ? (
                <p className="text-xs kc-muted">No page views tracked yet in this range.</p>
              ) : (
                <div className="space-y-3">
                  {data.pageTraffic.map((item) => {
                    const pct = Math.round((item.views / maxPageViews) * 100);
                    return (
                      <div key={item.pagePath}>
                        <div className="flex justify-between text-xs font-semibold mb-1">
                          <span className="capitalize kc-text">{item.pagePath}</span>
                          <span className="kc-accent-text font-bold">{item.views} views</span>
                        </div>
                        <div
                          className={`w-full h-2.5 rounded-full overflow-hidden ${
                            isDarkNeon ? 'bg-[#07132B]' : 'bg-slate-100'
                          }`}
                        >
                          <div
                            className={`h-full rounded-full ${
                              isDarkNeon
                                ? 'bg-gradient-to-r from-[#00F0FF] to-[#087BFF]'
                                : 'bg-gradient-to-r from-[#168bff] to-[#087bee]'
                            }`}
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Daily Engagement Table */}
            <div className="p-5 rounded-[24px] glass-card shadow-sm">
              <h3 className="text-sm font-extrabold kc-title mb-3">
                Recent Daily Traffic Log
              </h3>
              {data.dailyTrend.length === 0 ? (
                <p className="text-xs kc-muted">No visitor activity in selected dates.</p>
              ) : (
                <div className="max-h-64 overflow-y-auto rounded-xl border kc-divider">
                  <table className="w-full text-left text-xs">
                    <thead className="kc-subpanel border-b kc-divider kc-muted sticky top-0">
                      <tr>
                        <th className="py-2 px-3">Date</th>
                        <th className="py-2 px-3 text-center">Visits</th>
                        <th className="py-2 px-3 text-center">Unique</th>
                        <th className="py-2 px-3 text-right">Est. Active Mins</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y kc-divider">
                      {data.dailyTrend
                        .slice()
                        .reverse()
                        .slice(0, 14)
                        .map((row) => (
                          <tr key={row.date}>
                            <td className="py-2 px-3 font-medium kc-text">{row.date}</td>
                            <td className="py-2 px-3 text-center font-bold kc-title">{row.visits}</td>
                            <td className="py-2 px-3 text-center kc-accent-text font-bold">
                              {row.uniqueVisitors}
                            </td>
                            <td className="py-2 px-3 text-right kc-muted">
                              {row.activeMinutes}m
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
