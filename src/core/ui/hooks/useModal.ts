/**
 * Hook para gerenciamento de modais
 * Reduz duplicação de lógica de modal em componentes
 */

import { useState, useCallback } from 'react';

export interface UseModalOptions<T = any> {
  onOpen?: (data?: T) => void;
  onClose?: () => void;
  resetOnClose?: boolean;
}

export const useModal = <T = any>({ onOpen, onClose, resetOnClose = true }: UseModalOptions<T> = {}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [modalData, setModalData] = useState<T | null>(null);

  const openModal = useCallback((data?: T) => {
    setIsOpen(true);
    if (data !== undefined) {
      setModalData(data);
    }
    onOpen?.(data);
  }, [onOpen]);

  const closeModal = useCallback(() => {
    setIsOpen(false);
    onClose?.();
    
    if (resetOnClose) {
      setModalData(null);
    }
  }, [onClose, resetOnClose]);

  const toggleModal = useCallback(() => {
    if (isOpen) {
      closeModal();
    } else {
      openModal();
    }
  }, [isOpen, closeModal, openModal]);

  return {
    isOpen,
    modalData,
    openModal,
    closeModal,
    toggleModal,
    setModalData
  };
};