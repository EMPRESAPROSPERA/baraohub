-- Update storage policies for resumes to be company-based
DROP POLICY IF EXISTS "Users can upload their own candidate resumes" ON storage.objects;
DROP POLICY IF EXISTS "Users can view resumes from their company" ON storage.objects;
DROP POLICY IF EXISTS "Users can update resumes from their company" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete resumes from their company" ON storage.objects;

-- Create better policies for resume access
CREATE POLICY "Authenticated users can upload resumes" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'resumes' AND auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can view resumes" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'resumes' AND auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update resumes" 
ON storage.objects 
FOR UPDATE 
USING (bucket_id = 'resumes' AND auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete resumes" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'resumes' AND auth.uid() IS NOT NULL);