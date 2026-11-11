import React from 'react';
import { Keyboard, Clock, Zap, Target, Trophy, BookOpen } from 'lucide-react';
import { AdminPracticeAnalyticsResponse, DateRangePreset } from '../../services/adminService';
import { AdminDateRangeControls } from './AdminOverview';
import { useTheme } from '../../context/ThemeContext';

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
  const { isDarkNeon } = useTheme();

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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl glass-card shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-bold kc-muted mb-1">
                <Keyboard className="w-4 h-4 kc-accent-text" />
                <span>Total Sessions</span>
              </div>
              <div className="text-2xl font-extrabold kc-title">
                {data.summary.totalSessions}
              </div>
            </div>

            <div className="p-4 rounded-2xl glass-card shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-bold kc-muted mb-1">
                <Clock className="w-4 h-4 text-indigo-400" />
                <span>Total Practice Hours</span>
              </div>
              <div
                className={`text-2xl font-extrabold ${
                  isDarkNeon ? 'text-indigo-300' : 'text-indigo-600'
                }`}
              >
                {data.summary.totalPracticeHours}h
              </div>
            </div>

            <div className="p-4 rounded-2xl glass-card shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-bold kc-muted mb-1">
                <Zap className="w-4 h-4 text-sky-400" />
                <span>Global Avg Speed</span>
              </div>
              <div className="text-2xl font-extrabold kc-accent-text">
                {data.summary.avgWpm} WPM
              </div>
            </div>

            <div className="p-4 rounded-2xl glass-card shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-bold kc-muted mb-1">
                <Target className="w-4 h-4 text-emerald-400" />
                <span>Global Accuracy</span>
              </div>
              <div
                className={`text-2xl font-extrabold ${
                  isDarkNeon ? 'text-[#00E59B]' : 'text-emerald-600'
                }`}
              >
                {data.summary.avgAccuracy}%
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Popular Lessons */}
            <div className="p-5 rounded-[24px] glass-card shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <BookOpen className="w-4 h-4 kc-accent-text" />
                <h3 className="text-sm font-extrabold kc-title">Popular Lessons</h3>
              </div>
              {data.popularLessons.length === 0 ? (
                <p className="text-xs kc-muted">No sessions logged in this period yet.</p>
              ) : (
                <div className="overflow-x-auto rounded-xl border kc-divider">
                  <table className="w-full text-left text-xs">
                    <thead className="kc-subpanel border-b kc-divider kc-muted">
                      <tr>
                        <th className="py-2 px-3">Lesson</th>
                        <th className="py-2 px-3 text-center">Sessions</th>
                        <th className="py-2 px-3 text-center">Avg WPM</th>
                        <th className="py-2 px-3 text-right">Avg Acc</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y kc-divider">
                      {data.popularLessons.map((l) => (
                        <tr key={l.lessonId}>
                          <td className="py-2 px-3 font-semibold kc-text">{l.title}</td>
                          <td className="py-2 px-3 text-center font-bold kc-title">{l.sessions}</td>
                          <td className="py-2 px-3 text-center kc-accent-text font-bold">
                            {l.avgWpm}
                          </td>
                          <td
                            className={`py-2 px-3 text-right font-semibold ${
                              isDarkNeon ? 'text-[#00E59B]' : 'text-emerald-600'
                            }`}
                          >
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
            <div className="p-5 rounded-[24px] glass-card shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <Trophy className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-extrabold kc-title">Most Active Learners</h3>
              </div>
              {data.topActiveUsers.length === 0 ? (
                <p className="text-xs kc-muted">No active learner records yet.</p>
              ) : (
                <div className="overflow-x-auto rounded-xl border kc-divider">
                  <table className="w-full text-left text-xs">
                    <thead className="kc-subpanel border-b kc-divider kc-muted">
                      <tr>
                        <th className="py-2 px-3">Learner</th>
                        <th className="py-2 px-3 text-center">Sessions</th>
                        <th className="py-2 px-3 text-center">Minutes</th>
                        <th className="py-2 px-3 text-right">Avg WPM</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y kc-divider">
                      {data.topActiveUsers.map((u) => (
                        <tr key={u.userId}>
                          <td className="py-2 px-3 font-semibold kc-text">{u.displayName}</td>
                          <td className="py-2 px-3 text-center font-bold kc-title">{u.sessions}</td>
                          <td className="py-2 px-3 text-center kc-muted">{u.totalMinutes}m</td>
                          <td className="py-2 px-3 text-right kc-accent-text font-bold">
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
