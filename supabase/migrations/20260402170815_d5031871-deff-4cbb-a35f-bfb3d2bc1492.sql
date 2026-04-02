-- Fix broken trigger that references old table name
CREATE OR REPLACE FUNCTION public.update_mod_comercial_crm_funnel_on_stage_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  UPDATE mod_crm.funnels
  SET updated_at = NOW()
  WHERE id = NEW.funnel_id;
  
  RETURN NEW;
END;
$$;

-- Now create the funnel and stages for Barão dos Móveis
DO $$
DECLARE
  v_funnel_id uuid := gen_random_uuid();
  v_company_id uuid := 'f7e8d9c0-1234-5678-9abc-def012345678';
  v_scope_set_id uuid := '1e4c3ecf-ec28-4d0e-a9ea-72bcd94a1c65';
  v_user_id uuid := '166a378c-40ac-4d44-902f-f5bfd541832f';
BEGIN
  INSERT INTO mod_crm.funnels (id, name, description, type, color, user_id, is_active, hub_company_id, scope_set_id, is_global, effective_scope)
  VALUES (
    v_funnel_id,
    'Vendas Móveis',
    'Funil padrão de vendas - Barão dos Móveis',
    'corporate',
    '#3B82F6',
    v_user_id,
    true,
    v_company_id,
    v_scope_set_id,
    false,
    'per_company'
  );

  INSERT INTO mod_crm.funnel_stages (id, funnel_id, name, color, position, is_active, hub_company_id, scope_set_id, is_global, effective_scope)
  VALUES
    (gen_random_uuid(), v_funnel_id, 'Novo Lead',          '#94A3B8', 1, true, v_company_id, v_scope_set_id, false, 'per_company'),
    (gen_random_uuid(), v_funnel_id, 'Em Atendimento',     '#3B82F6', 2, true, v_company_id, v_scope_set_id, false, 'per_company'),
    (gen_random_uuid(), v_funnel_id, 'Proposta Enviada',   '#F59E0B', 3, true, v_company_id, v_scope_set_id, false, 'per_company'),
    (gen_random_uuid(), v_funnel_id, 'Negociação',         '#8B5CF6', 4, true, v_company_id, v_scope_set_id, false, 'per_company'),
    (gen_random_uuid(), v_funnel_id, 'Fechado',            '#22C55E', 5, true, v_company_id, v_scope_set_id, false, 'per_company');
END $$;