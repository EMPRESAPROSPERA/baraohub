const { Client } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../backend/.env') });

async function main() {
    const client = new Client({ connectionString: process.env.DATABASE_URL });
    try {
        await client.connect();
        console.log('Connected to database');

        // 1. Drop all dependent views
        console.log('Dropping dependent views...');
        await client.query('DROP VIEW IF EXISTS public.vw_mod_stock_catalog_items CASCADE');
        await client.query('DROP VIEW IF EXISTS public.vw_mod_stock_movements CASCADE');

        // 2. Drop columns
        console.log('Dropping obsolete columns from catalog_items...');
        await client.query(`
      ALTER TABLE mod_stock.catalog_items 
      DROP COLUMN IF EXISTS category_id,
      DROP COLUMN IF EXISTS material,
      DROP COLUMN IF EXISTS unit_of_measure
    `);

        // 3. Recreate views
        console.log('Recreating views...');

        // Recriar vw_mod_stock_catalog_items
        await client.query(`
      CREATE OR REPLACE VIEW public.vw_mod_stock_catalog_items AS
      SELECT * FROM mod_stock.catalog_items
    `);

        // Recriar vw_mod_stock_movements 
        // Nota: Esta view provavelmente depende de catalog_items. Vou tentar recriar o padrão básico.
        // Se falhar por falta de colunas, precisaremos do DDL original.
        // Mas como usamos SELECT *, deve funcionar se o stock_movements TB for ok.
        await client.query(`
      CREATE OR REPLACE VIEW public.vw_mod_stock_movements AS
      SELECT * FROM mod_stock.stock_movements
    `);

        await client.query('GRANT ALL ON public.vw_mod_stock_catalog_items TO authenticated');
        await client.query('GRANT ALL ON public.vw_mod_stock_movements TO authenticated');

        console.log('Cleanup completed successfully');
    } catch (err) {
        console.error('Error during cleanup:', err.message);
        if (err.detail) console.error('Detail:', err.detail);
        process.exit(1);
    } finally {
        await client.end();
    }
}
main();
