const { Client } = require('pg');

const config = {
    connectionString: 'postgresql://postgres.soaajmlthzewgdqlcwuj:irKZuWCoW2LzJ6v5@aws-1-sa-east-1.pooler.supabase.com:5432/postgres',
    ssl: { rejectUnauthorized: false }
};

async function listAllSchemas() {
    const client = new Client(config);
    try {
        await client.connect();
        // Exclui schemas internos do postgres
        const query = `
      SELECT schema_name 
      FROM information_schema.schemata 
      WHERE schema_name NOT IN ('information_schema', 'pg_catalog', 'pg_toast')
      AND schema_name NOT LIKE 'pg_temp_%'
      AND schema_name NOT LIKE 'pg_toast_temp_%'
    `;
        const res = await client.query(query);
        const schemas = res.rows.map(r => r.schema_name);

        console.log('SCHEMAS FOUND:');
        console.log(JSON.stringify(schemas));
        await client.end();
    } catch (e) {
        console.error('Error:', e.message);
        process.exit(1);
    }
}

listAllSchemas();
