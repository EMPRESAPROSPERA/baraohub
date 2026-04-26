import { registerSW } from 'virtual:pwa-register'

const PWA_RESET_VERSION = '2026-04-06-logo-pwa-definitive-v5'
const PWA_RESET_KEY = '__barao_hub_pwa_reset_version__'

export function initPWA() {
  if (!('serviceWorker' in navigator)) return

  // [PWA GUARD] Desabilitar Service Worker em iframes e em hosts de preview do Lovable.
  // Service workers dentro do preview iframe interceptam navegações do React Router
  // (causa de "navigate() chamado mas a URL não muda"), além de servirem builds stale.
  // Quando detectado preview/iframe: desregistra qualquer SW existente, limpa caches,
  // e ABORTA antes de registrar um novo SW.
  // Em produção (app.grupobarao.com.br fora de iframe) o SW segue funcionando normal.
  const isInIframe = (() => {
    try {
      return window.self !== window.top
    } catch {
      return true
    }
  })()

  const hostname = window.location.hostname
  const isPreviewHost =
    hostname.includes('id-preview--') ||
    hostname.includes('lovableproject.com')

  if (isInIframe || isPreviewHost) {
    console.log('[PWA] Preview/iframe detectado — desregistrando service workers e abortando init', {
      isInIframe,
      isPreviewHost,
      hostname,
    })
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => registrations.forEach((r) => r.unregister()))
      .catch(() => {})
    try {
      caches
        .keys()
        .then((names) => names.forEach((n) => caches.delete(n)))
        .catch(() => {})
    } catch {
      // ignora
    }
    return
  }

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
