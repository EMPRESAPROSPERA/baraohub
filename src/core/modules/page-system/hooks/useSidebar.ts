import { useCallback, useState } from 'react';
import type { UseSidebarReturn } from '../types';

/**
 * Hook para gerenciar o estado de um sidebar
 * Fornece funções para abrir, fechar e alternar o sidebar
 */
export const useSidebar = (initialState: boolean = false): UseSidebarReturn => {
  const [isOpen, setIsOpen] = useState(initialState);

  const open = useCallback(() => {
    setIsOpen(true);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
  }, []);

  const toggle = useCallback(() => {
    setIsOpen(prev => !prev);
  }, []);

  const setOpen = useCallback((open: boolean) => {
    setIsOpen(open);
  }, []);

  return {
    isOpen,
    open,
    close,
    toggle,
    setOpen
  };
};

