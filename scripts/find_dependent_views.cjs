const { Client } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../backend/.env') });

async function main() {
    const client = new Client({ connectionString: process.env.DATABASE_URL });
    try {
        await client.connect();
        const res = await client.query(`
      SELECT DISTINCT 
          v.schemaname, 
          v.viewname
      FROM pg_views v
      WHERE v.definition LIKE '%catalog_items%';
    `);
        console.log('Dependent views:');
        console.table(res.rows);
    } catch (err) {
        console.error(err);
    } finally {
        await client.end();
    }
}
main();
