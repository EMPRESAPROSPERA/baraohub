
CREATE OR REPLACE FUNCTION public.delete_user_full(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core, mod_rh
AS $$
DECLARE
  v_email text;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'p_user_id é obrigatório');
  END IF;

  -- Proteger superadmin fixo
  SELECT email INTO v_email FROM core.profiles WHERE user_id = p_user_id;
  IF v_email = 'gutorazevedo@gmail.com' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Não é possível deletar o superadmin');
  END IF;

  -- 1. Liberar approved_by referências
  UPDATE core.profiles SET approved_by = NULL WHERE approved_by = p_user_id;

  -- 2. Vínculos com empresa
  DELETE FROM core.core_user_companies WHERE user_id = p_user_id;

  -- 3. Roles legadas (se existirem)
  BEGIN
    DELETE FROM core.user_roles_legacy WHERE user_id = p_user_id;
  EXCEPTION WHEN undefined_table THEN NULL;
  END;

  -- 4. Funcionários do RH vinculados
  BEGIN
    DELETE FROM mod_rh.employees WHERE user_id = p_user_id;
  EXCEPTION WHEN undefined_table THEN NULL;
  END;

  -- 5. Perfil principal
  DELETE FROM core.profiles WHERE user_id = p_user_id;

  RETURN jsonb_build_object('success', true);
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$$;

REVOKE ALL ON FUNCTION public.delete_user_full(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_user_full(uuid) TO service_role;

NOTIFY pgrst, 'reload schema';
