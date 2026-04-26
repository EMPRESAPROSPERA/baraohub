import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initPWA } from '@/core/utils/pwa';
import { OnScreenLogger } from '@/debug/OnScreenLogger';

const PUBLIC_AUTH_ROUTE_PATTERN = /^\/(auth(?:\/[^/]+)?|login|reset-password)\/?$/i;

console.log('[BOOT 01] main.tsx module loaded');

// Detecta falhas de carregamento de chunk JS/CSS — comuns após uma nova
// publicação invalidar hashes antigos cacheados pelo Service Worker.
// Em produção, isso costuma resultar em "tela branca" antes mesmo de o
// React montar (o ErrorBoundary só pega erros DENTRO do render). Aqui
// fazemos um auto-recovery global: limpa caches/SW e recarrega 1x.
const CHUNK_ERROR_PATTERNS = [
  'Failed to fetch dynamically imported module',
  'Importing a module script failed',
  'Loading chunk',
  'Loading CSS chunk',
  'error loading dynamically imported module',
];

const isChunkLoadMessage = (msg: string): boolean =>
  !!msg && CHUNK_ERROR_PATTERNS.some((p) => msg.includes(p));

const recoverFromStaleChunk = async (origin: string, msg: string) => {
  const RELOAD_KEY = 'app_chunk_reload_at';
  const now = Date.now();
  const last = Number(sessionStorage.getItem(RELOAD_KEY) || '0');
  // Evita loop: só auto-reload uma vez a cada 30s
  if (now - last < 30_000) {
    console.error(`[BOOT RECOVERY] chunk error de novo após reload (${origin}): ${msg}`);
    return;
  }
  sessionStorage.setItem(RELOAD_KEY, String(now));
  console.warn(`[BOOT RECOVERY] chunk obsoleto detectado (${origin}): ${msg} — limpando cache e recarregando`);
  try {
    if ('caches' in window) {
      const names = await caches.keys();
      await Promise.all(names.map((n) => caches.delete(n)));
    }
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
  } catch (e) {
    console.warn('[BOOT RECOVERY] falha ao limpar SW/caches', e);
  }
  window.location.reload();
};

window.addEventListener('error', (event) => {
  console.error('[BOOT ERR] window.error', {
    message: event.message,
    filename: event.filename,
    lineno: event.lineno,
    colno: event.colno,
    stack: event.error instanceof Error ? event.error.stack : undefined,
  });
  const msg = event.message || (event.error instanceof Error ? event.error.message : '');
  if (isChunkLoadMessage(msg)) {
    void recoverFromStaleChunk('error', msg);
  }
});

window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason;
  const msg = reason instanceof Error ? reason.message : String(reason);
  console.error('[BOOT ERR] window.unhandledrejection', {
    message: msg,
    stack: reason instanceof Error ? reason.stack : undefined,
  });
  if (isChunkLoadMessage(msg)) {
    void recoverFromStaleChunk('unhandledrejection', msg);
  }
});

console.log('[BOOT 02] main.tsx before createRoot');

const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';
const isPublicAuthRoute = PUBLIC_AUTH_ROUTE_PATTERN.test(currentPath);

if (!isPublicAuthRoute) {
  initPWA();
} else {
  console.log('[BOOT 02A] main.tsx skipping PWA init on public auth route', { currentPath });
}

const rootElement = document.getElementById('root');

if (!rootElement) {
  console.error('[BOOT ERR] #root element not found');
} else {
  console.log('[BOOT 03] main.tsx creating root');
  const root = createRoot(rootElement);
  console.log('[BOOT 04] main.tsx before render');
  // Debug overlay opcional via ?debug=1 — não afeta usuários normais
  const debugEnabled =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('debug') === '1';
  root.render(
    <>
      <App />
      {debugEnabled ? <OnScreenLogger /> : null}
    </>
  );
  console.log('[BOOT 05] main.tsx render called');
}

// Prefetch critical routes during idle time
const requestIdleCallback =
  window.requestIdleCallback ||
  function (cb: IdleRequestCallback) {
    const start = Date.now();
    return setTimeout(() => {
      cb({
        didTimeout: false,
        timeRemaining: () => Math.max(0, 50 - (Date.now() - start)),
      });
    }, 1);
  };

if (!isPublicAuthRoute) {
  // Prefetch real dos chunks JS das páginas críticas durante idle.
  // Faz o browser baixar os módulos lazy de fato, em vez de requisitar HTML.
  requestIdleCallback(() => {
    void import('@/modules/plataforma/home/_base/pages/Home');
    void import('@/modules/comercial/CommercialModuleFacade');
    void import('@/modules/operacional/estoque/nicho/madereira/pages/Estoque');
    void import('@/modules/financeiro/contas/pages/Financeiro');
  });
}
