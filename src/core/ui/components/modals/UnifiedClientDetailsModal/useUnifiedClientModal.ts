/**
 * useUnifiedClientModal Hook
 *
 * Simplifies state management for UnifiedClientDetailsModal across modules.
 * Provides open/close control, mode switching, and data management.
 */

import { useState, useCallback } from 'react';
import type { UnifiedClientData, UnifiedClientDetailsModalProps } from './UnifiedClientDetailsModal';

interface UseUnifiedClientModalOptions<T = UnifiedClientData> {
  initialOpen?: boolean;
  initialMode?: 'view' | 'edit';
  onSave?: (data: T) => Promise<void> | void;
  onDelete?: (id: string) => Promise<void> | void;
  onEdit?: (data: T) => void;
}

interface UseUnifiedClientModalReturn<T = UnifiedClientData> {
  // State
  open: boolean;
  data: T | null;
  mode: 'view' | 'edit';
  isSaving: boolean;
  error: string | null;

  // Actions
  open_modal: (data: T) => void;
  close_modal: () => void;
  set_mode: (mode: 'view' | 'edit') => void;
  set_data: (data: T) => void;

  // Unified handlers
  handleSave: (updatedData: T) => Promise<void>;
  handleDelete: (id: string) => Promise<void>;
  handleEdit: (data: T) => void;

  // Props to spread into UnifiedClientDetailsModal
  modalProps: Omit<
    UnifiedClientDetailsModalProps<T>,
    'renderContent' | 'renderActions'
  >;
}

/**
 * Hook for managing UnifiedClientDetailsModal state
 *
 * @example
 * const modal = useUnifiedClientModal<PropostaClienteData>({
 *   onSave: async (data) => {
 *     await updateProposal(data);
 *   },
 *   onDelete: async (id) => {
 *     await deleteProposal(id);
 *   },
 * });
 *
 * return (
 *   <>
 *     <button onClick={() => modal.open_modal(proposal)}>
 *       Open Modal
 *     </button>
 *     <UnifiedClientDetailsModal {...modal.modalProps} />
 *   </>
 * );
 */
export function useUnifiedClientModal<T extends UnifiedClientData = UnifiedClientData>(
  options: UseUnifiedClientModalOptions<T> = {}
): UseUnifiedClientModalReturn<T> {
  const [isOpen, setIsOpen] = useState(options.initialOpen ?? false);
  const [currentData, setCurrentData] = useState<T | null>(null);
  const [currentMode, setCurrentMode] = useState<'view' | 'edit'>(options.initialMode ?? 'view');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Open modal with data
   */
  const open_modal = useCallback((data: T) => {
    setCurrentData(data);
    setCurrentMode('view');
    setError(null);
    setIsOpen(true);
  }, []);

  /**
   * Close modal
   */
  const close_modal = useCallback(() => {
    setIsOpen(false);
    setTimeout(() => {
      setCurrentData(null);
      setError(null);
    }, 300); // Wait for animation
  }, []);

  /**
   * Set mode
   */
  const set_mode = useCallback((mode: 'view' | 'edit') => {
    setCurrentMode(mode);
    setError(null);
  }, []);

  /**
   * Set data
   */
  const set_data = useCallback((data: T) => {
    setCurrentData(data);
  }, []);

  /**
   * Handle save
   */
  const handleSave = useCallback(
    async (updatedData: T) => {
      setIsSaving(true);
      setError(null);

      try {
        if (options.onSave) {
          await options.onSave(updatedData);
        }
        setCurrentData(updatedData);
        setCurrentMode('view');
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Erro ao salvar';
        setError(errorMessage);
        throw err;
      } finally {
        setIsSaving(false);
      }
    },
    [options]
  );

  /**
   * Handle delete
   */
  const handleDelete = useCallback(
    async (id: string) => {
      setIsSaving(true);
      setError(null);

      try {
        if (options.onDelete) {
          await options.onDelete(id);
        }
        close_modal();
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Erro ao deletar';
        setError(errorMessage);
        throw err;
      } finally {
        setIsSaving(false);
      }
    },
    [options, close_modal]
  );

  /**
   * Handle edit
   */
  const handleEdit = useCallback((data: T) => {
    setCurrentMode('edit');
    if (options.onEdit) {
      options.onEdit(data);
    }
  }, [options]);

  /**
   * Modal props to spread
   */
  const modalProps: UseUnifiedClientModalReturn<T>['modalProps'] = {
    open: isOpen,
    onOpenChange: (newOpen) => {
      if (newOpen) {
        setIsOpen(true);
      } else {
        close_modal();
      }
    },
    data: currentData,
    mode: currentMode,
    onSave: handleSave,
    onDelete: handleDelete,
    onEdit: handleEdit,
    isSaving,
    error,
  };

  return {
    // State
    open: isOpen,
    data: currentData,
    mode: currentMode,
    isSaving,
    error,

    // Actions
    open_modal,
    close_modal,
    set_mode,
    set_data,

    // Handlers
    handleSave,
    handleDelete,
    handleEdit,

    // Props
    modalProps,
  };
}

export default useUnifiedClientModal;
