const { Client } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../backend/.env') });

async function main() {
    const client = new Client({
        connectionString: process.env.DATABASE_URL
    });

    try {
        await client.connect();
        console.log('Connected to database');

        // 1. Drop existing view that might depend on the column (due to SELECT *)
        console.log('Dropping view vw_mod_stock_catalog_items...');
        await client.query('DROP VIEW IF EXISTS public.vw_mod_stock_catalog_items CASCADE');

        // 2. Drop the column
        console.log('Dropping column tags from catalog_items...');
        await client.query('ALTER TABLE mod_stock.catalog_items DROP COLUMN IF EXISTS tags');

        // 3. Recreate the view
        // Note: Since we are in 3layer/Gold Standard, the view should select from mod_stock.catalog_items
        console.log('Recreating view vw_mod_stock_catalog_items...');
        await client.query(`
      CREATE OR REPLACE VIEW public.vw_mod_stock_catalog_items AS
      SELECT * FROM mod_stock.catalog_items
    `);

        // 4. Regrant permissions
        await client.query('GRANT ALL ON public.vw_mod_stock_catalog_items TO authenticated');

        console.log('Cleanup completed successfully');
    } catch (err) {
        console.error('Error during cleanup:', err);
        process.exit(1);
    } finally {
        await client.end();
    }
}

main();
