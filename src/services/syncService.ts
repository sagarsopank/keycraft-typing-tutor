import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../lib/supabase/database.types';
import { AppSettings, PracticeSession } from '../types';
import { isAnalyticsOptedOut } from './analyticsService';
import {
  addSessionToUserCache,
  clearPendingSettingsIfMatches,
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
  setUserSessionsCache,
  type StoredSettingsEntry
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
  updatedAtMs = Date.now(),
  analyticsOptOut = isAnalyticsOptedOut()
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
    font_family: s.fontFamily,
    high_contrast: s.highContrast,
    dyslexic_font: s.dyslexicFont,
    keyboard_style: s.keyboardStyle,
    analytics_opt_out: analyticsOptOut,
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
    fontFamily: row.font_family,
    highContrast: row.high_contrast,
    dyslexicFont: row.dyslexic_font,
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
  return deduplicateAndSortSessions([...cloudSessions, ...localSessions]);
}

export function resolveSettingsConflict(
  local: StoredSettingsEntry | null,
  cloud: StoredSettingsEntry | null
): { winner: 'cloud' | 'local' | 'none'; settings: AppSettings | null; updatedAt: number; analyticsOptOut?: boolean } {
  if (!local && !cloud) {
    return { winner: 'none', settings: null, updatedAt: 0 };
  }
  if (cloud && !local) {
    return { winner: 'cloud', ...cloud };
  }
  if (local && !cloud) {
    return { winner: 'local', ...local };
  }
  // Both exist: pick newer timestamp (cloud wins ties so fresh device sync is deterministic)
  if (cloud!.updatedAt >= local!.updatedAt) {
    return { winner: 'cloud', ...cloud! };
  }
  return { winner: 'local', ...local! };
}

