-- KeyCraft Typing Tutor — Initial PostgreSQL Schema, Indexes & Row Level Security
-- Purely additive, idempotent migration designed following Supabase & Postgres best practices.

-- 1. Private internal schema for trigger functions (keeps SECURITY DEFINER out of exposed schemas)
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

-- 2. Shared updated_at trigger function
CREATE OR REPLACE FUNCTION private.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.set_updated_at() FROM PUBLIC, anon, authenticated;

-- 3. User Profiles (1-to-1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '' CHECK (char_length(display_name) <= 80),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_profiles_updated_at'
  ) THEN
    CREATE TRIGGER trg_profiles_updated_at
      BEFORE UPDATE ON public.profiles
      FOR EACH ROW
      EXECUTE FUNCTION private.set_updated_at();
  END IF;
END $$;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_select_own') THEN
    CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT TO authenticated USING ((select auth.uid()) = id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_insert_own') THEN
    CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_update_own') THEN
    CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated USING ((select auth.uid()) = id) WITH CHECK ((select auth.uid()) = id);
  END IF;
END $$;

-- 4. User Roles (never user-editable; only service_role / trusted SQL assigns 'admin')
CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  assigned_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.user_roles FROM PUBLIC, anon;
GRANT SELECT ON TABLE public.user_roles TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_roles' AND policyname = 'user_roles_select_own') THEN
    CREATE POLICY "user_roles_select_own" ON public.user_roles FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
  END IF;
END $$;

-- 5. Practice Sessions (cloud-synced drill records with idempotency key)
CREATE TABLE IF NOT EXISTS public.practice_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_session_id text NOT NULL CHECK (char_length(client_session_id) BETWEEN 1 AND 120),
  lesson_id integer NOT NULL CHECK (lesson_id >= 1),
  level_number integer CHECK (level_number IS NULL OR (level_number >= 1 AND level_number <= 100)),
  lesson_title text NOT NULL CHECK (char_length(lesson_title) BETWEEN 1 AND 200),
  wpm integer NOT NULL CHECK (wpm >= 0 AND wpm <= 500),
  raw_wpm integer NOT NULL CHECK (raw_wpm >= 0 AND raw_wpm <= 500),
  accuracy numeric(5,2) NOT NULL CHECK (accuracy >= 0 AND accuracy <= 100),
  elapsed_seconds integer NOT NULL CHECK (elapsed_seconds >= 0 AND elapsed_seconds <= 86400),
  correct_chars integer CHECK (correct_chars IS NULL OR correct_chars >= 0),
  total_keystrokes integer CHECK (total_keystrokes IS NULL OR total_keystrokes >= 0),
  error_count integer NOT NULL CHECK (error_count >= 0),
  xp_earned integer NOT NULL DEFAULT 0 CHECK (xp_earned >= 0),
  completed_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT practice_sessions_user_client_unique UNIQUE (user_id, client_session_id)
);

CREATE INDEX IF NOT EXISTS practice_sessions_user_completed_idx
  ON public.practice_sessions (user_id, completed_at DESC);

CREATE INDEX IF NOT EXISTS practice_sessions_completed_at_idx
  ON public.practice_sessions (completed_at DESC);

CREATE INDEX IF NOT EXISTS practice_sessions_lesson_level_idx
  ON public.practice_sessions (lesson_id, level_number);

ALTER TABLE public.practice_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.practice_sessions FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE ON TABLE public.practice_sessions TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'practice_sessions' AND policyname = 'practice_sessions_select_own') THEN
    CREATE POLICY "practice_sessions_select_own" ON public.practice_sessions FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'practice_sessions' AND policyname = 'practice_sessions_insert_own') THEN
    CREATE POLICY "practice_sessions_insert_own" ON public.practice_sessions FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'practice_sessions' AND policyname = 'practice_sessions_update_own') THEN
    CREATE POLICY "practice_sessions_update_own" ON public.practice_sessions FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
  END IF;
END $$;

