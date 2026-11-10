import React from 'react';
import { Keyboard, Clock, Zap, Target, Trophy, BookOpen } from 'lucide-react';
import { AdminPracticeAnalyticsResponse, DateRangePreset } from '../../services/adminService';
import { AdminDateRangeControls } from './AdminOverview';

interface AdminPracticeProps {
  data: AdminPracticeAnalyticsResponse | null;
  isLoading: boolean;
  error: string | null;
  preset: DateRangePreset;
  customStart: string;
  customEnd: string;
  onChangePreset: (p: DateRangePreset) => void;
  onChangeCustomRange: (start: string, end: string) => void;
  onRefresh: () => void;
}

export const AdminPractice: React.FC<AdminPracticeProps> = ({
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

      {data && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl glass-card border border-white/95 shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#71839d] mb-1">
                <Keyboard className="w-4 h-4 text-[#087bee]" />
                <span>Total Sessions</span>
              </div>
              <div className="text-2xl font-extrabold text-[#15345C]">
                {data.summary.totalSessions}
              </div>
            </div>

            <div className="p-4 rounded-2xl glass-card border border-white/95 shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#71839d] mb-1">
                <Clock className="w-4 h-4 text-indigo-600" />
                <span>Total Practice Hours</span>
              </div>
              <div className="text-2xl font-extrabold text-indigo-600">
                {data.summary.totalPracticeHours}h
              </div>
            </div>

            <div className="p-4 rounded-2xl glass-card border border-white/95 shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#71839d] mb-1">
                <Zap className="w-4 h-4 text-sky-600" />
                <span>Global Avg Speed</span>
              </div>
              <div className="text-2xl font-extrabold text-sky-600">
                {data.summary.avgWpm} WPM
              </div>
            </div>

            <div className="p-4 rounded-2xl glass-card border border-white/95 shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#71839d] mb-1">
                <Target className="w-4 h-4 text-emerald-600" />
                <span>Global Accuracy</span>
              </div>
              <div className="text-2xl font-extrabold text-emerald-600">
                {data.summary.avgAccuracy}%
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Popular Lessons */}
            <div className="p-5 rounded-[24px] glass-card border border-white/95 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <BookOpen className="w-4 h-4 text-[#087bee]" />
                <h3 className="text-sm font-extrabold text-[#15345C]">Popular Lessons</h3>
              </div>
              {data.popularLessons.length === 0 ? (
                <p className="text-xs text-[#71839d]">No sessions logged in this period yet.</p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[#64748b]">
                      <tr>
                        <th className="py-2 px-3">Lesson</th>
                        <th className="py-2 px-3 text-center">Sessions</th>
                        <th className="py-2 px-3 text-center">Avg WPM</th>
                        <th className="py-2 px-3 text-right">Avg Acc</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {data.popularLessons.map((l) => (
                        <tr key={l.lessonId}>
                          <td className="py-2 px-3 font-semibold text-[#15345C]">{l.title}</td>
                          <td className="py-2 px-3 text-center font-bold">{l.sessions}</td>
                          <td className="py-2 px-3 text-center text-[#087bee] font-bold">
                            {l.avgWpm}
                          </td>
                          <td className="py-2 px-3 text-right text-emerald-600 font-semibold">
                            {l.avgAccuracy}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Most Active Users */}
            <div className="p-5 rounded-[24px] glass-card border border-white/95 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <Trophy className="w-4 h-4 text-amber-500" />
                <h3 className="text-sm font-extrabold text-[#15345C]">Most Active Learners</h3>
              </div>
              {data.topActiveUsers.length === 0 ? (
                <p className="text-xs text-[#71839d]">No active learner records yet.</p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[#64748b]">
                      <tr>
                        <th className="py-2 px-3">Learner</th>
                        <th className="py-2 px-3 text-center">Sessions</th>
                        <th className="py-2 px-3 text-center">Minutes</th>
                        <th className="py-2 px-3 text-right">Avg WPM</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {data.topActiveUsers.map((u) => (
                        <tr key={u.userId}>
                          <td className="py-2 px-3 font-semibold text-[#15345C]">{u.displayName}</td>
                          <td className="py-2 px-3 text-center font-bold">{u.sessions}</td>
                          <td className="py-2 px-3 text-center text-[#475569]">{u.totalMinutes}m</td>
                          <td className="py-2 px-3 text-right text-[#087bee] font-bold">
                            {u.avgWpm}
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
