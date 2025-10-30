-- Script para associar usuários de vendas às empresas corretas
-- Este script deve ser executado após a criação da tabela core_hub_user_companies

-- ═══════════════════════════════════════════════════════════════════════════
-- ASSOCIAR USUÁRIOS NÃO-ADMIN ÀS EMPRESAS
-- ═══════════════════════════════════════════════════════════════════════════

DO $$
DECLARE
  moveis_company_id UUID;
  madeiras_company_id UUID;
  sales_user_record RECORD;
BEGIN
  -- Buscar IDs das empresas pelo código
  SELECT id INTO moveis_company_id 
  FROM core_hub_companies 
  WHERE code = 'MOVEIS' 
  LIMIT 1;

  SELECT id INTO madeiras_company_id 
  FROM core_hub_companies 
  WHERE code = 'MADEIRAS' 
  LIMIT 1;

  IF moveis_company_id IS NULL OR madeiras_company_id IS NULL THEN
    RAISE NOTICE 'AVISO: Empresas MOVEIS ou MADEIRAS não encontradas. Cadastre as empresas primeiro.';
    RETURN;
  END IF;

  RAISE NOTICE 'Empresas encontradas: MOVEIS = %, MADEIRAS = %', moveis_company_id, madeiras_company_id;

  -- Associar todos os usuários com role 'user' ou 'manager' (não-admin) ao Barão dos Móveis por padrão
  -- NOTA: Ajuste conforme necessário para sua realidade
  FOR sales_user_record IN 
    SELECT user_id, email
    FROM core_profiles
    WHERE role IN ('user', 'manager')
      AND status = 'approved'
      AND is_active = true
  LOOP
    -- Verificar se usuário já tem associação
    IF NOT EXISTS (
      SELECT 1 
      FROM core_hub_user_companies 
      WHERE user_id = sales_user_record.user_id
    ) THEN
      -- Inserir associação com Barão dos Móveis como padrão
      INSERT INTO core_hub_user_companies (user_id, company_id, is_default)
      VALUES (sales_user_record.user_id, moveis_company_id, true)
      ON CONFLICT DO NOTHING;
      
      RAISE NOTICE 'Usuário % (%) associado ao Barão dos Móveis', 
        sales_user_record.email, 
        sales_user_record.user_id;
    ELSE
      RAISE NOTICE 'Usuário % já tem associação, pulando...', sales_user_record.email;
    END IF;
  END LOOP;

  RAISE NOTICE 'Associações criadas com sucesso!';
END $$;

-- ═══════════════════════════════════════════════════════════════════════════
-- INSTRUÇÕES PARA CASOS ESPECÍFICOS
-- ═══════════════════════════════════════════════════════════════════════════

/*
Para associar um usuário específico a uma empresa diferente, execute:

-- Exemplo: Associar usuário ao Barão das Madeiras
INSERT INTO core_hub_user_companies (user_id, company_id, is_default)
SELECT 
  '[USER_ID]'::UUID,
  id,
  true
FROM core_hub_companies
WHERE code = 'MADEIRAS'
ON CONFLICT (user_id, is_default) WHERE is_default = true 
DO UPDATE SET 
  company_id = EXCLUDED.company_id,
  updated_at = NOW();

-- Para verificar associações de um usuário:
SELECT 
  u.email,
  p.role,
  c.trade_name,
  c.code,
  uc.is_default
FROM auth.users u
JOIN core_profiles p ON p.user_id = u.id
LEFT JOIN core_hub_user_companies uc ON uc.user_id = u.id
LEFT JOIN core_hub_companies c ON c.id = uc.company_id
WHERE u.email = '[EMAIL_DO_USUARIO]';

-- Para trocar a empresa padrão de um usuário:
UPDATE core_hub_user_companies
SET is_default = false
WHERE user_id = '[USER_ID]';

UPDATE core_hub_user_companies
SET is_default = true
WHERE user_id = '[USER_ID]'
  AND company_id = (SELECT id FROM core_hub_companies WHERE code = 'MOVEIS');
*/

