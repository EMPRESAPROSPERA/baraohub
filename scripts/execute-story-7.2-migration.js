#!/usr/bin/env node
/**
 * Script para executar Story 7.2: Fix Product Variations Schema - ADD hub_company_id
 *
 * ⚠️ IMPORTANTE: Executar BACKUP do banco antes de rodar este script!
 *
 * Uso:
 * 1. Defina variáveis de ambiente:
 *    export SUPABASE_URL=https://soaajmlthzewgdqlcwuj.supabase.co
 *    export SUPABASE_SERVICE_KEY=<sua service key>
 *
 * 2. Execute:
 *    node scripts/execute-story-7.2-migration.js
 */

const fs = require('fs');
const path = require('path');

// Supabase credentials from environment
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://soaajmlthzewgdqlcwuj.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY;

if (!SUPABASE_KEY) {
  console.error('❌ ERRO: SUPABASE_SERVICE_KEY não definida');
  console.error('Defina: export SUPABASE_SERVICE_KEY=<sua-chave>');
  process.exit(1);
}

// Supabase client (usando apenas fetch, sem dependências externas)
async function executeSQL(sql) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/sql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': SUPABASE_KEY,
      'Authorization': `Bearer ${SUPABASE_KEY}`,
    },
    body: JSON.stringify({ query: sql }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`SQL Error (${response.status}): ${error}`);
  }

  return response.json();
}

// Lê e processa o arquivo de migração
async function runMigration() {
  const migrationFile = path.join(__dirname, '..', 'docs', 'migrations', '7.2-fix-product-variations-schema.sql');

  if (!fs.existsSync(migrationFile)) {
    console.error(`❌ ERRO: Arquivo não encontrado: ${migrationFile}`);
    process.exit(1);
  }

  const content = fs.readFileSync(migrationFile, 'utf-8');

  // Extrai os PASSOS (blocos de SQL entre comentários)
  const passos = content
    .split('-- PASSO')
    .slice(1)
    .map(bloco => {
      const lines = bloco.split('\n').filter(l => l && !l.startsWith('--'));
      return lines.join('\n').trim();
    })
    .filter(sql => sql.length > 0);

  console.log(`\n📋 Story 7.2 - Fix Product Variations Schema`);
  console.log(`🔗 URL: ${SUPABASE_URL}`);
  console.log(`📊 Total de PASSOS: ${passos.length}\n`);

  let successCount = 0;
  let errorCount = 0;

  for (let i = 0; i < passos.length; i++) {
    const stepNum = i + 1;
    const sql = passos[i];

    console.log(`\n⏳ PASSO ${stepNum}/${passos.length}...`);
    console.log(`   SQL: ${sql.substring(0, 60)}...`);

    try {
      const result = await executeSQL(sql);
      console.log(`   ✅ Sucesso`);
      if (result && result.length > 0) {
        console.log(`   📊 Resultado:`, JSON.stringify(result[0], null, 2).substring(0, 200));
      }
      successCount++;
    } catch (error) {
      console.error(`   ❌ ERRO: ${error.message}`);
      errorCount++;

      // Para em erro crítico
      if (stepNum <= 7) {
        console.error(`\n🛑 FALHA CRÍTICA no PASSO ${stepNum}. Abortando...`);
        console.error(`   Verifique o banco de dados e execute BACKUP antes de tentar novamente.\n`);
        process.exit(1);
      }
    }
  }

  console.log(`\n${'='.repeat(60)}`);
  console.log(`📊 RESULTADOS FINAIS`);
  console.log(`✅ Sucessos: ${successCount}/${passos.length}`);
  console.log(`❌ Erros: ${errorCount}/${passos.length}`);
  console.log(`${'='.repeat(60)}\n`);

  if (errorCount === 0) {
    console.log('🎉 Migration concluída com sucesso!');
    console.log('\n📝 Próximos passos:');
    console.log('   1. Atualizar schema.prisma com hub_company_id em product_variations');
    console.log('   2. Executar: npx prisma generate');
    console.log('   3. Executar testes: npm test');
    console.log('   4. Fazer commit da migração');
  } else {
    console.log('⚠️ Migration concluída com erros. Verifique os detalhes acima.');
    process.exit(1);
  }
}

// Executa a migração
runMigration().catch(error => {
  console.error(`\n❌ ERRO FATAL:`, error);
  process.exit(1);
});
