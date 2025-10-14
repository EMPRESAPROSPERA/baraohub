-- Adicionar campo de processo de execução nas ordens de produção
ALTER TABLE production_orders 
ADD COLUMN IF NOT EXISTS execution_process text;

-- Adicionar status 'revision' no quality_control
COMMENT ON COLUMN quality_control.status IS 'Status: pending, approved, rejected, revision';