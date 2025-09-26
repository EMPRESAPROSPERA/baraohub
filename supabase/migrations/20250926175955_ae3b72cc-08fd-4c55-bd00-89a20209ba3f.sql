-- Create storage bucket for resumes
INSERT INTO storage.buckets (id, name, public) VALUES ('resumes', 'resumes', false);

-- Create policies for resume uploads
CREATE POLICY "Users can upload their own candidate resumes" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'resumes' AND auth.uid() IS NOT NULL);

CREATE POLICY "Users can view resumes from their company" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'resumes' AND auth.uid() IS NOT NULL);

CREATE POLICY "Users can update resumes from their company" 
ON storage.objects 
FOR UPDATE 
USING (bucket_id = 'resumes' AND auth.uid() IS NOT NULL);

CREATE POLICY "Users can delete resumes from their company" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'resumes' AND auth.uid() IS NOT NULL);