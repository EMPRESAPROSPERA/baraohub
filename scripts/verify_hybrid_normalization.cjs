const { Client } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../backend/.env') });

async function main() {
    const client = new Client({ connectionString: process.env.DATABASE_URL });
    try {
        await client.connect();

        console.log('--- Verifying Normalization Data ---');

        // Check Categories Join
        const catJoin = await client.query(`
      SELECT ci.name, c.name as cat_name
      FROM mod_stock.catalog_item_categories cic
      JOIN mod_stock.catalog_items ci ON ci.id = cic.catalog_item_id
      JOIN mod_stock.categories c ON c.id = cic.category_id
      LIMIT 3
    `);
        console.log('\nCategories M2M Links:');
        console.table(catJoin.rows);

        // Check Materials Join
        const matJoin = await client.query(`
      SELECT ci.name, m.name as mat_name
      FROM mod_stock.catalog_item_materials cim
      JOIN mod_stock.catalog_items ci ON ci.id = cim.catalog_item_id
      JOIN mod_stock.materials m ON m.id = cim.material_id
      LIMIT 3
    `);
        console.log('\nMaterials M2M Links:');
        console.table(matJoin.rows);

        // Check Units Link
        const unitJoin = await client.query(`
      SELECT ci.name, u.label as unit_label, ci.uom_code
      FROM mod_stock.catalog_items ci
      JOIN core.units u ON u.code = ci.uom_code
      LIMIT 3
    `);
        console.log('\nUnits 1:N Links:');
        console.table(unitJoin.rows);

    } catch (err) {
        console.error(err);
    } finally {
        await client.end();
    }
}
main();
