import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../lib/supabase/client';
import { AppSettings, CloudSyncStatus, PracticeSession } from '../types';
import {
  calculateCumulativeXp,
  createSupabaseSyncTransport,
  flushPendingSyncForUser,
  recordAndSyncSessionForUser,
  saveAndSyncSettingsForUser,
  syncOnAuthenticatedSession
} from '../services/syncService';
import {
  getGuestGenuineSessions,
  getPendingSyncQueue
} from '../utils/cloudStorageCache';
import { getStoredSessions, saveSessionToStorage, clearStoredSessions } from '../utils/historyStorage';
import {
  DEFAULT_SETTINGS,
  getStoredSettings,
  saveSettingsToStorage
} from '../utils/settingsStorage';
import { saveGuestSettingsTimestamp } from '../utils/cloudStorageCache';

export function useCloudSync(params: {
  userId: string | null;
  isAuthLoading: boolean;
  onApplyHistory: (sessions: PracticeSession[]) => void;
  onApplySettings: (settings: AppSettings) => void;
  onApplyXp: (xp: number) => void;
}) {
  const { userId, isAuthLoading, onApplyHistory, onApplySettings, onApplyXp } = params;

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

  const transport = useMemo(
    () => (supabase ? createSupabaseSyncTransport(supabase) : null),
    []
  );

  // Tracks active user ID to prevent race conditions across async sync operations
  const activeUserIdRef = useRef<string | null>(userId);
  activeUserIdRef.current = userId;

  const prevUserIdRef = useRef<string | null>(null);
  const suppressSettingsPersistRef = useRef<boolean>(false);
  const isFirstSettingsRenderRef = useRef<boolean>(true);
  const syncRunSeqRef = useRef<number>(0);

  // Track browser online / offline transitions and auto-flush pending items
  useEffect(() => {
    const handleOnline = async () => {
      setIsOnline(true);
      const currentUid = activeUserIdRef.current;
      if (!currentUid || !transport) return;

      setSyncStatus((prev) => ({ ...prev, state: 'syncing', lastError: null }));
      const res = await flushPendingSyncForUser({
        transport,
        userId: currentUid,
        isOnline: true
      });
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

    // Case 1: Logged out or switched from user back to Guest
    if (!userId) {
      if (prevUid) {
        suppressSettingsPersistRef.current = true;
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
        onApplyHistory(res.sessions);
        onApplyXp(calculateCumulativeXp(res.sessions, 250));

        if (res.settings) {
          suppressSettingsPersistRef.current = true;
          onApplySettings(res.settings);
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
        const updated = saveSessionToStorage(session);
        onApplyHistory(updated);
        return updated;
      }

      setSyncStatus((prev) => ({
        ...prev,
        state: isOnline ? 'syncing' : 'offline',
        lastError: null
      }));

      const res = await recordAndSyncSessionForUser({
        transport,
        userId: uid,
        session,
        isOnline
      });

      if (activeUserIdRef.current === uid) {
        onApplyHistory(res.sessions);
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
    async (nextSettings: AppSettings) => {
      if (isFirstSettingsRenderRef.current) {
        isFirstSettingsRenderRef.current = false;
        return;
      }
      if (suppressSettingsPersistRef.current) {
        suppressSettingsPersistRef.current = false;
        return;
      }

      const uid = activeUserIdRef.current;
      const now = Date.now();
      if (!uid) {
        saveSettingsToStorage(nextSettings);
        saveGuestSettingsTimestamp(now);
        return;
      }

      const res = await saveAndSyncSettingsForUser({
        transport,
        userId: uid,
        settings: nextSettings,
        isOnline,
        updatedAt: now
      });

      if (activeUserIdRef.current === uid) {
        setSyncStatus((prev) => ({
          ...prev,
          state: res.status,
          lastSyncedAt: res.status === 'synced' ? now : prev.lastSyncedAt,
          lastError: res.error
        }));
      }
    },
    [transport, isOnline]
  );

  const manualSyncNow = useCallback(async () => {
    const uid = activeUserIdRef.current;
    if (!uid || !transport) return;

    setSyncStatus((prev) => ({ ...prev, state: 'syncing', lastError: null }));
    const res = await syncOnAuthenticatedSession({
      transport,
      userId: uid,
      isOnline
    });

    if (activeUserIdRef.current !== uid) return;
    onApplyHistory(res.sessions);
    onApplyXp(calculateCumulativeXp(res.sessions, 250));
    if (res.settings) {
      suppressSettingsPersistRef.current = true;
      onApplySettings(res.settings);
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

  return {
    isOnline,
    syncStatus,
    syncNotice,
    clearSyncNotice,
    persistCompletedSession,
    persistSettingsChange,
    manualSyncNow,
    handleClearHistory,
    resetToDefaultSettings
  };
}
