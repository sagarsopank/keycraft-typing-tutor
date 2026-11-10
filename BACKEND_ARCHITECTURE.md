# KeyCraft Backend & Sync Architecture

This document summarizes the Supabase backend architecture integrated around the existing KeyCraft React + TypeScript + Vite SPA.

---

## 1. High-Level Architecture

- **Frontend SPA:** Existing React 19 + Vite 8 + Tailwind CSS v4 typing tutor (`src/App.tsx`, `src/lessons`, keyboard/hands, sound engine).
- **Supabase Client (`src/lib/supabase/client.ts`):** Uses `@supabase/supabase-js` with PKCE OAuth/email flow (`flowType: 'pkce'`, `detectSessionInUrl: true`, `persistSession: true`). Gracefully falls back to guest-only mode if environment variables are missing.
- **Authentication (`src/services/authService.ts`, `src/hooks/useAuth.ts`):**
  - Optional Email + Password Sign Up, Sign In, Sign Out, Email Verification, and Forgot/Reset Password (`#reset-password`).
  - Visitors can start typing immediately without registering.
- **Cloud Progress Synchronization (`src/services/syncService.ts`, `src/utils/cloudStorageCache.ts`, `src/hooks/useCloudSync.ts`):**
  - Guest data remains in `typing_tutor_sessions_v2` and `typing_tutor_settings_v1`.
  - Authenticated accounts use isolated per-user local caches (`keycraft_sessions_<userId>`, `keycraft_pending_sync_<userId>`, `keycraft_settings_<userId>`).
  - Demo/sample sessions (`id` starting with `seed-`) are strictly excluded from cloud uploads and authenticated caches.
  - Cloud uploads use idempotent `upsert(..., { onConflict: 'user_id,client_session_id' })` in chunks of 100 to prevent duplicate records on flaky networks or repeated logins.
  - Offline completions enqueue into `keycraft_pending_sync_<userId>` and automatically flush on the browser `online` event.
  - Settings resolve conflicts deterministically by `updatedAt` timestamp so pristine defaults on a fresh browser never overwrite existing cloud preferences.
- **Visitor Analytics (`supabase/functions/track-analytics`, `src/services/analyticsService.ts`, `src/hooks/useVisitorAnalytics.ts`):**
  - Privacy-safe design: no IP/canvas/device fingerprinting, and **zero keystrokes or typed characters** are ever transmitted to analytics or stored in `practice_sessions`.
  - Uses a random `visitor_id` (`localStorage`) and per-tab `client_visit_id` (`sessionStorage`).
  - Tracks active browsing estimates via 30-second heartbeats (only when the tab is visible and the user interacted within the last 5 minutes) plus `pagehide` (`keepalive: true`) updates.
  - Enforces browser `Do Not Track` and an explicit user opt-out toggle in **Settings** (`analytics_opt_out`).
  - Server-side `track-analytics` enforces wall-clock delta caps (`<= wallGap + 5s`, `<= 86400s/visit`) so active seconds cannot be trivially inflated.
- **Admin Dashboard (`supabase/functions/admin-api`, `src/services/adminService.ts`, `src/pages/AdminPage.tsx`):**
  - Protected `#admin` route with responsive sidebar (`Overview`, `Users`, `Visitors`, `Practice Stats`, `System & Info`).
  - UI hides the Admin tab for non-admins, and `admin-api` enforces cryptographic JWT verification (`auth.getUser(token)`) plus a server-side lookup in `public.user_roles` (`role = 'admin'`) on every request. Returns `401` if unauthenticated and `403` for non-admin accounts.

---

## 2. Database Schema Summary (`supabase/migrations/`)

1. **`public.profiles`** (`id`, `display_name`, `created_at`, `updated_at`) — auto-created via `private.handle_new_user()` `AFTER INSERT` trigger on `auth.users`. Self-view and self-update (`display_name`) enforced via RLS.
2. **`public.user_roles`** (`user_id`, `role`, `assigned_at`) — `role IN ('user', 'admin')`. Users can `SELECT` only their own row; all client `INSERT`/`UPDATE`/`DELETE` permissions are revoked so roles can only be changed via `service_role` / Supabase SQL Editor.
3. **`public.practice_sessions`** (`id`, `user_id`, `client_session_id`, `lesson_id`, `level_number`, `lesson_title`, `wpm`, `raw_wpm`, `accuracy`, `error_count`, `elapsed_seconds`, `correct_chars`, `total_keystrokes`, `xp_earned`, `completed_at`) — unique index on `(user_id, client_session_id)` enables safe idempotent upserts. RLS restricts `SELECT`, `INSERT`, `UPDATE` to `(select auth.uid()) = user_id`.
4. **`public.user_settings`** (`user_id` PK + typed preference columns matching `AppSettings`, plus `analytics_opt_out` and `updated_at`). RLS restricts `SELECT`, `INSERT`, `UPDATE` to `(select auth.uid()) = user_id`.
5. **`public.visitor_sessions` & `public.page_views`** — written only by `track-analytics` using `service_role`, queried by `admin-api` (or verified admins per RLS policy).

---

## 3. Repository Structure Added/Updated

- `supabase/config.toml` — Edge Function JWT config
- `supabase/migrations/` — Reproducible SQL migrations applied to `kknecjzzmxjypkrzascx`
- `supabase/functions/track-analytics/index.ts` — Visitor tracking Edge Function (`verify_jwt = false`)
- `supabase/functions/admin-api/index.ts` — Admin analytics Edge Function (`verify_jwt = true`)
- `src/lib/supabase/client.ts` & `src/lib/supabase/database.types.ts`
- `src/utils/cloudStorageCache.ts` — Seed filtering, validation, per-user caches, offline queue
- `src/services/` — `authService.ts`, `syncService.ts`, `analyticsService.ts`, `adminService.ts`
- `src/hooks/` — `useAuth.ts`, `useCloudSync.ts`, `useVisitorAnalytics.ts`
- `src/components/auth/` — `AuthModal.tsx`, `AccountMenu.tsx`
- `src/components/admin/` — `AdminSidebar.tsx`, `AdminOverview.tsx`, `AdminUsers.tsx`, `AdminUserDetailModal.tsx`, `AdminVisitors.tsx`, `AdminPractice.tsx`, `AdminSettings.tsx`
- `src/pages/AdminPage.tsx`, `src/pages/ResetPasswordPage.tsx`
- `src/components/Header.tsx`, `src/pages/SettingsPage.tsx`, `src/App.tsx`, `src/types.ts`
