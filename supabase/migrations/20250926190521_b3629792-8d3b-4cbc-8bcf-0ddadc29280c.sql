-- Criar bucket para currículos dos candidatos
INSERT INTO storage.buckets (id, name, public) 
VALUES ('candidate-resumes', 'candidate-resumes', false);

-- Política para usuários poderem fazer upload de currículos
CREATE POLICY "HR can upload candidate resumes" 
ON storage.objects 
FOR INSERT 
TO authenticated
WITH CHECK (
  bucket_id = 'candidate-resumes' 
  AND auth.uid() IN (
    SELECT user_id FROM profiles 
    WHERE role IN ('gerente_rh', 'gerente_geral', 'admin_grupo', 'superadmin')
    AND status = 'approved'
  )
);

-- Política para usuários poderem visualizar currículos da sua empresa
CREATE POLICY "HR can view candidate resumes from their company" 
ON storage.objects 
FOR SELECT 
TO authenticated
USING (
  bucket_id = 'candidate-resumes' 
  AND auth.uid() IN (
    SELECT user_id FROM profiles 
    WHERE role IN ('gerente_rh', 'gerente_geral', 'admin_grupo', 'superadmin')
    AND status = 'approved'
  )
);

-- Política para atualizar currículos
CREATE POLICY "HR can update candidate resumes" 
ON storage.objects 
FOR UPDATE 
TO authenticated
USING (
  bucket_id = 'candidate-resumes' 
  AND auth.uid() IN (
    SELECT user_id FROM profiles 
    WHERE role IN ('gerente_rh', 'gerente_geral', 'admin_grupo', 'superadmin')
    AND status = 'approved'
  )
);

-- Política para deletar currículos
CREATE POLICY "HR can delete candidate resumes" 
ON storage.objects 
FOR DELETE 
TO authenticated
USING (
  bucket_id = 'candidate-resumes' 
  AND auth.uid() IN (
    SELECT user_id FROM profiles 
    WHERE role IN ('gerente_rh', 'gerente_geral', 'admin_grupo', 'superadmin')
    AND status = 'approved'
  )
);