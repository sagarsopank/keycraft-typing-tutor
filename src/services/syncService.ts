import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../lib/supabase/database.types';
import { AppSettings, PracticeSession } from '../types';
import { isAnalyticsOptedOut } from './analyticsService';
import {
  addSessionToUserCache,
  deduplicateAndSortSessions,
  enqueuePendingSyncSession,
  getGuestGenuineSessions,
  getGuestSettingsRawIfStored,
  getGuestSettingsTimestamp,
  getPendingSettingsSync,
  getPendingSyncQueue,
  getUserSessionsCache,
  getUserSettingsCache,
  isGenuinePracticeSession,
  removeGuestSessionsByIds,
  removePendingSyncIds,
  sanitizeAppSettings,
  saveUserSettingsCache,
  setPendingSettingsSync,
  setPendingSyncQueue,
  setUserSessionsCache
} from '../utils/cloudStorageCache';

type DbPracticeRow = Database['public']['Tables']['practice_sessions']['Row'];
type DbPracticeInsert = Database['public']['Tables']['practice_sessions']['Insert'];
type DbSettingsRow = Database['public']['Tables']['user_settings']['Row'];
type DbSettingsInsert = Database['public']['Tables']['user_settings']['Insert'];

export function toDbPracticeSessionRow(
  userId: string,
  session: PracticeSession
): DbPracticeInsert {
  const completedMs =
    typeof session.timestamp === 'number' && Number.isFinite(session.timestamp)
      ? session.timestamp
      : Date.now();

  return {
    user_id: userId,
    client_session_id: session.id,
    lesson_id: Math.max(0, Math.round(session.lessonId)),
    level_number:
      session.levelNumber !== undefined
        ? Math.max(1, Math.min(20, Math.round(session.levelNumber)))
        : 1,
    lesson_title: String(session.lessonTitle || 'Lesson').slice(0, 120),
    wpm: Math.max(0, Math.min(400, Math.round(session.wpm))),
    raw_wpm: Math.max(0, Math.min(500, Math.round(session.rawWpm))),
    accuracy: Math.max(0, Math.min(100, Math.round(session.accuracy * 100) / 100)),
    error_count: Math.max(0, Math.round(session.errorCount)),
    elapsed_seconds: Math.max(1, Math.round(session.elapsedSeconds)),
    correct_chars:
      session.correctChars !== undefined ? Math.max(0, Math.round(session.correctChars)) : 0,
    total_keystrokes:
      session.totalKeystrokes !== undefined ? Math.max(0, Math.round(session.totalKeystrokes)) : 0,
    xp_earned: Math.max(0, Math.round(session.xpEarned)),
    completed_at: new Date(completedMs).toISOString()
  };
}

export function fromDbPracticeSessionRow(row: DbPracticeRow): PracticeSession {
  const parsedTime = Date.parse(row.completed_at);
  return {
    id: row.client_session_id,
    lessonId: row.lesson_id,
    levelNumber: row.level_number ?? 1,
    lessonTitle: row.lesson_title,
    wpm: row.wpm,
    rawWpm: row.raw_wpm,
    accuracy: Number(row.accuracy),
    errorCount: row.error_count,
    elapsedSeconds: row.elapsed_seconds,
    correctChars: row.correct_chars ?? undefined,
    totalKeystrokes: row.total_keystrokes ?? undefined,
    timestamp: Number.isFinite(parsedTime) ? parsedTime : Date.now(),
    xpEarned: row.xp_earned
  };
}

export function toDbSettingsRow(
  userId: string,
  settings: AppSettings,
  updatedAtMs = Date.now()
): DbSettingsInsert {
  const s = sanitizeAppSettings(settings);
  return {
    user_id: userId,
    show_hands: s.showHands,
    hand_opacity: Math.max(0.2, Math.min(0.95, s.handOpacity)),
    skin_tone: s.skinTone,
    sound_enabled: s.soundEnabled,
    sound_volume: s.soundVolume,
    sound_profile: s.soundProfile,
    color_coded_keys: s.colorCodedKeys,
    stop_on_error: s.stopOnError,
    show_live_hud: s.showLiveHud,
    font_size: s.fontSize,
    high_contrast: s.highContrast,
    dyslexic_font: s.dyslexicFont,
    show_finger_guide_line: s.showFingerGuideLine,
    keyboard_style: s.keyboardStyle,
    analytics_opt_out: isAnalyticsOptedOut(),
    updated_at: new Date(updatedAtMs).toISOString()
  };
}

