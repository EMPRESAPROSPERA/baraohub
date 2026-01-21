-- Adiciona o campo de porcentagem de acréscimo para emparelhamento/aparelhamento
ALTER TABLE catalog_items 
ADD COLUMN IF NOT EXISTS planing_surcharge_percent numeric DEFAULT 0;

COMMENT ON COLUMN catalog_items.planing_surcharge_percent IS 'Percentual de acréscimo para madeira aparelhada/emparelhada';
