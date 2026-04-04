import { registerSW } from 'virtual:pwa-register'

const PWA_RESET_VERSION = '2026-04-04-finance-dashboard-reset-v1'
const PWA_RESET_KEY = '__barao_hub_pwa_reset_version__'

export function initPWA() {
  if (!('serviceWorker' in navigator)) return

  const clearAllCaches = async () => {
    try {
      const cacheNames = await caches.keys()
      await Promise.all(cacheNames.map((name) => caches.delete(name)))
      return cacheNames.length
    } catch (error) {
      console.error('❌ Erro ao limpar caches:', error)
      return 0
    }
  }

  const unregisterAllSW = async () => {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations()
      await Promise.all(registrations.map((registration) => registration.unregister()))
      return registrations.length
    } catch (error) {
      console.error('❌ Erro ao desregistrar SW:', error)
      return 0
    }
  }

  const hasResetVersion = () => {
    try {
      return window.localStorage.getItem(PWA_RESET_KEY) === PWA_RESET_VERSION
    } catch {
      return false
    }
  }

  const markResetVersion = () => {
    try {
      window.localStorage.setItem(PWA_RESET_KEY, PWA_RESET_VERSION)
    } catch {
      // ignora storage indisponível
    }
  }

  const registerFreshSW = () => {
    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        updateSW(true).then(() => {
          window.location.reload()
        })
      },
      onOfflineReady() {},
      onRegisteredSW(_swUrl, registration) {
        if (!registration) return

        if (registration.waiting) {
          registration.waiting.postMessage({ type: 'SKIP_WAITING' })
        }

        setInterval(() => {
          registration.update()
        }, 30000)

        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing
          if (!newWorker) return

          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              updateSW(true).then(() => {
                window.location.reload()
              })
            }
          })
        })
      }
    })

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        updateSW()
      }
    })

    setTimeout(() => updateSW(), 1000)
  }

  const bootstrapPWA = async () => {
    if (!hasResetVersion()) {
      const [deletedCaches, removedRegistrations] = await Promise.all([
        clearAllCaches(),
        unregisterAllSW()
      ])

      markResetVersion()

      if (deletedCaches > 0 || removedRegistrations > 0) {
        window.location.reload()
        return
      }
    }

    registerFreshSW()
  }

  void bootstrapPWA().catch((error) => {
    console.error('❌ Erro na inicialização do PWA:', error)
  })
}
