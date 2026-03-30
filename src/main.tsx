import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "@/core/ui/design-tokens/design-tokens.css";

const App = () => <div id="iso-app-import-ok">ISO APP IMPORT OK</div>;

const reportWebVitals = () => {
  console.log("[ISO A] reportWebVitals stub");
};

const requestIdleCallback =
  window.requestIdleCallback ||
  function (cb: IdleRequestCallback) {
    console.log("[ISO A] requestIdleCallback stub");
    const start = Date.now();
    return setTimeout(() => {
      cb({
        didTimeout: false,
        timeRemaining: () => Math.max(0, 50 - (Date.now() - start)),
      });
    }, 1);
  };

const initPWA = () => {
  console.log("[ISO A] initPWA stub");
};

console.log("[BOOT 01] main.tsx module loaded");

window.addEventListener("error", (event) => {
  console.error("[BOOT ERR] window.error", {
    message: event.message,
    filename: event.filename,
    lineno: event.lineno,
    colno: event.colno,
    stack: event.error instanceof Error ? event.error.stack : undefined,
  });
});

window.addEventListener("unhandledrejection", (event) => {
  const reason = event.reason;
  console.error("[BOOT ERR] window.unhandledrejection", {
    message: reason instanceof Error ? reason.message : String(reason),
    stack: reason instanceof Error ? reason.stack : undefined,
    reason,
  });
});

// OTIMIZAÇÃO FASE 3: Monitorar Web Vitals em produção
if (import.meta.env.PROD) {
  reportWebVitals();
}

// PWA: garantir atualização automática ao publicar novas versões
console.log("[BOOT 02] main.tsx before initPWA");
initPWA();

// OTIMIZAÇÃO FASE 3: Prefetch de rotas críticas
requestIdleCallback(() => {
  const criticalRoutes = ['/home', '/comercial', '/estoque', '/financeiro'];
  criticalRoutes.forEach(route => {
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = route;
    document.head.appendChild(link);
  });
});

const rootElement = document.getElementById("root");
console.log("[BOOT 03] main.tsx before createRoot", {
  hasRootElement: Boolean(rootElement),
});

const root = createRoot(rootElement!);

console.log("[BOOT 04] main.tsx before render");
root.render(
  <StrictMode>
    <App />
  </StrictMode>
);
