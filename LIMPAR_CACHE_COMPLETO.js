/**
 * ═══════════════════════════════════════════════════════════════════════════
 * SCRIPT DEFINITIVO - LIMPAR TODO O CACHE
 * ═══════════════════════════════════════════════════════════════════════════
 * 
 * Cole este código no Console do Browser (F12 → Console) e pressione Enter
 * 
 * Limpa:
 * 1. localStorage
 * 2. sessionStorage
 * 3. IndexedDB
 * 4. Service Workers
 * 5. Cache API
 * 6. Cookies (opcional)
 * 
 * Depois recarrega a página forçando nova versão do Vite
 * ═══════════════════════════════════════════════════════════════════════════
 */

(async () => {
  console.log('🧹 Iniciando limpeza COMPLETA de cache...\n');
  
  try {
    // 1. localStorage
    console.log('1️⃣ Limpando localStorage...');
    const localStorageKeys = Object.keys(localStorage);
    localStorage.clear();
    console.log(`✅ ${localStorageKeys.length} itens removidos do localStorage\n`);
    
    // 2. sessionStorage
    console.log('2️⃣ Limpando sessionStorage...');
    const sessionStorageKeys = Object.keys(sessionStorage);
    sessionStorage.clear();
    console.log(`✅ ${sessionStorageKeys.length} itens removidos do sessionStorage\n`);
    
    // 3. IndexedDB
    console.log('3️⃣ Limpando IndexedDB...');
    if ('indexedDB' in window) {
      const dbs = await indexedDB.databases();
      for (const db of dbs) {
        if (db.name) {
          indexedDB.deleteDatabase(db.name);
          console.log(`  ✅ Database "${db.name}" deletado`);
        }
      }
    }
    console.log();
    
    // 4. Service Workers
    console.log('4️⃣ Desregistrando Service Workers...');
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      for (const registration of registrations) {
        await registration.unregister();
        console.log(`  ✅ Service Worker desregistrado`);
      }
    }
    console.log();
    
    // 5. Cache API
    console.log('5️⃣ Limpando Cache API...');
    if ('caches' in window) {
      const cacheNames = await caches.keys();
      for (const cacheName of cacheNames) {
        await caches.delete(cacheName);
        console.log(`  ✅ Cache "${cacheName}" deletado`);
      }
    }
    console.log();
    
    console.log('═══════════════════════════════════════════════════════════════');
    console.log('✅ LIMPEZA COMPLETA CONCLUÍDA!');
    console.log('═══════════════════════════════════════════════════════════════');
    console.log('\n🔄 Recarregando página em 2 segundos...\n');
    
    setTimeout(() => {
      // Recarregar forçando nova versão (timestamp único)
      window.location.href = window.location.origin + '/auth?_cache_bust=' + Date.now();
    }, 2000);
    
  } catch (error) {
    console.error('❌ Erro durante limpeza:', error);
    console.log('\n⚠️ Tente fazer hard refresh manualmente:');
    console.log('   Windows: Ctrl + Shift + R');
    console.log('   Mac: Cmd + Shift + R');
  }
})();


















