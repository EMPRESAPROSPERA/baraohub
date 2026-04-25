import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initPWA } from '@/core/utils/pwa';
import { OnScreenLogger } from '@/debug/OnScreenLogger';

const PUBLIC_AUTH_ROUTE_PATTERN = /^\/(auth(?:\/[^/]+)?|login|reset-password)\/?$/i;

console.log('[BOOT 01] main.tsx module loaded');

window.addEventListener('error', (event) => {
  console.error('[BOOT ERR] window.error', {
    message: event.message,
    filename: event.filename,
    lineno: event.lineno,
    colno: event.colno,
    stack: event.error instanceof Error ? event.error.stack : undefined,
  });
});

window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason;
  console.error('[BOOT ERR] window.unhandledrejection', {
    message: reason instanceof Error ? reason.message : String(reason),
    stack: reason instanceof Error ? reason.stack : undefined,
  });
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
