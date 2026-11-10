-- Automatically assign 'admin' role once the configured admin email verifies its account.
-- Stored strictly in non-exposed `private` schema (never client-editable or readable via Data API).

CREATE TABLE IF NOT EXISTS private.admin_emails (
  email text PRIMARY KEY CHECK (email = lower(BTRIM(email)) AND char_length(email) BETWEEN 5 AND 254),
  created_at timestamptz NOT NULL DEFAULT now()
);

REVOKE ALL ON TABLE private.admin_emails FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE private.admin_emails TO service_role;

INSERT INTO private.admin_emails (email)
VALUES ('sagarkomelwar24@gmail.com')
ON CONFLICT (email) DO NOTHING;

CREATE OR REPLACE FUNCTION private.sync_admin_role_from_allowlist()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.email_confirmed_at IS NOT NULL
     AND EXISTS (
       SELECT 1
       FROM private.admin_emails ae
       WHERE ae.email = lower(BTRIM(COALESCE(NEW.email, '')))
     )
  THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin')
    ON CONFLICT (user_id) DO UPDATE SET role = 'admin';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.sync_admin_role_from_allowlist() FROM PUBLIC, anon, authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_admin_allowlist_sync'
  ) THEN
    CREATE TRIGGER on_auth_user_admin_allowlist_sync
      AFTER INSERT OR UPDATE OF email_confirmed_at, email ON auth.users
      FOR EACH ROW
      EXECUTE FUNCTION private.sync_admin_role_from_allowlist();
  END IF;
END $$;

-- Backfill if the designated admin email already verified an existing auth.users row
INSERT INTO public.user_roles (user_id, role)
SELECT u.id, 'admin'
FROM auth.users u
INNER JOIN private.admin_emails ae
  ON ae.email = lower(BTRIM(COALESCE(u.email, '')))
WHERE u.email_confirmed_at IS NOT NULL
ON CONFLICT (user_id) DO UPDATE SET role = 'admin';
