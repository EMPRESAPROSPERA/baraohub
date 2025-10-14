-- Restaurar produtos do Barão dos Móveis que foram deletados
INSERT INTO products (
  id, company_id, name, sku, description, cost, price, 
  stock_quantity, min_stock_quantity, contribution_margin, profit_margin,
  category_id, image_url, qr_code, qr_code_generated_at, is_active, 
  created_at, updated_at
) VALUES 
(
  'f1c0066d-a7fb-499f-b209-30000ed8819c'::uuid,
  'f7e8d9c0-1234-5678-9abc-def012345678'::uuid,
  'Mesa Cascata Demolição',
  '001',
  'Mesa em madeira de demolição peroba rosa',
  3700,
  8190,
  2,
  1,
  54.82,
  121.35,
  '15e68b2b-c239-49eb-8008-4d581be4736a'::uuid,
  'https://soaajmlthzewgdqlcwuj.supabase.co/storage/v1/object/public/product-images/f7e8d9c0-1234-5678-9abc-def012345678/1759432563624-xgnkr.jpg',
  NULL,
  NULL,
  true,
  '2025-10-02T19:16:04.026144+00:00'::timestamptz,
  '2025-10-13T23:38:15.937439+00:00'::timestamptz
),
(
  '98051809-c9aa-45d7-8f00-2bb47e4b113a'::uuid,
  'f7e8d9c0-1234-5678-9abc-def012345678'::uuid,
  'Mesa Cascata - Prancha',
  '002',
  'Mesa cascata em prancha maciça de 3.0x1.0 peroba rosa',
  5500,
  18900,
  1,
  1,
  70.9,
  243.64,
  '5cb2234d-0d64-4e0a-beb3-5411208ec029'::uuid,
  'https://soaajmlthzewgdqlcwuj.supabase.co/storage/v1/object/public/product-images/f7e8d9c0-1234-5678-9abc-def012345678/1760098823704-ym8teo.jpg',
  'PROD-1760098756888-6fmvc2vg7',
  '2025-10-10T12:20:24.174+00:00'::timestamptz,
  true,
  '2025-10-10T12:20:23.068758+00:00'::timestamptz,
  '2025-10-10T12:20:23.068758+00:00'::timestamptz
)
ON CONFLICT (id) DO NOTHING;