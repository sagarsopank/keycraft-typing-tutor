import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient, type SupabaseClient, type User } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

function parseDateBounds(startRaw?: unknown, endRaw?: unknown): { startIso: string; endIso: string } {
  const now = new Date();
  const defaultStart = new Date(now.getTime() - 29 * 86400000);
  defaultStart.setUTCHours(0, 0, 0, 0);

  const normalizeStart = (raw: unknown) => {
    if (typeof raw !== 'string') return defaultStart;
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return new Date(`${raw}T00:00:00.000Z`);
    const parsed = Date.parse(raw);
    return Number.isNaN(parsed) ? defaultStart : new Date(parsed);
  };

  const normalizeEnd = (raw: unknown) => {
    if (typeof raw !== 'string') return now;
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return new Date(`${raw}T23:59:59.999Z`);
    const parsed = Date.parse(raw);
    return Number.isNaN(parsed) ? now : new Date(parsed);
  };

  return {
    startIso: normalizeStart(startRaw).toISOString(),
    endIso: normalizeEnd(endRaw).toISOString()
  };
}

function toDayKey(iso: string): string {
  return iso.slice(0, 10);
}

function buildDaySeries(startIso: string, endIso: string): string[] {
  const days: string[] = [];
  const start = new Date(toDayKey(startIso) + 'T00:00:00.000Z');
  const end = new Date(toDayKey(endIso) + 'T00:00:00.000Z');
  let cursor = start.getTime();
  const limit = 180; // cap chart series length
  while (cursor <= end.getTime() && days.length < limit) {
    days.push(new Date(cursor).toISOString().slice(0, 10));
    cursor += 86400000;
  }
  return days;
}

