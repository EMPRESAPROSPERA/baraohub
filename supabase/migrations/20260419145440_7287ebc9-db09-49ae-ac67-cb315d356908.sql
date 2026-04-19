CREATE OR REPLACE FUNCTION public.audit_company_access()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, core
AS $$
DECLARE
  v_user_id uuid;
  v_user_role text;
  v_old_company uuid;
  v_new_company uuid;
  v_target_company uuid;
  v_has_access boolean;
BEGIN
  v_user_id := auth.uid();

  -- Bypass total para contexto de sistema (sem usuário autenticado)
  IF v_user_id IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  -- Extrair hub_company_id de OLD e NEW (best-effort)
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    BEGIN
      v_old_company := (to_jsonb(OLD) ->> 'hub_company_id')::uuid;
    EXCEPTION WHEN OTHERS THEN
      v_old_company := NULL;
    END;
  END IF;

  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    BEGIN
      v_new_company := (to_jsonb(NEW) ->> 'hub_company_id')::uuid;
    EXCEPTION WHEN OTHERS THEN
      v_new_company := NULL;
    END;
  END IF;

  -- Buscar role do usuário
  SELECT p.role::text INTO v_user_role
  FROM core.profiles p
  WHERE p.user_id = v_user_id
  LIMIT 1;

  -- Bypass global apenas para superadmin
  IF v_user_role = 'superadmin' THEN
    BEGIN
      INSERT INTO public.audit_logs (user_id, hub_company_id, module, table_name, record_id, action, old_values, new_values)
      VALUES (
        v_user_id,
        COALESCE(v_new_company, v_old_company),
        TG_TABLE_SCHEMA,
        TG_TABLE_NAME,
        COALESCE((to_jsonb(NEW) ->> 'id'), (to_jsonb(OLD) ->> 'id')),
        TG_OP,
        CASE WHEN TG_OP IN ('UPDATE','DELETE') THEN to_jsonb(OLD) ELSE NULL END,
        CASE WHEN TG_OP IN ('INSERT','UPDATE') THEN to_jsonb(NEW) ELSE NULL END
      );
    EXCEPTION WHEN OTHERS THEN NULL;
    END;
    RETURN COALESCE(NEW, OLD);
  END IF;

  -- Endurecimento UPDATE: bloquear troca de hub_company_id por não-superadmin
  IF TG_OP = 'UPDATE' AND v_old_company IS DISTINCT FROM v_new_company THEN
    RAISE EXCEPTION 'Acesso negado: alteração de hub_company_id não permitida'
      USING ERRCODE = '42501';
  END IF;

  -- Validar acesso a OLD (UPDATE/DELETE)
  IF TG_OP IN ('UPDATE','DELETE') THEN
    IF v_old_company IS NULL THEN
      RAISE EXCEPTION 'Acesso negado: registro sem hub_company_id'
        USING ERRCODE = '42501';
    END IF;
    SELECT EXISTS (
      SELECT 1 FROM core.core_user_companies uc
      WHERE uc.user_id = v_user_id AND uc.company_id = v_old_company
    ) INTO v_has_access;
    IF NOT v_has_access THEN
      BEGIN
        INSERT INTO public.audit_logs (user_id, hub_company_id, module, table_name, record_id, action, new_values)
        VALUES (v_user_id, v_old_company, TG_TABLE_SCHEMA, TG_TABLE_NAME,
                (to_jsonb(OLD) ->> 'id'), 'DENIED_' || TG_OP,
                jsonb_build_object('reason','cross_company_access','target',v_old_company));
      EXCEPTION WHEN OTHERS THEN NULL;
      END;
      RAISE EXCEPTION 'Acesso negado: empresa do registro fora do escopo do usuário'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  -- Validar acesso a NEW (INSERT/UPDATE)
  IF TG_OP IN ('INSERT','UPDATE') THEN
    IF v_new_company IS NULL THEN
      RAISE EXCEPTION 'Acesso negado: hub_company_id obrigatório'
        USING ERRCODE = '42501';
    END IF;
    SELECT EXISTS (
      SELECT 1 FROM core.core_user_companies uc
      WHERE uc.user_id = v_user_id AND uc.company_id = v_new_company
    ) INTO v_has_access;
    IF NOT v_has_access THEN
      BEGIN
        INSERT INTO public.audit_logs (user_id, hub_company_id, module, table_name, record_id, action, new_values)
        VALUES (v_user_id, v_new_company, TG_TABLE_SCHEMA, TG_TABLE_NAME,
                (to_jsonb(NEW) ->> 'id'), 'DENIED_' || TG_OP,
                jsonb_build_object('reason','cross_company_access','target',v_new_company));
      EXCEPTION WHEN OTHERS THEN NULL;
      END;
      RAISE EXCEPTION 'Acesso negado: empresa de destino fora do escopo do usuário'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  -- Log best-effort
  BEGIN
    INSERT INTO public.audit_logs (user_id, hub_company_id, module, table_name, record_id, action, old_values, new_values)
    VALUES (
      v_user_id,
      COALESCE(v_new_company, v_old_company),
      TG_TABLE_SCHEMA,
      TG_TABLE_NAME,
      COALESCE((to_jsonb(NEW) ->> 'id'), (to_jsonb(OLD) ->> 'id')),
      TG_OP,
      CASE WHEN TG_OP IN ('UPDATE','DELETE') THEN to_jsonb(OLD) ELSE NULL END,
      CASE WHEN TG_OP IN ('INSERT','UPDATE') THEN to_jsonb(NEW) ELSE NULL END
    );
  EXCEPTION WHEN OTHERS THEN NULL;
  END;

  RETURN COALESCE(NEW, OLD);
END;
$$;