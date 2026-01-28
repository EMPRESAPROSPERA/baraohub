-- Criar política para permitir INSERT em audit_logs para todos usuários autenticados
CREATE POLICY "Authenticated users can insert audit logs" 
ON core.audit_logs
FOR INSERT
TO authenticated
WITH CHECK (true);