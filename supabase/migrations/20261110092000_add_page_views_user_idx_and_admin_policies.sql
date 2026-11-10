-- Add covering index on page_views(user_id) and explicit admin-only SELECT policies
CREATE INDEX IF NOT EXISTS page_views_user_id_idx
  ON public.page_views (user_id);

GRANT SELECT ON TABLE public.visitor_sessions, public.page_views TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'visitor_sessions' AND policyname = 'visitor_sessions_admin_select') THEN
    CREATE POLICY "visitor_sessions_admin_select"
      ON public.visitor_sessions
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.user_roles ur
          WHERE ur.user_id = (select auth.uid()) AND ur.role = 'admin'
        )
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'page_views' AND policyname = 'page_views_admin_select') THEN
    CREATE POLICY "page_views_admin_select"
      ON public.page_views
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.user_roles ur
          WHERE ur.user_id = (select auth.uid()) AND ur.role = 'admin'
        )
      );
  END IF;
END $$;
