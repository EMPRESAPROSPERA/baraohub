-- =====================================================
-- MIGRAÇÃO: Sistema de Log de Emails de Credenciais
-- =====================================================
-- Tabela para rastrear emails enviados aos funcionários
-- com status de entrega e possibilidade de reenvio
-- 
-- INSTRUÇÕES DE APLICAÇÃO:
-- Execute este SQL no Supabase SQL Editor para criar
-- a tabela de logs de emails de credenciais

-- Criar tabela de logs de emails de credenciais
CREATE TABLE IF NOT EXISTS public.employee_credential_emails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.hr_employees(id) ON DELETE CASCADE,
  employee_email TEXT NOT NULL,
  employee_name TEXT NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'delivered', 'bounced', 'failed')),
  resend_count INTEGER NOT NULL DEFAULT 0,
  last_resent_at TIMESTAMPTZ,
  error_message TEXT,
  company_id TEXT NOT NULL,
  hub_company_id TEXT NOT NULL,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices para otimizar consultas
CREATE INDEX IF NOT EXISTS idx_employee_credential_emails_employee_id ON public.employee_credential_emails(employee_id);
CREATE INDEX IF NOT EXISTS idx_employee_credential_emails_company_id ON public.employee_credential_emails(company_id);
CREATE INDEX IF NOT EXISTS idx_employee_credential_emails_hub_company_id ON public.employee_credential_emails(hub_company_id);
CREATE INDEX IF NOT EXISTS idx_employee_credential_emails_status ON public.employee_credential_emails(status);
CREATE INDEX IF NOT EXISTS idx_employee_credential_emails_sent_at ON public.employee_credential_emails(sent_at DESC);

-- Trigger para atualizar updated_at
CREATE OR REPLACE FUNCTION update_employee_credential_emails_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_employee_credential_emails_updated_at
  BEFORE UPDATE ON public.employee_credential_emails
  FOR EACH ROW
  EXECUTE FUNCTION update_employee_credential_emails_updated_at();

-- Políticas RLS
ALTER TABLE public.employee_credential_emails ENABLE ROW LEVEL SECURITY;

-- SELECT: Usuários autenticados podem ver logs da própria empresa
CREATE POLICY "select_employee_credential_emails_policy"
  ON public.employee_credential_emails
  FOR SELECT
  TO authenticated
  USING (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = auth.uid()
    )
  );

-- INSERT: Apenas via edge function ou admin
CREATE POLICY "insert_employee_credential_emails_policy"
  ON public.employee_credential_emails
  FOR INSERT
  TO authenticated
  WITH CHECK (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = auth.uid()
    )
  );

-- UPDATE: Apenas admin ou sistema pode atualizar
CREATE POLICY "update_employee_credential_emails_policy"
  ON public.employee_credential_emails
  FOR UPDATE
  TO authenticated
  USING (
    hub_company_id IN (
      SELECT company_id 
      FROM public.core_user_companies 
      WHERE user_id = auth.uid()
    )
  );

-- Comentários
COMMENT ON TABLE public.employee_credential_emails IS 'Log de emails de credenciais enviados aos funcionários';
COMMENT ON COLUMN public.employee_credential_emails.status IS 'Status do email: sent, delivered, bounced, failed';
COMMENT ON COLUMN public.employee_credential_emails.resend_count IS 'Número de vezes que o email foi reenviado';
