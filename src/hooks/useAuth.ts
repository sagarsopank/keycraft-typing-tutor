import { useState, useEffect, useCallback, useRef } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import {
  getSupabaseClient,
  hasStoredSupabaseSessionHint,
  isSupabaseConfigured
} from '../lib/supabase/client';
import {
  fetchUserProfileAndRole,
  signOutUser,
  updateUserDisplayName
} from '../services/authService';
import { UserProfile } from '../types';

function urlIndicatesCallback(): boolean {
  try {
    const search = window.location.search.toLowerCase();
    const hash = window.location.hash.toLowerCase();
    return (
      search.includes('code=') ||
      search.includes('token_hash=') ||
      search.includes('type=recovery') ||
      hash.includes('access_token=') ||
      hash.includes('type=recovery') ||
      hash === '#reset-password'
    );
  } catch {
    return false;
  }
}

function urlIndicatesRecovery(): boolean {
  try {
    const search = window.location.search.toLowerCase();
    const hash = window.location.hash.toLowerCase();
    return (
      hash === '#reset-password' ||
      hash.includes('type=recovery') ||
      search.includes('type=recovery')
    );
  } catch {
    return false;
  }
}

function extractAuthCallbackErrorNotice(): string | null {
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const hashRaw = window.location.hash.startsWith('#')
      ? window.location.hash.slice(1)
      : window.location.hash;
    const hashParams = hashRaw.includes('=') ? new URLSearchParams(hashRaw) : null;

    const errCode = searchParams.get('error_code') || hashParams?.get('error_code') || '';
    const errDesc =
      searchParams.get('error_description') || hashParams?.get('error_description') || '';
    const err = searchParams.get('error') || hashParams?.get('error') || '';

    if (!err && !errCode && !errDesc) return null;

    if (errCode === 'otp_expired') {
      return 'That email link expired or was already used. If you already clicked it, try signing in with your email and password.';
    }
    return errDesc || 'Authentication link could not be completed. Please try signing in.';
  } catch {
    return null;
  }
}

function stripAuthCallbackSearchParams(): void {
  try {
    const url = new URL(window.location.href);
    const searchKeys = ['code', 'token_hash', 'type', 'error', 'error_code', 'error_description'];
    let modified = false;

    for (const k of searchKeys) {
      if (url.searchParams.has(k)) {
        url.searchParams.delete(k);
        modified = true;
      }
    }

    // Clear Supabase error fragments like #error=access_denied... while keeping valid SPA tabs
    const cleanTabs = new Set(['#lessons', '#stats', '#settings', '#admin', '#reset-password']);
    if (
      url.hash &&
      !cleanTabs.has(url.hash.toLowerCase()) &&
      (url.hash.includes('error=') || url.hash.includes('access_token=') || url.hash.includes('sb='))
    ) {
      url.hash = '';
      modified = true;
    }

    if (modified) {
      const cleaned = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState(window.history.state, '', cleaned);
    }
  } catch {
    // Ignore history restrictions
  }
}

