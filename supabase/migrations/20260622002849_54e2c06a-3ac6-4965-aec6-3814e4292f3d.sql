
-- Remove políticas permissivas que bypassam o isolamento por empresa (hub_isolation).
-- Após a remoção, cada tabela mantém apenas sua política *_hub_isolation,
-- que restringe acesso por hub_company_id do usuário autenticado (ou superadmin/admin).

DROP POLICY IF EXISTS "Users can manage inventory_cycles" ON public.inventory_cycles;
DROP POLICY IF EXISTS "Users can manage inventory_count_items" ON public.inventory_count_items;

DROP POLICY IF EXISTS "Enable access to authenticated users" ON public.mod_erp_stock_dof_lotes;
DROP POLICY IF EXISTS "Enable access to authenticated users" ON public.legacy_mod_erp_stock_dof_cargas;
DROP POLICY IF EXISTS "Enable access to authenticated users" ON public.mod_erp_stock_dof_saidas;
DROP POLICY IF EXISTS "Enable access to authenticated users" ON public.mod_gestao_reunioes;
DROP POLICY IF EXISTS "Enable access to authenticated users" ON public.mod_gestao_atas_reuniao;
DROP POLICY IF EXISTS "Enable access to authenticated users" ON public.mod_gestao_planos_acao;

-- Garantir que as tabelas continuem com RLS habilitado (defensivo).
ALTER TABLE public.inventory_cycles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_count_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mod_erp_stock_dof_lotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.legacy_mod_erp_stock_dof_cargas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mod_erp_stock_dof_saidas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mod_gestao_reunioes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mod_gestao_atas_reuniao ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mod_gestao_planos_acao ENABLE ROW LEVEL SECURITY;
