// ============================================================================
// LIMPAR CACHE APÓS RENOMEAÇÃO DAS TABELAS CORE
// ============================================================================
// Execute no Console (F12) APÓS executar MIGRATION_RENAME_CORE_TABLES.sql
// ============================================================================

(async () => {
  console.clear();
  console.log('%c🧹 LIMPANDO CACHE APÓS RENOMEAÇÃO', 'font-size: 20px; font-weight: bold; color: #4CAF50;');
  console.log('\n');
  
  // 1. Listar cache atual
  console.log('%c1️⃣ Cache atual:', 'font-weight: bold; color: #2196F3;');
  const keys = Object.keys(localStorage).filter(k => k.includes('baron-hub'));
  keys.forEach(k => {
    const value = localStorage.getItem(k);
    try {
      const parsed = JSON.parse(value);
      console.log(`   📦 ${k}:`, {
        tabelas: parsed.result?.tablesFound || parsed.tablesFound || 'N/A',
        timestamp: parsed.timestamp ? new Date(parsed.timestamp).toLocaleString() : 'N/A'
      });
    } catch {
      console.log(`   📦 ${k}: (não é JSON)`);
    }
  });
  console.log(`   Total: ${keys.length} item(ns)\n`);
  
  // 2. Remover TODOS os caches
  console.log('%c2️⃣ Removendo cache...', 'font-weight: bold; color: #FF9800;');
  keys.forEach(k => localStorage.removeItem(k));
  console.log(`   ✅ ${keys.length} cache(s) removido(s)\n`);
  
  // 3. Verificar que foi removido
  const remaining = Object.keys(localStorage).filter(k => k.includes('baron-hub'));
  if (remaining.length > 0) {
    console.log('%c⚠️ Ainda restam caches!', 'font-weight: bold; color: #F44336;');
    console.log(remaining);
  } else {
    console.log('%c✅ Cache completamente limpo!', 'font-weight: bold; color: #4CAF50;');
  }
  
  console.log('\n');
  console.log('%c3️⃣ PRÓXIMOS PASSOS:', 'font-weight: bold; color: #9C27B0;');
  console.log('   1. Página será recarregada em 3 segundos');
  console.log('   2. Vá em: /configuracoes/instalacao');
  console.log('   3. Selecione: Core → Sistema Base');
  console.log('   4. Clique em: "Verificar"');
  console.log('   5. Deve mostrar tabelas core_profiles, core_settings, etc\n');
  
  console.log('%c🎯 O QUE DEVE APARECER:', 'font-weight: bold; color: #E91E63;');
  console.log('   ✅ core_profiles');
  console.log('   ✅ core_settings');
  console.log('   ✅ Verificação completa (RLS, Índices, Triggers, etc)\n');
  
  // 4. Recarregar página
  console.log('%c⏳ Recarregando em 3 segundos...', 'font-weight: bold; color: #607D8B;');
  
  setTimeout(() => {
    location.reload();
  }, 3000);
})();


