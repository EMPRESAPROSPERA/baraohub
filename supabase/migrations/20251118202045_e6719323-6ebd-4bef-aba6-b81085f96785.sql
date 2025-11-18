-- CORREÇÃO CRÍTICA: Foreign Key entre orcamentos_itens e orcamentos_propostas
-- Problema: Erro PGRST200 ao fazer nested select (quotes com items)
-- Solução: Criar FK para permitir JOINs corretos

ALTER TABLE mod_comercial_orcamentos_itens
ADD CONSTRAINT fk_orcamentos_itens_quote
FOREIGN KEY (quote_id) 
REFERENCES mod_comercial_orcamentos_propostas(id)
ON DELETE CASCADE;

-- Índice para melhorar performance
CREATE INDEX IF NOT EXISTS idx_orcamentos_itens_quote_id 
ON mod_comercial_orcamentos_itens(quote_id);