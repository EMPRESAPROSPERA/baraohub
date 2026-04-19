-- Reset
UPDATE mod_comercial.orcamentos_propostas
SET status = 'draft'
WHERE id = '347c3d84-6328-4182-8537-c94aee8f91fb';

-- Reaprovar (dispara trigger)
UPDATE mod_comercial.orcamentos_propostas
SET status = 'approved'
WHERE id = '347c3d84-6328-4182-8537-c94aee8f91fb';