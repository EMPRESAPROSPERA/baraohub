
-- P0: Anexar triggers de auto-geração de OS nas tabelas de orçamento (MOVEIS)
-- Idempotente: dropa antes de criar, executa apenas em UPDATE de status

-- 1) mod_comercial.orcamentos_propostas (orçamentos do MOVEIS via UI nova)
DROP TRIGGER IF EXISTS trg_auto_generate_os_on_orcamento ON mod_comercial.orcamentos_propostas;

CREATE TRIGGER trg_auto_generate_os_on_orcamento
AFTER UPDATE OF status ON mod_comercial.orcamentos_propostas
FOR EACH ROW
WHEN (
  OLD.status IS DISTINCT FROM NEW.status
  AND NEW.status IN ('approved', 'won', 'aprovado')
)
EXECUTE FUNCTION public.trg_auto_generate_production_orders();

-- 2) mod_crm.mod_crm_quotes (orçamentos via fluxo CRM)
DROP TRIGGER IF EXISTS trg_auto_generate_os_on_crm_quote ON mod_crm.mod_crm_quotes;

CREATE TRIGGER trg_auto_generate_os_on_crm_quote
AFTER UPDATE OF status ON mod_crm.mod_crm_quotes
FOR EACH ROW
WHEN (
  OLD.status IS DISTINCT FROM NEW.status
  AND NEW.status IN ('approved', 'won', 'aprovado')
)
EXECUTE FUNCTION public.trg_auto_generate_production_orders();
