/**
 * Hook seguro para usar useSidebar
 * Retorna estado padrão se não estiver dentro do SidebarProvider
 */

import { useSidebar } from "@/core/ui/library/sidebar";

export function useSidebarSafe() {
  try {
    // Tentar usar o hook normalmente
    return useSidebar();
  } catch (error) {
    // Se falhar (fora do provider), retornar estado padrão
    console.debug('[useSidebarSafe] Usando fora do SidebarProvider - retornando estado padrão');
    
    // Retornar estado mock que corresponde à interface do useSidebar
    return {
      open: false,
      setOpen: () => {},
      openMobile: false,
      setOpenMobile: () => {},
      isMobile: false,
      state: 'collapsed' as const,
      toggleSidebar: () => {},
    };
  }
}

