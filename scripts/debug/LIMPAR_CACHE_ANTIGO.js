// ============================================================================
// LIMPAR CACHE ANTIGO (Execute no Console do Navegador - F12)
// ============================================================================
// 
// Remove todos os caches antigos que podem estar corrompidos
// ============================================================================

(async () => {
  console.log('🗑️ LIMPANDO CACHE ANTIGO...\n');

  // Listar todas as keys do localStorage
  const keys = Object.keys(localStorage);
  console.log(`📋 Total de items no localStorage: ${keys.length}`);

  // Filtrar keys de verificação
  const verificationKeys = keys.filter(k => k.includes('baron-hub-module-verification') || k.includes('baron-hub-db-verification'));
  
  console.log(`🔍 Encontradas ${verificationKeys.length} keys de verificação:`);
  verificationKeys.forEach(k => console.log(`  - ${k}`));

  // Remover todas
  console.log(`\n🗑️ Removendo...`);
  verificationKeys.forEach(k => {
    localStorage.removeItem(k);
    console.log(`  ✅ Removido: ${k}`);
  });

  console.log(`\n✅ Cache limpo! ${verificationKeys.length} item(s) removido(s)`);
  console.log(`\n🔄 Recarregando página...`);
  
  setTimeout(() => {
    location.reload();
  }, 1000);
})();

