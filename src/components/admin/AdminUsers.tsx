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
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const totalCount = data?.totalCount ?? 0;
  const pageSize = data?.pageSize ?? 15;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <div className="space-y-4">
      {/* Search & Filter Controls */}
      <div className="p-4 rounded-2xl glass-card border border-white/95 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              placeholder="Search name or email..."
              value={search}
              onChange={(e) => onChangeSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-[#15345C] focus:outline-none focus:ring-2 focus:ring-[#087bee]"
            />
          </div>

          <select
            value={filter}
            onChange={(e) => onChangeFilter(e.target.value)}
            aria-label="Filter users"
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#15345C] focus:outline-none focus:ring-2 focus:ring-[#087bee]"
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
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#15345C] focus:outline-none focus:ring-2 focus:ring-[#087bee]"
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
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#15345C] transition"
            title="Toggle sort direction"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-[#087bee]" />
            <span>{sortDir === 'desc' ? 'Desc' : 'Asc'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-[#15345C] disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#087bee] ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          {error}
        </div>
      )}

      {/* Users Table */}
      <div className="rounded-[24px] glass-card border border-white/95 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/90 border-b border-slate-200 text-[#64748b] font-bold">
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
            <tbody className="divide-y divide-slate-100 bg-white/70">
              {isLoading && !data ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-xs text-[#71839d]">
                    Loading registered users...
                  </td>
                </tr>
              ) : !data || data.users.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-xs text-[#71839d]">
                    No registered users match your current search/filter.
                  </td>
                </tr>
              ) : (
                data.users.map((u) => (
                  <tr key={u.id} className="hover:bg-blue-50/40 transition">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-[#15345C]">{u.displayName}</span>
                        {u.role === 'admin' && (
                          <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 text-[10px] font-bold">
                            Admin
                          </span>
                        )}
                        {u.emailConfirmedAt ? (
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-emerald-500"
                            aria-label="Email verified"
                          />
                        ) : (
                          <Clock
                            className="w-3.5 h-3.5 text-amber-500"
                            aria-label="Awaiting email verification"
                          />
                        )}
                      </div>
                      <div className="text-[11px] text-[#64748b]">{u.email}</div>
                    </td>
                    <td className="py-3 px-3 text-[#475569] whitespace-nowrap">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-3 text-[#475569] whitespace-nowrap">
                      {u.lastSignInAt ? new Date(u.lastSignInAt).toLocaleDateString() : 'Never'}
                    </td>
                    <td className="py-3 px-3 text-center font-bold text-[#15345C]">
                      {u.totalSessions}
                    </td>
                    <td className="py-3 px-3 text-center text-[#475569]">
                      {formatAdminDuration(u.totalPracticeSeconds)}
                    </td>
                    <td className="py-3 px-3 text-center font-semibold text-indigo-600">
                      {u.completedLevelsCount}/110
                    </td>
                    <td className="py-3 px-3 text-center font-extrabold text-[#087bee]">
                      {u.bestWpm}
                    </td>
                    <td className="py-3 px-3 text-center font-bold text-emerald-600">
                      {u.avgAccuracy}%
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedUserId(u.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#087bee] text-[11px] font-bold transition"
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
        <div className="px-4 py-3 bg-slate-50/90 border-t border-slate-200 flex items-center justify-between text-xs text-[#64748b]">
          <span>
            Showing page <strong className="text-[#15345C]">{page}</strong> of{' '}
            <strong className="text-[#15345C]">{totalPages}</strong> ({totalCount} users total)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1 || isLoading}
              onClick={() => onChangePage(page - 1)}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={page >= totalPages || isLoading}
              onClick={() => onChangePage(page + 1)}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40"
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
