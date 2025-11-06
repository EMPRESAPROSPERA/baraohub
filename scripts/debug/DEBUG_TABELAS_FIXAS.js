// ============================================================================
// DEBUG: Por que as tabelas estão fixas entre módulos?
// ============================================================================
// Execute no Console (F12) após trocar de módulo
// ============================================================================

(async () => {
  console.clear();
  console.log('═══════════════════════════════════════════════════════');
  console.log('🔍 DEBUG: Tabelas Fixas Entre Módulos');
  console.log('═══════════════════════════════════════════════════════\n');

  // 1. Verificar localStorage
  console.log('📦 1. VERIFICANDO LOCALSTORAGE:');
  console.log('─────────────────────────────────────────────────────');
  
  const keys = Object.keys(localStorage).filter(k => k.includes('baron-hub-module-verification'));
  
  console.log(`Total de caches: ${keys.length}\n`);
  
  keys.forEach(key => {
    try {
      const data = JSON.parse(localStorage.getItem(key));
      const moduleId = key.replace('baron-hub-module-verification-', '');
      
      console.log(`📋 ${moduleId}:`);
      console.log(`  Timestamp:`, new Date(data.timestamp).toLocaleString());
      console.log(`  Logs:`, data.logs?.length || 0);
      console.log(`  Tabelas encontradas:`, data.result?.tablesFound || []);
      console.log(`  Tabelas faltando:`, data.result?.tablesMissing || []);
      console.log('');
    } catch (e) {
      console.error(`❌ Erro ao parsear ${key}:`, e);
    }
  });

  // 2. Mostrar o que DEVERIA ser
  console.log('\n📋 2. CONFIGURAÇÃO CORRETA (coreModules.config.ts):');
  console.log('─────────────────────────────────────────────────────');
  console.log('base-system       → [\'profiles\', \'settings\']');
  console.log('access-control    → [\'module_access_rules\', \'access_levels\', \'user_roles\', \'audit_logs\']');
  console.log('multi-tenancy     → [\'hub_org_groups\', \'hub_companies\', \'hub_business_units\', \'hub_scope_sets\', \'hub_scope_set_members\', \'hub_module_tenant_configs\', \'hub_user_scope_assignments\']');

  // 3. Instruções
  console.log('\n📋 3. TESTE MANUAL:');
  console.log('─────────────────────────────────────────────────────');
  console.log('1. Vá em Sistema Base → Clique em "Verificar"');
  console.log('2. Copie os logs do Console');
  console.log('3. Vá em Multi-Tenancy → Clique em "Verificar"');
  console.log('4. Copie os logs do Console');
  console.log('5. Compare se as tabelas estão DIFERENTES');
  console.log('');
  console.log('Procure por:');
  console.log('  [VERIFY] 📊 Tabelas esperadas (X): [...]');
  console.log('  [VERIFY] 📊 RESULTADO FINAL DO MÓDULO:');
  console.log('    tablesFound: [...]');
  console.log('    tablesMissing: [...]');

  console.log('\n═══════════════════════════════════════════════════════');
  console.log('✅ Diagnóstico completo!');
  console.log('═══════════════════════════════════════════════════════');
})();

