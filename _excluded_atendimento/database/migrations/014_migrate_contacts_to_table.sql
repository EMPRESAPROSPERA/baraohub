-- ==========================================
-- MIGRAÇÃO: CONTATOS DO JSONB PARA TABELA
-- Migra contatos existentes de step_contacts_data (JSONB) para mod_comercial_atendimento_whatsapp_contacts
-- Dependências: 012_whatsapp_contacts.sql
-- ==========================================

DO $$
DECLARE
  v_setup_record RECORD;
  v_contact JSONB;
  v_contacts_json JSONB;
  v_contacts_array JSONB[];
  v_contact_count INTEGER := 0;
  v_migrated_count INTEGER := 0;
  v_skipped_count INTEGER := 0;
  v_error_count INTEGER := 0;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '🔄 INICIANDO MIGRAÇÃO DE CONTATOS';
  RAISE NOTICE '========================================';
  RAISE NOTICE '';

  -- Iterar sobre todos os setups que têm contatos
  FOR v_setup_record IN
    SELECT 
      s.id as setup_id,
      s.instance_id,
      s.company_id,
      s.created_by,
      s.step_contacts_data,
      s.step_contacts_total,
      s.step_contacts_imported,
      s.created_at
    FROM mod_comercial_atendimento_whatsapp_n8n_setup s
    WHERE s.step_contacts_data IS NOT NULL
      AND s.step_contacts_data != '{}'::jsonb
      AND s.step_contacts_data ? 'contacts'
      AND s.instance_id IS NOT NULL
  LOOP
    BEGIN
      -- Extrair array de contatos
      v_contacts_json := v_setup_record.step_contacts_data->'contacts';
      
      -- Verificar se é um array válido
      IF jsonb_typeof(v_contacts_json) = 'array' AND jsonb_array_length(v_contacts_json) > 0 THEN
        -- Converter para array PostgreSQL
        v_contacts_array := ARRAY(SELECT jsonb_array_elements(v_contacts_json));
        
        -- Processar cada contato
        FOREACH v_contact IN ARRAY v_contacts_array
        LOOP
          BEGIN
            -- Verificar se o contato já existe (usando ev_id)
            -- IMPORTANTE: Mapear campos do JSONB antigo para a nova estrutura
            -- Campos antigos podem ter: ev_id, ev_remoteJid, ev_pushName, ev_profilePicUrl
            -- Campos novos: ev_id, ev_remote_jid, ev_push_name, ev_profile_pic_url
            
            IF v_contact->>'ev_id' IS NULL THEN
              v_skipped_count := v_skipped_count + 1;
              RAISE NOTICE '⚠️  Contato sem ev_id ignorado: %', v_contact;
              CONTINUE;
            END IF;
            
            -- Verificar se já existe na tabela (evitar duplicatas)
            IF EXISTS (
              SELECT 1 
              FROM mod_comercial_atendimento_whatsapp_contacts 
              WHERE instance_id = v_setup_record.instance_id
                AND ev_id = v_contact->>'ev_id'
            ) THEN
              v_skipped_count := v_skipped_count + 1;
              CONTINUE;
            END IF;
            
            -- Inserir contato na nova tabela
            INSERT INTO mod_comercial_atendimento_whatsapp_contacts (
              instance_id,
              company_id,
              ev_id,
              ev_remote_jid,
              ev_push_name,
              ev_profile_pic_url,
              ev_instance_id,
              ev_is_group,
              ev_is_saved,
              ev_type,
              ev_created_at,
              ev_updated_at,
              is_active,
              import_source,
              created_by,
              created_at,
              last_seen_at
            ) VALUES (
              v_setup_record.instance_id,
              v_setup_record.company_id,
              v_contact->>'ev_id',
              COALESCE(v_contact->>'ev_remoteJid', v_contact->>'ev_remote_jid'), -- Suportar ambos os formatos
              COALESCE(v_contact->>'ev_pushName', v_contact->>'ev_push_name'),
              COALESCE(v_contact->>'ev_profilePicUrl', v_contact->>'ev_profile_pic_url'),
              COALESCE(v_contact->>'ev_instanceId', v_contact->>'ev_instance_id')::UUID,
              COALESCE((v_contact->>'ev_isGroup')::boolean, (v_contact->>'ev_is_group')::boolean, false),
              COALESCE((v_contact->>'ev_isSaved')::boolean, (v_contact->>'ev_is_saved')::boolean, false),
              COALESCE(v_contact->>'ev_type', 'contact'),
              COALESCE((v_contact->>'ev_createdAt')::timestamptz, (v_contact->>'ev_created_at')::timestamptz, v_setup_record.created_at),
              COALESCE((v_contact->>'ev_updatedAt')::timestamptz, (v_contact->>'ev_updated_at')::timestamptz, NOW()),
              true, -- Todos os contatos migrados são considerados ativos
              'migration',
              v_setup_record.created_by,
              COALESCE((v_contact->>'ev_createdAt')::timestamptz, (v_contact->>'ev_created_at')::timestamptz, v_setup_record.created_at),
              COALESCE((v_contact->>'ev_updatedAt')::timestamptz, (v_contact->>'ev_updated_at')::timestamptz, NOW())
            );
            
            v_contact_count := v_contact_count + 1;
            v_migrated_count := v_migrated_count + 1;
            
          EXCEPTION WHEN OTHERS THEN
            v_error_count := v_error_count + 1;
            RAISE WARNING '❌ Erro ao migrar contato ev_id=%: %', v_contact->>'ev_id', SQLERRM;
          END;
        END LOOP;
        
        RAISE NOTICE '✅ Setup %: % contatos migrados', v_setup_record.setup_id, v_contact_count;
        v_contact_count := 0; -- Reset para próximo setup
        
      ELSE
        RAISE NOTICE '⚠️  Setup %: array de contatos vazio ou inválido', v_setup_record.setup_id;
      END IF;
      
    EXCEPTION WHEN OTHERS THEN
      v_error_count := v_error_count + 1;
      RAISE WARNING '❌ Erro ao processar setup %: %', v_setup_record.setup_id, SQLERRM;
    END;
  END LOOP;
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ MIGRAÇÃO DE CONTATOS CONCLUÍDA!';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Total migrado: % contatos', v_migrated_count;
  RAISE NOTICE 'Ignorados (sem ev_id ou duplicados): % contatos', v_skipped_count;
  RAISE NOTICE 'Erros: % contatos', v_error_count;
  RAISE NOTICE '';
  
