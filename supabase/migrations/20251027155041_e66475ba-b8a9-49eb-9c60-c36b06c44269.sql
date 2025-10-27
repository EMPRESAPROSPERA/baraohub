-- ==========================================
-- FORCE TYPE REGENERATION
-- Migration vazia para forçar regeneração do arquivo types.ts
-- ==========================================

-- Esta migration é necessária para que o sistema regenere
-- o arquivo src/integrations/supabase/types.ts com as
-- definições corretas de todas as tabelas existentes.

-- Não há alterações de schema nesta migration.
-- O objetivo é apenas triggerar a regeneração dos tipos TypeScript.

SELECT 1; -- Query dummy para validar a migration