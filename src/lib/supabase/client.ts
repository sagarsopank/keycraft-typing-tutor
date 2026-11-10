import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

function readSupabaseUrl(): string {
  try {
    const val = import.meta.env.VITE_SUPABASE_URL;
    if (typeof val === 'string' && val.trim()) {
      return val.trim();
    }
  } catch {
    // Fallback for non-Vite runtimes (e.g. Node tsx test runner)
  }
  try {
    if (typeof process !== 'undefined' && typeof process.env?.VITE_SUPABASE_URL === 'string') {
      return process.env.VITE_SUPABASE_URL.trim();
    }
  } catch {
    // Ignore
  }
  return '';
}

function readSupabasePublishableKey(): string {
  try {
    const val = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    if (typeof val === 'string' && val.trim()) {
      return val.trim();
    }
  } catch {
    // Fallback for non-Vite runtimes (e.g. Node tsx test runner)
  }
  try {
    if (
      typeof process !== 'undefined' &&
      typeof process.env?.VITE_SUPABASE_PUBLISHABLE_KEY === 'string'
    ) {
      return process.env.VITE_SUPABASE_PUBLISHABLE_KEY.trim();
    }
  } catch {
    // Ignore
  }
  return '';
}

export const SUPABASE_URL = readSupabaseUrl();
export const SUPABASE_PUBLISHABLE_KEY = readSupabasePublishableKey();

export const isSupabaseConfigured = Boolean(
  SUPABASE_URL &&
    SUPABASE_PUBLISHABLE_KEY &&
    /^https?:\/\//i.test(SUPABASE_URL) &&
    !SUPABASE_URL.includes('your-project')
);

export const supabase: SupabaseClient<Database> | null = isSupabaseConfigured
  ? createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        flowType: 'pkce',
        detectSessionInUrl: true,
        persistSession: true,
        autoRefreshToken: true
      }
    })
  : null;

export function getAuthRedirectUrl(hash?: string): string | undefined {
  if (typeof window === 'undefined') return undefined;
  const cleanHash = hash ? (hash.startsWith('#') ? hash : `#${hash}`) : '';
  return `${window.location.origin}${window.location.pathname}${cleanHash}`;
}
