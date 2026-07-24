-- Atualização atômica de função e vínculos empresariais.
-- A Edge Function valida o administrador e o escopo antes de chamar esta RPC.
-- A RPC é exclusiva de service_role: não é uma superfície pública de alteração.
CREATE OR REPLACE FUNCTION public.update_user_access_atomic(
  p_user_id uuid,
  p_role public.core_user_role,
  p_profile_type text,
  p_company_ids uuid[]
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = core, public
AS $$
DECLARE
  v_company_ids uuid[];
BEGIN
  SELECT array_agg(company_id ORDER BY first_position)
  INTO v_company_ids
  FROM (
    SELECT company_id, min(position) AS first_position
    FROM unnest(p_company_ids) WITH ORDINALITY AS requested(company_id, position)
    WHERE company_id IS NOT NULL
    GROUP BY company_id
  ) selected;

  IF cardinality(v_company_ids) IS NULL OR cardinality(v_company_ids) = 0 THEN
    RAISE EXCEPTION 'Ao menos uma empresa é obrigatória';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM core.profiles WHERE user_id = p_user_id) THEN
    RAISE EXCEPTION 'Perfil do usuário não encontrado';
  END IF;

  IF (
    SELECT count(*)
    FROM core.core_companies
    WHERE id = ANY(v_company_ids)
  ) <> cardinality(v_company_ids) THEN
    RAISE EXCEPTION 'Uma ou mais empresas informadas não existem';
  END IF;

  UPDATE core.profiles
  SET role = p_role,
      profile_type = p_profile_type,
      hub_company_id = v_company_ids[1],
      updated_at = now()
  WHERE user_id = p_user_id;

  DELETE FROM core.core_user_companies WHERE user_id = p_user_id;

  INSERT INTO core.core_user_companies (user_id, company_id, is_default)
  SELECT p_user_id, company_id, ordinal = 1
  FROM unnest(v_company_ids) WITH ORDINALITY AS selected(company_id, ordinal);
END;
$$;

REVOKE ALL ON FUNCTION public.update_user_access_atomic(uuid, public.core_user_role, text, uuid[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.update_user_access_atomic(uuid, public.core_user_role, text, uuid[]) FROM anon;
REVOKE ALL ON FUNCTION public.update_user_access_atomic(uuid, public.core_user_role, text, uuid[]) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.update_user_access_atomic(uuid, public.core_user_role, text, uuid[]) TO service_role;
