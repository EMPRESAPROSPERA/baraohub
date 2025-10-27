-- Migration: Adicionar campos CNPJ e tipos de empresa customizáveis
-- Data: 27/10/2025
-- Status: ✅ APLICADA VIA MCP em 2025-10-27 03:10:03 UTC

-- 1. Adicionar campo CNPJ em core_hub_companies (SE NÃO EXISTIR)
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'core_hub_companies' AND column_name = 'cnpj') THEN
    ALTER TABLE core_hub_companies ADD COLUMN cnpj VARCHAR(18) UNIQUE;
    COMMENT ON COLUMN core_hub_companies.cnpj IS 'CNPJ da empresa no formato XX.XXX.XXX/XXXX-XX';
  END IF;
END $$;

-- 2. Adicionar campo CNPJ em core_hub_business_units (SE NÃO EXISTIR)
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'core_hub_business_units' AND column_name = 'cnpj') THEN
    ALTER TABLE core_hub_business_units ADD COLUMN cnpj VARCHAR(18) UNIQUE;
    COMMENT ON COLUMN core_hub_business_units.cnpj IS 'CNPJ da filial/unidade (se tiver CNPJ próprio)';
  END IF;
END $$;

-- 3. Criar tabela de tipos de empresa customizáveis
CREATE TABLE IF NOT EXISTS core_hub_company_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  icon VARCHAR(50), -- Nome do ícone Lucide
  color VARCHAR(50), -- Cor do badge (ex: "blue", "green")
  is_system BOOLEAN DEFAULT false, -- Tipo do sistema (não pode deletar)
  is_active BOOLEAN DEFAULT true,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE core_hub_company_types IS 'Tipos de empresa customizáveis (MOVEIS, MAQUINAS, etc)';

-- 4. Inserir tipos padrão do sistema
INSERT INTO core_hub_company_types (code, name, description, icon, color, is_system, is_active) VALUES
  ('MOVEIS', 'Móveis e Decoração', 'Empresas do segmento de móveis, decoração e artigos para casa', 'Armchair', 'blue', true, true),
  ('MAQUINAS', 'Máquinas e Equipamentos', 'Empresas de máquinas agrícolas, industriais e equipamentos', 'Cog', 'orange', true, true),
  ('AGRO', 'Agronegócio', 'Empresas do agronegócio, fazendas e insumos agrícolas', 'Wheat', 'green', true, true),
  ('TECNOLOGIA', 'Tecnologia', 'Empresas de software, TI e tecnologia', 'Laptop', 'purple', true, true),
  ('VAREJO', 'Varejo', 'Lojas e comércio varejista', 'Store', 'pink', true, true),
  ('SERVICOS', 'Serviços', 'Empresas prestadoras de serviços', 'Briefcase', 'cyan', true, true),
  ('LOGISTICA', 'Logística e Transporte', 'Empresas de logística, transporte e distribuição', 'Truck', 'yellow', true, true),
  ('OUTROS', 'Outros', 'Outros tipos de empresa', 'Building2', 'gray', true, true)
ON CONFLICT (code) DO NOTHING;

-- 5. Índices para performance
CREATE INDEX IF NOT EXISTS idx_companies_cnpj ON core_hub_companies(cnpj) WHERE cnpj IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_units_cnpj ON core_hub_business_units(cnpj) WHERE cnpj IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_company_types_code ON core_hub_company_types(code);
CREATE INDEX IF NOT EXISTS idx_company_types_active ON core_hub_company_types(is_active) WHERE is_active = true;

-- 6. Trigger para updated_at
CREATE OR REPLACE FUNCTION update_core_hub_company_types_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_company_types_timestamp ON core_hub_company_types;
CREATE TRIGGER trigger_update_company_types_timestamp
BEFORE UPDATE ON core_hub_company_types
FOR EACH ROW
EXECUTE FUNCTION update_core_hub_company_types_updated_at();

-- 7. RLS (Row Level Security) - Todos podem ler, apenas admins podem modificar
ALTER TABLE core_hub_company_types ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Todos podem ver tipos de empresa" ON core_hub_company_types;
CREATE POLICY "Todos podem ver tipos de empresa"
ON core_hub_company_types FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Admins podem inserir tipos de empresa" ON core_hub_company_types;
CREATE POLICY "Admins podem inserir tipos de empresa"
ON core_hub_company_types FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM core_profiles
    WHERE core_profiles.user_id = auth.uid()
    AND core_profiles.role IN ('admin', 'superadmin')
  )
);

DROP POLICY IF EXISTS "Admins podem atualizar tipos de empresa" ON core_hub_company_types;
CREATE POLICY "Admins podem atualizar tipos de empresa"
ON core_hub_company_types FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM core_profiles
    WHERE core_profiles.user_id = auth.uid()
    AND core_profiles.role IN ('admin', 'superadmin')
  )
);

DROP POLICY IF EXISTS "Admins podem deletar tipos customizados" ON core_hub_company_types;
CREATE POLICY "Admins podem deletar tipos customizados (não-sistema)"
ON core_hub_company_types FOR DELETE
TO authenticated
USING (
  is_system = false AND
  EXISTS (
    SELECT 1 FROM core_profiles
    WHERE core_profiles.user_id = auth.uid()
    AND core_profiles.role IN ('admin', 'superadmin')
  )
);

-- Sucesso!
SELECT 'Migration concluída: CNPJ e tipos de empresa customizáveis adicionados!' AS status;
