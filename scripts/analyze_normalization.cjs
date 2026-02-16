const { Client } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../backend/.env') });

async function main() {
    const client = new Client({ connectionString: process.env.DATABASE_URL });
    try {
        await client.connect();

        // 1. Check Units structure
        const unitsRes = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_schema = 'core' AND table_name = 'units'
    `);
        console.log('--- Units Table Structure ---');
        console.table(unitsRes.rows);

        // 2. Check current Catalog values
        const catalogRes = await client.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(category_id) as with_category,
        COUNT(species_id) as with_species,
        COUNT(material) as with_material_text,
        COUNT(unit_of_measure) as with_uom_text
      FROM mod_stock.catalog_items
    `);
        console.log('--- Catalog Normalization Status ---');
        console.table(catalogRes.rows);

        // 3. Sample values
        const samples = await client.query(`
      SELECT DISTINCT unit_of_measure, material 
      FROM mod_stock.catalog_items 
      LIMIT 10
    `);
        console.log('--- Sample Values ---');
        console.table(samples.rows);

    } catch (err) {
        console.error(err);
    } finally {
        await client.end();
    }
}
main();
