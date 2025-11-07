-- ==========================================
-- CRM TRIGGERS E FUNCTIONS
-- Automações e regras de negócio
-- Dependências: 001_crm_schema.sql
-- Convenção: mod_comercial_crm_*
-- ==========================================

-- ==========================================
-- 1. FUNCTION: Update updated_at
-- (Deve já existir do core, mas incluído para portabilidade)
-- ==========================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ==========================================
-- 2. TRIGGERS: Auto-update updated_at
-- ==========================================

-- Funnels
DROP TRIGGER IF EXISTS update_mod_comercial_crm_funnels_updated_at ON mod_comercial_crm_funnels;
CREATE TRIGGER update_mod_comercial_crm_funnels_updated_at
  BEFORE UPDATE ON mod_comercial_crm_funnels
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Funnel Stages
DROP TRIGGER IF EXISTS update_mod_comercial_crm_funnel_stages_updated_at ON mod_comercial_crm_funnel_stages;
CREATE TRIGGER update_mod_comercial_crm_funnel_stages_updated_at
  BEFORE UPDATE ON mod_comercial_crm_funnel_stages
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Companies
DROP TRIGGER IF EXISTS update_mod_comercial_crm_companies_updated_at ON mod_comercial_crm_companies;
CREATE TRIGGER update_mod_comercial_crm_companies_updated_at
  BEFORE UPDATE ON mod_comercial_crm_companies
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Negocios
DROP TRIGGER IF EXISTS update_mod_comercial_crm_negocios_updated_at ON mod_comercial_crm_negocios;
CREATE TRIGGER update_mod_comercial_crm_negocios_updated_at
  BEFORE UPDATE ON mod_comercial_crm_negocios
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Deals
DROP TRIGGER IF EXISTS update_mod_comercial_crm_deals_updated_at ON mod_comercial_crm_deals;
CREATE TRIGGER update_mod_comercial_crm_deals_updated_at
  BEFORE UPDATE ON mod_comercial_crm_deals
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Tasks
DROP TRIGGER IF EXISTS update_mod_comercial_crm_tasks_updated_at ON mod_comercial_crm_tasks;
CREATE TRIGGER update_mod_comercial_crm_tasks_updated_at
  BEFORE UPDATE ON mod_comercial_crm_tasks
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Scheduled Contacts
DROP TRIGGER IF EXISTS update_mod_comercial_crm_scheduled_contacts_updated_at ON mod_comercial_crm_scheduled_contacts;
CREATE TRIGGER update_mod_comercial_crm_scheduled_contacts_updated_at
  BEFORE UPDATE ON mod_comercial_crm_scheduled_contacts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ==========================================
-- 3. FUNCTION: Log Activity on Stage Change
-- ==========================================

