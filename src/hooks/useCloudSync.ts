import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../lib/supabase/database.types';
import { getLoadedSupabaseClient, onSupabaseClientLoaded } from '../lib/supabase/client';
import { AppSettings, CloudSyncStatus, PracticeSession } from '../types';
import {
  calculateCumulativeXp,
  createSupabaseSyncTransport,
  flushPendingSyncForUser,
  getInMemoryPendingSessions,
  mergeSessions,
  recordAndSyncSessionForUser,
  saveAndSyncSettingsForUser,
  syncOnAuthenticatedSession
} from '../services/syncService';
import { exportSessionsAsJson } from '../utils/exportUtils';
import {
  getGuestGenuineSessions,
  getPendingSyncQueue,
  getUserSessionsCache,
  getUserSettingsCache
} from '../utils/cloudStorageCache';
import { getStoredSessions, saveSessionToStorage, clearStoredSessions } from '../utils/historyStorage';
import {
  DEFAULT_SETTINGS,
  getStoredSettings,
  saveSettingsToStorage
} from '../utils/settingsStorage';
import { saveGuestSettingsTimestamp } from '../utils/cloudStorageCache';
import { setAnalyticsOptOut } from '../services/analyticsService';
import { ScopedDebounce } from '../utils/scopedDebounce';

