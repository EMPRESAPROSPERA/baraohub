-- Add description column to quote_items for item notes used by RPC create_quote_with_items
ALTER TABLE public.quote_items
ADD COLUMN IF NOT EXISTS description TEXT;
