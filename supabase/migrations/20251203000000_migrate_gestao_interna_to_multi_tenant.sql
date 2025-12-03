-- Migração: Gestão Interna para padrão multi-tenant
-- Estratégia: Renomear tabelas + adicionar hub_company_id

-- PARTE 1: RENOMEAR TABELAS
ALTER TABLE public.reunioes RENAME TO mod_gestao_reunioes;
ALTER TABLE public.atas_reuniao RENAME TO mod_gestao_atas_reuniao;
ALTER TABLE public.planos_acao RENAME TO mod_gestao_planos_acao;

-- PARTE 2: ADICIONAR COLUNA hub_company_id
ALTER TABLE public.mod_gestao_reunioes 
  ADD COLUMN hub_company_id UUID REFERENCES public.core_hub_companies(id);

ALTER TABLE public.mod_gestao_atas_reuniao 
  ADD COLUMN hub_company_id UUID REFERENCES public.core_hub_companies(id);

ALTER TABLE public.mod_gestao_planos_acao 
  ADD COLUMN hub_company_id UUID REFERENCES public.core_hub_companies(id);

-- PARTE 3: COPIAR DADOS company_id → hub_company_id
-- Assumindo mapeamento 1:1 entre companies e core_hub_companies
UPDATE public.mod_gestao_reunioes r
SET hub_company_id = c.id
FROM public.companies old_c
JOIN public.core_hub_companies c ON c.code = old_c.code
WHERE r.company_id = old_c.id;

UPDATE public.mod_gestao_atas_reuniao a
SET hub_company_id = c.id
FROM public.companies old_c
JOIN public.core_hub_companies c ON c.code = old_c.code
WHERE a.company_id = old_c.id;

UPDATE public.mod_gestao_planos_acao p
SET hub_company_id = c.id
FROM public.companies old_c
JOIN public.core_hub_companies c ON c.code = old_c.code
WHERE p.company_id = old_c.id;

-- PARTE 4: TORNAR hub_company_id NOT NULL
ALTER TABLE public.mod_gestao_reunioes 
  ALTER COLUMN hub_company_id SET NOT NULL;

ALTER TABLE public.mod_gestao_atas_reuniao 
  ALTER COLUMN hub_company_id SET NOT NULL;

ALTER TABLE public.mod_gestao_planos_acao 
  ALTER COLUMN hub_company_id SET NOT NULL;

-- PARTE 5: CRIAR ÍNDICES
CREATE INDEX idx_mod_gestao_reunioes_hub_company_id 
  ON public.mod_gestao_reunioes(hub_company_id);

CREATE INDEX idx_mod_gestao_atas_reuniao_hub_company_id 
  ON public.mod_gestao_atas_reuniao(hub_company_id);

CREATE INDEX idx_mod_gestao_planos_acao_hub_company_id 
  ON public.mod_gestao_planos_acao(hub_company_id);

-- PARTE 6: ATUALIZAR RLS POLICIES
-- Dropar políticas antigas
DROP POLICY IF EXISTS "Users can access reunioes from their company" 
  ON public.mod_gestao_reunioes;
DROP POLICY IF EXISTS "Users can access atas from their company" 
  ON public.mod_gestao_atas_reuniao;
DROP POLICY IF EXISTS "Users can access planos from their company" 
  ON public.mod_gestao_planos_acao;

-- Criar novas políticas usando hub_company_id
CREATE POLICY "Users can access reunioes from their hub company"
  ON public.mod_gestao_reunioes
  FOR ALL
  USING (hub_company_id IN (
    SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can access atas from their hub company"
  ON public.mod_gestao_atas_reuniao
  FOR ALL
  USING (hub_company_id IN (
    SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can access planos from their hub company"
  ON public.mod_gestao_planos_acao
  FOR ALL
  USING (hub_company_id IN (
    SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
  ));

-- PARTE 7: ATUALIZAR FOREIGN KEY em atas_reuniao
-- A coluna reuniao_id referencia a tabela que foi renomeada
ALTER TABLE public.mod_gestao_atas_reuniao 
  DROP CONSTRAINT atas_reuniao_reuniao_id_fkey;

ALTER TABLE public.mod_gestao_atas_reuniao 
  ADD CONSTRAINT mod_gestao_atas_reuniao_reuniao_id_fkey 
  FOREIGN KEY (reuniao_id) REFERENCES public.mod_gestao_reunioes(id) ON DELETE CASCADE;

-- PARTE 8: ATUALIZAR FOREIGN KEY em planos_acao
ALTER TABLE public.mod_gestao_planos_acao 
  DROP CONSTRAINT IF EXISTS planos_acao_reuniao_id_fkey;

ALTER TABLE public.mod_gestao_planos_acao 
  ADD CONSTRAINT mod_gestao_planos_acao_reuniao_id_fkey 
  FOREIGN KEY (reuniao_id) REFERENCES public.mod_gestao_reunioes(id) ON DELETE SET NULL;

-- PARTE 9: ADICIONAR COMENTÁRIOS
COMMENT ON TABLE public.mod_gestao_reunioes IS 
  'Módulo Gestão Interna: Reuniões (migrado para padrão multi-tenant)';
COMMENT ON TABLE public.mod_gestao_atas_reuniao IS 
  'Módulo Gestão Interna: Atas de Reunião (migrado para padrão multi-tenant)';
COMMENT ON TABLE public.mod_gestao_planos_acao IS 
  'Módulo Gestão Interna: Planos de Ação 5W2H (migrado para padrão multi-tenant)';

