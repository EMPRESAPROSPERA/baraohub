/**
 * useQuotationState
 * Hook for managing all component state (useState consolidation)
 */

import { useState } from 'react';
import { useModalState } from '@/core/ui/hooks';
import type { QuoteWithDetails } from '../types/quotation.types';

/**
 * Consolidates all modal and UI states for quotation module
 */
export const useQuotationState = () => {
  // Modal state management
  const { isOpen, open, close } = useModalState();

  // PDF Preview states
  const [showPreview, setShowPreview] = useState(false);
  const [showPreviewForApproval, setShowPreviewForApproval] = useState(false);
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);
  const [previewPdfBlob, setPreviewPdfBlob] = useState<Blob | null>(null);
  const [previewPdfUrlForApproval, setPreviewPdfUrlForApproval] = useState<string | null>(null);

  // Approval states
  const [pendingApprovalQuoteId, setPendingApprovalQuoteId] = useState<string | null>(null);
  const [showApprovalConfirm, setShowApprovalConfirm] = useState(false);
  const [quoteToApprove, setQuoteToApprove] = useState<QuoteWithDetails | null>(null);

  // Delete confirmation states
  const [quoteToHardDelete, setQuoteToHardDelete] = useState<QuoteWithDetails | null>(null);
  const [showHardDeleteConfirm, setShowHardDeleteConfirm] = useState(false);
  const [showDeleteAllConfirm, setShowDeleteAllConfirm] = useState(false);

  // Selection states
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkActionLoading, setIsBulkActionLoading] = useState(false);

  // Create/Edit states
  const [isCreating, setIsCreating] = useState(false);
  const [quotationToEdit, setQuotationToEdit] = useState<QuoteWithDetails | null>(null);

  // View states
  const [viewingQuote, setViewingQuote] = useState<QuoteWithDetails | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedQuotation, setSelectedQuotation] = useState<QuoteWithDetails | null>(null);

  // Template selection
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('default');

  // Helper functions for approval workflow
  const handleOpenApprovalConfirm = (quote: QuoteWithDetails) => {
    setQuoteToApprove(quote);
    setPendingApprovalQuoteId(quote.id);
    setShowApprovalConfirm(true);
  };

  const handleCancelApprovalConfirm = () => {
    setShowApprovalConfirm(false);
    setQuoteToApprove(null);
    setPendingApprovalQuoteId(null);
  };

  // Helper function for delete confirmation
  const handleOpenDeleteConfirm = (quote: QuoteWithDetails) => {
    setQuoteToHardDelete(quote);
    setShowHardDeleteConfirm(true);
  };

  const handleCancelDeleteConfirm = () => {
    setShowHardDeleteConfirm(false);
    setQuoteToHardDelete(null);
  };

  // Selection helpers
  const toggleSelectAll = (checked: boolean, allQuoteIds: string[]) => {
    if (checked) {
      setSelectedIds(new Set(allQuoteIds));
    } else {
      setSelectedIds(new Set());
    }
  };

  const toggleSelectId = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
  };

  return {
    // Main modal state
    isOpen,
    open,
    close,

    // PDF Preview
    showPreview,
    setShowPreview,
    showPreviewForApproval,
    setShowPreviewForApproval,
    previewPdfUrl,
    setPreviewPdfUrl,
    previewPdfBlob,
    setPreviewPdfBlob,
    previewPdfUrlForApproval,
    setPreviewPdfUrlForApproval,

    // Approval workflow
    pendingApprovalQuoteId,
    showApprovalConfirm,
    quoteToApprove,
    handleOpenApprovalConfirm,
    handleCancelApprovalConfirm,

    // Delete confirmation
    quoteToHardDelete,
    showHardDeleteConfirm,
    showDeleteAllConfirm,
    setShowDeleteAllConfirm,
    handleOpenDeleteConfirm,
    handleCancelDeleteConfirm,

    // Selection
    selectedIds,
    setSelectedIds,
    isBulkActionLoading,
    setIsBulkActionLoading,
    toggleSelectAll,
    toggleSelectId,
    clearSelection,

    // Create/Edit
    isCreating,
    setIsCreating,
    quotationToEdit,
    setQuotationToEdit,

    // View
    viewingQuote,
    setViewingQuote,
    viewDialogOpen,
    setViewDialogOpen,
    selectedQuotation,
    setSelectedQuotation,

    // Template
    selectedTemplateId,
    setSelectedTemplateId
  };
};

/**
 * Type export for component props
 */
export type QuotationStateType = ReturnType<typeof useQuotationState>;
