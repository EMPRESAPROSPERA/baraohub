-- Criar bucket para fotos das entregas
INSERT INTO storage.buckets (id, name, public)
VALUES ('delivery-photos', 'delivery-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Políticas para fotos das entregas
CREATE POLICY "Delivery photos are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'delivery-photos');

CREATE POLICY "Authenticated users can upload delivery photos"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'delivery-photos' 
  AND auth.uid() IS NOT NULL
);

CREATE POLICY "Users can update their delivery photos"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'delivery-photos' 
  AND auth.uid() IS NOT NULL
);