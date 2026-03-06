#!/usr/bin/env node
/**
 * Script para verificar quantos orçamentos existem no banco de dados
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Variáveis de ambiente não definidas');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkQuotations() {
  console.log('\n📊 Verificando orçamentos no banco de dados...\n');

  // Tentar diferentes nomes de tabela
  const tableNames = [
    'mod_comercial_orcamentos_propostas',
    'vw_mod_comercial_orcamentos_propostas',
    'vw_mod_comercial_orcamentos_itens',
  ];

  let allQuotations = null;
  let foundTableName = null;

  for (const tableName of tableNames) {
    console.log(`🔍 Tentando: ${tableName}...`);
    const { data, error } = await supabase
      .from(tableName)
      .select('*', { count: 'exact' });

    if (!error) {
      console.log(`✅ Encontrada! Registros: ${data?.length || 0}\n`);
      allQuotations = data;
      foundTableName = tableName;
      break;
    }
  }

  if (!allQuotations || allQuotations.length === 0) {
    console.log('\n⚠️  Nenhum orçamento encontrado no banco de dados!');
    if (foundTableName) {
      console.log(`   Tabela encontrada: ${foundTableName} (mas está vazia)\n`);
    } else {
      console.log('   Nenhuma tabela de orçamentos encontrada\n');
    }
    process.exit(0);
  }

  console.log(`✅ Total de orçamentos: ${allQuotations.length}\n`);
  console.log('📋 Primeiros 10 orçamentos:');

  allQuotations.slice(0, 10).forEach((q, idx) => {
    const type = q.quote_type || 'unknown';
    const status = q.status || 'unknown';
    const customer = q.customer_name || 'Sem nome';
    const id = q.id ? q.id.substring(0, 8) : 'N/A';
    console.log(`  ${idx + 1}. [${id}] ${customer} - ${type} (${status})`);
  });
  console.log();
}

checkQuotations().catch(err => {
  console.error('❌ Erro:', err.message);
  process.exit(1);
});
