import { useState, useEffect, useCallback } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase/client';
import {
  fetchUserProfileAndRole,
  signOutUser,
  updateUserDisplayName
} from '../services/authService';
import { UserProfile } from '../types';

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

function stripAuthCallbackSearchParams(): void {
  try {
    const url = new URL(window.location.href);
    const hasAuthParams =
      url.searchParams.has('code') ||
      url.searchParams.has('token_hash') ||
      url.searchParams.has('type');
    if (hasAuthParams) {
      url.searchParams.delete('code');
      url.searchParams.delete('token_hash');
      url.searchParams.delete('type');
      const cleaned = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState(window.history.state, '', cleaned);
    }
  } catch {
    // Ignore history restrictions
  }
}

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);
  const [isRecoveryMode, setIsRecoveryMode] = useState<boolean>(urlIndicatesRecovery);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const loadProfile = useCallback(async (targetUser: User | null) => {
    if (!targetUser) {
      setProfile(null);
      return;
    }
    const fetched = await fetchUserProfileAndRole(targetUser);
    setProfile(fetched);
  }, []);

  useEffect(() => {
    if (!supabase) {
      setIsLoading(false);
      return;
    }

    let mounted = true;
    const hadRecoveryInUrl = urlIndicatesRecovery();
    const hadAuthCodeInUrl = (() => {
      try {
        const search = window.location.search.toLowerCase();
        return search.includes('code=') || search.includes('token_hash=');
      } catch {
        return false;
      }
    })();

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
        loadProfile(nextSession.user);
      } else {
        setProfile(null);
      }
      setIsLoading(false);
    });

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        const currentSession = data.session ?? null;
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
        if (currentSession?.user) {
          loadProfile(currentSession.user);
        } else {
          setProfile(null);
        }
        stripAuthCallbackSearchParams();
        setIsLoading(false);
      })
      .catch(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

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
    refreshProfile,
    saveDisplayName,
    signOut: handleSignOut,
    clearRecoveryMode,
    clearAuthNotice
  };
}