CREATE OR REPLACE FUNCTION log_mod_comercial_crm_negocio_stage_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
BEGIN
  IF OLD.stage IS DISTINCT FROM NEW.stage THEN
    INSERT INTO mod_comercial_crm_activity_log (
      deal_id,
      activity_type,
      title,
      description,
      metadata,
      created_by
    ) VALUES (
      NEW.id,
      'stage_change',
      'Mudança de Etapa',
      format('Movido de "%s" para "%s"', OLD.stage, NEW.stage),
      jsonb_build_object(
        'old_stage', OLD.stage,
        'new_stage', NEW.stage,
        'funnel_id', NEW.funnel_id
      ),
      auth.uid()
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger
DROP TRIGGER IF EXISTS log_negocio_stage_change_trigger ON mod_comercial_crm_negocios;
CREATE TRIGGER log_negocio_stage_change_trigger
  AFTER UPDATE ON mod_comercial_crm_negocios
  FOR EACH ROW
  WHEN (OLD.stage IS DISTINCT FROM NEW.stage)
  EXECUTE FUNCTION log_mod_comercial_crm_negocio_stage_change();

COMMENT ON FUNCTION log_mod_comercial_crm_negocio_stage_change IS '[mod_comercial_crm] Registra automaticamente mudanças de etapa no activity_log';

-- ==========================================
-- 4. FUNCTION: Validate Stage Exists in Funnel
-- ==========================================

CREATE OR REPLACE FUNCTION validate_mod_comercial_crm_stage_in_funnel()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
DECLARE
  v_stage_exists BOOLEAN;
BEGIN
  -- Verificar se a stage existe no funil
  SELECT EXISTS (
    SELECT 1 FROM mod_comercial_crm_funnel_stages
    WHERE funnel_id = NEW.funnel_id
    AND name = NEW.stage
    AND is_active = true
  ) INTO v_stage_exists;
  
  IF NOT v_stage_exists THEN
    RAISE EXCEPTION 'Stage "%" não existe no funil "%"', NEW.stage, NEW.funnel_id;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger
DROP TRIGGER IF EXISTS validate_negocio_stage ON mod_comercial_crm_negocios;
CREATE TRIGGER validate_negocio_stage
  BEFORE INSERT OR UPDATE ON mod_comercial_crm_negocios
  FOR EACH ROW
  EXECUTE FUNCTION validate_mod_comercial_crm_stage_in_funnel();

COMMENT ON FUNCTION validate_mod_comercial_crm_stage_in_funnel IS '[mod_comercial_crm] Valida que a etapa existe no funil antes de salvar negócio';

-- ==========================================
-- 5. FUNCTION: Auto-assign First Stage
-- ==========================================

CREATE OR REPLACE FUNCTION auto_assign_mod_comercial_crm_first_stage()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
DECLARE
  v_first_stage TEXT;
BEGIN
  -- Se stage não foi especificada, usar primeira do funil
  IF NEW.stage IS NULL OR NEW.stage = '' THEN
    SELECT name INTO v_first_stage
    FROM mod_comercial_crm_funnel_stages
    WHERE funnel_id = NEW.funnel_id
    AND is_active = true
    ORDER BY position ASC
    LIMIT 1;
    
    IF v_first_stage IS NOT NULL THEN
      NEW.stage = v_first_stage;
    ELSE
      NEW.stage = 'Lead'; -- Fallback padrão
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger
DROP TRIGGER IF EXISTS auto_assign_stage ON mod_comercial_crm_negocios;
CREATE TRIGGER auto_assign_stage
  BEFORE INSERT ON mod_comercial_crm_negocios
  FOR EACH ROW
  EXECUTE FUNCTION auto_assign_mod_comercial_crm_first_stage();

COMMENT ON FUNCTION auto_assign_mod_comercial_crm_first_stage IS '[mod_comercial_crm] Atribui automaticamente a primeira etapa do funil se não especificada';

-- ==========================================
-- 6. FUNCTION: Update Funnel Updated_at on Stage Change
-- ==========================================

CREATE OR REPLACE FUNCTION update_mod_comercial_crm_funnel_on_stage_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
BEGIN
  UPDATE mod_comercial_crm_funnels
  SET updated_at = NOW()
  WHERE id = NEW.funnel_id;
  
  RETURN NEW;
END;
$$;

-- Trigger
DROP TRIGGER IF EXISTS update_funnel_timestamp ON mod_comercial_crm_funnel_stages;
CREATE TRIGGER update_funnel_timestamp
  AFTER INSERT OR UPDATE OR DELETE ON mod_comercial_crm_funnel_stages
  FOR EACH ROW
  EXECUTE FUNCTION update_mod_comercial_crm_funnel_on_stage_change();

COMMENT ON FUNCTION update_mod_comercial_crm_funnel_on_stage_change IS '[mod_comercial_crm] Atualiza timestamp do funil quando stages são modificadas';

-- ==========================================
-- ✅ FIM DOS TRIGGERS CRM
-- ==========================================
-- 6 functions criadas com prefixo mod_comercial_crm_
-- 7 triggers configurados
-- Todas as referências às tabelas do módulo atualizadas
-- ==========================================
