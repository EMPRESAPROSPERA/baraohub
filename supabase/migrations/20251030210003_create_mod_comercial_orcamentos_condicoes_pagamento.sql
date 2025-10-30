-- ============================================================================
-- Migração: Criar tabela modular de condições de pagamento
-- Data: 2025-10-30
-- Módulo: Comercial > Orçamentos
-- Descrição: Condições de pagamento para orçamentos (payment_terms)
-- ============================================================================

CREATE TABLE IF NOT EXISTS mod_comercial_orcamentos_condicoes_pagamento (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  hub_company_id UUID REFERENCES core_hub_companies(id),
  company_id UUID,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(hub_company_id, name)
);

-- Índices
CREATE INDEX idx_mod_com_orc_cond_pag_hub_company ON mod_comercial_orcamentos_condicoes_pagamento(hub_company_id);

-- RLS (6 policies - mesmas da tabela original)
ALTER TABLE mod_comercial_orcamentos_condicoes_pagamento ENABLE ROW LEVEL SECURITY;

-- Policy 1: Admins podem tudo
CREATE POLICY "mod_com_orc_cond_pag_admin_all"
  ON mod_comercial_orcamentos_condicoes_pagamento FOR ALL
  USING (is_admin_user());

-- Policy 2: Usuários podem visualizar de sua empresa
CREATE POLICY "mod_com_orc_cond_pag_user_select"
  ON mod_comercial_orcamentos_condicoes_pagamento FOR SELECT
  USING (company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid()));

-- Policy 3: Usuários podem inserir em sua empresa
CREATE POLICY "mod_com_orc_cond_pag_user_insert"
  ON mod_comercial_orcamentos_condicoes_pagamento FOR INSERT
  WITH CHECK (company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid()));

-- Policy 4: Usuários podem atualizar de sua empresa
CREATE POLICY "mod_com_orc_cond_pag_user_update"
  ON mod_comercial_orcamentos_condicoes_pagamento FOR UPDATE
  USING (company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid()))
  WITH CHECK (company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid()));

-- Policy 5: Usuários podem deletar de sua empresa
CREATE POLICY "mod_com_orc_cond_pag_user_delete"
  ON mod_comercial_orcamentos_condicoes_pagamento FOR DELETE
  USING (company_id IN (SELECT company_id FROM profiles WHERE user_id = auth.uid()));

-- Trigger
CREATE TRIGGER mod_com_orc_cond_pag_updated_at
  BEFORE UPDATE ON mod_comercial_orcamentos_condicoes_pagamento
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Comentários
COMMENT ON TABLE mod_comercial_orcamentos_condicoes_pagamento IS 'Módulo Comercial > Orçamentos - Condições de pagamento';
COMMENT ON COLUMN mod_comercial_orcamentos_condicoes_pagamento.description IS 'Descrição detalhada das condições (ex: "30 dias", "À vista", "3x sem juros")';

