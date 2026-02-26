#!/usr/bin/env node
/**
 * Execute Story 7.2 via Backend API
 * Calls: POST /api/migrations/story-7-2
 */

const http = require('http');

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3000';
const API_ENDPOINT = '/api/migrations/story-7-2';
const HEALTH_ENDPOINT = '/health';
const MAX_RETRIES = 30;
const RETRY_DELAY = 1000; // ms

console.log('\n╔═════════════════════════════════════════════════════════════════╗');
console.log('║     Story 7.2 - Execute via Backend API                        ║');
console.log('╚═════════════════════════════════════════════════════════════════╝\n');

console.log(`🚀 Backend URL: ${BACKEND_URL}`);
console.log('⏳ Aguardando servidor Backend...\n');

/**
 * Health check
 */
async function checkHealth(retries = 0) {
  return new Promise((resolve) => {
    const urlObj = new URL(HEALTH_ENDPOINT, BACKEND_URL);
    const req = http.get(urlObj.toString(), (res) => {
      req.abort();
      if (res.statusCode === 200 || res.statusCode === 503) {
        resolve(true);
      } else {
        resolve(false);
      }
    });

    req.on('error', () => {
      if (retries < MAX_RETRIES) {
        console.log(`  Tentativa ${retries + 1}/${MAX_RETRIES}...`);
        setTimeout(() => {
          checkHealth(retries + 1).then(resolve);
        }, RETRY_DELAY);
      } else {
        console.log('\n❌ Backend não respondeu após 30 tentativas\n');
        console.log('🔧 Verifique se o backend está rodando:');
        console.log('   cd backend && npm run start:dev\n');
        process.exit(1);
      }
    });

    req.on('timeout', () => {
      req.abort();
      if (retries < MAX_RETRIES) {
        setTimeout(() => {
          checkHealth(retries + 1).then(resolve);
        }, RETRY_DELAY);
      }
    });

    req.setTimeout(2000);
  });
}

/**
 * Execute migration
 */
async function executeMigration() {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(API_ENDPOINT, BACKEND_URL);
    const payload = JSON.stringify({ confirmExecute: true });

    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port || 3000,
      path: urlObj.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
      },
    };

    const req = http.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve(parsed);
        } catch {
          resolve({ raw: data });
        }
      });
    });

    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

/**
 * Main
 */
async function main() {
  try {
    // Check health
    await checkHealth();
    console.log('✅ Backend está pronto!\n');

    // Execute migration
    console.log('📤 Enviando requisição para executar Story 7.2...\n');
    const result = await executeMigration();

    // Display result
    console.log(JSON.stringify(result, null, 2));

    console.log('\n✅ Requisição concluída!\n');

    // Exit code based on success
    process.exit(result.success ? 0 : 1);
  } catch (error) {
    console.error('\n❌ Erro ao executar:', error.message);
    process.exit(1);
  }
}

main();
