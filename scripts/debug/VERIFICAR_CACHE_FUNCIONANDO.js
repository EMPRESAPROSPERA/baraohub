// ============================================================================
// VERIFICAR SE CACHE ESTÁ FUNCIONANDO
// ============================================================================
// Execute no Console APÓS verificar um módulo
// ============================================================================

(async () => {
  console.clear();
  console.log('═══════════════════════════════════════════════════════');
  console.log('🔍 VERIFICAR CACHE DO LOCALSTORAGE');
  console.log('═══════════════════════════════════════════════════════\n');

  // Listar TODOS os caches
  const allKeys = Object.keys(localStorage).filter(k => k.includes('baron-hub'));
  
  console.log(`📦 Total de keys baron-hub: ${allKeys.length}\n`);
  
  allKeys.forEach(key => {
    try {
      const value = localStorage.getItem(key);
      const data = JSON.parse(value);
      
      console.log(`\n📋 ${key}:`);
      
      if (key.includes('module-verification')) {
        // Cache de módulo
        console.log('  Timestamp:', new Date(data.timestamp).toLocaleString());
        console.log('  Idade:', Math.round((Date.now() - data.timestamp) / 1000), 'segundos');
        console.log('  Logs:', data.logs?.length || 0);
        
        if (data.result) {
          console.log('  Verificação:');
          console.log('    isInstalled:', data.result.isInstalled);
          console.log('    tablesFound:', data.result.tablesFound);
          console.log('    tablesMissing:', data.result.tablesMissing);
        }
      } else {
        console.log('  Valor:', typeof data === 'object' ? JSON.stringify(data).substring(0, 100) + '...' : data);
      }
    } catch (e) {
      console.log('  ❌ Erro ao parsear');
    }
  });

  console.log('\n═══════════════════════════════════════════════════════');
  console.log('📋 INSTRUÇÕES:');
  console.log('═══════════════════════════════════════════════════════');
  console.log('1. Verifique Sistema Base');
  console.log('2. Execute este script novamente');
  console.log('3. Veja se "baron-hub-module-verification-base-system" aparece');
  console.log('4. Vá para Multi-Tenancy');
  console.log('5. Verifique Multi-Tenancy');
  console.log('6. Execute este script novamente');
  console.log('7. Veja se "baron-hub-module-verification-multi-tenancy" aparece');
  console.log('8. VOLTE para Sistema Base (SEM verificar)');
  console.log('9. Veja se os dados anteriores aparecem na tela');
  console.log('\n✅ Me envie a saída COMPLETA deste script após cada verificação!');
})();

