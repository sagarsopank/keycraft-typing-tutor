import { getSupabaseClient } from '../lib/supabase/client';

export type DateRangePreset = 'today' | '7d' | '30d' | '90d' | 'custom';

export interface DailyOverviewTrendPoint {
  date: string;
  uniqueVisitors: number;
  visitSessions: number;
  pageViews: number;
  newRegistrations: number;
  practiceSessions: number;
}

export interface AdminOverviewData {
  userStats: {
    totalRegisteredUsers: number;
    newToday: number;
    newWeek: number;
    newMonth: number;
    recentlyActiveUsers: number;
  };
  websiteAnalytics: {
    totalVisits: number;
    uniqueVisitors: number;
    totalPageViews: number;
    activeSessions: number;
    avgActiveSeconds: number;
    totalEstimatedActiveSeconds: number;
  };
  practiceAnalytics: {
    totalPracticeSessions: number;
    totalPracticeSeconds: number;
    avgWpm: number;
    avgAccuracy: number;
    mostPractisedLessons: Array<{ lessonId: number; title: string; count: number }>;
  };
  dailyTrends: DailyOverviewTrendPoint[];
}

export interface AdminUserSummary {
  id: string;
  email: string;
  displayName: string;
  role: string;
  createdAt: string;
  lastSignInAt: string | null;
  emailConfirmedAt: string | null;
  totalSessions: number;
  totalPracticeSeconds: number;
  bestWpm: number;
  avgAccuracy: number;
  completedLevelsCount: number;
}

export interface AdminUsersListResponse {
  users: AdminUserSummary[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface AdminUserDetailResponse {
  user: {
    id: string;
    email: string;
    displayName: string;
    role: string;
    createdAt: string;
    lastSignInAt: string | null;
    emailConfirmedAt: string | null;
  };
  summary: {
    totalSessions: number;
    totalPracticeSeconds: number;
    bestWpm: number;
    avgAccuracy: number;
    completedLevels: string[];
  };
  settings: Record<string, unknown> | null;
  recentSessions: Array<{
    id: string;
    client_session_id: string;
    lesson_id: number;
    level_number: number | null;
    lesson_title: string;
    wpm: number;
    raw_wpm: number;
    accuracy: number;
    error_count: number;
    elapsed_seconds: number;
    xp_earned: number;
    completed_at: string;
  }>;
}

export interface AdminVisitorAnalyticsResponse {
  summary: {
    totalVisits: number;
    uniqueVisitors: number;
    guestVisitors: number;
    registeredVisitors: number;
    totalPageViews: number;
    avgActiveSeconds: number;
    totalEstimatedActiveSeconds: number;
  };
  dailyTrend: Array<{
    date: string;
    visits: number;
    uniqueVisitors: number;
    activeMinutes: number;
  }>;
  pageTraffic: Array<{ pagePath: string; views: number }>;
}

export interface AdminPracticeAnalyticsResponse {
  summary: {
    totalSessions: number;
    totalPracticeHours: number;
    totalPracticeSeconds: number;
    avgWpm: number;
    avgAccuracy: number;
  };
  popularLessons: Array<{
    lessonId: number;
    title: string;
    sessions: number;
    avgWpm: number;
    avgAccuracy: number;
  }>;
  popularLevels: Array<{
    lessonId: number;
    levelNumber: number;
    title: string;
    sessions: number;
  }>;
  topActiveUsers: Array<{
    userId: string;
    displayName: string;
    sessions: number;
    totalMinutes: number;
    avgWpm: number;
  }>;
  dailyTrend: Array<{
    date: string;
    sessions: number;
    avgWpm: number;
  }>;
}

export interface AdminSystemStatusResponse {
  adminUser: {
    id: string;
    email: string;
    role: string;
  };
  health: {
    databaseConnected: boolean;
    edgeFunctionOperational: boolean;
    analyticsTrackingActive: boolean;
    checkedAt: string;
  };
  tableCounts: {
    profiles: number;
    practiceSessions: number;
    userSettings: number;
    visitorSessions: number;
    pageViews: number;
  };
}

export function buildDateRangeBounds(
  preset: DateRangePreset,
  customStart?: string,
  customEnd?: string
): { startDate: string; endDate: string } {
  const now = new Date();
  if (preset === 'custom' && customStart && customEnd) {
    return {
      startDate: customStart,
      endDate: customEnd
    };
  }

  const start = new Date(now);
  if (preset === 'today') {
    start.setUTCHours(0, 0, 0, 0);
  } else if (preset === '7d') {
    start.setTime(now.getTime() - 6 * 86400000);
    start.setUTCHours(0, 0, 0, 0);
  } else if (preset === '90d') {
    start.setTime(now.getTime() - 89 * 86400000);
    start.setUTCHours(0, 0, 0, 0);
  } else {
    start.setTime(now.getTime() - 29 * 86400000);
    start.setUTCHours(0, 0, 0, 0);
  }

  return {
    startDate: start.toISOString(),
    endDate: now.toISOString()
  };
}

async function callAdminApi<T>(payload: Record<string, unknown>): Promise<T> {
  const supabase = await getSupabaseClient();
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data, error } = await supabase.functions.invoke('admin-api', {
    body: payload
  });

  if (error) {
    const context = (error as { context?: { status?: number } })?.context;
    if (context?.status === 401) {
      throw new Error('Your session expired. Please sign in again.');
    }
    if (context?.status === 403) {
      throw new Error('Access denied: administrator role required.');
    }
    throw new Error(error.message || 'Failed to load admin analytics.');
  }

  if (data && typeof data === 'object' && 'error' in data) {
    throw new Error(String((data as { error: unknown }).error));
  }

  return data as T;
}

export const adminService = {
  getOverview(startDate: string, endDate: string) {
    return callAdminApi<AdminOverviewData>({ action: 'overview', startDate, endDate });
  },
  getUsersList(params: {
    page: number;
    pageSize: number;
    search: string;
    filter: string;
    sortBy: string;
    sortDir: 'asc' | 'desc';
  }) {
    return callAdminApi<AdminUsersListResponse>({ action: 'users_list', ...params });
  },
  getUserDetail(targetUserId: string) {
    return callAdminApi<AdminUserDetailResponse>({ action: 'user_detail', targetUserId });
  },
  getVisitorAnalytics(startDate: string, endDate: string) {
    return callAdminApi<AdminVisitorAnalyticsResponse>({
      action: 'visitor_analytics',
      startDate,
      endDate
    });
  },
  getPracticeAnalytics(startDate: string, endDate: string) {
    return callAdminApi<AdminPracticeAnalyticsResponse>({
      action: 'practice_analytics',
      startDate,
      endDate
    });
  },
  getSystemStatus() {
    return callAdminApi<AdminSystemStatusResponse>({ action: 'system_status' });
  }
};
