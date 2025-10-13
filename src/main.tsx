import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Prefetch critical routes for better performance
if ('requestIdleCallback' in window) {
  requestIdleCallback(() => {
    // Prefetch common routes
    const criticalRoutes = ['/dashboard', '/comercial-new', '/financeiro'];
    criticalRoutes.forEach(route => {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = route;
      document.head.appendChild(link);
    });
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
