import React, { useEffect, useState } from 'react';
import {
  X,
  User,
  Mail,
  Calendar,
  Clock,
  CheckCircle2,
  Loader2,
  Award,
  Settings,
  AlertCircle
} from 'lucide-react';
import { adminService, AdminUserDetailResponse } from '../../services/adminService';
import { formatAdminDuration } from './AdminOverview';
import { useTheme } from '../../context/ThemeContext';

interface AdminUserDetailModalProps {
  userId: string | null;
  onClose: () => void;
}

export const AdminUserDetailModal: React.FC<AdminUserDetailModalProps> = ({
  userId,
  onClose
}) => {
  const { isDarkNeon } = useTheme();
  const [data, setData] = useState<AdminUserDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    setIsLoading(true);
    setError(null);
    adminService
      .getUserDetail(userId)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load user detail.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [userId, onClose]);

  if (!userId) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm select-text"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-[28px] kc-card-elevated border shadow-2xl">
        <div
          className={`sticky top-0 z-10 px-6 py-4 text-white flex items-center justify-between border-b ${
            isDarkNeon
              ? 'bg-gradient-to-r from-[#07132B] via-[#0B1835] to-[#07132B] border-[#00BEFF]/25'
              : 'bg-gradient-to-r from-[#071f3f] to-[#0e3566] border-transparent'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <User className="w-5 h-5 text-[#00F0FF]" />
            <div>
              <h3 className="text-base font-extrabold">User Progress Detail</h3>
              <p className="text-[11px] text-sky-200/80 font-mono">{userId}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close user detail"
            className="p-1.5 rounded-full text-sky-200 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {isLoading ? (
            <div className="py-12 flex flex-col items-center gap-2 text-xs kc-muted">
              <Loader2 className="w-6 h-6 animate-spin kc-accent-text" />
              <span>Loading user details...</span>
            </div>
          ) : error ? (
            <div
              className={`p-4 rounded-xl border text-xs flex items-center gap-2 ${
                isDarkNeon
                  ? 'bg-rose-950/60 border-rose-500/40 text-rose-200'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : data ? (
            <>
              {/* Account Card */}
              <div className="p-4 rounded-2xl kc-subpanel border flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-extrabold kc-title">
                      {data.user.displayName || 'Typist'}
                    </span>
                    <span className="px-2 py-0.5 rounded-md kc-badge-accent border text-[10px] font-bold uppercase">
                      {data.user.role}
                    </span>
                    {data.user.emailConfirmedAt ? (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          isDarkNeon
                            ? 'bg-emerald-500/20 text-[#00E59B]'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" /> Verified
                      </span>
                    ) : (
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          isDarkNeon
                            ? 'bg-amber-500/20 text-[#FFD43B]'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        Unverified
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs kc-muted">
                    <span className="inline-flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5" /> {data.user.email}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" /> Joined{' '}
                      {new Date(data.user.createdAt).toLocaleDateString()}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Last sign-in:{' '}
                      {data.user.lastSignInAt
                        ? new Date(data.user.lastSignInAt).toLocaleString()
                        : 'Never'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Performance KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="p-3.5 rounded-2xl kc-subpanel border">
                  <div className="text-[11px] font-semibold kc-muted">Sessions</div>
                  <div className="text-xl font-extrabold kc-title">
                    {data.summary.totalSessions}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl kc-subpanel border">
                  <div className="text-[11px] font-semibold kc-muted">Practice Time</div>
                  <div
                    className={`text-xl font-extrabold ${
                      isDarkNeon ? 'text-indigo-300' : 'text-indigo-700'
                    }`}
                  >
                    {formatAdminDuration(data.summary.totalPracticeSeconds)}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl kc-subpanel border">
                  <div className="text-[11px] font-semibold kc-muted">Best Speed</div>
                  <div
                    className={`text-xl font-extrabold ${
                      isDarkNeon ? 'text-[#00E59B]' : 'text-emerald-700'
                    }`}
                  >
                    {data.summary.bestWpm} WPM
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl kc-subpanel border">
                  <div className="text-[11px] font-semibold kc-muted">Avg Accuracy</div>
                  <div className="text-xl font-extrabold kc-accent-text">
                    {data.summary.avgAccuracy}%
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl kc-subpanel border">
                  <div className="text-[11px] font-semibold kc-muted">Levels Done</div>
                  <div
                    className={`text-xl font-extrabold ${
                      isDarkNeon ? 'text-[#FFD43B]' : 'text-amber-700'
                    }`}
                  >
                    {data.summary.completedLevels.length}/110
                  </div>
                </div>
              </div>

              {/* Settings Snapshot */}
              {data.settings && (
                <div className="p-4 rounded-2xl kc-subpanel border">
                  <div className="flex items-center gap-1.5 text-xs font-bold kc-title mb-2">
                    <Settings className="w-4 h-4 kc-accent-text" />
                    <span>Synced User Preferences</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] kc-muted">
                    <div>Keyboard: {String(data.settings.keyboard_style || 'glass')}</div>
                    <div>Sound: {String(data.settings.sound_profile || 'tactile')}</div>
                    <div>Font Scale: {String(data.settings.font_size || 'extralarge')}</div>
                    <div>Hands: {data.settings.show_hands ? 'Shown' : 'Hidden'}</div>
                  </div>
                </div>
              )}

              {/* Recent Sessions */}
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold kc-title mb-2.5">
                  <Award className="w-4 h-4 kc-accent-text" />
                  <span>Recent Practice Sessions (Latest 30)</span>
                </div>
                {data.recentSessions.length === 0 ? (
                  <p className="text-xs kc-muted py-4 text-center kc-subpanel border rounded-xl">
                    No cloud practice sessions saved for this user yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-2xl border kc-divider">
                    <table className="w-full text-left text-xs">
                      <thead className="kc-subpanel border-b kc-divider kc-muted">
                        <tr>
                          <th className="py-2.5 px-3">Lesson / Level</th>
                          <th className="py-2.5 px-3 text-center">WPM</th>
                          <th className="py-2.5 px-3 text-center">Accuracy</th>
                          <th className="py-2.5 px-3 text-center">Time</th>
                          <th className="py-2.5 px-3 text-right">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y kc-divider">
                        {data.recentSessions.map((s) => (
                          <tr key={s.id}>
                            <td className="py-2 px-3 font-semibold kc-text">
                              {s.lesson_title}{' '}
                              <span className="kc-muted font-normal">
                                (Lvl {s.level_number ?? 1})
                              </span>
                            </td>
                            <td className="py-2 px-3 text-center font-bold kc-accent-text">
                              {s.wpm}
                            </td>
                            <td
                              className={`py-2 px-3 text-center font-semibold ${
                                isDarkNeon ? 'text-[#00E59B]' : 'text-emerald-600'
                              }`}
                            >
                              {Number(s.accuracy).toFixed(1)}%
                            </td>
                            <td className="py-2 px-3 text-center kc-muted">{s.elapsed_seconds}s</td>
                            <td className="py-2 px-3 text-right kc-muted">
                              {new Date(s.completed_at).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
