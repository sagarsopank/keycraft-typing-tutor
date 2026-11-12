import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

function resolveAllowedOrigin(req: Request): string {
  const origin = (req.headers.get('Origin') ?? '').trim();
  if (
    origin === 'https://keycraft-typing-tutor.pages.dev' ||
    /^https:\/\/[a-z0-9-]+\.keycraft-typing-tutor\.pages\.dev$/i.test(origin) ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)
  ) {
    return origin;
  }
  return 'https://keycraft-typing-tutor.pages.dev';
}

function buildCorsHeaders(req: Request): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': resolveAllowedOrigin(req),
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin'
  };
}

function jsonResponse(req: Request, body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' }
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

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: buildCorsHeaders(req) });
  }

  if (req.method !== 'POST') {
    return jsonResponse(req, { error: 'Method not allowed' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse(req, { error: 'Server configuration error' }, 500);
    }

    const authHeader = req.headers.get('Authorization') ?? '';
    if (!authHeader.startsWith('Bearer ')) {
      return jsonResponse(req, { error: 'Missing Authorization header' }, 401);
    }
    const token = authHeader.slice(7).trim();
    if (!token) {
      return jsonResponse(req, { error: 'Missing token' }, 401);
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });

    // 1. Authenticate caller via Supabase Auth
    const { data: userResult, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError || !userResult?.user) {
      return jsonResponse(req, { error: 'Invalid or expired session' }, 401);
    }
    const caller = userResult.user;

    if (!caller.email_confirmed_at) {
      return jsonResponse(req, { error: 'Email verification is required for administrator access' }, 403);
    }

    // 2. Verify administrator role in public.user_roles (never user_metadata)
    const { data: roleRow, error: roleError } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', caller.id)
      .maybeSingle();

    if (roleError || roleRow?.role !== 'admin') {
      return jsonResponse(req, { error: 'Administrator access denied' }, 403);
    }

    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const action = typeof body.action === 'string' ? body.action : 'overview';
    const { startIso, endIso } = parseDateBounds(body.startDate, body.endDate);

    // ACTION: OVERVIEW (SQL RPC aggregate)
    if (action === 'overview') {
      const { data, error } = await supabaseAdmin.rpc('admin_get_overview', {
        p_start: startIso,
        p_end: endIso
      });
      if (error || !data) {
        return jsonResponse(req, { error: 'Failed to aggregate overview metrics' }, 500);
      }
      return jsonResponse(req, data as Record<string, unknown>);
    }

    // ACTION: USERS LIST (SQL RPC paginated/filtered/sorted)
    if (action === 'users_list') {
      const page = Math.max(1, Number(body.page) || 1);
      const pageSize = Math.min(50, Math.max(5, Number(body.pageSize) || 15));
      const search = typeof body.search === 'string' ? body.search.trim() : '';
      const filter = typeof body.filter === 'string' ? body.filter : 'all';
      const sortBy = typeof body.sortBy === 'string' ? body.sortBy : 'created_at';
      const sortDir = body.sortDir === 'asc' ? 'asc' : 'desc';

      const { data, error } = await supabaseAdmin.rpc('admin_get_users_list', {
        p_page: page,
        p_page_size: pageSize,
        p_search: search,
        p_filter: filter,
        p_sort_by: sortBy,
        p_sort_dir: sortDir
      });
      if (error || !data) {
        return jsonResponse(req, { error: 'Failed to query user list' }, 500);
      }
      return jsonResponse(req, data as Record<string, unknown>);
    }

    // ACTION: SINGLE USER DETAIL
    if (action === 'user_detail') {
      const targetUserId = typeof body.targetUserId === 'string' ? body.targetUserId.trim() : '';
      if (!/^[0-9a-f-]{36}$/i.test(targetUserId)) {
        return jsonResponse(req, { error: 'Invalid targetUserId' }, 400);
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
        return jsonResponse(req, { error: 'User not found' }, 404);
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
        if (Number(s.accuracy) >= 80 && s.lesson_id < 999) {
          completedKeys.add(`${s.lesson_id}-${s.level_number ?? 1}`);
        }
      }

      return jsonResponse(req, {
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

    // ACTION: VISITOR ANALYTICS (SQL RPC aggregate)
    if (action === 'visitor_analytics') {
      const { data, error } = await supabaseAdmin.rpc('admin_get_visitor_analytics', {
        p_start: startIso,
        p_end: endIso
      });
      if (error || !data) {
        return jsonResponse(req, { error: 'Failed to aggregate visitor analytics' }, 500);
      }
      return jsonResponse(req, data as Record<string, unknown>);
    }

    // ACTION: PRACTICE ANALYTICS (SQL RPC aggregate)
    if (action === 'practice_analytics') {
      const { data, error } = await supabaseAdmin.rpc('admin_get_practice_analytics', {
        p_start: startIso,
        p_end: endIso
      });
      if (error || !data) {
        return jsonResponse(req, { error: 'Failed to aggregate practice analytics' }, 500);
      }
      return jsonResponse(req, data as Record<string, unknown>);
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

      return jsonResponse(req, {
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

    return jsonResponse(req, { error: 'Unknown action' }, 400);
  } catch {
    return jsonResponse(req, { error: 'Internal server error' }, 500);
  }
});
