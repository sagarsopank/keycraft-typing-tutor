-- KeyCraft Typing Tutor — Add site-wide & lesson Font Face preference to public.user_settings
-- Additive, idempotent migration following PostgreSQL & Supabase best practices.

ALTER TABLE public.user_settings
  ADD COLUMN IF NOT EXISTS font_family text NOT NULL DEFAULT 'default';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'user_settings_font_family_check'
      AND conrelid = 'public.user_settings'::regclass
  ) THEN
    ALTER TABLE public.user_settings
      ADD CONSTRAINT user_settings_font_family_check
      CHECK (
        font_family IN (
          'default',
          'droid-sans-mono',
          'amarante',
          'anonymous-pro',
          'aref-ruqaa',
          'cagliostro',
          'cantata-one',
          'comfortaa',
          'cutive-mono',
          'fredericka-the-great',
          'fredoka-one',
          'gloria-hallelujah',
          'gruppo',
          'happy-monkey',
          'imprima',
          'inder',
          'limelight',
          'mitr',
          'monoton',
          'montserrat-alternates',
          'mystery-quest',
          'nova-mono',
          'opendyslexic',
          'patrick-hand',
          'paytone-one',
          'primary-penmanship',
          'questrial',
          'raleway',
          'ravi-prakash',
          'reem-kufi',
          'righteous',
          'rufina',
          'sarpanch',
          'share-tech-mono',
          'slackey',
          'source-code-pro',
          'space-mono',
          'ubuntu-mono',
          'vast-shadow',
          'wallpoet'
        )
      );
  END IF;
END $$;
