const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../backend/.env') });

async function main() {
    const sql = fs.readFileSync(path.join(__dirname, '../supabase/migrations/20260206000004_normalize_catalog_tags.sql'), 'utf8');

    const client = new Client({
        connectionString: process.env.DATABASE_URL
    });

    try {
        await client.connect();
        console.log('Connected to database');
        await client.query(sql);
        console.log('Migration executed successfully');
    } catch (err) {
        console.error('Error executing migration:', err);
        process.exit(1);
    } finally {
        await client.end();
    }
}

main();
