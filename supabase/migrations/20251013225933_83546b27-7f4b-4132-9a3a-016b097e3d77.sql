-- Remover políticas antigas se existirem
DROP POLICY IF EXISTS "Users can access planos_acao from their company" ON planos_acao;
DROP POLICY IF EXISTS "Users can create planos_acao for their company" ON planos_acao;
DROP POLICY IF EXISTS "Users can update planos_acao from their company" ON planos_acao;
DROP POLICY IF EXISTS "Users can delete planos_acao from their company" ON planos_acao;

-- Criar políticas RLS corretas para separação por empresa
CREATE POLICY "Users can view planos_acao from their company"
ON planos_acao
FOR SELECT
USING (
  company_id IN (
    SELECT company_id 
    FROM profiles 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can create planos_acao for their company"
ON planos_acao
FOR INSERT
WITH CHECK (
  company_id IN (
    SELECT company_id 
    FROM profiles 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can update planos_acao from their company"
ON planos_acao
FOR UPDATE
USING (
  company_id IN (
    SELECT company_id 
    FROM profiles 
    WHERE user_id = auth.uid()
  )
)
WITH CHECK (
  company_id IN (
    SELECT company_id 
    FROM profiles 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can delete planos_acao from their company"
ON planos_acao
FOR DELETE
USING (
  company_id IN (
    SELECT company_id 
    FROM profiles 
    WHERE user_id = auth.uid()
  )
);

-- Garantir que RLS está habilitado
ALTER TABLE planos_acao ENABLE ROW LEVEL SECURITY;