export function useAuth() {
  const [authBootEnabled, setAuthBootEnabled] = useState<boolean>(
    () =>
      isSupabaseConfigured &&
      (hasStoredSupabaseSessionHint() || urlIndicatesCallback() || urlIndicatesRecovery())
  );
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(authBootEnabled);
  const [isRecoveryMode, setIsRecoveryMode] = useState<boolean>(urlIndicatesRecovery);
  const [authNotice, setAuthNotice] = useState<string | null>(() =>
    extractAuthCallbackErrorNotice()
  );

  const activeUserIdRef = useRef<string | null>(null);
  const profileFetchSeqRef = useRef<number>(0);

  const ensureAuthInitialized = useCallback(() => {
    if (isSupabaseConfigured) {
      setAuthBootEnabled(true);
    }
  }, []);

  const loadProfile = useCallback(async (targetUser: User | null) => {
    const seq = ++profileFetchSeqRef.current;
    if (!targetUser) {
      activeUserIdRef.current = null;
      setProfile(null);
      return;
    }
    activeUserIdRef.current = targetUser.id;
    const fetched = await fetchUserProfileAndRole(targetUser);
    if (profileFetchSeqRef.current === seq && activeUserIdRef.current === targetUser.id) {
      setProfile(fetched);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !authBootEnabled) {
      setIsLoading(false);
      return;
    }

    let mounted = true;
    let unsubscribeAuth: (() => void) | null = null;
    const hadRecoveryInUrl = urlIndicatesRecovery();
    const hadAuthCodeInUrl = (() => {
      try {
        const search = window.location.search.toLowerCase();
        return search.includes('code=') || search.includes('token_hash=');
      } catch {
        return false;
      }
    })();

    getSupabaseClient()
      .then((supabase) => {
        if (!mounted || !supabase) {
          if (mounted) setIsLoading(false);
          return;
        }

        const {
          data: { subscription }
        } = supabase.auth.onAuthStateChange((event, nextSession) => {
          if (!mounted) return;
          setSession(nextSession);
          setUser(nextSession?.user ?? null);

          if (event === 'PASSWORD_RECOVERY') {
            setIsRecoveryMode(true);
          }

          if (event === 'SIGNED_IN' && hadAuthCodeInUrl && !hadRecoveryInUrl) {
            setAuthNotice('Email verified and signed in.');
          }

          if (nextSession?.user) {
            activeUserIdRef.current = nextSession.user.id;
            loadProfile(nextSession.user);
          } else {
            activeUserIdRef.current = null;
            profileFetchSeqRef.current++;
            setProfile(null);
          }
          setIsLoading(false);
        });
        unsubscribeAuth = () => subscription.unsubscribe();

        supabase.auth
          .getSession()
          .then(({ data }) => {
            if (!mounted) return;
            const currentSession = data.session ?? null;
            setSession(currentSession);
            setUser(currentSession?.user ?? null);
            if (currentSession?.user) {
              activeUserIdRef.current = currentSession.user.id;
              loadProfile(currentSession.user);
            } else {
              activeUserIdRef.current = null;
              profileFetchSeqRef.current++;
              setProfile(null);
            }
            stripAuthCallbackSearchParams();
            setIsLoading(false);
          })
          .catch(() => {
            if (mounted) setIsLoading(false);
          });
      })
      .catch(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
      profileFetchSeqRef.current++;
      unsubscribeAuth?.();
    };
  }, [authBootEnabled, loadProfile]);

  const refreshProfile = useCallback(async () => {
    if (user) {
      await loadProfile(user);
    }
  }, [user, loadProfile]);

  const saveDisplayName = useCallback(
    async (displayName: string) => {
      if (!user) return { error: 'Not signed in.' };
      const res = await updateUserDisplayName(user.id, displayName);
      if (!res.error) {
        const trimmed = displayName.trim().slice(0, 60);
        setProfile((prev) => (prev ? { ...prev, displayName: trimmed } : prev));
      }
      return res;
    },
    [user]
  );

  const handleSignOut = useCallback(async () => {
    const res = await signOutUser();
    setSession(null);
    setUser(null);
    setProfile(null);
    setIsRecoveryMode(false);
    return res;
  }, []);

  const clearRecoveryMode = useCallback(() => setIsRecoveryMode(false), []);
  const clearAuthNotice = useCallback(() => setAuthNotice(null), []);

  return {
    isConfigured: isSupabaseConfigured,
    session,
    user,
    profile,
    isAuthenticated: Boolean(user),
    isAdmin: profile?.role === 'admin',
    isLoading,
    isRecoveryMode,
    authNotice,
    ensureAuthInitialized,
    refreshProfile,
    saveDisplayName,
    signOut: handleSignOut,
    clearRecoveryMode,
    clearAuthNotice
  };
}
