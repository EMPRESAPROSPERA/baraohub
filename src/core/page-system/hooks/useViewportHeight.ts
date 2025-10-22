import { useEffect, useState } from 'react';

/**
 * Hook para calcular altura disponível da viewport
 * Considera header do layout e outros elementos fixos
 */
export function useViewportHeight() {
  const [availableHeight, setAvailableHeight] = useState<string>('100vh');

  useEffect(() => {
    const calculateHeight = () => {
      // Altura total da viewport
      const viewportHeight = window.innerHeight;
      
      // Desconta a altura do header principal do layout (h-16 + mt-2 + mb-2)
      // e adiciona espaço para margem bottom do PageContainer (igual às margens do header)
      const layoutHeaderHeight = 80; // 64px (h-16) + 8px (mt-2) + 8px (mb-2)
      const pageContainerMarginBottom = 8; // 8px (mb-2, igual às margens do header)
      
      // Calcula altura disponível
      const available = viewportHeight - layoutHeaderHeight - pageContainerMarginBottom;
      
      setAvailableHeight(`${available}px`);
    };

    // Calcula na inicialização
    calculateHeight();
    
    // Recalcula no resize
    window.addEventListener('resize', calculateHeight);
    
    return () => {
      window.removeEventListener('resize', calculateHeight);
    };
  }, []);

  return availableHeight;
}

