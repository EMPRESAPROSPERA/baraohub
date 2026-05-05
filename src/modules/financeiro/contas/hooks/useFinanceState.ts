/**
 * useFinanceState Hook
 * Centralized hook for local state management
 * Handles form state, filters, selections, and dialog visibility
 */

import { useState, useEffect, useCallback } from 'react';
import { useForm, UseFormReturn } from 'react-hook-form';
import type { CashEntryForm, BankAccountForm, CashEntry, FinancialFilters } from '../types/finance';
import { getTodayDate } from '../utils/finance-formatting';

interface UseFinanceStateResult {
  // Form management
  cashEntryForm: UseFormReturn<CashEntryForm>;
  bankAccountForm: UseFormReturn<BankAccountForm>;

  // Editing state
  editingEntry: CashEntry | null;
  setEditingEntry: (entry: CashEntry | null) => void;
  selectedTransaction: CashEntry | null;
  setSelectedTransaction: (entry: CashEntry | null) => void;

  // Dialog visibility
  editDialogOpen: boolean;
  setEditDialogOpen: (open: boolean) => void;
  resetDialogOpen: boolean;
  setResetDialogOpen: (open: boolean) => void;

  // Form options
  keepValues: boolean;
  setKeepValues: (keep: boolean) => void;

  // Filter state
  filters: FinancialFilters;
  setSearchQuery: (query: string) => void;
  setStatusFilter: (status: string) => void;
  setTypeFilter: (type: string) => void;
  setReconciliationFilter: (value: 'all' | 'reconciled' | 'unreconciled') => void;
  resetFilters: () => void;

  // Filtered entries
  filteredEntries: (entries: CashEntry[]) => CashEntry[];

  // Reset functions
  resetCashEntryForm: () => void;
  resetBankAccountForm: () => void;
}

/**
 * Main state management hook for Finance module
 */
export const useFinanceState = (): UseFinanceStateResult => {
  // Form instances
  const cashEntryForm = useForm<CashEntryForm>({
    defaultValues: {
      date: getTodayDate()
    }
  });

  const bankAccountForm = useForm<BankAccountForm>({
    defaultValues: {
      account_type: 'corrente',
      initial_balance: 0
    }
  });

  // Editing and selection state
  const [editingEntry, setEditingEntry] = useState<CashEntry | null>(null);
  const [selectedTransaction, setSelectedTransaction] = useState<CashEntry | null>(null);

  // Dialog visibility
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  // Form options
  const [keepValues, setKeepValues] = useState(false);

  // Filter state
  const [filters, setFilters] = useState<FinancialFilters>({
    searchQuery: '',
    statusFilter: 'all',
    typeFilter: 'all',
    reconciliationFilter: 'all'
  });

  // Update individual filters
  const setSearchQuery = useCallback((query: string) => {
    setFilters(prev => ({ ...prev, searchQuery: query }));
  }, []);

  const setStatusFilter = useCallback((status: string) => {
    setFilters(prev => ({ ...prev, statusFilter: status }));
  }, []);

  const setTypeFilter = useCallback((type: string) => {
    setFilters(prev => ({ ...prev, typeFilter: type }));
  }, []);

  const setReconciliationFilter = useCallback((value: 'all' | 'reconciled' | 'unreconciled') => {
    setFilters(prev => ({ ...prev, reconciliationFilter: value }));
  }, []);

  // Reset all filters
  const resetFilters = useCallback(() => {
    setFilters({
      searchQuery: '',
      statusFilter: 'all',
      typeFilter: 'all',
      reconciliationFilter: 'all'
    });
  }, []);

  // Filter entries based on current filters
  const filteredEntries = useCallback((entries: CashEntry[]) => {
    return entries.filter(entry => {
      const searchLower = filters.searchQuery.toLowerCase();
      const entryDesc = (entry.description || '').toLowerCase();
      const entryDoc = (entry.document_number || '').toLowerCase();

      const matchesSearch =
        !filters.searchQuery || entryDesc.includes(searchLower) || entryDoc.includes(searchLower);

      const matchesStatus =
        filters.statusFilter === 'all' || entry.status === filters.statusFilter;

      // Normalize type (receita/despesa to in/out or vice versa)
      const entryTypeNormalized = entry.type === 'receita' || entry.type === 'in' ? 'in' : 'out';
      const matchesType =
        filters.typeFilter === 'all' || entryTypeNormalized === filters.typeFilter;

      const isReconciled = Boolean(entry.chart_account_id);
      const matchesReconciliation =
        filters.reconciliationFilter === 'all' ||
        (filters.reconciliationFilter === 'reconciled' && isReconciled) ||
        (filters.reconciliationFilter === 'unreconciled' && !isReconciled);

      return matchesSearch && matchesStatus && matchesType && matchesReconciliation;
    });
  }, [filters]);

  // Reset form handlers
  const resetCashEntryForm = useCallback(() => {
    cashEntryForm.reset({
      date: getTodayDate()
    });
    setEditingEntry(null);
  }, [cashEntryForm]);

  const resetBankAccountForm = useCallback(() => {
    bankAccountForm.reset({
      account_type: 'corrente',
      initial_balance: 0
    });
  }, [bankAccountForm]);

  // Handle dialog close with optional form reset
  const handleEditDialogClose = useCallback((open: boolean) => {
    setEditDialogOpen(open);
    if (!open && !keepValues) {
      resetCashEntryForm();
    }
  }, [keepValues, resetCashEntryForm]);

  return {
    cashEntryForm,
    bankAccountForm,
    editingEntry,
    setEditingEntry,
    selectedTransaction,
    setSelectedTransaction,
    editDialogOpen,
    setEditDialogOpen: handleEditDialogClose,
    resetDialogOpen,
    setResetDialogOpen,
    keepValues,
    setKeepValues,
    filters,
    setSearchQuery,
    setStatusFilter,
    setTypeFilter,
    setReconciliationFilter,
    resetFilters,
    filteredEntries,
    resetCashEntryForm,
    resetBankAccountForm
  };
};

