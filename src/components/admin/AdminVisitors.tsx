import React from 'react';
import { Globe, UserCheck, Users, Eye, Clock, Info } from 'lucide-react';
import { AdminVisitorAnalyticsResponse, DateRangePreset } from '../../services/adminService';
import { AdminDateRangeControls, formatAdminDuration } from './AdminOverview';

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
      <div className="p-4 rounded-2xl bg-sky-50/80 border border-sky-200/80 text-xs text-[#1e4976] flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[#087bee] shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">How Visitor Analytics Works:</span> Visits and browsing time
          are privacy-safe estimates based on random browser IDs (no fingerprinting), active-tab
          30-second heartbeats while typing/browsing, and pagehide updates. Users who enable Do Not
          Track or opt out in Settings are excluded.
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          {error}
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="p-4 rounded-2xl glass-card border border-white/95 shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#71839d] mb-1">
                <Globe className="w-4 h-4 text-[#087bee]" />
                <span>Total Visits</span>
              </div>
              <div className="text-2xl font-extrabold text-[#15345C]">
                {data.summary.totalVisits}
              </div>
            </div>

            <div className="p-4 rounded-2xl glass-card border border-white/95 shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#71839d] mb-1">
                <Users className="w-4 h-4 text-indigo-600" />
                <span>Unique Visitors</span>
              </div>
              <div className="text-2xl font-extrabold text-indigo-600">
                {data.summary.uniqueVisitors}
              </div>
            </div>

            <div className="p-4 rounded-2xl glass-card border border-white/95 shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#71839d] mb-1">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                <span>Guest / Signed-In</span>
              </div>
              <div className="text-2xl font-extrabold text-emerald-600">
                {data.summary.guestVisitors} / {data.summary.registeredVisitors}
              </div>
            </div>

            <div className="p-4 rounded-2xl glass-card border border-white/95 shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#71839d] mb-1">
                <Eye className="w-4 h-4 text-sky-600" />
                <span>Page Views</span>
              </div>
              <div className="text-2xl font-extrabold text-sky-600">
                {data.summary.totalPageViews}
              </div>
            </div>

            <div className="p-4 rounded-2xl glass-card border border-white/95 shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#71839d] mb-1">
                <Clock className="w-4 h-4 text-amber-600" />
                <span>Avg Active Time</span>
              </div>
              <div className="text-2xl font-extrabold text-amber-600">
                {formatAdminDuration(data.summary.avgActiveSeconds)}
              </div>
              <div className="text-[11px] text-[#71839d] mt-1">
                Total est: {formatAdminDuration(data.summary.totalEstimatedActiveSeconds)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Page Traffic Breakdown */}
            <div className="p-5 rounded-[24px] glass-card border border-white/95 shadow-sm">
              <h3 className="text-sm font-extrabold text-[#15345C] mb-3">
                Most Visited Sections
              </h3>
              {data.pageTraffic.length === 0 ? (
                <p className="text-xs text-[#71839d]">No page views tracked yet in this range.</p>
              ) : (
                <div className="space-y-3">
                  {data.pageTraffic.map((item) => {
                    const pct = Math.round((item.views / maxPageViews) * 100);
                    return (
                      <div key={item.pagePath}>
                        <div className="flex justify-between text-xs font-semibold mb-1">
                          <span className="capitalize text-[#15345C]">{item.pagePath}</span>
                          <span className="text-[#087bee] font-bold">{item.views} views</span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#168bff] to-[#087bee]"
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
            <div className="p-5 rounded-[24px] glass-card border border-white/95 shadow-sm">
              <h3 className="text-sm font-extrabold text-[#15345C] mb-3">
                Recent Daily Traffic Log
              </h3>
              {data.dailyTrend.length === 0 ? (
                <p className="text-xs text-[#71839d]">No visitor activity in selected dates.</p>
              ) : (
                <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[#64748b] sticky top-0">
                      <tr>
                        <th className="py-2 px-3">Date</th>
                        <th className="py-2 px-3 text-center">Visits</th>
                        <th className="py-2 px-3 text-center">Unique</th>
                        <th className="py-2 px-3 text-right">Est. Active Mins</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {data.dailyTrend
                        .slice()
                        .reverse()
                        .slice(0, 14)
                        .map((row) => (
                          <tr key={row.date}>
                            <td className="py-2 px-3 font-medium text-[#15345C]">{row.date}</td>
                            <td className="py-2 px-3 text-center font-bold">{row.visits}</td>
                            <td className="py-2 px-3 text-center text-[#087bee] font-bold">
                              {row.uniqueVisitors}
                            </td>
                            <td className="py-2 px-3 text-right text-[#64748b]">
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
