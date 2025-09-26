-- Adiciona política RLS de INSERT para audit_logs
-- Permite que usuários autenticados insiram logs de auditoria via triggers
CREATE POLICY "Authenticated users can insert audit logs"
ON public.audit_logs FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() IS NOT NULL);