/**
 * Hook for handling entry editing logic
 * Used by FinanceiroCashFlow component
 */
export const useFinanceEditHandlers = (
  cashEntryForm: UseFormReturn<CashEntryForm>,
  setEditingEntry: (entry: CashEntry | null) => void,
  setEditDialogOpen: (open: boolean) => void
) => {
  const handleEditEntry = useCallback(
    (entry: CashEntry) => {
      setEditingEntry(entry);

      // Populate form with existing data
      cashEntryForm.setValue('type', (entry.type === 'receita' ? 'in' : 'out') as 'in' | 'out');
      cashEntryForm.setValue('chart_account_id', entry.chart_account_id);
      cashEntryForm.setValue('cost_center_id', entry.cost_center_id);
      cashEntryForm.setValue('bank_account_id', entry.bank_account_id);
      cashEntryForm.setValue('payment_method_id', entry.payment_method_id);
      cashEntryForm.setValue('amount', parseFloat(entry.amount.toString()));
      cashEntryForm.setValue('description', entry.description);
      cashEntryForm.setValue('date', entry.date);
      cashEntryForm.setValue('payment_date', entry.payment_date);
      cashEntryForm.setValue('status', entry.status);
      cashEntryForm.setValue('document_number', entry.document_number);
      cashEntryForm.setValue('customer_supplier_id', entry.customer_supplier_id);

      setEditDialogOpen(true);
    },
    [cashEntryForm, setEditingEntry, setEditDialogOpen]
  );

  return { handleEditEntry };
};

/**
 * Hook for handling delete/settle confirmations
 */
export const useFinanceActionHandlers = () => {
  const handleDeleteEntry = useCallback((id: string, onConfirm: (id: string) => void) => {
    if (confirm('Tem certeza que deseja excluir este lançamento?')) {
      onConfirm(id);
    }
  }, []);

  const handleSettleEntry = useCallback((id: string, onConfirm: (id: string) => void) => {
    if (confirm('Confirma a baixa deste lançamento?')) {
      onConfirm(id);
    }
  }, []);

  return { handleDeleteEntry, handleSettleEntry };
};