END $$;

-- ==========================================
-- ATUALIZAR step_contacts_imported COM VALOR REAL
-- ==========================================

UPDATE mod_comercial_atendimento_whatsapp_n8n_setup s
SET step_contacts_imported = (
  SELECT COUNT(*)
  FROM mod_comercial_atendimento_whatsapp_contacts c
  WHERE c.instance_id = s.instance_id
    AND c.is_active = true
    AND c.import_source = 'migration'
)
WHERE s.step_contacts_status = 'completed'
  AND s.step_contacts_data IS NOT NULL
  AND s.step_contacts_data != '{}'::jsonb;

-- ==========================================
-- VERIFICAÇÃO FINAL
-- ==========================================

DO $$
DECLARE
  v_total_contacts_in_table INTEGER;
  v_total_migrated INTEGER;
  v_setups_with_contacts INTEGER;
BEGIN
  -- Contar contatos na tabela
  SELECT COUNT(*) INTO v_total_contacts_in_table
  FROM mod_comercial_atendimento_whatsapp_contacts;
  
  -- Contar contatos migrados
  SELECT COUNT(*) INTO v_total_migrated
  FROM mod_comercial_atendimento_whatsapp_contacts
  WHERE import_source = 'migration';
  
  -- Contar setups que tinham contatos
  SELECT COUNT(*) INTO v_setups_with_contacts
  FROM mod_comercial_atendimento_whatsapp_n8n_setup
  WHERE step_contacts_data IS NOT NULL
    AND step_contacts_data != '{}'::jsonb
    AND step_contacts_data ? 'contacts';
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '📊 ESTATÍSTICAS DE MIGRAÇÃO';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Total de contatos na tabela: %', v_total_contacts_in_table;
  RAISE NOTICE 'Contatos migrados (import_source=migration): %', v_total_migrated;
  RAISE NOTICE 'Setups processados (com contatos): %', v_setups_with_contacts;
  RAISE NOTICE '';
  
END $$;

-- ==========================================
-- FIM DA MIGRAÇÃO
-- ==========================================

