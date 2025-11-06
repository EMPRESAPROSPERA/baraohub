import { registerSW } from 'virtual:pwa-register'

export function initPWA() {
  if (!('serviceWorker' in navigator)) return

  let updateAvailable = false;

  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      updateAvailable = true;
      console.log('🔄 Nova versão disponível, atualizando...');
      // Força reload imediato
      updateSW(true).then(() => {
        window.location.reload();
      });
    },
    onOfflineReady() {
      console.log('📱 App pronto para uso offline');
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      
      // Força verificação de updates a cada 30 segundos
      setInterval(() => {
        registration.update();
      }, 30000);
      
      // Listener agressivo para detectar novo SW
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;
        if (!newWorker) return;
        
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            updateAvailable = true;
            console.log('🔄 Nova versão instalada, recarregando...');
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
}
