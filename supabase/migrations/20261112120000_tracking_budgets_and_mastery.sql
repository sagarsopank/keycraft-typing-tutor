-- Bound anonymous analytics writes independently of client-chosen IDs.
-- The daily budget also bounds sustained flooding. No IP addresses are stored.
CREATE TABLE IF NOT EXISTS private.analytics_write_budgets (
  window_start timestamptz NOT NULL,
  window_kind text NOT NULL CHECK (window_kind IN ('minute', 'day')),
  request_count integer NOT NULL DEFAULT 0,
  new_session_count integer NOT NULL DEFAULT 0,
  PRIMARY KEY (window_kind, window_start)
);

REVOKE ALL ON TABLE private.analytics_write_budgets FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.consume_analytics_window(
  p_kind text,
  p_start timestamptz,
  p_request_limit integer,
  p_session_limit integer,
  p_new_session boolean
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_allowed boolean;
BEGIN
  INSERT INTO private.analytics_write_budgets AS budget
    (window_kind, window_start, request_count, new_session_count)
  VALUES (p_kind, p_start, 1, CASE WHEN p_new_session THEN 1 ELSE 0 END)
  ON CONFLICT (window_kind, window_start) DO UPDATE SET
    request_count = LEAST(budget.request_count + 1, p_request_limit + 1),
    new_session_count = LEAST(budget.new_session_count + CASE WHEN p_new_session THEN 1 ELSE 0 END, p_session_limit + 1)
  RETURNING request_count <= p_request_limit
    AND (NOT p_new_session OR new_session_count <= p_session_limit)
  INTO v_allowed;
  RETURN v_allowed;
END;
$$;

REVOKE ALL ON FUNCTION private.consume_analytics_window(text, timestamptz, integer, integer, boolean)
  FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.consume_analytics_budget(p_new_session boolean DEFAULT false)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_now timestamptz := now();
  v_minute timestamptz := date_trunc('minute', v_now);
  v_day timestamptz := date_trunc('day', v_now AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';
BEGIN
  -- Fixed lock order (day, then minute) keeps concurrent callers atomic.
  -- Defaults suit a small deployment; review these limits as genuine traffic grows.
  IF NOT private.consume_analytics_window('day', v_day, 20000, 2000, COALESCE(p_new_session, false)) THEN
    RETURN false;
  END IF;
  IF NOT private.consume_analytics_window('minute', v_minute, 300, 60, COALESCE(p_new_session, false)) THEN
    RETURN false;
  END IF;

  DELETE FROM private.analytics_write_budgets WHERE window_start < v_now - interval '2 days';
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_analytics_budget(boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_analytics_budget(boolean) TO service_role;

-- The updated admin_get_users_list definition follows below. Existing migration
-- history is preserved; this replaces only the completion-count semantics.

CREATE OR REPLACE FUNCTION public.admin_get_users_list(
  p_page integer DEFAULT 1,
  p_page_size integer DEFAULT 15,
  p_search text DEFAULT '',
  p_filter text DEFAULT 'all',
  p_sort_by text DEFAULT 'created_at',
  p_sort_dir text DEFAULT 'desc'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_page integer := GREATEST(1, COALESCE(p_page, 1));
  v_page_size integer := LEAST(50, GREATEST(5, COALESCE(p_page_size, 15)));
  v_offset integer := (v_page - 1) * v_page_size;
  v_escaped_search text := '';
  v_filter text := COALESCE(p_filter, 'all');
  v_sort_by text := COALESCE(p_sort_by, 'created_at');
  v_sort_dir text := CASE WHEN lower(COALESCE(p_sort_dir, 'desc')) = 'asc' THEN 'asc' ELSE 'desc' END;
  v_week_ago timestamptz := now() - interval '7 days';
  v_total_count bigint := 0;
  v_users jsonb := '[]'::jsonb;
BEGIN
  IF length(trim(COALESCE(p_search, ''))) > 0 THEN
    v_escaped_search := '%' || replace(replace(replace(lower(trim(p_search)), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  END IF;

  WITH session_agg AS (
    SELECT
      user_id,
      COUNT(*)::bigint AS total_sessions,
      COALESCE(SUM(elapsed_seconds), 0)::bigint AS total_practice_seconds,
      COALESCE(MAX(wpm), 0)::integer AS best_wpm,
      COALESCE(ROUND(AVG(accuracy), 1), 0)::numeric AS avg_accuracy,
      COUNT(DISTINCT (lesson_id::text || '-' || COALESCE(level_number, 1)::text)) FILTER (WHERE accuracy >= 80 AND lesson_id < 999)::bigint AS completed_levels_count
    FROM public.practice_sessions
    GROUP BY user_id
  ),
  merged AS (
    SELECT
      u.id,
      COALESCE(u.email, '') AS email,
      COALESCE(NULLIF(p.display_name, ''), NULLIF(split_part(COALESCE(u.email, ''), '@', 1), ''), 'Typist') AS display_name,
      COALESCE(ur.role, 'user') AS role,
      u.created_at,
      u.last_sign_in_at,
      u.email_confirmed_at,
      COALESCE(sa.total_sessions, 0) AS total_sessions,
      COALESCE(sa.total_practice_seconds, 0) AS total_practice_seconds,
      COALESCE(sa.best_wpm, 0) AS best_wpm,
      COALESCE(sa.avg_accuracy, 0) AS avg_accuracy,
      COALESCE(sa.completed_levels_count, 0) AS completed_levels_count
    FROM auth.users u
    LEFT JOIN public.profiles p ON p.id = u.id
    LEFT JOIN public.user_roles ur ON ur.user_id = u.id
    LEFT JOIN session_agg sa ON sa.user_id = u.id
  ),
  filtered AS (
    SELECT *
    FROM merged
    WHERE (
      v_escaped_search = ''
      OR lower(email) LIKE v_escaped_search ESCAPE '\'
      OR lower(display_name) LIKE v_escaped_search ESCAPE '\'
    )
    AND (
      v_filter = 'all'
      OR (v_filter = 'active_7d' AND last_sign_in_at IS NOT NULL AND last_sign_in_at >= v_week_ago)
      OR (v_filter = 'has_sessions' AND total_sessions > 0)
      OR (v_filter = 'no_sessions' AND total_sessions = 0)
    )
  ),
  counted AS (
    SELECT COUNT(*)::bigint AS total_count FROM filtered
  ),
  paged AS (
    SELECT *
    FROM filtered
    ORDER BY
      CASE WHEN v_sort_by = 'total_sessions' AND v_sort_dir = 'asc' THEN total_sessions END ASC NULLS LAST,
      CASE WHEN v_sort_by = 'total_sessions' AND v_sort_dir = 'desc' THEN total_sessions END DESC NULLS LAST,
      CASE WHEN v_sort_by = 'best_wpm' AND v_sort_dir = 'asc' THEN best_wpm END ASC NULLS LAST,
      CASE WHEN v_sort_by = 'best_wpm' AND v_sort_dir = 'desc' THEN best_wpm END DESC NULLS LAST,
      CASE WHEN v_sort_by = 'avg_accuracy' AND v_sort_dir = 'asc' THEN avg_accuracy END ASC NULLS LAST,
      CASE WHEN v_sort_by = 'avg_accuracy' AND v_sort_dir = 'desc' THEN avg_accuracy END DESC NULLS LAST,
      CASE WHEN v_sort_by = 'total_practice_seconds' AND v_sort_dir = 'asc' THEN total_practice_seconds END ASC NULLS LAST,
      CASE WHEN v_sort_by = 'total_practice_seconds' AND v_sort_dir = 'desc' THEN total_practice_seconds END DESC NULLS LAST,
      CASE WHEN v_sort_by = 'last_sign_in_at' AND v_sort_dir = 'asc' THEN COALESCE(last_sign_in_at, '1970-01-01T00:00:00Z'::timestamptz) END ASC NULLS LAST,
      CASE WHEN v_sort_by = 'last_sign_in_at' AND v_sort_dir = 'desc' THEN COALESCE(last_sign_in_at, '1970-01-01T00:00:00Z'::timestamptz) END DESC NULLS LAST,
      CASE WHEN v_sort_by = 'created_at' AND v_sort_dir = 'asc' THEN created_at END ASC NULLS LAST,
      CASE WHEN v_sort_by = 'created_at' AND v_sort_dir = 'desc' THEN created_at END DESC NULLS LAST,
      created_at DESC
    LIMIT v_page_size OFFSET v_offset
  )
  SELECT
    (SELECT total_count FROM counted),
    COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', id,
          'email', email,
          'displayName', display_name,
          'role', role,
          'createdAt', created_at,
          'lastSignInAt', last_sign_in_at,
          'emailConfirmedAt', email_confirmed_at,
          'totalSessions', total_sessions,
          'totalPracticeSeconds', total_practice_seconds,
          'bestWpm', best_wpm,
          'avgAccuracy', avg_accuracy,
          'completedLevelsCount', completed_levels_count
        )
      )
      FROM paged
    ), '[]'::jsonb)
  INTO v_total_count, v_users;

  RETURN jsonb_build_object(
    'users', v_users,
    'totalCount', v_total_count,
    'page', v_page,
    'pageSize', v_page_size
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_users_list(integer, integer, text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_users_list(integer, integer, text, text, text, text) TO service_role;

