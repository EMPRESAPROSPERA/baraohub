-- TESTE P0: aprovar orçamento zerado MOVEIS para validar trigger auto-OS
UPDATE mod_comercial.orcamentos_propostas
SET status = 'approved'
WHERE id = '347c3d84-6328-4182-8537-c94aee8f91fb'
  AND hub_company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'
  AND status = 'draft';