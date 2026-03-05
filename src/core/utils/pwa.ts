import { registerSW } from 'virtual:pwa-register'

export function initPWA() {
  if (!('serviceWorker' in navigator)) return

  // CRÍTICO: Limpar caches corrompidos ao inicializar
  const clearOldCaches = async () => {
    try {
      const cacheNames = await caches.keys();
      const oldCaches = cacheNames.filter(name => 
        name.includes('workbox') || 
        name.includes('precache') ||
        name.startsWith('supabase-')
      );
      
      await Promise.all(oldCaches.map(name => caches.delete(name)));
      // console.log('🧹 Caches antigos limpos:', oldCaches.length);
    } catch (error) {
      console.error('❌ Erro ao limpar caches:', error);
    }
  };

  // CRÍTICO: Desregistrar service workers antigos antes de registrar novo
  const unregisterOldSW = async () => {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      for (const registration of registrations) {
        await registration.unregister();
        // console.log('🗑️ Service worker antigo desregistrado');
      }
    } catch (error) {
      console.error('❌ Erro ao desregistrar SW:', error);
    }
  };

  // Executar limpeza antes de registrar novo SW
  Promise.all([clearOldCaches(), unregisterOldSW()]).then(() => {
    // console.log('✅ Limpeza completa, registrando novo service worker...');
    
    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        // console.log('🔄 Nova versão disponível, atualizando...');
        updateSW(true).then(() => {
          window.location.reload();
        });
      },
      onOfflineReady() {
        // console.log('📱 App pronto para uso offline');
      },
      onRegisteredSW(_swUrl, registration) {
        if (!registration) return;
        
        // Força skip waiting para substituir SW antigo imediatamente
        if (registration.waiting) {
          registration.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
        
        // Verificação de updates a cada 30 segundos
        setInterval(() => {
          registration.update();
        }, 30000);
        
        // Listener para detectar novo SW
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (!newWorker) return;
          
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              // console.log('🔄 Nova versão instalada, recarregando...');
              updateSW(true).then(() => {
                window.location.reload();
              });
            }
          });
        });
      }
    });

    // Verifica ao voltar para a aba
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        updateSW();
      }
    });

    // Força verificação ao carregar
    setTimeout(() => updateSW(), 1000);
  }).catch(error => {
    console.error('❌ Erro na inicialização do PWA:', error);
  });
}