export function fromDbSettingsRow(row: DbSettingsRow): {
  settings: AppSettings;
  updatedAt: number;
  analyticsOptOut: boolean;
} {
  const settings = sanitizeAppSettings({
    showHands: row.show_hands,
    handOpacity: Number(row.hand_opacity),
    skinTone: row.skin_tone,
    soundEnabled: row.sound_enabled,
    soundVolume: Number(row.sound_volume),
    soundProfile: row.sound_profile,
    colorCodedKeys: row.color_coded_keys,
    stopOnError: row.stop_on_error,
    showLiveHud: row.show_live_hud,
    fontSize: row.font_size,
    highContrast: row.high_contrast,
    dyslexicFont: row.dyslexic_font,
    showFingerGuideLine: row.show_finger_guide_line,
    keyboardStyle: row.keyboard_style
  });
  const parsedUpdated = Date.parse(row.updated_at);
  return {
    settings,
    updatedAt: Number.isFinite(parsedUpdated) ? parsedUpdated : 0,
    analyticsOptOut: Boolean(row.analytics_opt_out)
  };
}

export function calculateCumulativeXp(
  sessions: PracticeSession[],
  baseline = 250
): number {
  let earned = 0;
  for (const s of sessions) {
    if (isGenuinePracticeSession(s)) {
      earned += Math.max(0, Math.round(s.xpEarned));
    }
  }
  return baseline + earned;
}

export function mergeSessions(
  cloudSessions: PracticeSession[],
  localSessions: PracticeSession[]
): PracticeSession[] {
  return deduplicateAndSortSessions([...cloudSessions, ...localSessions], 500);
}

export function resolveSettingsConflict(
  local: { settings: AppSettings; updatedAt: number } | null,
  cloud: { settings: AppSettings; updatedAt: number } | null
): { winner: 'cloud' | 'local' | 'none'; settings: AppSettings | null; updatedAt: number } {
  if (!local && !cloud) {
    return { winner: 'none', settings: null, updatedAt: 0 };
  }
  if (cloud && !local) {
    return { winner: 'cloud', settings: cloud.settings, updatedAt: cloud.updatedAt };
  }
  if (local && !cloud) {
    return { winner: 'local', settings: local.settings, updatedAt: local.updatedAt };
  }
  // Both exist: pick newer timestamp (cloud wins ties so fresh device sync is deterministic)
  if (cloud!.updatedAt >= local!.updatedAt) {
    return { winner: 'cloud', settings: cloud!.settings, updatedAt: cloud!.updatedAt };
  }
  return { winner: 'local', settings: local!.settings, updatedAt: local!.updatedAt };
}

export interface SyncTransport {
  upsertPracticeSessions: (
    userId: string,
    rows: DbPracticeInsert[]
  ) => Promise<{ error: string | null }>;
  fetchPracticeSessions: (
    userId: string,
    limit: number
  ) => Promise<{ rows: DbPracticeRow[]; error: string | null }>;
  upsertUserSettings: (row: DbSettingsInsert) => Promise<{ error: string | null }>;
  fetchUserSettings: (
    userId: string
  ) => Promise<{ row: DbSettingsRow | null; error: string | null }>;
}

