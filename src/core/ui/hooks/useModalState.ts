/**
 * useModalState - Simple modal state management hook
 *
 * Provides basic open/close/toggle functionality for any modal.
 * Replaces repetitive useState boilerplate across 13+ modules.
 *
 * @example
 * const { isOpen, open, close, toggle } = useModalState(false);
 * return (
 *   <>
 *     <button onClick={open}>Open</button>
 *     {isOpen && <Modal onClose={close} />}
 *   </>
 * );
 */

import { useState, useCallback } from 'react';

export interface ModalState {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
}

/**
 * Hook for managing simple modal open/close state
 * @param initialState Initial open state (default: false)
 * @returns Modal state object with open, close, toggle methods
 */
export function useModalState(initialState: boolean = false): ModalState {
  const [isOpen, setIsOpen] = useState(initialState);

  const open = useCallback(() => {
    setIsOpen(true);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
  }, []);

  const toggle = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  return {
    isOpen,
    open,
    close,
    toggle,
  };
}

export default useModalState;
