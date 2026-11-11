import React, { useState } from 'react';
import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  CheckCircle2,
  Clock,
  Eye
} from 'lucide-react';
import { AdminUsersListResponse } from '../../services/adminService';
import { formatAdminDuration } from './AdminOverview';
import { AdminUserDetailModal } from './AdminUserDetailModal';
import { useTheme } from '../../context/ThemeContext';

interface AdminUsersProps {
  data: AdminUsersListResponse | null;
  isLoading: boolean;
  error: string | null;
  search: string;
  filter: string;
  sortBy: string;
  sortDir: 'asc' | 'desc';
  page: number;
  onChangeSearch: (s: string) => void;
  onChangeFilter: (f: string) => void;
  onChangeSort: (col: string) => void;
  onChangePage: (p: number) => void;
  onRefresh: () => void;
}

export const AdminUsers: React.FC<AdminUsersProps> = ({
  data,
  isLoading,
  error,
  search,
  filter,
  sortBy,
  sortDir,
  page,
  onChangeSearch,
  onChangeFilter,
  onChangeSort,
  onChangePage,
  onRefresh
}) => {
  const { isDarkNeon } = useTheme();
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const totalCount = data?.totalCount ?? 0;
  const pageSize = data?.pageSize ?? 15;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <div className="space-y-4">
      {/* Search & Filter Controls */}
      <div className="p-4 rounded-2xl glass-card shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 kc-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              placeholder="Search name or email..."
              value={search}
              onChange={(e) => onChangeSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border kc-input text-xs focus:outline-none focus:ring-2 focus:ring-[#00B8FF]"
            />
          </div>

          <select
            value={filter}
            onChange={(e) => onChangeFilter(e.target.value)}
            aria-label="Filter users"
            className="px-3 py-2 rounded-xl border kc-input text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#00B8FF]"
          >
            <option value="all">All Users</option>
            <option value="active_7d">Active in Last 7 Days</option>
            <option value="has_sessions">Has Practice Sessions</option>
            <option value="no_sessions">No Practice Sessions Yet</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => onChangeSort(e.target.value)}
            aria-label="Sort users by"
            className="px-3 py-2 rounded-xl border kc-input text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#00B8FF]"
          >
            <option value="created_at">Sort: Join Date</option>
            <option value="last_sign_in_at">Sort: Last Sign-In</option>
            <option value="total_sessions">Sort: Sessions</option>
            <option value="best_wpm">Sort: Best WPM</option>
            <option value="avg_accuracy">Sort: Accuracy</option>
            <option value="total_practice_seconds">Sort: Practice Time</option>
          </select>

          <button
            type="button"
            onClick={() => onChangeSort(sortBy)}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border kc-btn-secondary text-xs font-bold transition"
            title="Toggle sort direction"
          >
            <ArrowUpDown className="w-3.5 h-3.5 kc-accent-text" />
            <span>{sortDir === 'desc' ? 'Desc' : 'Asc'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border kc-btn-secondary text-xs font-bold disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 kc-accent-text ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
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

      {/* Users Table */}
      <div className="rounded-[24px] glass-card shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="kc-subpanel border-b kc-divider kc-muted font-bold">
              <tr>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-3">Registered</th>
                <th className="py-3 px-3">Last Sign-In</th>
                <th className="py-3 px-3 text-center">Sessions</th>
                <th className="py-3 px-3 text-center">Practice Time</th>
                <th className="py-3 px-3 text-center">Levels</th>
                <th className="py-3 px-3 text-center">Best WPM</th>
                <th className="py-3 px-3 text-center">Accuracy</th>
                <th className="py-3 px-4 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y kc-divider">
              {isLoading && !data ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-xs kc-muted">
                    Loading registered users...
                  </td>
                </tr>
              ) : !data || data.users.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-xs kc-muted">
                    No registered users match your current search/filter.
                  </td>
                </tr>
              ) : (
                data.users.map((u) => (
                  <tr
                    key={u.id}
                    className={`transition ${isDarkNeon ? 'hover:bg-[#00B8FF]/8' : 'hover:bg-blue-50/40'}`}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold kc-title">{u.displayName}</span>
                        {u.role === 'admin' && (
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              isDarkNeon
                                ? 'bg-indigo-500/20 text-indigo-300'
                                : 'bg-indigo-100 text-indigo-700'
                            }`}
                          >
                            Admin
                          </span>
                        )}
                        {u.emailConfirmedAt ? (
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-emerald-400"
                            aria-label="Email verified"
                          />
                        ) : (
                          <Clock
                            className="w-3.5 h-3.5 text-amber-400"
                            aria-label="Awaiting email verification"
                          />
                        )}
                      </div>
                      <div className="text-[11px] kc-muted">{u.email}</div>
                    </td>
                    <td className="py-3 px-3 kc-muted whitespace-nowrap">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-3 kc-muted whitespace-nowrap">
                      {u.lastSignInAt ? new Date(u.lastSignInAt).toLocaleDateString() : 'Never'}
                    </td>
                    <td className="py-3 px-3 text-center font-bold kc-title">
                      {u.totalSessions}
                    </td>
                    <td className="py-3 px-3 text-center kc-muted">
                      {formatAdminDuration(u.totalPracticeSeconds)}
                    </td>
                    <td
                      className={`py-3 px-3 text-center font-semibold ${
                        isDarkNeon ? 'text-indigo-300' : 'text-indigo-600'
                      }`}
                    >
                      {u.completedLevelsCount}/110
                    </td>
                    <td className="py-3 px-3 text-center font-extrabold kc-accent-text">
                      {u.bestWpm}
                    </td>
                    <td
                      className={`py-3 px-3 text-center font-bold ${
                        isDarkNeon ? 'text-[#00E59B]' : 'text-emerald-600'
                      }`}
                    >
                      {u.avgAccuracy}%
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedUserId(u.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg kc-badge-accent border text-[11px] font-bold transition hover:opacity-85"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="px-4 py-3 kc-subpanel border-t kc-divider flex items-center justify-between text-xs kc-muted">
          <span>
            Showing page <strong className="kc-title">{page}</strong> of{' '}
            <strong className="kc-title">{totalPages}</strong> ({totalCount} users total)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1 || isLoading}
              onClick={() => onChangePage(page - 1)}
              className="p-1.5 rounded-lg border kc-btn-secondary disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={page >= totalPages || isLoading}
              onClick={() => onChangePage(page + 1)}
              className="p-1.5 rounded-lg border kc-btn-secondary disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <AdminUserDetailModal userId={selectedUserId} onClose={() => setSelectedUserId(null)} />
    </div>
  );
};
