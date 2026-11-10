import React, { useState, useEffect, useCallback } from 'react';
import { Shield, ArrowLeft, Lock, Loader2, ShieldAlert } from 'lucide-react';
import { UserProfile } from '../types';
import {
  adminService,
  AdminOverviewData,
  AdminUsersListResponse,
  AdminVisitorAnalyticsResponse,
  AdminPracticeAnalyticsResponse,
  AdminSystemStatusResponse,
  buildDateRangeBounds,
  DateRangePreset
} from '../services/adminService';
import { AdminSidebar, AdminSection } from '../components/admin/AdminSidebar';
import { AdminOverview } from '../components/admin/AdminOverview';
import { AdminUsers } from '../components/admin/AdminUsers';
import { AdminVisitors } from '../components/admin/AdminVisitors';
import { AdminPractice } from '../components/admin/AdminPractice';
import { AdminSettings } from '../components/admin/AdminSettings';

interface AdminPageProps {
  isAuthLoading: boolean;
  isAuthenticated: boolean;
  profile: UserProfile | null;
  onOpenSignIn: () => void;
  onNavigateToPractice: () => void;
}

export const AdminPage: React.FC<AdminPageProps> = ({
  isAuthLoading,
  isAuthenticated,
  profile,
  onOpenSignIn,
  onNavigateToPractice
}) => {
  const [section, setSection] = useState<AdminSection>('overview');
  const [preset, setPreset] = useState<DateRangePreset>('30d');
  const todayStr = new Date().toISOString().slice(0, 10);
  const [customStart, setCustomStart] = useState<string>(todayStr);
  const [customEnd, setCustomEnd] = useState<string>(todayStr);

  // Overview state
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  // Users state
  const [usersData, setUsersData] = useState<AdminUsersListResponse | null>(null);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  // Visitors state
  const [visitorsData, setVisitorsData] = useState<AdminVisitorAnalyticsResponse | null>(null);
  const [visitorsLoading, setVisitorsLoading] = useState(false);
  const [visitorsError, setVisitorsError] = useState<string | null>(null);

  // Practice state
  const [practiceData, setPracticeData] = useState<AdminPracticeAnalyticsResponse | null>(null);
  const [practiceLoading, setPracticeLoading] = useState(false);
  const [practiceError, setPracticeError] = useState<string | null>(null);

  // System state
  const [systemData, setSystemData] = useState<AdminSystemStatusResponse | null>(null);
  const [systemLoading, setSystemLoading] = useState(false);
  const [systemError, setSystemError] = useState<string | null>(null);

  const isVerifiedAdmin = isAuthenticated && profile?.role === 'admin';

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadOverview = useCallback(async () => {
    if (!isVerifiedAdmin) return;
    const { startDate, endDate } = buildDateRangeBounds(preset, customStart, customEnd);
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const res = await adminService.getOverview(startDate, endDate);
      setOverview(res);
    } catch (err) {
      setOverviewError(err instanceof Error ? err.message : 'Failed to load overview.');
    } finally {
      setOverviewLoading(false);
    }
  }, [isVerifiedAdmin, preset, customStart, customEnd]);

  const loadUsers = useCallback(async () => {
    if (!isVerifiedAdmin) return;
    setUsersLoading(true);
    setUsersError(null);
    try {
      const res = await adminService.getUsersList({
        page,
        pageSize: 15,
        search: debouncedSearch,
        filter,
        sortBy,
        sortDir
      });
      setUsersData(res);
    } catch (err) {
      setUsersError(err instanceof Error ? err.message : 'Failed to load users.');
    } finally {
      setUsersLoading(false);
    }
  }, [isVerifiedAdmin, page, debouncedSearch, filter, sortBy, sortDir]);

  const loadVisitors = useCallback(async () => {
    if (!isVerifiedAdmin) return;
    const { startDate, endDate } = buildDateRangeBounds(preset, customStart, customEnd);
    setVisitorsLoading(true);
    setVisitorsError(null);
    try {
      const res = await adminService.getVisitorAnalytics(startDate, endDate);
      setVisitorsData(res);
    } catch (err) {
      setVisitorsError(err instanceof Error ? err.message : 'Failed to load visitor metrics.');
    } finally {
      setVisitorsLoading(false);
    }
  }, [isVerifiedAdmin, preset, customStart, customEnd]);

  const loadPractice = useCallback(async () => {
    if (!isVerifiedAdmin) return;
    const { startDate, endDate } = buildDateRangeBounds(preset, customStart, customEnd);
    setPracticeLoading(true);
    setPracticeError(null);
    try {
      const res = await adminService.getPracticeAnalytics(startDate, endDate);
      setPracticeData(res);
    } catch (err) {
      setPracticeError(err instanceof Error ? err.message : 'Failed to load practice analytics.');
    } finally {
      setPracticeLoading(false);
    }
  }, [isVerifiedAdmin, preset, customStart, customEnd]);

  const loadSystem = useCallback(async () => {
    if (!isVerifiedAdmin) return;
    setSystemLoading(true);
    setSystemError(null);
    try {
      const res = await adminService.getSystemStatus();
      setSystemData(res);
    } catch (err) {
      setSystemError(err instanceof Error ? err.message : 'Failed to load system status.');
    } finally {
      setSystemLoading(false);
    }
  }, [isVerifiedAdmin]);

  useEffect(() => {
    if (!isVerifiedAdmin) return;
    if (section === 'overview') loadOverview();
    else if (section === 'users') loadUsers();
    else if (section === 'visitors') loadVisitors();
    else if (section === 'practice') loadPractice();
    else if (section === 'system') loadSystem();
  }, [isVerifiedAdmin, section, loadOverview, loadUsers, loadVisitors, loadPractice, loadSystem]);

  if (isAuthLoading) {
    return (
      <div className="w-full max-w-2xl mx-auto px-4 py-20 flex flex-col items-center gap-3 text-[#15345C]">
        <Loader2 className="w-8 h-8 animate-spin text-[#087bee]" />
        <p className="text-xs font-semibold text-[#64748b]">Verifying session permissions...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="w-full max-w-lg mx-auto px-4 py-14 animate-fadeIn select-text">
        <div className="p-8 rounded-[28px] glass-card border border-white/95 shadow-lg text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center text-[#087bee]">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-extrabold text-[#15345C]">Administrator Sign-In Required</h1>
          <p className="text-xs text-[#64748b] leading-relaxed">
            Sign in with an administrator account to view KeyCraft platform analytics and user
            summaries.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={onOpenSignIn}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#168bff] to-[#087bee] text-white text-xs font-bold shadow-md hover:brightness-105"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={onNavigateToPractice}
              className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-[#15345C] hover:bg-slate-50"
            >
              Return to Practice
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!profile || profile.role !== 'admin') {
    return (
      <div className="w-full max-w-lg mx-auto px-4 py-14 animate-fadeIn select-text">
        <div className="p-8 rounded-[28px] glass-card border border-rose-200/70 shadow-lg text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-extrabold text-[#15345C]">Access Denied</h1>
          <p className="text-xs text-[#64748b] leading-relaxed">
            Your account (<span className="font-semibold">{profile?.email || 'signed in'}</span>) does
            not have administrator privileges. Admin endpoints are protected server-side.
          </p>
          <button
            type="button"
            onClick={onNavigateToPractice}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#087bee] text-white text-xs font-bold shadow-md hover:brightness-105"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Practice</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 py-6 pb-24 animate-fadeIn select-text">
      {/* Admin Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onNavigateToPractice}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/85 hover:bg-white text-[#15345C] text-xs font-semibold border border-white shadow-xs transition"
          >
            <ArrowLeft className="w-4 h-4 text-[#087bee]" />
            <span>Practice</span>
          </button>
          <div>
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-indigo-600" />
              <h1 className="text-xl font-extrabold text-[#15345C] tracking-tight">
                KeyCraft Admin Dashboard
              </h1>
            </div>
            <p className="text-xs text-[#64748b]">
              Live platform metrics, registered user statistics & visitor engagement
            </p>
          </div>
        </div>
      </div>

      {/* Main Responsive Sidebar + Content Area */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <AdminSidebar activeSection={section} onSelectSection={setSection} />

        <div className="flex-1 min-w-0 w-full">
          {section === 'overview' && (
            <AdminOverview
              data={overview}
              isLoading={overviewLoading}
              error={overviewError}
              preset={preset}
              customStart={customStart}
              customEnd={customEnd}
              onChangePreset={setPreset}
              onChangeCustomRange={(s, e) => {
                setCustomStart(s);
                setCustomEnd(e);
              }}
              onRefresh={loadOverview}
            />
          )}

          {section === 'users' && (
            <AdminUsers
              data={usersData}
              isLoading={usersLoading}
              error={usersError}
              search={search}
              filter={filter}
              sortBy={sortBy}
              sortDir={sortDir}
              page={page}
              onChangeSearch={setSearch}
              onChangeFilter={(f) => {
                setFilter(f);
                setPage(1);
              }}
              onChangeSort={(col) => {
                if (col === sortBy) {
                  setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
                } else {
                  setSortBy(col);
                  setSortDir('desc');
                }
                setPage(1);
              }}
              onChangePage={setPage}
              onRefresh={loadUsers}
            />
          )}

          {section === 'visitors' && (
            <AdminVisitors
              data={visitorsData}
              isLoading={visitorsLoading}
              error={visitorsError}
              preset={preset}
              customStart={customStart}
              customEnd={customEnd}
              onChangePreset={setPreset}
              onChangeCustomRange={(s, e) => {
                setCustomStart(s);
                setCustomEnd(e);
              }}
              onRefresh={loadVisitors}
            />
          )}

          {section === 'practice' && (
            <AdminPractice
              data={practiceData}
              isLoading={practiceLoading}
              error={practiceError}
              preset={preset}
              customStart={customStart}
              customEnd={customEnd}
              onChangePreset={setPreset}
              onChangeCustomRange={(s, e) => {
                setCustomStart(s);
                setCustomEnd(e);
              }}
              onRefresh={loadPractice}
            />
          )}

          {section === 'system' && (
            <AdminSettings
              data={systemData}
              isLoading={systemLoading}
              error={systemError}
              onRefresh={loadSystem}
            />
          )}
        </div>
      </div>
    </div>
  );
};
