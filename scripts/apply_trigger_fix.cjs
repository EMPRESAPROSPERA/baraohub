const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config(); // Loads .env from current dir (backend)

async function main() {
    console.log('🔌 Connecting to database...');
    // DATABASE_URL should be in .env
    if (!process.env.DATABASE_URL) {
        console.error('❌ DATABASE_URL not found in environment!');
        process.exit(1);
    }

    const client = new Client({
        connectionString: process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false } // Required for Supabase transaction pooler sometimes, or valid certs
    });

    try {
        await client.connect();
        console.log('✅ Connected.');

        const migrationPath = path.join(__dirname, '../supabase/migrations/20260208000007_make_view_writable.sql');
        console.log(`📂 Reading migration file: ${migrationPath}`);

        if (!fs.existsSync(migrationPath)) {
            console.error('❌ Migration file not found!');
            process.exit(1);
        }

        const sql = fs.readFileSync(migrationPath, 'utf8');
        console.log('🚀 Applying migration...');

        await client.query(sql);
        console.log('✅ Migration applied successfully!');

    } catch (err) {
        console.error('❌ Error executing migration:', err);
        process.exit(1);
    } finally {
        await client.end();
    }
}

main();
