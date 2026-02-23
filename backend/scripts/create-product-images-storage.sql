-- 1. Create the Storage Bucket for Product Images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET 
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

-- 2. Setup RLS for the buckets (Allow Authenticated Users to Upload and Delete, allow Public to Read)
-- View policy (Public since the bucket is public, but let's be explicit)
CREATE POLICY "Public Access for Product Images Select" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-images');

CREATE POLICY "Authenticated users can upload product images" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'product-images');

CREATE POLICY "Authenticated users can delete their product images" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'product-images');

-- 3. Create mod_stock_product_images table
DROP TABLE IF EXISTS mod_stock.product_images CASCADE;

CREATE TABLE mod_stock.product_images (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL,
    hub_company_id UUID NOT NULL,
    image_url TEXT NOT NULL,
    storage_path TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_size INTEGER NOT NULL,
    is_main BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    created_by UUID,
    CONSTRAINT product_images_product_id_fkey FOREIGN KEY (product_id) REFERENCES mod_stock.catalog_items(id) ON DELETE CASCADE,
    CONSTRAINT product_images_company_id_fkey FOREIGN KEY (hub_company_id) REFERENCES core.core_companies(id) ON DELETE CASCADE
);

-- Index for performance when loading product lists
CREATE INDEX IF NOT EXISTS idx_product_images_product_id ON mod_stock.product_images(product_id);
CREATE INDEX IF NOT EXISTS idx_product_images_company_id ON mod_stock.product_images(hub_company_id);

-- Enable RLS for database tracking table
ALTER TABLE mod_stock.product_images ENABLE ROW LEVEL SECURITY;

-- Database Policies
CREATE POLICY "Users can view images from their company" ON mod_stock.product_images
    FOR SELECT USING (hub_company_id = (auth.jwt() -> 'user_metadata' ->> 'company_id')::uuid);

CREATE POLICY "Users can insert images to their company" ON mod_stock.product_images
    FOR INSERT WITH CHECK (hub_company_id = (auth.jwt() -> 'user_metadata' ->> 'company_id')::uuid);

CREATE POLICY "Users can update images in their company" ON mod_stock.product_images
    FOR UPDATE USING (hub_company_id = (auth.jwt() -> 'user_metadata' ->> 'company_id')::uuid);

CREATE POLICY "Users can delete images in their company" ON mod_stock.product_images
    FOR DELETE USING (hub_company_id = (auth.jwt() -> 'user_metadata' ->> 'company_id')::uuid);
