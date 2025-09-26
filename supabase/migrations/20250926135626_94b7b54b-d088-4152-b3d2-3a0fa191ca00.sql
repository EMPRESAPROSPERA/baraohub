-- Atualiza os perfis existentes para vinculá-los às empresas corretas
-- Vamos assumir que os admins ficam na empresa LOJA por padrão

UPDATE public.profiles 
SET company_id = (SELECT id FROM companies WHERE code = 'LOJA' LIMIT 1)
WHERE role IN ('superadmin', 'admin_grupo')
  AND company_id IS NULL;

-- Outros usuários também ficam na LOJA por padrão inicialmente
UPDATE public.profiles 
SET company_id = (SELECT id FROM companies WHERE code = 'LOJA' LIMIT 1)
WHERE company_id IS NULL;