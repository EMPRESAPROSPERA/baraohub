/**
 * Wood Quotation Module - Centralized Exports
 * PHASE 4 Complete: All components, hooks, types, and utilities exported
 */

// Main Component
export { WoodQuotationModule } from './WoodQuotationModule';
export type { WoodQuotationModuleProps } from './WoodQuotationModule';

// Dialog Components
export { QuotationCreateDialog } from './WoodQuotationModule/components/QuotationCreateDialog';
export { QuotationPreviewDialog } from './WoodQuotationModule/components/QuotationPreviewDialog';
export { QuotationApprovalDialog } from './WoodQuotationModule/components/QuotationApprovalDialog';
export { QuotationDeleteConfirm } from './WoodQuotationModule/components/QuotationDeleteConfirm';

// UI Components
export { SearchFiltersBar } from './WoodQuotationModule/components/SearchFiltersBar';
export { WoodQuotationTable } from './WoodQuotationModule/components/WoodQuotationTable';
export { WoodQuotationActions } from './WoodQuotationModule/components/WoodQuotationActions';

// Hooks
export { useQuotationState } from './WoodQuotationModule/hooks/useQuotationState';
export { useQuotationQueries } from './WoodQuotationModule/hooks/useQuotationQueries';
export { useQuotationMutations } from './WoodQuotationModule/hooks/useQuotationMutations';
export { useQuotationTableColumns } from './WoodQuotationModule/hooks/useQuotationTableColumns.tsx';

// Types
export type { QuoteWithDetails } from './WoodQuotationModule/types/quotation.types';
export type { QuotationStatus, StatusBadgeConfig } from './WoodQuotationModule/types/quotation.types';

// Utils
export { formatCurrency, formatDate, getStatusBadge, getStatusLabel } from './WoodQuotationModule/utils/quotationFormatters';
export { validateQuotation, canEditQuotation, canDeleteQuotation, canApproveQuotation } from './WoodQuotationModule/utils/quotationValidation';
