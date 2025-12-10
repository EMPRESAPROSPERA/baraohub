-- ============================================================================
-- Migração: Corrigir assinatura da função get_user_id_for_client_creation
-- Data: 2025-12-10
-- Problema: Função está sendo chamada com (uuid, jsonb, uuid) mas foi definida
--           como (RECORD, uuid), causando erro de função não encontrada
-- Solução: Adicionar sobrecarga da função com assinatura compatível
-- ============================================================================

-- Adicionar sobrecarga da função que aceita parâmetros individuais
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
  IF v_user_id IS NULL AND p_hub_company_id IS NOT NULL THEN
    SELECT u.id INTO v_user_id
    FROM auth.users u
    INNER JOIN core_profiles p ON p.user_id = u.id
    INNER JOIN core_hub_user_companies huc ON huc.user_id = u.id
    WHERE huc.company_id = p_hub_company_id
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

-- Atualizar o trigger para usar a nova assinatura
CREATE OR REPLACE FUNCTION public.trg_auto_link_whatsapp_conversation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $function$
DECLARE
  v_phone TEXT;
  v_whatsapp_contact_id UUID;
  v_client_id UUID;
  v_user_id UUID;
BEGIN
  -- Ignorar se não tem telefone
  IF NEW.contact_phone IS NULL OR NEW.contact_phone = '' THEN
    RETURN NEW;
  END IF;
  
  -- Normalizar telefone (remover caracteres não numéricos)
  v_phone := regexp_replace(NEW.contact_phone, '[^0-9]', '', 'g');
  
  -- Buscar contato WhatsApp por telefone (tentar diferentes formatos)
  SELECT id INTO v_whatsapp_contact_id
  FROM mod_comercial_atendimento_whatsapp_contacts
  WHERE is_active = true
    AND (
      extract_phone_from_jid(ev_remote_jid) = v_phone
      OR extract_phone_from_jid(ev_remote_jid) = NEW.contact_phone
      OR ev_remote_jid LIKE '%' || v_phone || '%'
      OR ev_remote_jid LIKE '%' || NEW.contact_phone || '%'
    )
  ORDER BY last_seen_at DESC NULLS LAST, created_at DESC
  LIMIT 1;
  
  -- Se encontrou contato WhatsApp, vincular
  IF v_whatsapp_contact_id IS NOT NULL THEN
    -- Atualizar contato com conversation_id
    UPDATE mod_comercial_atendimento_whatsapp_contacts
    SET 
      conversation_id = NEW.id,
      updated_at = NOW()
    WHERE id = v_whatsapp_contact_id;
    
    -- Se contato já tem cliente vinculado, vincular à conversa
    SELECT client_id INTO v_client_id
    FROM mod_comercial_atendimento_whatsapp_contacts
    WHERE id = v_whatsapp_contact_id;
    
    IF v_client_id IS NOT NULL THEN
      -- Atualizar conversa com company_id se necessário
      IF NEW.company_id IS NULL THEN
        UPDATE mod_comercial_atendimento_chat_conversations
        SET 
          company_id = (
            SELECT company_id 
            FROM mod_comercial_atendimento_clients 
            WHERE id = v_client_id
            LIMIT 1
          ),
          updated_at = NOW()
        WHERE id = NEW.id;
      END IF;
    ELSE
      -- Se não tem cliente, sincronizar automaticamente
      -- ✅ CORREÇÃO: Usar função com assinatura correta
      v_user_id := public.get_user_id_for_client_creation(
        NEW.assigned_to,
        COALESCE(NEW.metadata, '{}'::jsonb),
        NEW.hub_company_id
      );
      
      -- Se ainda não encontrou user_id, não criar cliente (evitar erro)
      IF v_user_id IS NOT NULL THEN
        v_client_id := sync_whatsapp_contact_to_client(v_whatsapp_contact_id, v_user_id);
      END IF;
    END IF;
  ELSE
    -- Se não encontrou contato, tentar criar cliente de atendimento básico
    -- apenas se tiver nome na conversa
    IF NEW.contact_name IS NOT NULL AND NEW.contact_name != NEW.contact_phone THEN
      -- Buscar se já existe cliente com este telefone
      SELECT id INTO v_client_id
      FROM mod_comercial_atendimento_clients
      WHERE phone = v_phone OR phone = NEW.contact_phone
      LIMIT 1;
      
      -- Se não existe, criar cliente básico
      IF v_client_id IS NULL THEN
        -- ✅ CORREÇÃO: Usar função com assinatura correta
        v_user_id := public.get_user_id_for_client_creation(
          NEW.assigned_to,
          COALESCE(NEW.metadata, '{}'::jsonb),
          NEW.hub_company_id
        );
        
        -- Se não encontrou user_id, não criar cliente (evitar erro)
        IF v_user_id IS NULL THEN
          -- Log do problema mas não quebra o fluxo
          RAISE WARNING 'Não foi possível criar cliente para conversa %: user_id não encontrado. Telefone: %, Nome: %', 
            NEW.id, v_phone, NEW.contact_name;
          RETURN NEW;
        END IF;
        
        -- Garantir que temos telefone válido (phone é NOT NULL)
        IF v_phone IS NULL OR v_phone = '' THEN
          v_phone := '00000000000'; -- Fallback para telefone obrigatório
        END IF;
        
        -- ✅ CORREÇÃO: Incluir hub_company_id se disponível
        INSERT INTO mod_comercial_atendimento_clients (
          user_id,
          hub_company_id,
          name,
          phone,
          import_source
        ) VALUES (
          v_user_id,
          NEW.hub_company_id,
          NEW.contact_name,
          v_phone,
          'whatsapp_import'
        )
        RETURNING id INTO v_client_id;
      END IF;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$function$;

COMMENT ON FUNCTION public.get_user_id_for_client_creation(UUID, JSONB, UUID) IS 
'Busca user_id de múltiplas fontes para criação de clientes. Aceita assigned_to, metadata e hub_company_id como parâmetros individuais.';

