import type { SupabaseClient } from '@supabase/supabase-js';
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

let loadedClient: SupabaseClient<Database> | null = null;
let clientPromise: Promise<SupabaseClient<Database> | null> | null = null;
const loadedListeners = new Set<(client: SupabaseClient<Database>) => void>();

/**
 * Check if browser storage already holds a persisted Supabase auth session key
 * so returning users boot cloud auth automatically without penalizing guest loads.
 */
export function hasStoredSupabaseSessionHint(): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && /^sb-.*-auth-token$/i.test(k)) {
        const val = localStorage.getItem(k);
        if (val && val.length > 20) {
          return true;
        }
      }
    }
  } catch {
    // Ignore storage access errors
  }
  return false;
}

export function getLoadedSupabaseClient(): SupabaseClient<Database> | null {
  return loadedClient;
}

export function onSupabaseClientLoaded(
  listener: (client: SupabaseClient<Database>) => void
): () => void {
  if (loadedClient) {
    listener(loadedClient);
  }
  loadedListeners.add(listener);
  return () => {
    loadedListeners.delete(listener);
  };
}

/**
 * Lazily import and initialize the Supabase JS client only when needed
 * (returning signed-in sessions, auth callbacks, or explicit sign-in actions).
 */
export async function getSupabaseClient(): Promise<SupabaseClient<Database> | null> {
  if (!isSupabaseConfigured) return null;
  if (loadedClient) return loadedClient;

  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js')
      .then(({ createClient }) => {
        const client = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
          auth: {
            flowType: 'pkce',
            detectSessionInUrl: true,
            persistSession: true,
            autoRefreshToken: true
          }
        });
        loadedClient = client;
        for (const listener of loadedListeners) {
          try {
            listener(client);
          } catch {
            // Ignore listener failure
          }
        }
        return client;
      })
      .catch(() => {
        clientPromise = null;
        return null;
      });
  }

  return clientPromise;
}

export function getAuthRedirectUrl(hash?: string): string | undefined {
  if (typeof window === 'undefined') return undefined;
  const cleanHash = hash ? (hash.startsWith('#') ? hash : `#${hash}`) : '';
  return `${window.location.origin}/${cleanHash}`;
}
