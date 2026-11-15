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

const ALLOWED_EVENTS = new Set([
  'session_start',
  'page_view',
  'heartbeat',
  'session_end'
]);

const ALLOWED_PAGES = new Set([
  'home',
  'student',
  'practice',
  'lessons',
  'stats',
  'settings',
  'about',
  'privacy',
  'terms',
  'contact',
  'not-found',
  'auth',
  'reset-password',
  'admin'
]);

const ID_PATTERN = /^[a-zA-Z0-9_-]{8,120}$/;

function jsonResponse(req: Request, body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' }
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: buildCorsHeaders(req) });
  }

  if (req.method !== 'POST') {
    return jsonResponse(req, { error: 'Method not allowed' }, 405);
  }

  try {
    const rawText = await req.text();
    if (!rawText || rawText.length > 2048) {
      return jsonResponse(req, { error: 'Invalid payload size' }, 400);
    }

    const payload = JSON.parse(rawText) as Record<string, unknown>;
    const eventType = typeof payload.eventType === 'string' ? payload.eventType : '';
    const clientVisitId =
      typeof payload.clientVisitId === 'string' ? payload.clientVisitId.trim() : '';
    const visitorId = typeof payload.visitorId === 'string' ? payload.visitorId.trim() : '';
    const pagePath = typeof payload.pagePath === 'string' ? payload.pagePath.trim() : 'practice';
    const rawDelta =
      typeof payload.deltaSeconds === 'number' && Number.isFinite(payload.deltaSeconds)
        ? Math.round(payload.deltaSeconds)
        : 0;
    const deltaSeconds = Math.max(0, Math.min(60, rawDelta));

    if (!ALLOWED_EVENTS.has(eventType)) {
      return jsonResponse(req, { error: 'Invalid eventType' }, 400);
    }
    if (!ID_PATTERN.test(clientVisitId) || !ID_PATTERN.test(visitorId)) {
      return jsonResponse(req, { error: 'Invalid visitor/session identifier' }, 400);
    }
    if (!ALLOWED_PAGES.has(pagePath)) {
      return jsonResponse(req, { error: 'Invalid pagePath' }, 400);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse(req, { error: 'Server configuration error' }, 500);
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });

    // Resolve authenticated user server-side only if a user Bearer JWT is present
    let authenticatedUserId: string | null = null;
    const authHeader = req.headers.get('Authorization') ?? '';
    if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      if (token && !token.startsWith('sb_publishable_') && !token.startsWith('sb_secret_')) {
        const { data: userData } = await supabaseAdmin.auth.getUser(token);
        if (userData?.user?.id) {
          authenticatedUserId = userData.user.id;
        }
      }
    }

    const nowIso = new Date().toISOString();

    // Look up existing session by client_visit_id
    const { data: existingSession, error: lookupError } = await supabaseAdmin
      .from('visitor_sessions')
      .select('id, active_seconds, last_activity_at, last_page, user_id, is_authenticated')
      .eq('client_visit_id', clientVisitId)
      .maybeSingle();

    if (lookupError) {
      return jsonResponse(req, { error: 'Database lookup failed' }, 500);
    }

    // Atomic global minute/day budgets cannot be bypassed by rotating visitor
    // IDs, starting new sessions, or alternating page names. Fail closed if the
    // migration has not been applied, rather than allowing unbounded writes.
    const { data: budgetAllowed, error: budgetError } = await supabaseAdmin.rpc(
      'consume_analytics_budget', { p_new_session: !existingSession }
    );
    if (budgetError) return jsonResponse(req, { error: 'Analytics temporarily unavailable' }, 503);
    if (budgetAllowed !== true) {
      const response = jsonResponse(req, { error: 'Analytics request limit reached' }, 429);
      response.headers.set('Retry-After', '60');
      return response;
    }

    if (!existingSession) {
      const { data: insertedSession, error: insertError } = await supabaseAdmin
        .from('visitor_sessions')
        .upsert(
          {
            client_visit_id: clientVisitId,
            visitor_id: visitorId,
            user_id: authenticatedUserId,
            is_authenticated: Boolean(authenticatedUserId),
            entry_page: pagePath,
            last_page: pagePath,
            active_seconds: eventType === 'heartbeat' || eventType === 'session_end' ? deltaSeconds : 0,
            started_at: nowIso,
            last_activity_at: nowIso
          },
          { onConflict: 'client_visit_id', ignoreDuplicates: true }
        )
        .select('id')
        .maybeSingle();

      let sessionId = insertedSession?.id ?? null;
      if (!sessionId) {
        const { data: fallbackRow, error: fallbackError } = await supabaseAdmin
          .from('visitor_sessions')
          .select('id')
          .eq('client_visit_id', clientVisitId)
          .maybeSingle();
        if (insertError && (fallbackError || !fallbackRow)) {
          return jsonResponse(req, { error: 'Failed to create visitor session' }, 500);
        }
        sessionId = fallbackRow?.id ?? null;
      }

      if (!sessionId) {
        return jsonResponse(req, { error: 'Failed to create visitor session' }, 500);
      }

      if ((eventType === 'session_start' || eventType === 'page_view') && insertedSession?.id) {
        await supabaseAdmin.from('page_views').insert({
          visitor_session_id: sessionId,
          visitor_id: visitorId,
          user_id: authenticatedUserId,
          page_path: pagePath,
          viewed_at: nowIso
        });
      }

      return jsonResponse(req, { ok: true, sessionId });
    }

    // Per-session rate throttling to mitigate synthetic flooding
    const lastActivityMs = Date.parse(existingSession.last_activity_at || '');
    const msSinceLastActivity = Number.isFinite(lastActivityMs)
      ? Math.max(0, Date.now() - lastActivityMs)
      : 60000;

    if (eventType === 'heartbeat' && msSinceLastActivity < 5000) {
      return jsonResponse(req, { ok: true, throttled: true, sessionId: existingSession.id });
    }

    if (
      eventType === 'page_view' &&
      existingSession.last_page === pagePath &&
      msSinceLastActivity < 1500
    ) {
      return jsonResponse(req, { ok: true, throttled: true, sessionId: existingSession.id });
    }

    // Existing session update
    const updateFields: Record<string, unknown> = {
      last_page: pagePath,
      last_activity_at: nowIso
    };

    if (authenticatedUserId && !existingSession.user_id) {
      updateFields.user_id = authenticatedUserId;
      updateFields.is_authenticated = true;
    }

    if ((eventType === 'heartbeat' || eventType === 'session_end') && deltaSeconds > 0) {
      const wallGapSec = Number.isFinite(lastActivityMs)
        ? Math.max(1, Math.ceil(msSinceLastActivity / 1000) + 5)
        : 60;
      const safeIncrement = Math.min(deltaSeconds, wallGapSec);
      const nextTotal = Math.min(86400, (existingSession.active_seconds || 0) + safeIncrement);
      updateFields.active_seconds = nextTotal;
    }

    const { error: updateError } = await supabaseAdmin
      .from('visitor_sessions')
      .update(updateFields)
      .eq('id', existingSession.id);

    if (updateError) {
      return jsonResponse(req, { error: 'Failed to update visitor session' }, 500);
    }

    if (eventType === 'page_view') {
      await supabaseAdmin.from('page_views').insert({
        visitor_session_id: existingSession.id,
        visitor_id: visitorId,
        user_id: authenticatedUserId ?? existingSession.user_id,
        page_path: pagePath,
        viewed_at: nowIso
      });
    }

    return jsonResponse(req, { ok: true, sessionId: existingSession.id });
  } catch {
    return jsonResponse(req, { error: 'Invalid request' }, 400);
  }
});
