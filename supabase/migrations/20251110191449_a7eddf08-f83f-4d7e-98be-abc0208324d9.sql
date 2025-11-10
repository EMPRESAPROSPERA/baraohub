-- ==========================================
-- FIX: Políticas RLS para mod_financeiro_lancamentos_caixa
-- Permitir que admins vejam TUDO e insiram dados
-- ==========================================

-- Remover política antiga que estava muito permissiva
DROP POLICY IF EXISTS "mod_fin_lanc_caixa_access" ON mod_financeiro_lancamentos_caixa;

-- ==========================================
-- POLICY 1: SELECT - Admin vê tudo da empresa, usuários veem tudo da empresa
-- ==========================================
CREATE POLICY "financial_entries_select_policy" ON mod_financeiro_lancamentos_caixa
  FOR SELECT
  USING (
    -- Superadmin vê tudo
    (
      EXISTS (
        SELECT 1 FROM core_profiles
        WHERE user_id = auth.uid()
        AND role_id IN (
          SELECT id FROM core_user_roles WHERE access_level = 0
        )
      )
    )
    OR
    -- Admin/Manager vê tudo da empresa
    (
      EXISTS (
        SELECT 1 FROM core_profiles cp
        JOIN core_user_roles r ON cp.role_id = r.id
        WHERE cp.user_id = auth.uid()
        AND r.access_level <= 2
        AND hub_company_id IN (
          SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
        )
      )
    )
    OR
    -- Usuários comuns veem tudo da própria empresa
    (
      hub_company_id IN (
        SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
      )
    )
  );

-- ==========================================
-- POLICY 2: INSERT - Qualquer usuário pode inserir na própria empresa
-- ==========================================
CREATE POLICY "financial_entries_insert_policy" ON mod_financeiro_lancamentos_caixa
  FOR INSERT
  WITH CHECK (
    -- Verificar se hub_company_id é uma empresa do usuário
    hub_company_id IN (
      SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
    )
  );

-- ==========================================
-- POLICY 3: UPDATE - Apenas admins podem atualizar
-- ==========================================
CREATE POLICY "financial_entries_update_policy" ON mod_financeiro_lancamentos_caixa
  FOR UPDATE
  USING (
    -- Superadmin pode atualizar tudo
    (
      EXISTS (
        SELECT 1 FROM core_profiles
        WHERE user_id = auth.uid()
        AND role_id IN (
          SELECT id FROM core_user_roles WHERE access_level = 0
        )
      )
    )
    OR
    -- Admin/Manager pode atualizar da própria empresa
    (
      EXISTS (
        SELECT 1 FROM core_profiles cp
        JOIN core_user_roles r ON cp.role_id = r.id
        WHERE cp.user_id = auth.uid()
        AND r.access_level <= 2
        AND hub_company_id IN (
          SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
        )
      )
    )
  );

-- ==========================================
-- POLICY 4: DELETE - Apenas admins podem deletar
-- ==========================================
CREATE POLICY "financial_entries_delete_policy" ON mod_financeiro_lancamentos_caixa
  FOR DELETE
  USING (
    -- Superadmin pode deletar tudo
    (
      EXISTS (
        SELECT 1 FROM core_profiles
        WHERE user_id = auth.uid()
        AND role_id IN (
          SELECT id FROM core_user_roles WHERE access_level = 0
        )
      )
    )
    OR
    -- Admin/Manager pode deletar da própria empresa
    (
      EXISTS (
        SELECT 1 FROM core_profiles cp
        JOIN core_user_roles r ON cp.role_id = r.id
        WHERE cp.user_id = auth.uid()
        AND r.access_level <= 2
        AND hub_company_id IN (
          SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
        )
      )
    )
  );

-- ==========================================
-- COMENTÁRIOS
-- ==========================================
COMMENT ON POLICY "financial_entries_select_policy" ON mod_financeiro_lancamentos_caixa IS 'Permite que usuários vejam lançamentos da própria empresa, admins veem tudo';
COMMENT ON POLICY "financial_entries_insert_policy" ON mod_financeiro_lancamentos_caixa IS 'Permite que usuários insiram lançamentos na própria empresa';
COMMENT ON POLICY "financial_entries_update_policy" ON mod_financeiro_lancamentos_caixa IS 'Apenas admins podem atualizar lançamentos';
COMMENT ON POLICY "financial_entries_delete_policy" ON mod_financeiro_lancamentos_caixa IS 'Apenas admins podem deletar lançamentos';