export interface SyncTransport {
  upsertPracticeSessions: (
    userId: string,
    rows: DbPracticeInsert[]
  ) => Promise<{ error: string | null }>;
  fetchPracticeSessions: (
    userId: string,
    limit: number,
    offset?: number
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

    async fetchPracticeSessions(userId, limit, offset = 0) {
      const { data, error } = await client
        .from('practice_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('completed_at', { ascending: false })
        .order('client_session_id', { ascending: true })
        .range(offset, offset + limit - 1);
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
  const genuine = deduplicateAndSortSessions(sessions.filter(isGenuinePracticeSession));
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
    const res = await transport.upsertPracticeSessions(userId, rows).catch(() => ({
      error: 'Practice upload failed. Your results remain queued on this device.'
    }));
    if (res.error) {
      lastError = res.error;
      failedIds.push(...chunk.map((s) => s.id));
    } else {
      uploadedIds.push(...chunk.map((s) => s.id));
    }
  }

  return { uploadedIds, failedIds, error: lastError };
}

// Serialize uploads for each account so a slow old request cannot overtake a new
// request. Local writes remain immediate and pending until their own acknowledgement.
const settingsUploads = new Map<string, Promise<unknown>>();

async function uploadPendingSettings(
  transport: SyncTransport,
  userId: string
): Promise<{ error: string | null }> {
  const previous = settingsUploads.get(userId) ?? Promise.resolve();
  const operation = previous.catch(() => {}).then(async () => {
    const entry = getPendingSettingsSync(userId);
    if (!entry) return { error: null };
    try {
      const result = await transport.upsertUserSettings(toDbSettingsRow(userId, entry.settings, entry.updatedAt, entry.analyticsOptOut));
      if (!result.error) clearPendingSettingsIfMatches(userId, entry);
      return result;
    } catch {
      return { error: 'Settings could not be uploaded. Your changes are saved on this device.' };
    }
  });
  settingsUploads.set(userId, operation);
  try {
    return await operation;
  } finally {
    if (settingsUploads.get(userId) === operation) settingsUploads.delete(userId);
  }
}

async function fetchAllPracticeSessions(transport: SyncTransport, userId: string) {
  const rows: DbPracticeRow[] = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const page = await transport.fetchPracticeSessions(userId, pageSize, offset);
    if (page.error) return { rows, error: page.error };
    rows.push(...page.rows);
    if (page.rows.length < pageSize) return { rows, error: null };
  }
}

// Serialized in-memory fallback for pending sync sessions when browser storage is full or disabled
const inMemoryPendingSessions = new Map<string, PracticeSession[]>();

export function getInMemoryPendingSessions(userId: string): PracticeSession[] {
  return inMemoryPendingSessions.get(userId) ?? [];
}

export function addInMemoryPendingSession(userId: string, session: PracticeSession): PracticeSession[] {
  const current = inMemoryPendingSessions.get(userId) ?? [];
  const next = deduplicateAndSortSessions([session, ...current]);
  inMemoryPendingSessions.set(userId, next);
  return next;
}

export function clearInMemoryPendingIds(userId: string, ids: string[]): void {
  const current = inMemoryPendingSessions.get(userId);
  if (!current) return;
  const idSet = new Set(ids);
  const remaining = current.filter((s) => !idSet.has(s.id));
  if (remaining.length === 0) {
    inMemoryPendingSessions.delete(userId);
  } else {
    inMemoryPendingSessions.set(userId, remaining);
  }
}

export function clearAllInMemoryPendingSessions(): void {
  inMemoryPendingSessions.clear();
}

export async function syncOnAuthenticatedSession(params: {
  transport: SyncTransport | null;
  userId: string;
  isOnline: boolean;
}): Promise<{
  sessions: PracticeSession[];
  settings: AppSettings | null;
  analyticsOptOut?: boolean;
  pendingCount: number;
  syncedNowCount: number;
  offline: boolean;
  error: string | null;
}> {
  const { transport, userId, isOnline } = params;

  const guestGenuine = getGuestGenuineSessions();
  const cachedUser = getUserSessionsCache(userId);
  const existingPending = deduplicateAndSortSessions([
    ...getPendingSyncQueue(userId),
    ...getInMemoryPendingSessions(userId)
  ]);
  const combinedToUpload = mergeSessions(existingPending, guestGenuine);

  // Cache sessions locally if possible, safely falling back to in-memory if storage is full
  try {
    if (combinedToUpload.length > 0) {
      setPendingSyncQueue(userId, combinedToUpload);
    }
  } catch {
    // Local storage full: sessions remain safe in inMemoryPendingSessions
  }
  const mergedLocal = mergeSessions(cachedUser, combinedToUpload);
  try {
    setUserSessionsCache(userId, mergedLocal);
  } catch {
    // Ignore cache persistence error on full storage
  }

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
      analyticsOptOut: isAnalyticsOptedOut(),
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
  const cloudSessionsRes = await fetchAllPracticeSessions(transport, userId);
  let finalSessions = mergedLocal;
  if (cloudSessionsRes.error) {
    syncError = syncError || cloudSessionsRes.error;
  } else {
    const cloudSessions = cloudSessionsRes.rows.map(fromDbPracticeSessionRow);
    const remainingPending = getPendingSyncQueue(userId);
    finalSessions = mergeSessions(cloudSessions, mergeSessions(getUserSessionsCache(userId), remainingPending));
    setUserSessionsCache(userId, finalSessions);
  }

  // 3. Reconcile settings by timestamp
  let resolvedSettings = localBestSettings.settings;
  let resolvedAnalyticsOptOut: boolean | undefined;
  const cloudSettingsRes = await transport.fetchUserSettings(userId);
  if (cloudSettingsRes.error) {
    syncError = syncError || cloudSettingsRes.error;
  } else {
    const cloudEntry = cloudSettingsRes.row ? fromDbSettingsRow(cloudSettingsRes.row) : null;
    // Settings may have changed while the cloud request was in flight.
    const currentPending = getPendingSettingsSync(userId);
    const pendingChangedDuringSync = currentPending && JSON.stringify(currentPending) !== JSON.stringify(pendingUserSettings);
    const currentLocal = resolveSettingsConflict(currentPending, getUserSettingsCache(userId));
    if (currentLocal.settings && currentLocal.updatedAt >= localBestSettings.updatedAt) {
      localBestSettings = currentLocal;
    }
    const localEntry = localBestSettings.settings
      ? { settings: localBestSettings.settings, updatedAt: localBestSettings.updatedAt, analyticsOptOut: localBestSettings.analyticsOptOut }
      : null;

    const decision = pendingChangedDuringSync && localEntry
      ? { winner: 'local' as const }
      : resolveSettingsConflict(localEntry, cloudEntry);
    if (decision.winner === 'cloud' && cloudEntry) {
      resolvedSettings = cloudEntry.settings;
      resolvedAnalyticsOptOut = cloudEntry.analyticsOptOut;
      saveUserSettingsCache(userId, cloudEntry.settings, cloudEntry.updatedAt, cloudEntry.analyticsOptOut);
      const pending = getPendingSettingsSync(userId);
      if (pending && pending.updatedAt <= cloudEntry.updatedAt) clearPendingSettingsIfMatches(userId, pending);
    } else if (decision.winner === 'local' && localEntry) {
      resolvedSettings = localEntry.settings;
      saveUserSettingsCache(userId, localEntry.settings, localEntry.updatedAt, localEntry.analyticsOptOut);
      setPendingSettingsSync(userId, localEntry);
      const pushRes = await uploadPendingSettings(transport, userId);
      if (pushRes.error) {
        syncError = syncError || pushRes.error;
      }
    }
  }

  return {
    sessions: mergeSessions(finalSessions, getUserSessionsCache(userId)),
    settings: getUserSettingsCache(userId)?.settings ?? resolvedSettings,
    analyticsOptOut: resolvedAnalyticsOptOut,
    pendingCount: deduplicateAndSortSessions([
      ...getPendingSyncQueue(userId),
      ...getInMemoryPendingSessions(userId)
    ]).length,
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
  storageWarning?: string | null;
}> {
  const { transport, userId, session, isOnline } = params;
  if (!isGenuinePracticeSession(session)) {
    return {
      sessions: getUserSessionsCache(userId),
      status: 'synced',
      pendingCount: deduplicateAndSortSessions([
        ...getPendingSyncQueue(userId),
        ...getInMemoryPendingSessions(userId)
      ]).length,
      error: null
    };
  }

  let pending: PracticeSession[] = [];
  let sessions: PracticeSession[] = [];
  let storageWarning: string | null = null;

  try {
    pending = enqueuePendingSyncSession(userId, session);
    sessions = addSessionToUserCache(userId, session);
  } catch (storageErr) {
    storageWarning =
      storageErr instanceof Error
        ? storageErr.message
        : 'Browser storage is full or disabled.';
    // Retain unsaved session in memory so work is preserved and can be retried or exported
    addInMemoryPendingSession(userId, session);
    try {
      sessions = deduplicateAndSortSessions([session, ...getUserSessionsCache(userId)]);
    } catch {
      sessions = getInMemoryPendingSessions(userId);
    }
    pending = deduplicateAndSortSessions([
      ...getPendingSyncQueue(userId),
      ...getInMemoryPendingSessions(userId)
    ]);
  }

  if (!isOnline || !transport) {
    return {
      sessions,
      status: 'offline',
      pendingCount: pending.length,
      error: storageWarning
        ? `${storageWarning} Results retained in memory until synced or exported.`
        : null,
      storageWarning
    };
  }

  // Attempt cloud persistence independently even when local storage write fails
  const res = await uploadSessionsInChunks(transport, userId, pending);
  if (res.uploadedIds.length > 0) {
    try {
      removePendingSyncIds(userId, res.uploadedIds);
    } catch {
      // Ignore if local storage remove fails
    }
    clearInMemoryPendingIds(userId, res.uploadedIds);
  }

  const remaining = deduplicateAndSortSessions([
    ...getPendingSyncQueue(userId),
    ...getInMemoryPendingSessions(userId)
  ]);

  let finalSessions = sessions;
  try {
    finalSessions = mergeSessions(sessions, getUserSessionsCache(userId));
  } catch {
    finalSessions = sessions;
  }

  return {
    sessions: finalSessions,
    status: res.error ? 'error' : 'synced',
    pendingCount: remaining.length,
    error: res.error ?? (storageWarning ? 'Practice saved to cloud, but local device storage is full.' : null),
    storageWarning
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
  const current = getUserSettingsCache(userId);
  const updatedAt = params.updatedAt ?? Math.max(Date.now(), (current?.updatedAt ?? 0) + 1);
  if (current && current.updatedAt > updatedAt) return { status: 'offline', error: null };
  const analyticsOptOut = isAnalyticsOptedOut();
  saveUserSettingsCache(userId, settings, updatedAt, analyticsOptOut);
  setPendingSettingsSync(userId, { settings, updatedAt, analyticsOptOut });

  if (!isOnline || !transport) {
    return { status: 'offline', error: null };
  }

  const res = await uploadPendingSettings(transport, userId);
  if (res.error) {
    return { status: 'error', error: res.error };
  }

  return { status: getPendingSettingsSync(userId) ? 'offline' : 'synced', error: null };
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
  const pending = deduplicateAndSortSessions([
    ...getPendingSyncQueue(userId),
    ...getInMemoryPendingSessions(userId)
  ]);
  const pendingSettings = getPendingSettingsSync(userId);

  if (!isOnline || !transport) {
    return { flushedSessions: 0, pendingCount: pending.length, error: null };
  }

  let flushedSessions = 0;
  let lastError: string | null = null;

  if (pending.length > 0) {
    const res = await uploadSessionsInChunks(transport, userId, pending);
    if (res.uploadedIds.length > 0) {
      try {
        removePendingSyncIds(userId, res.uploadedIds);
      } catch {
        // Storage might be full
      }
      clearInMemoryPendingIds(userId, res.uploadedIds);
      flushedSessions = res.uploadedIds.length;
    }
    if (res.error) lastError = res.error;
  }

  if (pendingSettings) {
    const res = await uploadPendingSettings(transport, userId);
    if (res.error) {
      lastError = lastError || res.error;
    }
  }

  return {
    flushedSessions,
    pendingCount: deduplicateAndSortSessions([
      ...getPendingSyncQueue(userId),
      ...getInMemoryPendingSessions(userId)
    ]).length,
    error: lastError
  };
}
