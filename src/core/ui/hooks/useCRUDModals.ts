/**
 * useCRUDModals - CRUD modal state management hook
 *
 * Provides state management for 4 common modal operations:
 * - Create: New item modal
 * - Edit: Edit existing item modal
 * - Delete: Delete confirmation modal
 * - Details: View details modal
 *
 * Replaces repetitive useState boilerplate for CRUD operations across modules.
 *
 * @example
 * const { create, edit, delete: deleteModal, details } = useCRUDModals();
 *
 * return (
 *   <>
 *     <button onClick={create.open}>New Item</button>
 *     {create.isOpen && <CreateModal onClose={create.close} />}
 *
 *     <button onClick={() => edit.open()}>Edit Item</button>
 *     {edit.isOpen && <EditModal onClose={edit.close} />}
 *   </>
 * );
 */

import { useState, useCallback } from 'react';

export interface CRUDModalState {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
}

export interface UseCRUDModalsReturn {
  create: CRUDModalState;
  edit: CRUDModalState;
  delete: CRUDModalState;
  details: CRUDModalState;
}

/**
 * Hook for managing CRUD modal states
 * Each modal (create, edit, delete, details) has its own state
 * @returns Object with create, edit, delete, details modal states
 */
export function useCRUDModals(): UseCRUDModalsReturn {
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  // Create modal handlers
  const createHandlers = {
    isOpen: createOpen,
    open: useCallback(() => setCreateOpen(true), []),
    close: useCallback(() => setCreateOpen(false), []),
    toggle: useCallback(() => setCreateOpen((prev) => !prev), []),
  };

  // Edit modal handlers
  const editHandlers = {
    isOpen: editOpen,
    open: useCallback(() => setEditOpen(true), []),
    close: useCallback(() => setEditOpen(false), []),
    toggle: useCallback(() => setEditOpen((prev) => !prev), []),
  };

  // Delete modal handlers
  const deleteHandlers = {
    isOpen: deleteOpen,
    open: useCallback(() => setDeleteOpen(true), []),
    close: useCallback(() => setDeleteOpen(false), []),
    toggle: useCallback(() => setDeleteOpen((prev) => !prev), []),
  };

  // Details modal handlers
  const detailsHandlers = {
    isOpen: detailsOpen,
    open: useCallback(() => setDetailsOpen(true), []),
    close: useCallback(() => setDetailsOpen(false), []),
    toggle: useCallback(() => setDetailsOpen((prev) => !prev), []),
  };

  return {
    create: createHandlers,
    edit: editHandlers,
    delete: deleteHandlers,
    details: detailsHandlers,
  };
}

export default useCRUDModals;
