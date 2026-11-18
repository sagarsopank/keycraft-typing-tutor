import { isSupabaseConfigured, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '../lib/supabase/client';
import { NavTab } from '../types';

export const VISITOR_ID_KEY = 'keycraft_visitor_id_v1';
export const VISIT_SESSION_ID_KEY = 'keycraft_visit_session_v1';
export const ANALYTICS_OPT_OUT_KEY = 'keycraft_analytics_opt_out_v1';

export type AnalyticsEventType = 'session_start' | 'page_view' | 'heartbeat' | 'session_end';

function generateRandomId(prefix: string): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `${prefix}_${crypto.randomUUID()}`;
    }
  } catch {
    // Fallback below
  }
  const part1 = Math.random().toString(36).slice(2, 10);
  const part2 = Date.now().toString(36);
  return `${prefix}_${part2}_${part1}`;
}

export function isAnalyticsOptedOut(): boolean {
  try {
    if (typeof navigator !== 'undefined' && (navigator as { doNotTrack?: string }).doNotTrack === '1') {
      return true;
    }
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(ANALYTICS_OPT_OUT_KEY) === 'true';
    }
  } catch {
    // Ignore storage read restriction
  }
  return false;
}

export function setAnalyticsOptOut(optOut: boolean): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(ANALYTICS_OPT_OUT_KEY, optOut ? 'true' : 'false');
    }
  } catch {
    // Ignore
  }
}

export function getOrCreateVisitorId(): string {
  try {
    if (typeof localStorage !== 'undefined') {
      const existing = localStorage.getItem(VISITOR_ID_KEY);
      if (existing && /^[a-zA-Z0-9_-]{8,120}$/.test(existing)) {
        return existing;
      }
      const next = generateRandomId('v');
      localStorage.setItem(VISITOR_ID_KEY, next);
      return next;
    }
  } catch {
    // Ignore
  }
  return generateRandomId('v');
}

export function getOrCreateClientVisitId(): string {
  try {
    if (typeof sessionStorage !== 'undefined') {
      const existing = sessionStorage.getItem(VISIT_SESSION_ID_KEY);
      if (existing && /^[a-zA-Z0-9_-]{8,120}$/.test(existing)) {
        return existing;
      }
      const next = generateRandomId('vs');
      sessionStorage.setItem(VISIT_SESSION_ID_KEY, next);
      return next;
    }
  } catch {
    // Ignore
  }
  return generateRandomId('vs');
}

/**
 * Rotates visit IDs on auth transitions (sign out, account switch) to ensure
 * unauthenticated requests never share a visit ID with an authenticated user session.
 */
export function rotateClientVisitId(): string {
  try {
    if (typeof sessionStorage !== 'undefined') {
      const next = generateRandomId('vs');
      sessionStorage.setItem(VISIT_SESSION_ID_KEY, next);
      return next;
    }
  } catch {
    // Ignore
  }
  return generateRandomId('vs');
}

export type AnalyticsPagePath = NavTab | 'auth';

function normalizeAnalyticsPagePath(pagePath: AnalyticsPagePath): string {
  if (pagePath === 'passages' || pagePath === 'typing-test') {
    return 'practice';
  }
  return pagePath;
}

export async function sendAnalyticsEvent(params: {
  eventType: AnalyticsEventType;
  pagePath: AnalyticsPagePath;
  deltaSeconds?: number;
  accessToken?: string | null;
  keepalive?: boolean;
}): Promise<boolean> {
  if (!isSupabaseConfigured || isAnalyticsOptedOut()) {
    return false;
  }

  const clientVisitId = getOrCreateClientVisitId();
  const visitorId = getOrCreateVisitorId();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    apikey: SUPABASE_PUBLISHABLE_KEY
  };

  if (params.accessToken) {
    headers.Authorization = `Bearer ${params.accessToken}`;
  }

  const deltaSeconds =
    typeof params.deltaSeconds === 'number' && Number.isFinite(params.deltaSeconds)
      ? Math.max(0, Math.min(60, Math.round(params.deltaSeconds)))
      : 0;

  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/track-analytics`, {
      method: 'POST',
      headers,
      keepalive: Boolean(params.keepalive),
      body: JSON.stringify({
        eventType: params.eventType,
        clientVisitId,
        visitorId,
        pagePath: normalizeAnalyticsPagePath(params.pagePath),
        deltaSeconds
      })
    });
    return res.ok;
  } catch {
    // Fail silently so analytics never affects typing experience
    return false;
  }
}
