
ALTER TABLE core.profiles
  ADD COLUMN IF NOT EXISTS must_change_password boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN core.profiles.must_change_password IS
  'Quando true, o usuário deve trocar a senha no próximo login (senha temporária enviada por email).';

CREATE TABLE IF NOT EXISTS public.email_send_log (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  recipient_email text NOT NULL,
  template_name text NOT NULL,
  subject text,
  status text NOT NULL DEFAULT 'pending',
  provider text NOT NULL DEFAULT 'resend',
  provider_message_id text,
  error_message text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_email_send_log_recipient
  ON public.email_send_log (recipient_email);
CREATE INDEX IF NOT EXISTS idx_email_send_log_template
  ON public.email_send_log (template_name);
CREATE INDEX IF NOT EXISTS idx_email_send_log_created_at
  ON public.email_send_log (created_at DESC);

GRANT SELECT ON public.email_send_log TO authenticated;
GRANT ALL ON public.email_send_log TO service_role;

ALTER TABLE public.email_send_log ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'has_role'
  ) THEN
    EXECUTE $POL$
      CREATE POLICY "Admins can read email log"
        ON public.email_send_log
        FOR SELECT
        TO authenticated
        USING (
          public.has_role(auth.uid(), 'superadmin'::user_role)
          OR public.has_role(auth.uid(), 'admin_grupo'::user_role)
        )
    $POL$;
  ELSE
    EXECUTE $POL$
      CREATE POLICY "Deny read email log"
        ON public.email_send_log
        FOR SELECT
        TO authenticated
        USING (false)
    $POL$;
  END IF;
END$$;

CREATE OR REPLACE FUNCTION public.set_email_send_log_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_email_send_log_updated_at ON public.email_send_log;
CREATE TRIGGER trg_email_send_log_updated_at
  BEFORE UPDATE ON public.email_send_log
  FOR EACH ROW EXECUTE FUNCTION public.set_email_send_log_updated_at();