export function useCloudSync(params: {
  userId: string | null;
  isAuthLoading: boolean;
  onApplyHistory: (sessions: PracticeSession[]) => void;
  onApplySettings: (settings: AppSettings) => void;
  onApplyXp: (xp: number) => void;
  onApplyAnalyticsOptOut?: (optOut: boolean) => void;
}) {
  const { userId, isAuthLoading, onApplyHistory, onApplySettings, onApplyXp, onApplyAnalyticsOptOut } = params;

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>({
    state: 'idle',
    pendingCount: 0,
    lastSyncedAt: null,
    lastError: null
  });

  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [supabaseClient, setSupabaseClient] = useState<SupabaseClient<Database> | null>(() =>
    getLoadedSupabaseClient()
  );

  useEffect(() => {
    return onSupabaseClientLoaded((client) => {
      setSupabaseClient((prev) => prev || client);
    });
  }, []);

  const transport = useMemo(
    () => (supabaseClient ? createSupabaseSyncTransport(supabaseClient) : null),
    [supabaseClient]
  );

  // Tracks active user ID to prevent race conditions across async sync operations
  const activeUserIdRef = useRef<string | null>(userId);
  activeUserIdRef.current = userId;

  const prevUserIdRef = useRef<string | null>(null);
  const syncRunSeqRef = useRef<number>(0);
  const settingsDebounce = useMemo(() => new ScopedDebounce(() => activeUserIdRef.current), []);
  const onApplyAnalyticsOptOutRef = useRef(onApplyAnalyticsOptOut);
  onApplyAnalyticsOptOutRef.current = onApplyAnalyticsOptOut;

  useEffect(() => {
    settingsDebounce.cancel();
  }, [userId, settingsDebounce]);

  useEffect(() => {
    return () => {
      settingsDebounce.cancel();
    };
  }, [settingsDebounce]);

  // Track browser online / offline transitions and auto-flush pending items
  useEffect(() => {
    const handleOnline = async () => {
      setIsOnline(true);
      const currentUid = activeUserIdRef.current;
      if (!currentUid || !transport) return;

      setSyncStatus((prev) => ({ ...prev, state: 'syncing', lastError: null }));
      let res;
      try {
        res = await flushPendingSyncForUser({ transport, userId: currentUid, isOnline: true });
      } catch {
        if (activeUserIdRef.current === currentUid) {
          setSyncStatus((prev) => ({ ...prev, state: 'error', lastError: 'Cloud sync could not finish. Please retry.' }));
        }
        return;
      }
      if (activeUserIdRef.current !== currentUid) return;
      setSyncStatus({
        state: res.error ? 'error' : 'synced',
        pendingCount: res.pendingCount,
        lastSyncedAt: res.error ? null : Date.now(),
        lastError: res.error
      });
    };

    const handleOffline = () => {
      setIsOnline(false);
      setSyncStatus((prev) => ({
        ...prev,
        state: 'offline'
      }));
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [transport]);

  // Synchronize whenever authenticated userId changes
  useEffect(() => {
    if (isAuthLoading) return;

    const prevUid = prevUserIdRef.current;
    prevUserIdRef.current = userId;
    ++syncRunSeqRef.current;

    // Case 1: Logged out or switched from user back to Guest
    if (!userId) {
      if (prevUid) {
        const guestSessions = getStoredSessions();
        const guestSettings = getStoredSettings();
        onApplyHistory(guestSessions);
        onApplySettings(guestSettings);
        onApplyXp(calculateCumulativeXp(getGuestGenuineSessions(), 250));
      }
      setSyncStatus({
        state: 'idle',
        pendingCount: 0,
        lastSyncedAt: null,
        lastError: null
      });
      return;
    }

    // Case 2: Signed in or switched to a different account
    if (prevUid !== userId) {
      onApplyHistory(getUserSessionsCache(userId));
      onApplySettings(getUserSettingsCache(userId)?.settings ?? getStoredSettings());
    }
    const runSeq = ++syncRunSeqRef.current;
    const initialPending = getPendingSyncQueue(userId).length;
    setSyncStatus({
      state: isOnline ? 'syncing' : 'offline',
      pendingCount: initialPending,
      lastSyncedAt: null,
      lastError: null
    });

    syncOnAuthenticatedSession({
      transport,
      userId,
      isOnline
    })
      .then((res) => {
        if (syncRunSeqRef.current !== runSeq || activeUserIdRef.current !== userId) {
          return;
        }
        const latestHistory = mergeSessions(res.sessions, getUserSessionsCache(userId));
        onApplyHistory(latestHistory);
        onApplyXp(calculateCumulativeXp(latestHistory, 250));

        if (res.settings) {
          onApplySettings(res.settings);
        }
        if (typeof res.analyticsOptOut === 'boolean') {
          setAnalyticsOptOut(res.analyticsOptOut);
          onApplyAnalyticsOptOutRef.current?.(res.analyticsOptOut);
        }

        if (res.syncedNowCount > 0) {
          setSyncNotice(
            `Synced ${res.syncedNowCount} practice session${
              res.syncedNowCount === 1 ? '' : 's'
            } to your cloud account.`
          );
        }

        setSyncStatus({
          state: res.offline ? 'offline' : res.error ? 'error' : 'synced',
          pendingCount: res.pendingCount,
          lastSyncedAt: res.offline || res.error ? null : Date.now(),
          lastError: res.error
        });
      })
      .catch(() => {
        if (syncRunSeqRef.current !== runSeq) return;
        setSyncStatus((prev) => ({
          ...prev,
          state: 'error',
          lastError: 'Cloud sync encountered an unexpected error.'
        }));
      });
  }, [userId, isAuthLoading, isOnline, transport, onApplyHistory, onApplySettings, onApplyXp]);

  const persistCompletedSession = useCallback(
    async (session: PracticeSession): Promise<PracticeSession[]> => {
      const uid = activeUserIdRef.current;
      if (!uid) {
        let updated: PracticeSession[];
        try {
          updated = saveSessionToStorage(session);
        } catch {
          updated = [session, ...getStoredSessions()];
          setSyncNotice('This practice result could not be saved to local storage. Your results are kept in memory and can be exported as JSON.');
        }
        onApplyHistory(updated);
        return updated;
      }

      setSyncStatus((prev) => ({
        ...prev,
        state: isOnline ? 'syncing' : 'offline',
        lastError: null
      }));

      let res;
      try {
        res = await recordAndSyncSessionForUser({ transport, userId: uid, session, isOnline });
      } catch {
        if (activeUserIdRef.current === uid) {
          setSyncNotice('Your practice could not be saved to local storage. Results are preserved in memory and will retry syncing.');
          onApplyHistory([session, ...getUserSessionsCache(uid)]);
          setSyncStatus((prev) => ({ ...prev, state: 'error', lastError: 'Local storage unavailable. Practice retained in memory.' }));
        }
        return [session, ...getUserSessionsCache(uid)];
      }

      if (activeUserIdRef.current === uid) {
        onApplyHistory(mergeSessions(res.sessions, getUserSessionsCache(uid)));
        if (res.storageWarning) {
          setSyncNotice(
            res.status === 'synced'
              ? 'Practice synced to your cloud account! Note: local device storage is full.'
              : 'Local device storage is full. Results retained in memory and will sync when reconnected.'
          );
        }
        setSyncStatus((prev) => ({
          state: res.status,
          pendingCount: res.pendingCount,
          lastSyncedAt: res.status === 'synced' ? Date.now() : prev.lastSyncedAt,
          lastError: res.error
        }));
      }
      return res.sessions;
    },
    [transport, isOnline, onApplyHistory]
  );

  const persistSettingsChange = useCallback(
    async (nextSettings: AppSettings, immediate = false) => {
      settingsDebounce.cancel();
      // Save locally now, before navigation, logout, or a closed tab can cancel
      // the network debounce. Capture the account that actually made the edit.
      const uid = activeUserIdRef.current;
      const now = Date.now();
      if (!uid) {
        saveSettingsToStorage(nextSettings);
        saveGuestSettingsTimestamp(now);
        return;
      }
      const reportError = () => {
        if (activeUserIdRef.current === uid) setSyncNotice('Settings could not be saved. Browser storage may be full or disabled.');
      };
      try {
        await saveAndSyncSettingsForUser({ transport, userId: uid, settings: nextSettings, isOnline: false });
      } catch {
        reportError();
        return;
      }

      const executeWrite = async () => {
        if (activeUserIdRef.current !== uid) return;
        const res = await flushPendingSyncForUser({ transport, userId: uid, isOnline });

        if (activeUserIdRef.current === uid) {
          setSyncStatus((prev) => ({
            ...prev,
            state: !isOnline ? 'offline' : res.error ? 'error' : 'synced',
            lastSyncedAt: isOnline && !res.error ? Date.now() : prev.lastSyncedAt,
            lastError: res.error
          }));
        }
      };

      if (immediate) {
        try { await executeWrite(); } catch { reportError(); }
      } else {
        settingsDebounce.schedule(uid, executeWrite, reportError);
      }
    },
    [transport, isOnline, settingsDebounce]
  );

  const manualSyncNow = useCallback(async () => {
    const uid = activeUserIdRef.current;
    if (!uid || !transport) return;

    setSyncStatus((prev) => ({ ...prev, state: 'syncing', lastError: null }));
    let res;
    try {
      res = await syncOnAuthenticatedSession({ transport, userId: uid, isOnline });
    } catch {
      if (activeUserIdRef.current === uid) {
        setSyncStatus((prev) => ({ ...prev, state: 'error', lastError: 'Cloud sync could not finish. Please retry.' }));
      }
      return;
    }

    if (activeUserIdRef.current !== uid) return;
    const latestHistory = mergeSessions(res.sessions, getUserSessionsCache(uid));
    onApplyHistory(latestHistory);
    onApplyXp(calculateCumulativeXp(latestHistory, 250));
    if (res.settings) {
      onApplySettings(res.settings);
    }
    if (typeof res.analyticsOptOut === 'boolean') {
      setAnalyticsOptOut(res.analyticsOptOut);
      onApplyAnalyticsOptOutRef.current?.(res.analyticsOptOut);
    }

    setSyncStatus({
      state: res.offline ? 'offline' : res.error ? 'error' : 'synced',
      pendingCount: res.pendingCount,
      lastSyncedAt: res.offline || res.error ? null : Date.now(),
      lastError: res.error
    });
  }, [transport, isOnline, onApplyHistory, onApplySettings, onApplyXp]);

  const handleClearHistory = useCallback(() => {
    const uid = activeUserIdRef.current;
    if (!uid) {
      clearStoredSessions();
      onApplyHistory([]);
      onApplyXp(250);
    }
  }, [onApplyHistory, onApplyXp]);

  const resetToDefaultSettings = useCallback(() => {
    return { ...DEFAULT_SETTINGS };
  }, []);

  const clearSyncNotice = useCallback(() => setSyncNotice(null), []);

  const exportUnsavedSessions = useCallback(() => {
    const uid = activeUserIdRef.current;
    const sessions = uid
      ? mergeSessions(getUserSessionsCache(uid), getInMemoryPendingSessions(uid))
      : getStoredSessions();
    exportSessionsAsJson(sessions);
  }, []);

  return {
    isOnline,
    syncStatus,
    syncNotice,
    clearSyncNotice,
    persistCompletedSession,
    persistSettingsChange,
    manualSyncNow,
    handleClearHistory,
    resetToDefaultSettings,
    exportUnsavedSessions
  };
}
