-- Migration: Enable Realtime for Stock Movements
-- Description: Adds mod_stock.stock_movements to the supabase_realtime publication.

BEGIN;

-- Check if table is already in a publication (unlikely given previous check)
-- But we can safely try to add it. 
-- Note: 'ALTER PUBLICATION ... ADD TABLE' might fail if it already exists, so we check first.

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' 
        AND schemaname = 'mod_stock' 
        AND tablename = 'stock_movements'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE mod_stock.stock_movements;
    END IF;
END $$;

COMMIT;
