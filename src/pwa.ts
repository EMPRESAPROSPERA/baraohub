import { registerSW } from 'virtual:pwa-register'

export function initPWA() {
  if (!('serviceWorker' in navigator)) return

  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      // Atualiza o SW e recarrega automaticamente para evitar versão antiga em cache
      updateSW(true)
      try { window.location.reload() } catch {}
    },
    onOfflineReady() {
      // App pronto para uso offline (opcional)
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return
      // Força atualização quando detectado novo SW
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing
        if (!newWorker) return
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            updateSW(true)
            try { window.location.reload() } catch {}
          }
        })
      })
    }
  })

  // Verifica periodicamente e ao voltar ao foco
  const check = () => { try { updateSW() } catch {} }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') check()
  })
  setInterval(check, 60_000)
}
