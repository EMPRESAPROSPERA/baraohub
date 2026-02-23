import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "@/core/ui/design-tokens/design-tokens.css";
import { reportWebVitals, requestIdleCallback } from "@/core/utils/performance";
import { initPWA } from "@/core/utils/pwa";

// OTIMIZAÇÃO FASE 3: Monitorar Web Vitals em produção
if (import.meta.env.PROD) {
  reportWebVitals();
}

// PWA: garantir atualização automática ao publicar novas versões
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

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
