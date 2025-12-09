-- ============================================================================
-- Migração: Usar apenas hub_company_id em mod_comercial_atendimento_whatsapp_n8n_setup
-- ============================================================================
-- Objetivo: Remover dependência de company_id (legado) e usar apenas hub_company_id
-- Data: 2025-01-31
-- ============================================================================

-- 1. Popular hub_company_id com company_id onde estiver NULL (backup de segurança)
UPDATE mod_comercial_atendimento_whatsapp_n8n_setup
SET hub_company_id = company_id
WHERE hub_company_id IS NULL AND company_id IS NOT NULL;

-- 2. Verificar se company_id tem constraint NOT NULL antes de remover
DO $$
BEGIN
  -- Verificar se a constraint NOT NULL existe
  IF EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'mod_comercial_atendimento_whatsapp_n8n_setup' 
      AND column_name = 'company_id' 
      AND is_nullable = 'NO'
  ) THEN
    -- Remover NOT NULL constraint
    ALTER TABLE mod_comercial_atendimento_whatsapp_n8n_setup
      ALTER COLUMN company_id DROP NOT NULL;
    
    RAISE NOTICE 'Constraint NOT NULL removida de company_id';
  ELSE
    RAISE NOTICE 'company_id já é nullable ou não existe';
  END IF;
END $$;

-- 3. Adicionar comentário explicativo
COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_n8n_setup.company_id IS 
  'DEPRECATED: Use hub_company_id instead. This field is kept for backward compatibility only.';

COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_n8n_setup.hub_company_id IS 
  'Company ID using the hub multi-tenant pattern. This is the primary field to use.';

-- 4. Atualizar RLS policies para usar hub_company_id
-- (As policies já devem estar usando hub_company_id, mas vamos garantir)

-- Verificar se há policies usando company_id e atualizar
DO $$
DECLARE
  policy_record RECORD;
BEGIN
  -- Listar todas as policies na tabela
  FOR policy_record IN
    SELECT policyname, polcmd, qual, with_check
    FROM pg_policies
    WHERE tablename = 'mod_comercial_atendimento_whatsapp_n8n_setup'
  LOOP
    -- Se a policy usar company_id, precisamos atualizar manualmente
    -- Por enquanto, apenas logamos
    RAISE NOTICE 'Policy found: %', policy_record.policyname;
  END LOOP;
END $$;

-- 5. Criar índice se não existir (para performance)
CREATE INDEX IF NOT EXISTS idx_n8n_setup_hub_company_id 
  ON mod_comercial_atendimento_whatsapp_n8n_setup(hub_company_id);

-- 6. Atualizar comentário da tabela
COMMENT ON TABLE mod_comercial_atendimento_whatsapp_n8n_setup IS 
  'Rastreamento do processo de setup de instâncias Evolution via N8N. Usa hub_company_id para multi-tenancy.';

