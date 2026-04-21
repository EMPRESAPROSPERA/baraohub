-- B3 fix: remover trigger e função legados que referenciam tabelas inexistentes
-- (mod_producao_ordens, mod_logistica_entregas, mod_comercial_orcamentos_propostas,
-- mod_comercial_clientes). O fluxo de criação de delivery já é coberto pelo
-- trigger ativo `production_completion_delivery_trigger` em mod_production.orders
-- chamando `mod_production.create_delivery_after_order_completion()`, que escreve
-- em `mod_logistics.deliveries` (caminho ativo correto).
--
-- Sem dependência viva: as tabelas referenciadas pelo legado não existem em
-- nenhum schema, portanto qualquer aprovação de qualidade hoje quebraria
-- silenciosamente o fluxo F5 (Logística) do MOVEIS.

DROP TRIGGER IF EXISTS quality_approval_delivery_trigger ON mod_production.quality_control;
DROP FUNCTION IF EXISTS public.create_delivery_after_quality_approval();