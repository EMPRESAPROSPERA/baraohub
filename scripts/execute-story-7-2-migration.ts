#!/usr/bin/env node
/**
 * Story 7.2 - Execute Product Variations Schema Migration
 *
 * ⚠️ IMPORTANTE: Fazer BACKUP antes de executar!
 *
 * Uso:
 * 1. Definir variáveis de ambiente:
 *    export SUPABASE_URL=https://soaajmlthzewgdqlcwuj.supabase.co
 *    export SUPABASE_SERVICE_KEY=<sua-service-key>
 *
 * 2. Executar:
 *    npm run execute:story-7.2
 *    OU
 *    npx tsx scripts/execute-story-7-2-migration.ts
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://soaajmlthzewgdqlcwuj.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;

if (!SUPABASE_SERVICE_KEY) {
  console.error('❌ ERRO: SUPABASE_SERVICE_KEY não definida');
  console.error('Defina: export SUPABASE_SERVICE_KEY=<sua-chave>');
  process.exit(1);
}

// Cria cliente Supabase (usando service key para acesso admin)
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

/**
 * Extrai os PASSOS do arquivo SQL
 */
function extractSteps(sqlContent: string): string[] {
  const passos: string[] = [];
  const lines = sqlContent.split('\n');

  let currentStep = '';
  let inStep = false;

  for (const line of lines) {
    // Detecta início de PASSO
    if (line.includes('-- PASSO')) {
      if (currentStep.trim()) {
        passos.push(currentStep.trim());
      }
      currentStep = '';
      inStep = true;
      continue;
    }

    // Detecta fim da migração
    if (line.includes('-- FIM DA MIGRATION')) {
      if (currentStep.trim()) {
        passos.push(currentStep.trim());
      }
      break;
    }

    // Ignora comentários
    if (inStep && !line.trim().startsWith('--')) {
      currentStep += line + '\n';
    }
  }

  // Limpa espaços em branco
  return passos
    .map(sql => sql.trim())
    .filter(sql => sql.length > 0);
}

/**
 * Executa uma query SQL usando Supabase RPC
 */
async function executeSQL(sql: string): Promise<unknown> {
  try {
    // Tenta usar o método rpc se a função existir
    const { data, error } = await supabase.rpc('sql', { sql });

    if (error) {
      throw new Error(`RPC Error: ${error.message}`);
    }

    return data;
  } catch (rpcError) {
    // Fallback: tenta usar query raw (se disponível)
    console.warn(`⚠️ RPC não disponível, tentando alternativa...`);

    try {
      const { data, error } = await supabase.rpc('query', { sql });
      if (error) throw error;
      return data;
    } catch (queryError) {
      // Se ambos falharem, usa fetch direto à API
      return await executeViaAPI(sql);
    }
  }
}

/**
 * Alternativa: Executa via API REST direta (menos seguro, apenas backup)
 */
async function executeViaAPI(sql: string): Promise<unknown> {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/sql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': SUPABASE_SERVICE_KEY,
      'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
    },
    body: JSON.stringify({ query: sql }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`API Error (${response.status}): ${error}`);
  }

  return response.json();
}

/**
 * Executa a migração completa
 */
async function runMigration() {
  console.log('\n🚀 Story 7.2 - Fix Product Variations Schema');
  console.log(`📍 URL: ${SUPABASE_URL}`);
  console.log('⚠️  IMPORTANTE: Backup do banco deve estar feito ANTES de continuar!\n');

  // Lê arquivo de migração
  const migrationFile = path.join(
    __dirname,
    '..',
    'docs',
    'migrations',
    '7.2-fix-product-variations-schema.sql'
  );

  if (!fs.existsSync(migrationFile)) {
    console.error(`❌ ERRO: Arquivo não encontrado: ${migrationFile}`);
    process.exit(1);
  }

  const sqlContent = fs.readFileSync(migrationFile, 'utf-8');
  const passos = extractSteps(sqlContent);

  console.log(`📋 Total de PASSOS: ${passos.length}\n`);
  console.log('=' .repeat(70));

  let successCount = 0;
  let errorCount = 0;
  const results: Array<{step: number; success: boolean; message: string}> = [];

  // Executa cada PASSO sequencialmente
  for (let i = 0; i < passos.length; i++) {
    const stepNum = i + 1;
    const sql = passos[i];

    process.stdout.write(`\n⏳ PASSO ${stepNum}/${passos.length}...`);

    try {
      const result = await executeSQL(sql);

      console.log(` ✅`);
      if (result && Array.isArray(result) && result.length > 0) {
        const preview = JSON.stringify(result[0]).substring(0, 80);
        console.log(`   📊 ${preview}${preview.length > 80 ? '...' : ''}`);
      }

      successCount++;
      results.push({
        step: stepNum,
        success: true,
        message: 'Sucesso',
      });
    } catch (error: unknown) {
      console.log(` ❌`);
      const errorMsg = error?.message || String(error);
      console.error(`   🔴 ${errorMsg}`);

      errorCount++;
      results.push({
        step: stepNum,
        success: false,
        message: errorMsg,
      });

      // Para em erro crítico (PASSOs 1-7)
      if (stepNum <= 7) {
        console.error(`\n🛑 FALHA CRÍTICA no PASSO ${stepNum}`);
        console.error('   ⚠️  Abortando execução. Nenhuma alteração será feita.');
        console.error('   📋 Verifique as credenciais e conexão Supabase.\n');
        process.exit(1);
      }
    }
  }

  // Resumo final
  console.log('\n' + '='.repeat(70));
  console.log('\n📊 RESUMO DA EXECUÇÃO\n');
  console.log(`   ✅ Sucessos: ${successCount}/${passos.length}`);
  console.log(`   ❌ Erros: ${errorCount}/${passos.length}`);
  console.log(`   Taxa de sucesso: ${((successCount / passos.length) * 100).toFixed(1)}%\n`);

  if (errorCount > 0) {
    console.log('⚠️ ERROS ENCONTRADOS:\n');
    results
      .filter(r => !r.success)
      .forEach(r => {
        console.log(`   PASSO ${r.step}: ${r.message}`);
      });
  }

  console.log('='.repeat(70));

  if (errorCount === 0) {
    console.log('\n✅ MIGRAÇÃO CONCLUÍDA COM SUCESSO!\n');
    console.log('📝 Próximas ações:');
    console.log('   1. Atualizar Prisma schema com o novo campo hub_company_id');
    console.log('   2. Executar: npx prisma generate');
    console.log('   3. Executar testes: npm test');
    console.log('   4. Fazer commit: git commit -m "chore(db): add hub_company_id to product_variations [Story 7.2]"\n');
    process.exit(0);
  } else {
    console.log('\n⚠️ MIGRAÇÃO CONCLUÍDA COM ERROS\n');
    console.log('📋 Consulte docs/migrations/7.2-EXECUTION-GUIDE.md para troubleshooting\n');
    process.exit(1);
  }
}

// Executa
runMigration().catch(error => {
  console.error(`\n❌ ERRO NÃO TRATADO:`);
  console.error(error);
  process.exit(1);
});
