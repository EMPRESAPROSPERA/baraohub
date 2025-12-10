-- ============================================================================
-- Migração: Corrigir referência de coluna em get_user_id_for_client_creation
-- Data: 2025-12-10
-- Problema: Função está usando huc.hub_company_id mas a tabela core_hub_user_companies
--           usa company_id (não hub_company_id), causando erro "column does not exist"
-- Solução: Corrigir WHERE clause para usar huc.company_id
-- ============================================================================

-- Corrigir a função get_user_id_for_client_creation (sobrecarga com parâmetros individuais)
CREATE OR REPLACE FUNCTION public.get_user_id_for_client_creation(
  p_assigned_to UUID DEFAULT NULL,
  p_conversation_metadata JSONB DEFAULT '{}'::jsonb,
  p_hub_company_id UUID DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
AS $function$
DECLARE
  v_user_id UUID;
BEGIN
  -- Tentativa 1: Usar assigned_to se fornecido
  v_user_id := p_assigned_to;
  
  -- Tentativa 2: Buscar do metadata da conversa
  IF v_user_id IS NULL AND p_conversation_metadata IS NOT NULL THEN
    v_user_id := COALESCE(
      (p_conversation_metadata->>'user_id')::UUID,
      (p_conversation_metadata->>'created_by')::UUID,
      (p_conversation_metadata->>'import_user_id')::UUID
    );
  END IF;
  
  -- Tentativa 3: Buscar do auth.uid() (contexto de autenticação)
  IF v_user_id IS NULL THEN
    v_user_id := auth.uid();
  END IF;
  
  -- Tentativa 4: Buscar um usuário padrão da empresa (primeiro usuário ativo)
  -- ✅ CORREÇÃO: Usar huc.company_id ao invés de huc.hub_company_id
  IF v_user_id IS NULL AND p_hub_company_id IS NOT NULL THEN
    SELECT u.id INTO v_user_id
    FROM auth.users u
    INNER JOIN core_profiles p ON p.user_id = u.id
    INNER JOIN core_hub_user_companies huc ON huc.user_id = u.id
    WHERE huc.company_id = p_hub_company_id  -- ✅ CORRIGIDO: company_id, não hub_company_id
      AND u.email_confirmed_at IS NOT NULL
      AND u.deleted_at IS NULL
      AND p.is_active = TRUE
    ORDER BY u.created_at ASC
    LIMIT 1;
  END IF;
  
  -- Tentativa 5: Buscar qualquer usuário ativo do sistema (fallback)
  IF v_user_id IS NULL THEN
    SELECT id INTO v_user_id
    FROM auth.users
    WHERE email_confirmed_at IS NOT NULL
      AND deleted_at IS NULL
    ORDER BY created_at ASC
    LIMIT 1;
  END IF;
  
  RETURN v_user_id;
END;
$function$;

-- Corrigir também a sobrecarga da função que aceita RECORD (se existir)
CREATE OR REPLACE FUNCTION public.get_user_id_for_client_creation(
  p_conversation_record RECORD,
  p_hub_company_id UUID DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  v_user_id UUID;
  v_metadata JSONB;
BEGIN
  -- Tentativa 1: Buscar do assigned_to da conversa
  v_user_id := p_conversation_record.assigned_to;
  
  -- Tentativa 2: Buscar do metadata da conversa (se tiver user_id salvo)
  IF v_user_id IS NULL THEN
    v_metadata := p_conversation_record.metadata;
    IF v_metadata IS NOT NULL THEN
      v_user_id := (v_metadata->>'user_id')::UUID;
      IF v_user_id IS NULL THEN
        v_user_id := (v_metadata->>'created_by')::UUID;
      END IF;
      IF v_user_id IS NULL THEN
        v_user_id := (v_metadata->>'import_user_id')::UUID;
      END IF;
    END IF;
  END IF;
  
  -- Tentativa 3: Buscar do auth.uid() (contexto de autenticação)
  IF v_user_id IS NULL THEN
    v_user_id := auth.uid();
  END IF;
  
  -- Tentativa 4: Buscar um usuário padrão da empresa (primeiro usuário ativo)
  -- ✅ CORREÇÃO: Usar huc.company_id ao invés de p.hub_company_id
  IF v_user_id IS NULL AND p_hub_company_id IS NOT NULL THEN
    SELECT u.id INTO v_user_id
    FROM auth.users u
    INNER JOIN core_profiles p ON p.user_id = u.id
    INNER JOIN core_hub_user_companies huc ON huc.user_id = u.id
    WHERE huc.company_id = p_hub_company_id  -- ✅ CORRIGIDO: company_id, não hub_company_id
      AND p.is_active = TRUE
      AND u.email_confirmed_at IS NOT NULL
      AND u.deleted_at IS NULL
    ORDER BY u.created_at ASC
    LIMIT 1;
  END IF;
  
  -- Tentativa 5: Buscar qualquer usuário ativo do sistema (fallback)
  IF v_user_id IS NULL THEN
    SELECT id INTO v_user_id
    FROM auth.users
    WHERE email_confirmed_at IS NOT NULL
      AND deleted_at IS NULL
    ORDER BY created_at ASC
    LIMIT 1;
  END IF;
  
  RETURN v_user_id;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION public.get_user_id_for_client_creation(UUID, JSONB, UUID) IS 
'Busca user_id de múltiplas fontes para criação de clientes. CORRIGIDO: Usa huc.company_id ao invés de huc.hub_company_id.';

COMMENT ON FUNCTION public.get_user_id_for_client_creation(RECORD, UUID) IS 
'Busca user_id de múltiplas fontes para criação de clientes. CORRIGIDO: Usa huc.company_id ao invés de p.hub_company_id.';

