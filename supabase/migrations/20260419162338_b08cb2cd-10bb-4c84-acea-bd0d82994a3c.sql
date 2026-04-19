-- Reset para draft
UPDATE mod_comercial.orcamentos_propostas
SET status = 'draft'
WHERE id = '347c3d84-6328-4182-8537-c94aee8f91fb';

-- Inserir 1 item real
INSERT INTO mod_comercial.orcamentos_itens (
  quote_id, product_name, description, quantity, unit_price, total_price
) VALUES (
  '347c3d84-6328-4182-8537-c94aee8f91fb',
  'Mesa Teste P0',
  'Item de teste para homologação do fluxo orçamento → OS',
  1, 100.00, 100.00
);

-- Aprovar para disparar trigger
UPDATE mod_comercial.orcamentos_propostas
SET status = 'approved'
WHERE id = '347c3d84-6328-4182-8537-c94aee8f91fb';