async function listAllAuthUsers(
  supabaseAdmin: SupabaseClient
): Promise<User[]> {
  const allUsers: User[] = [];
  let page = 1;
  const perPage = 1000;
  while (page <= 20) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage });
    if (error || !data?.users) break;
    allUsers.push(...data.users);
    if (data.users.length < perPage) break;
    page += 1;
  }
  return allUsers;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ error: 'Server configuration error' }, 500);
    }

    const authHeader = req.headers.get('Authorization') ?? '';
    if (!authHeader.startsWith('Bearer ')) {
      return jsonResponse({ error: 'Missing Authorization header' }, 401);
    }
    const token = authHeader.slice(7).trim();
    if (!token) {
      return jsonResponse({ error: 'Missing token' }, 401);
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });

    // 1. Authenticate caller via Supabase Auth
    const { data: userResult, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError || !userResult?.user) {
      return jsonResponse({ error: 'Invalid or expired session' }, 401);
    }
    const caller = userResult.user;

    if (!caller.email_confirmed_at) {
      return jsonResponse({ error: 'Email verification is required for administrator access' }, 403);
    }

    // 2. Verify administrator role in public.user_roles (never user_metadata)
    const { data: roleRow, error: roleError } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', caller.id)
      .maybeSingle();

    if (roleError || roleRow?.role !== 'admin') {
      return jsonResponse({ error: 'Administrator access denied' }, 403);
    }

    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const action = typeof body.action === 'string' ? body.action : 'overview';
    const { startIso, endIso } = parseDateBounds(body.startDate, body.endDate);

    // ACTION: OVERVIEW
    if (action === 'overview') {
      const [authUsers, visitorRes, pageViewRes, practiceRes] = await Promise.all([
        listAllAuthUsers(supabaseAdmin),
        supabaseAdmin
          .from('visitor_sessions')
          .select('id, visitor_id, user_id, is_authenticated, active_seconds, started_at, last_activity_at')
          .gte('started_at', startIso)
          .lte('started_at', endIso)
          .limit(50000),
        supabaseAdmin
          .from('page_views')
          .select('id, page_path, viewed_at')
          .gte('viewed_at', startIso)
          .lte('viewed_at', endIso)
          .limit(100000),
        supabaseAdmin
          .from('practice_sessions')
          .select('id, user_id, lesson_id, lesson_title, level_number, wpm, accuracy, elapsed_seconds, completed_at')
          .gte('completed_at', startIso)
          .lte('completed_at', endIso)
          .limit(50000)
      ]);

      const nowMs = Date.now();
      const todayKey = new Date().toISOString().slice(0, 10);
      const weekAgoMs = nowMs - 7 * 86400000;
      const monthAgoMs = nowMs - 30 * 86400000;
      const activeWindowMs = nowMs - 5 * 60 * 1000;

      let newToday = 0;
      let newWeek = 0;
      let newMonth = 0;
      let recentlyActiveUsers = 0;
      const registrationsByDay = new Map<string, number>();

      for (const u of authUsers) {
        const createdMs = Date.parse(u.created_at);
        if (u.created_at.slice(0, 10) === todayKey) newToday++;
        if (createdMs >= weekAgoMs) newWeek++;
        if (createdMs >= monthAgoMs) newMonth++;
        if (u.created_at >= startIso && u.created_at <= endIso) {
          const day = toDayKey(u.created_at);
          registrationsByDay.set(day, (registrationsByDay.get(day) || 0) + 1);
        }
        if (u.last_sign_in_at && Date.parse(u.last_sign_in_at) >= weekAgoMs) {
          recentlyActiveUsers++;
        }
      }

      const visitors = visitorRes.data || [];
      const pageViews = pageViewRes.data || [];
      const sessions = practiceRes.data || [];

      const uniqueVisitorIds = new Set<string>();
      const visitorsByDay = new Map<string, Set<string>>();
      const sessionsByDay = new Map<string, number>();
      let totalActiveSeconds = 0;
      let activeSessionsNow = 0;

      for (const v of visitors) {
        uniqueVisitorIds.add(v.visitor_id);
        totalActiveSeconds += v.active_seconds || 0;
        const day = toDayKey(v.started_at);
        if (!visitorsByDay.has(day)) visitorsByDay.set(day, new Set());
        visitorsByDay.get(day)!.add(v.visitor_id);
        sessionsByDay.set(day, (sessionsByDay.get(day) || 0) + 1);
        if (Date.parse(v.last_activity_at) >= activeWindowMs) {
          activeSessionsNow++;
        }
      }

      const practiceByDay = new Map<string, number>();
      const lessonAgg = new Map<number, { lessonId: number; title: string; count: number }>();
      let totalPracticeSeconds = 0;
      let sumWpm = 0;
      let sumAcc = 0;

      for (const s of sessions) {
        totalPracticeSeconds += s.elapsed_seconds || 0;
        sumWpm += s.wpm || 0;
        sumAcc += Number(s.accuracy || 0);
        const day = toDayKey(s.completed_at);
        practiceByDay.set(day, (practiceByDay.get(day) || 0) + 1);
        const cur = lessonAgg.get(s.lesson_id) || {
          lessonId: s.lesson_id,
          title: s.lesson_title,
          count: 0
        };
        cur.count += 1;
        lessonAgg.set(s.lesson_id, cur);
      }

      const pageViewsByDay = new Map<string, number>();
      for (const pv of pageViews) {
        const day = toDayKey(pv.viewed_at);
        pageViewsByDay.set(day, (pageViewsByDay.get(day) || 0) + 1);
      }

      const days = buildDaySeries(startIso, endIso);
      const dailyTrends = days.map((date) => ({
        date,
        uniqueVisitors: visitorsByDay.get(date)?.size || 0,
        visitSessions: sessionsByDay.get(date) || 0,
        pageViews: pageViewsByDay.get(date) || 0,
        newRegistrations: registrationsByDay.get(date) || 0,
        practiceSessions: practiceByDay.get(date) || 0
      }));

      const mostPractisedLessons = Array.from(lessonAgg.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      return jsonResponse({
        userStats: {
          totalRegisteredUsers: authUsers.length,
          newToday,
          newWeek,
          newMonth,
          recentlyActiveUsers
        },
        websiteAnalytics: {
          totalVisits: visitors.length,
          uniqueVisitors: uniqueVisitorIds.size,
          totalPageViews: pageViews.length,
          activeSessions: activeSessionsNow,
          avgActiveSeconds: visitors.length > 0 ? Math.round(totalActiveSeconds / visitors.length) : 0,
          totalEstimatedActiveSeconds: totalActiveSeconds
        },
        practiceAnalytics: {
          totalPracticeSessions: sessions.length,
          totalPracticeSeconds,
          avgWpm: sessions.length > 0 ? Math.round(sumWpm / sessions.length) : 0,
          avgAccuracy:
            sessions.length > 0 ? Math.round((sumAcc / sessions.length) * 10) / 10 : 0,
          mostPractisedLessons
        },
        dailyTrends
      });
    }

    // ACTION: USERS LIST (paginated, searchable, sortable)
    if (action === 'users_list') {
      const page = Math.max(1, Number(body.page) || 1);
      const pageSize = Math.min(50, Math.max(5, Number(body.pageSize) || 15));
      const search = typeof body.search === 'string' ? body.search.trim().toLowerCase() : '';
      const filter = typeof body.filter === 'string' ? body.filter : 'all';
      const sortBy = typeof body.sortBy === 'string' ? body.sortBy : 'created_at';
      const sortDir = body.sortDir === 'asc' ? 'asc' : 'desc';

      const [authUsers, profilesRes, rolesRes, sessionsRes] = await Promise.all([
        listAllAuthUsers(supabaseAdmin),
        supabaseAdmin.from('profiles').select('id, display_name').limit(20000),
        supabaseAdmin.from('user_roles').select('user_id, role').limit(20000),
        supabaseAdmin
          .from('practice_sessions')
          .select('user_id, wpm, accuracy, elapsed_seconds, lesson_id, level_number')
          .limit(100000)
      ]);

      const profileMap = new Map<string, string>();
      for (const p of profilesRes.data || []) {
        profileMap.set(p.id, p.display_name || '');
      }
      const roleMap = new Map<string, string>();
      for (const r of rolesRes.data || []) {
        roleMap.set(r.user_id, r.role);
      }

      const aggMap = new Map<
        string,
        {
          totalSessions: number;
          totalPracticeSeconds: number;
          bestWpm: number;
          sumAccuracy: number;
          levelsCompleted: Set<string>;
        }
      >();

      for (const s of sessionsRes.data || []) {
        const cur = aggMap.get(s.user_id) || {
          totalSessions: 0,
          totalPracticeSeconds: 0,
          bestWpm: 0,
          sumAccuracy: 0,
          levelsCompleted: new Set<string>()
        };
        cur.totalSessions += 1;
        cur.totalPracticeSeconds += s.elapsed_seconds || 0;
        if ((s.wpm || 0) > cur.bestWpm) cur.bestWpm = s.wpm || 0;
        cur.sumAccuracy += Number(s.accuracy || 0);
        cur.levelsCompleted.add(`${s.lesson_id}-${s.level_number ?? 1}`);
        aggMap.set(s.user_id, cur);
      }

      const weekAgoMs = Date.now() - 7 * 86400000;
      let merged = authUsers.map((u) => {
        const agg = aggMap.get(u.id);
        const totalSessions = agg?.totalSessions || 0;
        return {
          id: u.id,
          email: u.email || '',
          displayName: profileMap.get(u.id) || (u.email ? u.email.split('@')[0] : 'Typist'),
          role: roleMap.get(u.id) || 'user',
          createdAt: u.created_at,
          lastSignInAt: u.last_sign_in_at || null,
          emailConfirmedAt: u.email_confirmed_at || null,
          totalSessions,
          totalPracticeSeconds: agg?.totalPracticeSeconds || 0,
          bestWpm: agg?.bestWpm || 0,
          avgAccuracy:
            totalSessions > 0 ? Math.round((agg!.sumAccuracy / totalSessions) * 10) / 10 : 0,
          completedLevelsCount: agg?.levelsCompleted.size || 0
        };
      });

      if (search) {
        merged = merged.filter(
          (u) =>
            u.email.toLowerCase().includes(search) ||
            u.displayName.toLowerCase().includes(search)
        );
      }

      if (filter === 'active_7d') {
        merged = merged.filter(
          (u) => u.lastSignInAt && Date.parse(u.lastSignInAt) >= weekAgoMs
        );
      } else if (filter === 'has_sessions') {
        merged = merged.filter((u) => u.totalSessions > 0);
      } else if (filter === 'no_sessions') {
        merged = merged.filter((u) => u.totalSessions === 0);
      }

      merged.sort((a, b) => {
        let cmp = 0;
        if (sortBy === 'total_sessions') cmp = a.totalSessions - b.totalSessions;
        else if (sortBy === 'best_wpm') cmp = a.bestWpm - b.bestWpm;
        else if (sortBy === 'avg_accuracy') cmp = a.avgAccuracy - b.avgAccuracy;
        else if (sortBy === 'total_practice_seconds')
          cmp = a.totalPracticeSeconds - b.totalPracticeSeconds;
        else if (sortBy === 'last_sign_in_at')
          cmp = Date.parse(a.lastSignInAt || '1970-01-01') - Date.parse(b.lastSignInAt || '1970-01-01');
        else cmp = Date.parse(a.createdAt) - Date.parse(b.createdAt);
        return sortDir === 'asc' ? cmp : -cmp;
      });

      const totalCount = merged.length;
      const start = (page - 1) * pageSize;
      const users = merged.slice(start, start + pageSize);

      return jsonResponse({ users, totalCount, page, pageSize });
    }

    // ACTION: SINGLE USER DETAIL
    if (action === 'user_detail') {
      const targetUserId = typeof body.targetUserId === 'string' ? body.targetUserId.trim() : '';
      if (!/^[0-9a-f-]{36}$/i.test(targetUserId)) {
        return jsonResponse({ error: 'Invalid targetUserId' }, 400);
      }

      const [userRes, profileRes, roleRes, settingsRes, sessionsRes] = await Promise.all([
        supabaseAdmin.auth.admin.getUserById(targetUserId),
        supabaseAdmin.from('profiles').select('*').eq('id', targetUserId).maybeSingle(),
        supabaseAdmin.from('user_roles').select('role, assigned_at').eq('user_id', targetUserId).maybeSingle(),
        supabaseAdmin.from('user_settings').select('*').eq('user_id', targetUserId).maybeSingle(),
        supabaseAdmin
          .from('practice_sessions')
          .select('*')
          .eq('user_id', targetUserId)
          .order('completed_at', { ascending: false })
          .limit(5000)
      ]);

      if (userRes.error || !userRes.data?.user) {
        return jsonResponse({ error: 'User not found' }, 404);
      }

      const authUser = userRes.data.user;
      const sessions = sessionsRes.data || [];
      const completedKeys = new Set<string>();
      let totalSeconds = 0;
      let bestWpm = 0;
      let sumAcc = 0;

      for (const s of sessions) {
        totalSeconds += s.elapsed_seconds || 0;
        if ((s.wpm || 0) > bestWpm) bestWpm = s.wpm || 0;
        sumAcc += Number(s.accuracy || 0);
        completedKeys.add(`${s.lesson_id}-${s.level_number ?? 1}`);
      }

      return jsonResponse({
        user: {
          id: authUser.id,
          email: authUser.email || '',
          displayName: profileRes.data?.display_name || '',
          role: roleRes.data?.role || 'user',
          createdAt: authUser.created_at,
          lastSignInAt: authUser.last_sign_in_at || null,
          emailConfirmedAt: authUser.email_confirmed_at || null
        },
        summary: {
          totalSessions: sessions.length,
          totalPracticeSeconds: totalSeconds,
          bestWpm,
          avgAccuracy:
            sessions.length > 0 ? Math.round((sumAcc / sessions.length) * 10) / 10 : 0,
          completedLevels: Array.from(completedKeys)
        },
        settings: settingsRes.data || null,
        recentSessions: sessions.slice(0, 30)
      });
    }

    // ACTION: VISITOR ANALYTICS
    if (action === 'visitor_analytics') {
      const [visitorRes, pageViewRes] = await Promise.all([
        supabaseAdmin
          .from('visitor_sessions')
          .select('id, visitor_id, user_id, is_authenticated, active_seconds, started_at, last_activity_at')
          .gte('started_at', startIso)
          .lte('started_at', endIso)
          .limit(50000),
        supabaseAdmin
          .from('page_views')
          .select('id, page_path, viewed_at')
          .gte('viewed_at', startIso)
          .lte('viewed_at', endIso)
          .limit(100000)
      ]);

      const visitors = visitorRes.data || [];
      const pageViews = pageViewRes.data || [];

      const uniqueAll = new Set<string>();
      const uniqueGuests = new Set<string>();
      const uniqueRegistered = new Set<string>();
      const dailyMap = new Map<string, { visits: number; unique: Set<string>; activeSeconds: number }>();
      let totalActiveSeconds = 0;

      for (const v of visitors) {
        uniqueAll.add(v.visitor_id);
        if (v.is_authenticated || v.user_id) {
          uniqueRegistered.add(v.visitor_id);
        } else {
          uniqueGuests.add(v.visitor_id);
        }
        totalActiveSeconds += v.active_seconds || 0;
        const day = toDayKey(v.started_at);
        const entry = dailyMap.get(day) || { visits: 0, unique: new Set<string>(), activeSeconds: 0 };
        entry.visits += 1;
        entry.unique.add(v.visitor_id);
        entry.activeSeconds += v.active_seconds || 0;
        dailyMap.set(day, entry);
      }

      const pageCounts = new Map<string, number>();
      for (const pv of pageViews) {
        pageCounts.set(pv.page_path, (pageCounts.get(pv.page_path) || 0) + 1);
      }

      const days = buildDaySeries(startIso, endIso);
      const dailyTrend = days.map((date) => {
        const d = dailyMap.get(date);
        return {
          date,
          visits: d?.visits || 0,
          uniqueVisitors: d?.unique.size || 0,
          activeMinutes: d ? Math.round(d.activeSeconds / 60) : 0
        };
      });

      const pageTraffic = Array.from(pageCounts.entries())
        .map(([pagePath, views]) => ({ pagePath, views }))
        .sort((a, b) => b.views - a.views);

      return jsonResponse({
        summary: {
          totalVisits: visitors.length,
          uniqueVisitors: uniqueAll.size,
          guestVisitors: uniqueGuests.size,
          registeredVisitors: uniqueRegistered.size,
          totalPageViews: pageViews.length,
          avgActiveSeconds: visitors.length > 0 ? Math.round(totalActiveSeconds / visitors.length) : 0,
          totalEstimatedActiveSeconds: totalActiveSeconds
        },
        dailyTrend,
        pageTraffic
      });
    }

    // ACTION: PRACTICE ANALYTICS
    if (action === 'practice_analytics') {
      const [sessionsRes, profilesRes] = await Promise.all([
        supabaseAdmin
          .from('practice_sessions')
          .select('user_id, lesson_id, level_number, lesson_title, wpm, accuracy, elapsed_seconds, xp_earned, completed_at')
          .gte('completed_at', startIso)
          .lte('completed_at', endIso)
          .limit(50000),
        supabaseAdmin.from('profiles').select('id, display_name').limit(20000)
      ]);

      const sessions = sessionsRes.data || [];
      const profileMap = new Map<string, string>();
      for (const p of profilesRes.data || []) {
        profileMap.set(p.id, p.display_name || 'Typist');
      }

      let totalSeconds = 0;
      let sumWpm = 0;
      let sumAcc = 0;
      const lessonCounts = new Map<number, { lessonId: number; title: string; sessions: number; sumWpm: number; sumAcc: number }>();
      const levelCounts = new Map<string, { lessonId: number; levelNumber: number; title: string; sessions: number }>();
      const userActivity = new Map<string, { userId: string; displayName: string; sessions: number; totalSeconds: number; sumWpm: number }>();
      const dailyMap = new Map<string, { sessions: number; sumWpm: number }>();

      for (const s of sessions) {
        totalSeconds += s.elapsed_seconds || 0;
        sumWpm += s.wpm || 0;
        sumAcc += Number(s.accuracy || 0);

        const lCur = lessonCounts.get(s.lesson_id) || {
          lessonId: s.lesson_id,
          title: s.lesson_title,
          sessions: 0,
          sumWpm: 0,
          sumAcc: 0
        };
        lCur.sessions += 1;
        lCur.sumWpm += s.wpm || 0;
        lCur.sumAcc += Number(s.accuracy || 0);
        lessonCounts.set(s.lesson_id, lCur);

        const lvl = s.level_number ?? 1;
        const lvlKey = `${s.lesson_id}-${lvl}`;
        const lvCur = levelCounts.get(lvlKey) || {
          lessonId: s.lesson_id,
          levelNumber: lvl,
          title: s.lesson_title,
          sessions: 0
        };
        lvCur.sessions += 1;
        levelCounts.set(lvlKey, lvCur);

        const uCur = userActivity.get(s.user_id) || {
          userId: s.user_id,
          displayName: profileMap.get(s.user_id) || 'Typist',
          sessions: 0,
          totalSeconds: 0,
          sumWpm: 0
        };
        uCur.sessions += 1;
        uCur.totalSeconds += s.elapsed_seconds || 0;
        uCur.sumWpm += s.wpm || 0;
        userActivity.set(s.user_id, uCur);

        const day = toDayKey(s.completed_at);
        const dCur = dailyMap.get(day) || { sessions: 0, sumWpm: 0 };
        dCur.sessions += 1;
        dCur.sumWpm += s.wpm || 0;
        dailyMap.set(day, dCur);
      }

      const popularLessons = Array.from(lessonCounts.values())
        .map((l) => ({
          lessonId: l.lessonId,
          title: l.title,
          sessions: l.sessions,
          avgWpm: Math.round(l.sumWpm / l.sessions),
          avgAccuracy: Math.round((l.sumAcc / l.sessions) * 10) / 10
        }))
        .sort((a, b) => b.sessions - a.sessions);

      const popularLevels = Array.from(levelCounts.values())
        .sort((a, b) => b.sessions - a.sessions)
        .slice(0, 10);

      const topActiveUsers = Array.from(userActivity.values())
        .map((u) => ({
          userId: u.userId,
          displayName: u.displayName,
          sessions: u.sessions,
          totalMinutes: Math.round(u.totalSeconds / 60),
          avgWpm: Math.round(u.sumWpm / u.sessions)
        }))
        .sort((a, b) => b.sessions - a.sessions)
        .slice(0, 10);

      const days = buildDaySeries(startIso, endIso);
      const dailyTrend = days.map((date) => {
        const d = dailyMap.get(date);
        return {
          date,
          sessions: d?.sessions || 0,
          avgWpm: d && d.sessions > 0 ? Math.round(d.sumWpm / d.sessions) : 0
        };
      });

      return jsonResponse({
        summary: {
          totalSessions: sessions.length,
          totalPracticeHours: Math.round((totalSeconds / 3600) * 10) / 10,
          totalPracticeSeconds: totalSeconds,
          avgWpm: sessions.length > 0 ? Math.round(sumWpm / sessions.length) : 0,
          avgAccuracy:
            sessions.length > 0 ? Math.round((sumAcc / sessions.length) * 10) / 10 : 0
        },
        popularLessons,
        popularLevels,
        topActiveUsers,
        dailyTrend
      });
    }

    // ACTION: SYSTEM STATUS
    if (action === 'system_status') {
      const [profilesCnt, sessionsCnt, settingsCnt, visitsCnt, pageViewsCnt] = await Promise.all([
        supabaseAdmin.from('profiles').select('id', { count: 'exact', head: true }),
        supabaseAdmin.from('practice_sessions').select('id', { count: 'exact', head: true }),
        supabaseAdmin.from('user_settings').select('user_id', { count: 'exact', head: true }),
        supabaseAdmin.from('visitor_sessions').select('id', { count: 'exact', head: true }),
        supabaseAdmin.from('page_views').select('id', { count: 'exact', head: true })
      ]);

      return jsonResponse({
        adminUser: {
          id: caller.id,
          email: caller.email || '',
          role: roleRow.role
        },
        health: {
          databaseConnected: !profilesCnt.error,
          edgeFunctionOperational: true,
          analyticsTrackingActive: true,
          checkedAt: new Date().toISOString()
        },
        tableCounts: {
          profiles: profilesCnt.count ?? 0,
          practiceSessions: sessionsCnt.count ?? 0,
          userSettings: settingsCnt.count ?? 0,
          visitorSessions: visitsCnt.count ?? 0,
          pageViews: pageViewsCnt.count ?? 0
        }
      });
    }

    return jsonResponse({ error: 'Unknown action' }, 400);
  } catch {
    return jsonResponse({ error: 'Internal server error' }, 500);
  }
});