-- 6. User Settings (normalized typed preferences aligned to AppSettings)
CREATE TABLE IF NOT EXISTS public.user_settings (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  show_hands boolean NOT NULL DEFAULT true,
  hand_opacity numeric(3,2) NOT NULL DEFAULT 0.72 CHECK (hand_opacity >= 0.20 AND hand_opacity <= 0.95),
  skin_tone text NOT NULL DEFAULT 'medium-light' CHECK (skin_tone IN ('medium-light', 'fair', 'golden', 'deep', 'cyber')),
  sound_enabled boolean NOT NULL DEFAULT true,
  sound_volume numeric(3,2) NOT NULL DEFAULT 0.60 CHECK (sound_volume >= 0.10 AND sound_volume <= 1.00),
  sound_profile text NOT NULL DEFAULT 'tactile' CHECK (sound_profile IN ('tactile', 'clicky', 'thock', 'gentle', 'soft')),
  color_coded_keys boolean NOT NULL DEFAULT false,
  stop_on_error boolean NOT NULL DEFAULT true,
  show_live_hud boolean NOT NULL DEFAULT false,
  font_size text NOT NULL DEFAULT 'extralarge' CHECK (font_size IN ('small', 'standard', 'large', 'extralarge')),
  high_contrast boolean NOT NULL DEFAULT false,
  dyslexic_font boolean NOT NULL DEFAULT false,
  show_finger_guide_line boolean NOT NULL DEFAULT false,
  keyboard_style text NOT NULL DEFAULT 'glass' CHECK (keyboard_style IN ('glass', 'marble', 'classic')),
  analytics_opt_out boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_user_settings_updated_at'
  ) THEN
    CREATE TRIGGER trg_user_settings_updated_at
      BEFORE UPDATE ON public.user_settings
      FOR EACH ROW
      EXECUTE FUNCTION private.set_updated_at();
  END IF;
END $$;

ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.user_settings FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE ON TABLE public.user_settings TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_settings' AND policyname = 'user_settings_select_own') THEN
    CREATE POLICY "user_settings_select_own" ON public.user_settings FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_settings' AND policyname = 'user_settings_insert_own') THEN
    CREATE POLICY "user_settings_insert_own" ON public.user_settings FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_settings' AND policyname = 'user_settings_update_own') THEN
    CREATE POLICY "user_settings_update_own" ON public.user_settings FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
  END IF;
END $$;

-- 7. Visitor Sessions (server-only writes via track-analytics Edge Function; server-only reads via admin-api)
CREATE TABLE IF NOT EXISTS public.visitor_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_visit_id text NOT NULL UNIQUE CHECK (char_length(client_visit_id) BETWEEN 8 AND 120),
  visitor_id text NOT NULL CHECK (char_length(visitor_id) BETWEEN 8 AND 120),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  is_authenticated boolean NOT NULL DEFAULT false,
  entry_page text NOT NULL CHECK (char_length(entry_page) BETWEEN 1 AND 64),
  last_page text NOT NULL CHECK (char_length(last_page) BETWEEN 1 AND 64),
  active_seconds integer NOT NULL DEFAULT 0 CHECK (active_seconds >= 0 AND active_seconds <= 86400),
  started_at timestamptz NOT NULL DEFAULT now(),
  last_activity_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS visitor_sessions_started_at_idx
  ON public.visitor_sessions (started_at DESC);

CREATE INDEX IF NOT EXISTS visitor_sessions_last_activity_idx
  ON public.visitor_sessions (last_activity_at DESC);

CREATE INDEX IF NOT EXISTS visitor_sessions_visitor_id_idx
  ON public.visitor_sessions (visitor_id);

CREATE INDEX IF NOT EXISTS visitor_sessions_user_id_idx
  ON public.visitor_sessions (user_id)
  WHERE user_id IS NOT NULL;

ALTER TABLE public.visitor_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.visitor_sessions FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.visitor_sessions TO service_role;

-- 8. Page Views (server-only writes via track-analytics Edge Function; server-only reads via admin-api)
CREATE TABLE IF NOT EXISTS public.page_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_session_id uuid NOT NULL REFERENCES public.visitor_sessions(id) ON DELETE CASCADE,
  visitor_id text NOT NULL CHECK (char_length(visitor_id) BETWEEN 8 AND 120),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  page_path text NOT NULL CHECK (char_length(page_path) BETWEEN 1 AND 64),
  viewed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS page_views_session_id_idx
  ON public.page_views (visitor_session_id);

CREATE INDEX IF NOT EXISTS page_views_viewed_at_idx
  ON public.page_views (viewed_at DESC);

CREATE INDEX IF NOT EXISTS page_views_page_path_idx
  ON public.page_views (page_path, viewed_at DESC);

CREATE INDEX IF NOT EXISTS page_views_visitor_id_idx
  ON public.page_views (visitor_id);

ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.page_views FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.page_views TO service_role;

GRANT ALL ON TABLE public.profiles, public.user_roles, public.practice_sessions, public.user_settings TO service_role;

-- 9. Auto-create profile, default 'user' role, and default settings on auth signup
CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_display_name text;
BEGIN
  v_display_name := LEFT(
    COALESCE(
      NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'display_name'), ''),
      NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
      'Typist'
    ),
    80
  );

  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, v_display_name)
  ON CONFLICT (id) DO NOTHING;

  -- Always assign lowest-privilege 'user' role; never trust user metadata for roles
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user')
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_settings (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.handle_new_user() FROM PUBLIC, anon, authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_created'
  ) THEN
    CREATE TRIGGER on_auth_user_created
      AFTER INSERT ON auth.users
      FOR EACH ROW
      EXECUTE FUNCTION private.handle_new_user();
  END IF;
END $$;
