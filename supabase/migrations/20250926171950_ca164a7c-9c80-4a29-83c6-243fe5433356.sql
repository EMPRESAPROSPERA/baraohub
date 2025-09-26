-- Create storage bucket for product images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images', 
  'product-images', 
  true, 
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
);

-- Create storage policies for product images
CREATE POLICY "Product images are publicly accessible" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'product-images');

CREATE POLICY "Authenticated users can upload product images" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'product-images' 
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1] IN (
    SELECT p.company_id::text 
    FROM profiles p 
    WHERE p.user_id = auth.uid()
  )
);

CREATE POLICY "Users can update their company product images" 
ON storage.objects 
FOR UPDATE 
USING (
  bucket_id = 'product-images'
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1] IN (
    SELECT p.company_id::text 
    FROM profiles p 
    WHERE p.user_id = auth.uid()
  )
);

CREATE POLICY "Users can delete their company product images" 
ON storage.objects 
FOR DELETE 
USING (
  bucket_id = 'product-images'
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1] IN (
    SELECT p.company_id::text 
    FROM profiles p 
    WHERE p.user_id = auth.uid()
  )
);