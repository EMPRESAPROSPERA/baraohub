import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface PreviewFrameProps {
  children: React.ReactNode;
  stylesheets?: string[]; // URLs de CSS (Bootstrap, Divi Style, etc.)
  title?: string;
  className?: string;
}

export const PreviewFrame: React.FC<PreviewFrameProps> = ({ 
  children, 
  stylesheets = [], 
  title = "Divi Visual Builder Preview",
  className 
}) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [mountNode, setMountNode] = useState<HTMLElement | null>(null);
  const [isReady, setIsReady] = useState(false);

  // 1. Inicialização do Iframe
  const handleLoad = () => {
    const iframe = iframeRef.current;
    if (!iframe || !iframe.contentDocument) return;

    const doc = iframe.contentDocument;
    const win = iframe.contentWindow;

    // Prepara o "Mount Point" para o React Portal
    // O Divi usa #et-fb-app ou #page-container, vamos imitar isso
    let container = doc.getElementById('et-builder-app-container');
    if (!container) {
      container = doc.createElement('div');
      container.id = 'et-builder-app-container';
      container.style.height = '100%'; // Garante altura total
      doc.body.appendChild(container);
      doc.body.style.margin = '0'; // Remove margens padrão do browser
    }
    
    setMountNode(container);
    setIsReady(true);

    // 2. Injeção de Estilos (Baseado no frontend-builder-preview.js)
    // Injeta os CSSs necessários dentro do <head> do iframe
    stylesheets.forEach(url => {
      const link = doc.createElement('link');
      link.rel = 'stylesheet';
      link.href = url;
      doc.head.appendChild(link);
    });

    // Injeta estilos base essenciais para o editor funcionar
    const baseStyle = doc.createElement('style');
    baseStyle.textContent = `
      * { box-sizing: border-box; }
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
      .et_pb_section { position: relative; } /* Necessário para os botões de inserção funcionarem */
    `;
    doc.head.appendChild(baseStyle);

    // 3. Listener de PostMessage (Compatibilidade com Divi)
    // Se precisarmos comunicar com scripts externos ou o sistema de preview antigo
    if (win) {
      win.addEventListener('message', (event) => {
        // Aqui processaríamos mensagens vindas do pai via postMessage
        // Ex: Atualizar configurações globais sem re-renderizar o React
        console.log('[Iframe] Received:', event.data);
      });
    }
  };

  // Função auxiliar para comunicação inversa (Iframe -> Pai) se necessário
  useEffect(() => {
    if (isReady && iframeRef.current?.contentWindow) {
      // Notifica o pai que o frame está pronto (útil para loaders)
      window.parent.postMessage({ type: 'PREVIEW_READY' }, window.location.origin);
    }
  }, [isReady]);

  return (
    <>
      <iframe
        ref={iframeRef}
        title={title}
        className={className}
        onLoad={handleLoad}
        style={{ 
          width: '100%', 
          height: '100%', 
          border: 'none', 
          backgroundColor: '#fff' 
        }}
        // srcDoc inicial vazio para garantir limpeza
        srcDoc='<!DOCTYPE html><html><head></head><body></body></html>'
      />
      {/* Mágica do Portal: Renderiza os children dentro do mountNode do Iframe */}
      {mountNode && createPortal(children, mountNode)}
    </>
  );
};
