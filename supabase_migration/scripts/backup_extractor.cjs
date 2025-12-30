const fs = require('fs');
const path = require('path');
const https = require('https');

const SUPABASE_URL = 'soaajmlthzewgdqlcwuj.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNvYWFqbWx0aHpld2dkcWxjd3VqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTcxNzEwNTUsImV4cCI6MjA3Mjc0NzA1NX0.QTTgyLaTAm-qm4wZerRSN9cKEhGRw9iasLQEd8uuQT8';

const TABLES = [
    { name: 'profiles', orderBy: 'id' },
    { name: 'companies', orderBy: 'id' },
    { name: 'mod_comercial_atendimento_whatsapp_instances', fileName: 'instances', orderBy: 'id' },
    { name: 'mod_comercial_clientes', fileName: 'clientes', orderBy: 'id' },
    { name: 'mod_comercial_orcamentos_propostas', fileName: 'orcamentos', orderBy: 'id' },
    { name: 'mod_comercial_atendimento_chat_conversations', fileName: 'conversations', orderBy: 'id' },
    { name: 'mod_comercial_atendimento_chat_conversations_messages', fileName: 'messages', orderBy: 'created_at', isLarge: true },
    { name: 'mod_comercial_atendimento_whatsapp_contacts_history', fileName: 'whatsapp_contacts_history', orderBy: 'id', isLarge: true },
    { name: 'audit_logs', fileName: 'audit_logs', orderBy: 'created_at', isLarge: true },
    { name: 'core_audit_logs', fileName: 'core_audit_logs', orderBy: 'created_at', isLarge: true },
    { name: 'mod_comercial_atendimento_whatsapp_contacts', fileName: 'whatsapp_contacts', orderBy: 'id' }
];

function fetchTableData(table, offset = 0, limit = 1000) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: SUPABASE_URL,
            path: `/rest/v1/${table.name}?select=*&order=${table.orderBy}.asc&offset=${offset}&limit=${limit}`,
            method: 'GET',
            headers: {
                'apikey': SUPABASE_ANON_KEY,
                'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
            }
        };

        console.log(`  Fetching ${table.name} offset ${offset}...`);

        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => { data += chunk; });
            res.on('end', () => {
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    try {
                        resolve(JSON.parse(data));
                    } catch (e) {
                        reject(new Error('Failed to parse JSON'));
                    }
                } else {
                    reject(new Error(`HTTP ${res.statusCode}: ${data}`));
                }
            });
        });

        req.on('error', (err) => {
            console.error(`  Network error for ${table.name}:`, err.message);
            reject(err);
        });
        req.end();
    });
}

async function run() {
    const dumpDir = path.resolve(__dirname, '../dumps');
    if (!fs.existsSync(dumpDir)) fs.mkdirSync(dumpDir, { recursive: true });

    for (const table of TABLES) {
        console.log(`Extracting table: ${table.name}...`);
        let allData = [];
        let offset = 0;
        let hasMore = true;
        let batchCount = 1;

        while (hasMore) {
            try {
                if (table.isLarge) {
                    const fileName = `data_${table.fileName}_part${batchCount}.json`;
                    const filePath = path.join(dumpDir, fileName);
                    if (fs.existsSync(filePath)) {
                        console.log(`  Skipping batch ${batchCount} (already exists: ${fileName})`);
                        offset += 1000; // Assume batch of 1000
                        batchCount++;
                        continue;
                    }
                }

                const data = await fetchTableData(table, offset);
                if (!data || !Array.isArray(data) || data.length === 0) {
                    console.log(`  No more data for ${table.name} at offset ${offset}. (Received: ${JSON.stringify(data)})`);
                    hasMore = false;
                } else {
                    if (table.isLarge) {
                        const fileName = `data_${table.fileName}_part${batchCount}.json`;
                        fs.writeFileSync(path.join(dumpDir, fileName), JSON.stringify(data, null, 2));
                        console.log(`  Saved batch ${batchCount} (${data.length} records) to ${fileName}`);
                        batchCount++;
                    } else {
                        allData = allData.concat(data);
                    }
                    offset += data.length;
                    if (data.length < 1000) {
                        console.log(`  Reached end of ${table.name} (last batch size: ${data.length})`);
                        hasMore = false;
                    }
                    // Small delay to prevent rate limit
                    await new Promise(r => setTimeout(r, 200));
                }
            } catch (err) {
                console.error(`  Critical error in ${table.name} at offset ${offset}:`, err.message);
                hasMore = false;
            }
        }

        if (!table.isLarge && allData.length > 0) {
            const fileName = `data_${table.fileName || table.name}.json`;
            fs.writeFileSync(path.join(dumpDir, fileName), JSON.stringify(allData, null, 2));
            console.log(`  Saved total ${allData.length} records to ${fileName}`);
        }
    }
    console.log('Backup extraction complete.');
}

run();