export function createSupabaseSyncTransport(
  client: SupabaseClient<Database>
): SyncTransport {
  return {
    async upsertPracticeSessions(_userId, rows) {
      if (rows.length === 0) return { error: null };
      const { error } = await client
        .from('practice_sessions')
        .upsert(rows, { onConflict: 'user_id,client_session_id' });
      return { error: error ? error.message : null };
    },

    async fetchPracticeSessions(userId, limit) {
      const { data, error } = await client
        .from('practice_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('completed_at', { ascending: false })
        .limit(limit);
      return {
        rows: data || [],
        error: error ? error.message : null
      };
    },

    async upsertUserSettings(row) {
      const { error } = await client
        .from('user_settings')
        .upsert(row, { onConflict: 'user_id' });
      return { error: error ? error.message : null };
    },

    async fetchUserSettings(userId) {
      const { data, error } = await client
        .from('user_settings')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      return {
        row: data || null,
        error: error ? error.message : null
      };
    }
  };
}

async function uploadSessionsInChunks(
  transport: SyncTransport,
  userId: string,
  sessions: PracticeSession[]
): Promise<{ uploadedIds: string[]; failedIds: string[]; error: string | null }> {
  const genuine = deduplicateAndSortSessions(sessions.filter(isGenuinePracticeSession), 500);
  if (genuine.length === 0) {
    return { uploadedIds: [], failedIds: [], error: null };
  }

  const uploadedIds: string[] = [];
  const failedIds: string[] = [];
  let lastError: string | null = null;
  const CHUNK_SIZE = 100;

  for (let i = 0; i < genuine.length; i += CHUNK_SIZE) {
    const chunk = genuine.slice(i, i + CHUNK_SIZE);
    const rows = chunk.map((s) => toDbPracticeSessionRow(userId, s));
    const res = await transport.upsertPracticeSessions(userId, rows);
    if (res.error) {
      lastError = res.error;
      failedIds.push(...chunk.map((s) => s.id));
    } else {
      uploadedIds.push(...chunk.map((s) => s.id));
    }
  }

  return { uploadedIds, failedIds, error: lastError };
}

export async function syncOnAuthenticatedSession(params: {
  transport: SyncTransport | null;
  userId: string;
  isOnline: boolean;
}): Promise<{
  sessions: PracticeSession[];
  settings: AppSettings | null;
  pendingCount: number;
  syncedNowCount: number;
  offline: boolean;
  error: string | null;
}> {
  const { transport, userId, isOnline } = params;

  const guestGenuine = getGuestGenuineSessions();
  const cachedUser = getUserSessionsCache(userId);
  const existingPending = getPendingSyncQueue(userId);
  const combinedToUpload = mergeSessions(existingPending, guestGenuine);

  // Immediately cache guest sessions locally for this user if offline, and queue them
  if (combinedToUpload.length > 0) {
    setPendingSyncQueue(userId, combinedToUpload);
  }
  const mergedLocal = mergeSessions(cachedUser, combinedToUpload);
  setUserSessionsCache(userId, mergedLocal);

  const cachedUserSettings = getUserSettingsCache(userId);
  const pendingUserSettings = getPendingSettingsSync(userId);
  const guestSettingsTimestamp = getGuestSettingsTimestamp();
  const guestSettingsRaw =
    guestSettingsTimestamp > 0 ? getGuestSettingsRawIfStored() : null;

  let localBestSettings = resolveSettingsConflict(
    pendingUserSettings,
    cachedUserSettings
  );
  if (guestSettingsRaw && guestSettingsTimestamp > localBestSettings.updatedAt) {
    localBestSettings = {
      winner: 'local',
      settings: guestSettingsRaw,
      updatedAt: guestSettingsTimestamp
    };
  }

  if (!isOnline || !transport) {
    return {
      sessions: mergedLocal,
      settings: localBestSettings.settings,
      pendingCount: getPendingSyncQueue(userId).length,
      syncedNowCount: 0,
      offline: !isOnline,
      error: !transport ? 'Cloud sync is not configured.' : null
    };
  }

  let syncError: string | null = null;
  let syncedNowCount = 0;

  // 1. Upload queued & guest sessions (excluding seed-* strictly)
  if (combinedToUpload.length > 0) {
    const uploadRes = await uploadSessionsInChunks(transport, userId, combinedToUpload);
    if (uploadRes.uploadedIds.length > 0) {
      removePendingSyncIds(userId, uploadRes.uploadedIds);
      removeGuestSessionsByIds(uploadRes.uploadedIds);
      syncedNowCount += uploadRes.uploadedIds.length;
    }
    if (uploadRes.error) {
      syncError = uploadRes.error;
    }
  }

  // 2. Fetch cloud sessions and merge cleanly
  const cloudSessionsRes = await transport.fetchPracticeSessions(userId, 500);
  let finalSessions = mergedLocal;
  if (cloudSessionsRes.error) {
    syncError = syncError || cloudSessionsRes.error;
  } else {
    const cloudSessions = cloudSessionsRes.rows.map(fromDbPracticeSessionRow);
    const remainingPending = getPendingSyncQueue(userId);
    finalSessions = mergeSessions(cloudSessions, remainingPending);
    setUserSessionsCache(userId, finalSessions);
  }

  // 3. Reconcile settings by timestamp
  let resolvedSettings = localBestSettings.settings;
  const cloudSettingsRes = await transport.fetchUserSettings(userId);
  if (cloudSettingsRes.error) {
    syncError = syncError || cloudSettingsRes.error;
  } else {
    const cloudEntry = cloudSettingsRes.row ? fromDbSettingsRow(cloudSettingsRes.row) : null;
    const localEntry = localBestSettings.settings
      ? { settings: localBestSettings.settings, updatedAt: localBestSettings.updatedAt }
      : null;

    const decision = resolveSettingsConflict(localEntry, cloudEntry);
    if (decision.winner === 'cloud' && cloudEntry) {
      resolvedSettings = cloudEntry.settings;
      saveUserSettingsCache(userId, cloudEntry.settings, cloudEntry.updatedAt);
      setPendingSettingsSync(userId, null);
    } else if (decision.winner === 'local' && localEntry) {
      resolvedSettings = localEntry.settings;
      const pushRes = await transport.upsertUserSettings(
        toDbSettingsRow(userId, localEntry.settings, localEntry.updatedAt)
      );
      if (pushRes.error) {
        setPendingSettingsSync(userId, localEntry);
        syncError = syncError || pushRes.error;
      } else {
        saveUserSettingsCache(userId, localEntry.settings, localEntry.updatedAt);
        setPendingSettingsSync(userId, null);
      }
    }
  }

  return {
    sessions: finalSessions,
    settings: resolvedSettings,
    pendingCount: getPendingSyncQueue(userId).length,
    syncedNowCount,
    offline: false,
    error: syncError
  };
}

export async function recordAndSyncSessionForUser(params: {
  transport: SyncTransport | null;
  userId: string;
  session: PracticeSession;
  isOnline: boolean;
}): Promise<{
  sessions: PracticeSession[];
  status: 'synced' | 'offline' | 'error';
  pendingCount: number;
  error: string | null;
}> {
  const { transport, userId, session, isOnline } = params;
  if (!isGenuinePracticeSession(session)) {
    return {
      sessions: getUserSessionsCache(userId),
      status: 'synced',
      pendingCount: getPendingSyncQueue(userId).length,
      error: null
    };
  }

  const sessions = addSessionToUserCache(userId, session);
  const pending = enqueuePendingSyncSession(userId, session);

  if (!isOnline || !transport) {
    return {
      sessions,
      status: 'offline',
      pendingCount: pending.length,
      error: null
    };
  }

  const res = await uploadSessionsInChunks(transport, userId, pending);
  if (res.uploadedIds.length > 0) {
    removePendingSyncIds(userId, res.uploadedIds);
  }
  const remaining = getPendingSyncQueue(userId);
  return {
    sessions,
    status: res.error ? 'error' : 'synced',
    pendingCount: remaining.length,
    error: res.error
  };
}

export async function saveAndSyncSettingsForUser(params: {
  transport: SyncTransport | null;
  userId: string;
  settings: AppSettings;
  isOnline: boolean;
  updatedAt?: number;
}): Promise<{ status: 'synced' | 'offline' | 'error'; error: string | null }> {
  const { transport, userId, settings, isOnline } = params;
  const updatedAt = params.updatedAt ?? Date.now();
  saveUserSettingsCache(userId, settings, updatedAt);

  if (!isOnline || !transport) {
    setPendingSettingsSync(userId, { settings, updatedAt });
    return { status: 'offline', error: null };
  }

  const res = await transport.upsertUserSettings(toDbSettingsRow(userId, settings, updatedAt));
  if (res.error) {
    setPendingSettingsSync(userId, { settings, updatedAt });
    return { status: 'error', error: res.error };
  }

  setPendingSettingsSync(userId, null);
  return { status: 'synced', error: null };
}

export async function flushPendingSyncForUser(params: {
  transport: SyncTransport | null;
  userId: string;
  isOnline: boolean;
}): Promise<{
  flushedSessions: number;
  pendingCount: number;
  error: string | null;
}> {
  const { transport, userId, isOnline } = params;
  const pending = getPendingSyncQueue(userId);
  const pendingSettings = getPendingSettingsSync(userId);

  if (!isOnline || !transport) {
    return { flushedSessions: 0, pendingCount: pending.length, error: null };
  }

  let flushedSessions = 0;
  let lastError: string | null = null;

  if (pending.length > 0) {
    const res = await uploadSessionsInChunks(transport, userId, pending);
    if (res.uploadedIds.length > 0) {
      removePendingSyncIds(userId, res.uploadedIds);
      flushedSessions = res.uploadedIds.length;
    }
    if (res.error) lastError = res.error;
  }

  if (pendingSettings) {
    const res = await transport.upsertUserSettings(
      toDbSettingsRow(userId, pendingSettings.settings, pendingSettings.updatedAt)
    );
    if (res.error) {
      lastError = lastError || res.error;
    } else {
      setPendingSettingsSync(userId, null);
    }
  }

  return {
    flushedSessions,
    pendingCount: getPendingSyncQueue(userId).length,
    error: lastError
  };
}
