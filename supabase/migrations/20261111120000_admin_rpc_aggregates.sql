-- KeyCraft Phase 6: Relax sound_volume >= 0.00 & add server-side SQL aggregate RPCs for Admin dashboard
-- Additive, idempotent, service_role-only execution.

-- 1. Allow 0.00 sound volume (muted via slider drag to 0%)
DO $$
DECLARE
  v_constraint text;
BEGIN
  SELECT conname INTO v_constraint
  FROM pg_constraint
  WHERE conrelid = 'public.user_settings'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) ILIKE '%sound_volume%';

  IF v_constraint IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.user_settings DROP CONSTRAINT %I', v_constraint);
  END IF;
END $$;

ALTER TABLE public.user_settings
  ADD CONSTRAINT user_settings_sound_volume_check CHECK (sound_volume >= 0.00 AND sound_volume <= 1.00);

-- 2. Admin Overview Aggregate RPC (SQL-native aggregation, replaces 100k-row JS memory downloads)
CREATE OR REPLACE FUNCTION public.admin_get_overview(
  p_start timestamptz,
  p_end timestamptz
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_now timestamptz := now();
  v_today date := (v_now AT TIME ZONE 'UTC')::date;
  v_week_ago timestamptz := v_now - interval '7 days';
  v_month_ago timestamptz := v_now - interval '30 days';
  v_active_window timestamptz := v_now - interval '5 minutes';
  v_start_day date := (p_start AT TIME ZONE 'UTC')::date;
  v_end_day date := LEAST((p_end AT TIME ZONE 'UTC')::date, ((p_start AT TIME ZONE 'UTC')::date + 179));

  v_user_stats jsonb;
  v_website_analytics jsonb;
  v_practice_analytics jsonb;
  v_most_practised jsonb;
  v_daily_trends jsonb;
BEGIN
  SELECT jsonb_build_object(
    'totalRegisteredUsers', COUNT(*)::bigint,
    'newToday', COUNT(*) FILTER (WHERE (created_at AT TIME ZONE 'UTC')::date = v_today)::bigint,
    'newWeek', COUNT(*) FILTER (WHERE created_at >= v_week_ago)::bigint,
    'newMonth', COUNT(*) FILTER (WHERE created_at >= v_month_ago)::bigint,
    'recentlyActiveUsers', COUNT(*) FILTER (WHERE last_sign_in_at >= v_week_ago)::bigint
  )
  INTO v_user_stats
  FROM auth.users;

  SELECT jsonb_build_object(
    'totalVisits', (SELECT COUNT(*)::bigint FROM public.visitor_sessions WHERE started_at >= p_start AND started_at <= p_end),
    'uniqueVisitors', (SELECT COUNT(DISTINCT visitor_id)::bigint FROM public.visitor_sessions WHERE started_at >= p_start AND started_at <= p_end),
    'totalPageViews', (SELECT COUNT(*)::bigint FROM public.page_views WHERE viewed_at >= p_start AND viewed_at <= p_end),
    'activeSessions', (SELECT COUNT(*)::bigint FROM public.visitor_sessions WHERE started_at >= p_start AND started_at <= p_end AND last_activity_at >= v_active_window),
    'avgActiveSeconds', COALESCE((SELECT ROUND(AVG(active_seconds))::bigint FROM public.visitor_sessions WHERE started_at >= p_start AND started_at <= p_end), 0),
    'totalEstimatedActiveSeconds', COALESCE((SELECT SUM(active_seconds)::bigint FROM public.visitor_sessions WHERE started_at >= p_start AND started_at <= p_end), 0)
  )
  INTO v_website_analytics;

  SELECT COALESCE(jsonb_agg(item), '[]'::jsonb)
  INTO v_most_practised
  FROM (
    SELECT jsonb_build_object(
      'lessonId', lesson_id,
      'title', MAX(lesson_title),
      'count', COUNT(*)::bigint
    ) AS item
    FROM public.practice_sessions
    WHERE completed_at >= p_start AND completed_at <= p_end
    GROUP BY lesson_id
    ORDER BY COUNT(*) DESC, lesson_id ASC
    LIMIT 5
  ) sub;

  SELECT jsonb_build_object(
    'totalPracticeSessions', COUNT(*)::bigint,
    'totalPracticeSeconds', COALESCE(SUM(elapsed_seconds), 0)::bigint,
    'avgWpm', COALESCE(ROUND(AVG(wpm))::bigint, 0),
    'avgAccuracy', COALESCE(ROUND(AVG(accuracy), 1), 0),
    'mostPractisedLessons', v_most_practised
  )
  INTO v_practice_analytics
  FROM public.practice_sessions
  WHERE completed_at >= p_start AND completed_at <= p_end;

  SELECT COALESCE(jsonb_agg(day_row ORDER BY d), '[]'::jsonb)
  INTO v_daily_trends
  FROM (
    WITH days AS (
      SELECT generate_series(v_start_day, GREATEST(v_start_day, v_end_day), interval '1 day')::date AS d
    ),
    v_agg AS (
      SELECT
        (started_at AT TIME ZONE 'UTC')::date AS d,
        COUNT(DISTINCT visitor_id)::bigint AS unique_visitors,
        COUNT(*)::bigint AS visit_sessions
      FROM public.visitor_sessions
      WHERE started_at >= p_start AND started_at <= p_end
      GROUP BY 1
    ),
    pv_agg AS (
      SELECT (viewed_at AT TIME ZONE 'UTC')::date AS d, COUNT(*)::bigint AS page_views
      FROM public.page_views
      WHERE viewed_at >= p_start AND viewed_at <= p_end
      GROUP BY 1
    ),
    reg_agg AS (
      SELECT (created_at AT TIME ZONE 'UTC')::date AS d, COUNT(*)::bigint AS new_registrations
      FROM auth.users
      WHERE created_at >= p_start AND created_at <= p_end
      GROUP BY 1
    ),
    ps_agg AS (
      SELECT (completed_at AT TIME ZONE 'UTC')::date AS d, COUNT(*)::bigint AS practice_sessions
      FROM public.practice_sessions
      WHERE completed_at >= p_start AND completed_at <= p_end
      GROUP BY 1
    )
    SELECT
      days.d,
      jsonb_build_object(
        'date', to_char(days.d, 'YYYY-MM-DD'),
        'uniqueVisitors', COALESCE(v_agg.unique_visitors, 0),
        'visitSessions', COALESCE(v_agg.visit_sessions, 0),
        'pageViews', COALESCE(pv_agg.page_views, 0),
        'newRegistrations', COALESCE(reg_agg.new_registrations, 0),
        'practiceSessions', COALESCE(ps_agg.practice_sessions, 0)
      ) AS day_row
    FROM days
    LEFT JOIN v_agg ON v_agg.d = days.d
    LEFT JOIN pv_agg ON pv_agg.d = days.d
    LEFT JOIN reg_agg ON reg_agg.d = days.d
    LEFT JOIN ps_agg ON ps_agg.d = days.d
  ) t;

  RETURN jsonb_build_object(
    'userStats', v_user_stats,
    'websiteAnalytics', v_website_analytics,
    'practiceAnalytics', v_practice_analytics,
    'dailyTrends', v_daily_trends
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_overview(timestamptz, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_overview(timestamptz, timestamptz) TO service_role;

-- 3. Admin Users List RPC (paginated, server-side search/filter/sort)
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
      COUNT(DISTINCT (lesson_id::text || '-' || COALESCE(level_number, 1)::text))::bigint AS completed_levels_count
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

-- 4. Admin Visitor Analytics RPC
CREATE OR REPLACE FUNCTION public.admin_get_visitor_analytics(
  p_start timestamptz,
  p_end timestamptz
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_start_day date := (p_start AT TIME ZONE 'UTC')::date;
  v_end_day date := LEAST((p_end AT TIME ZONE 'UTC')::date, ((p_start AT TIME ZONE 'UTC')::date + 179));
  v_summary jsonb;
  v_daily_trend jsonb;
  v_page_traffic jsonb;
BEGIN
  SELECT jsonb_build_object(
    'totalVisits', COUNT(*)::bigint,
    'uniqueVisitors', COUNT(DISTINCT visitor_id)::bigint,
    'guestVisitors', COUNT(DISTINCT visitor_id) FILTER (WHERE NOT is_authenticated AND user_id IS NULL)::bigint,
    'registeredVisitors', COUNT(DISTINCT visitor_id) FILTER (WHERE is_authenticated OR user_id IS NOT NULL)::bigint,
    'totalPageViews', (SELECT COUNT(*)::bigint FROM public.page_views WHERE viewed_at >= p_start AND viewed_at <= p_end),
    'avgActiveSeconds', COALESCE(ROUND(AVG(active_seconds))::bigint, 0),
    'totalEstimatedActiveSeconds', COALESCE(SUM(active_seconds), 0)::bigint
  )
  INTO v_summary
  FROM public.visitor_sessions
  WHERE started_at >= p_start AND started_at <= p_end;

  SELECT COALESCE(jsonb_agg(day_row ORDER BY d), '[]'::jsonb)
  INTO v_daily_trend
  FROM (
    WITH days AS (
      SELECT generate_series(v_start_day, GREATEST(v_start_day, v_end_day), interval '1 day')::date AS d
    ),
    v_agg AS (
      SELECT
        (started_at AT TIME ZONE 'UTC')::date AS d,
        COUNT(*)::bigint AS visits,
        COUNT(DISTINCT visitor_id)::bigint AS unique_visitors,
        COALESCE(SUM(active_seconds), 0)::bigint AS active_seconds
      FROM public.visitor_sessions
      WHERE started_at >= p_start AND started_at <= p_end
      GROUP BY 1
    )
    SELECT
      days.d,
      jsonb_build_object(
        'date', to_char(days.d, 'YYYY-MM-DD'),
        'visits', COALESCE(v_agg.visits, 0),
        'uniqueVisitors', COALESCE(v_agg.unique_visitors, 0),
        'activeMinutes', COALESCE(ROUND(v_agg.active_seconds / 60.0), 0)::bigint
      ) AS day_row
    FROM days
    LEFT JOIN v_agg ON v_agg.d = days.d
  ) sub;

  SELECT COALESCE(jsonb_agg(item), '[]'::jsonb)
  INTO v_page_traffic
  FROM (
    SELECT jsonb_build_object(
      'pagePath', page_path,
      'views', COUNT(*)::bigint
    ) AS item
    FROM public.page_views
    WHERE viewed_at >= p_start AND viewed_at <= p_end
    GROUP BY page_path
    ORDER BY COUNT(*) DESC, page_path ASC
  ) psub;

  RETURN jsonb_build_object(
    'summary', v_summary,
    'dailyTrend', v_daily_trend,
    'pageTraffic', v_page_traffic
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_visitor_analytics(timestamptz, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_visitor_analytics(timestamptz, timestamptz) TO service_role;

-- 5. Admin Practice Analytics RPC
CREATE OR REPLACE FUNCTION public.admin_get_practice_analytics(
  p_start timestamptz,
  p_end timestamptz
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_start_day date := (p_start AT TIME ZONE 'UTC')::date;
  v_end_day date := LEAST((p_end AT TIME ZONE 'UTC')::date, ((p_start AT TIME ZONE 'UTC')::date + 179));
  v_summary jsonb;
  v_popular_lessons jsonb;
  v_popular_levels jsonb;
  v_top_users jsonb;
  v_daily_trend jsonb;
BEGIN
  SELECT jsonb_build_object(
    'totalSessions', COUNT(*)::bigint,
    'totalPracticeHours', COALESCE(ROUND(SUM(elapsed_seconds) / 3600.0, 1), 0),
    'totalPracticeSeconds', COALESCE(SUM(elapsed_seconds), 0)::bigint,
    'avgWpm', COALESCE(ROUND(AVG(wpm))::bigint, 0),
    'avgAccuracy', COALESCE(ROUND(AVG(accuracy), 1), 0)
  )
  INTO v_summary
  FROM public.practice_sessions
  WHERE completed_at >= p_start AND completed_at <= p_end;

  SELECT COALESCE(jsonb_agg(item), '[]'::jsonb)
  INTO v_popular_lessons
  FROM (
    SELECT jsonb_build_object(
      'lessonId', lesson_id,
      'title', MAX(lesson_title),
      'sessions', COUNT(*)::bigint,
      'avgWpm', ROUND(AVG(wpm))::bigint,
      'avgAccuracy', ROUND(AVG(accuracy), 1)
    ) AS item
    FROM public.practice_sessions
    WHERE completed_at >= p_start AND completed_at <= p_end
    GROUP BY lesson_id
    ORDER BY COUNT(*) DESC, lesson_id ASC
  ) lsub;

  SELECT COALESCE(jsonb_agg(item), '[]'::jsonb)
  INTO v_popular_levels
  FROM (
    SELECT jsonb_build_object(
      'lessonId', lesson_id,
      'levelNumber', COALESCE(level_number, 1),
      'title', MAX(lesson_title),
      'sessions', COUNT(*)::bigint
    ) AS item
    FROM public.practice_sessions
    WHERE completed_at >= p_start AND completed_at <= p_end
    GROUP BY lesson_id, COALESCE(level_number, 1)
    ORDER BY COUNT(*) DESC, lesson_id ASC
    LIMIT 10
  ) lvsub;

  SELECT COALESCE(jsonb_agg(item), '[]'::jsonb)
  INTO v_top_users
  FROM (
    SELECT jsonb_build_object(
      'userId', ps.user_id,
      'displayName', COALESCE(NULLIF(MAX(p.display_name), ''), 'Typist'),
      'sessions', COUNT(*)::bigint,
      'totalMinutes', ROUND(SUM(ps.elapsed_seconds) / 60.0)::bigint,
      'avgWpm', ROUND(AVG(ps.wpm))::bigint
    ) AS item
    FROM public.practice_sessions ps
    LEFT JOIN public.profiles p ON p.id = ps.user_id
    WHERE ps.completed_at >= p_start AND ps.completed_at <= p_end
    GROUP BY ps.user_id
    ORDER BY COUNT(*) DESC
    LIMIT 10
  ) usub;

  SELECT COALESCE(jsonb_agg(day_row ORDER BY d), '[]'::jsonb)
  INTO v_daily_trend
  FROM (
    WITH days AS (
      SELECT generate_series(v_start_day, GREATEST(v_start_day, v_end_day), interval '1 day')::date AS d
    ),
    ps_agg AS (
      SELECT
        (completed_at AT TIME ZONE 'UTC')::date AS d,
        COUNT(*)::bigint AS sessions,
        ROUND(AVG(wpm))::bigint AS avg_wpm
      FROM public.practice_sessions
      WHERE completed_at >= p_start AND completed_at <= p_end
      GROUP BY 1
    )
    SELECT
      days.d,
      jsonb_build_object(
        'date', to_char(days.d, 'YYYY-MM-DD'),
        'sessions', COALESCE(ps_agg.sessions, 0),
        'avgWpm', COALESCE(ps_agg.avg_wpm, 0)
      ) AS day_row
    FROM days
    LEFT JOIN ps_agg ON ps_agg.d = days.d
  ) dsub;

  RETURN jsonb_build_object(
    'summary', v_summary,
    'popularLessons', v_popular_lessons,
    'popularLevels', v_popular_levels,
    'topActiveUsers', v_top_users,
    'dailyTrend', v_daily_trend
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_practice_analytics(timestamptz, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_practice_analytics(timestamptz, timestamptz) TO service_role;
