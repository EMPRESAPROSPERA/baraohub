/**
 * Financeiro Page Component
 * Main financial management page with ModulePageLayout pattern
 *
 * Orchestrates:
 * - Data fetching (via hooks)
 * - Mutations handling (via hooks)
 * - State management (via hooks)
 * - UI rendering (via sub-components)
 *
 * Responsibility: Route between tabs and manage component composition
 */

import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { ModulePageLayout, useModulePageState } from '@/core/ui/patterns';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Filter, Plus, X, BarChart3, DollarSign, FileText, Target, Building2 } from 'lucide-react';
import { useHasRole } from '@/modules/financeiro/contas/lib/users/useUserRole';
import { useFinanceAccountTypes, useFinanceTransactionStatuses } from '@/modules/financeiro/contas/hooks/useFinanceDomain';
import { useFinanceRealtime } from '@/modules/financeiro/contas/hooks/useFinanceRealtime';

// Import data/mutation/state hooks
import { useAllFinanceData } from '@/modules/financeiro/contas/hooks/useFinanceData';
import { useFinanceMutations } from '@/modules/financeiro/contas/hooks/useFinanceMutations';
import { useFinanceState, useFinanceEditHandlers, useFinanceActionHandlers } from '@/modules/financeiro/contas/hooks/useFinanceState';

// Import components
import { FinanceiroDashboard } from '@/modules/financeiro/contas/components/FinanceiroDashboard';
import { FinanceiroCashFlow } from '@/modules/financeiro/contas/components/FinanceiroCashFlow';
import { FinanceiroContas } from '@/modules/financeiro/contas/components/FinanceiroContas';
import { FinanceiroDialogs } from '@/modules/financeiro/contas/components/FinanceiroDialogs';
import { DashboardGerencial } from '@/modules/financeiro/contas/components/DashboardGerencial';
import { DREGerencial } from '@/modules/financeiro/contas/components/DREGerencial';
import { DREProjetada } from '@/modules/financeiro/contas/components/DREProjetada';
import { FluxoCaixaVisualizado } from '@/modules/financeiro/contas/components/FluxoCaixaVisualizado';
import { PlanejamentoFinanceiro } from '@/modules/financeiro/contas/components/PlanejamentoFinanceiro';
import { ImportadorFinanceiroCompleto } from '@/modules/financeiro/contas/components/ImportadorFinanceiroCompleto';
import { ConfiguracoesFinanceiras } from '@/modules/financeiro/contas/components/ConfiguracoesFinanceiras';

export function Financeiro() {
  // ========== INITIALIZATION ==========
  const { companyData } = useCompanyScope();
  const effectiveCompanyId = companyData.companyId;

  // Page state management (tabs)
  const pageState = useModulePageState('dashboard');

  // Form and local state
  const state = useFinanceState();
  const { handleEditEntry } = useFinanceEditHandlers(
    state.cashEntryForm,
    state.setEditingEntry,
    state.setEditDialogOpen
  );
  const { handleDeleteEntry, handleSettleEntry } = useFinanceActionHandlers();

  // Role checking
  const { hasRole: isSuperAdmin } = useHasRole('superadmin');
  const { data: companyData_scope, isAdmin, companies, setCompanyId } = useCompanyScope();

  // Domain data (account types, statuses)
  const { data: dynamicAccountTypes } = useFinanceAccountTypes();
  const { data: dynamicStatuses, isLoading: isLoadingStatuses } = useFinanceTransactionStatuses();

  // Bank account types
  const allowedBankAccountTypes = new Set(['corrente', 'poupanca', 'investimento']);
  const bankAccountTypeOptions = (dynamicAccountTypes ?? []).filter((t: any) =>
    allowedBankAccountTypes.has(t.code)
  );
  const bankAccountTypeOptionsResolved =
    bankAccountTypeOptions.length > 0
      ? bankAccountTypeOptions
      : [
          { id: 'corrente', code: 'corrente', label: 'Conta Corrente' },
          { id: 'poupanca', code: 'poupanca', label: 'Poupança' },
          { id: 'investimento', code: 'investimento', label: 'Investimento' }
        ];

  // ========== DATA FETCHING ==========
  const {
    chartOfAccounts,
    costCenters,
    paymentMethods,
    bankAccounts,
    paymentRules,
    cardBrands,
    paymentConfigs,
    suppliers,
    sisterCompanyIds,
    cashEntries,
    isLoading: isLoadingData,
    cashEntriesLoading,
    cashEntriesError
  } = useAllFinanceData(effectiveCompanyId);

  // ========== MUTATIONS ==========
  const mutations = useFinanceMutations({
    companyId: effectiveCompanyId,
    paymentRules,
    paymentConfigs
  });

  // ========== REALTIME UPDATES ==========
  useFinanceRealtime(effectiveCompanyId, !!effectiveCompanyId);

  // ========== FILTERED DATA ==========
  const filteredEntries = state.filteredEntries(cashEntries);
  const currentCompany = companies.find(c => c.id === effectiveCompanyId);

  // ========== HANDLERS ==========
  const handleCashEntrySubmit = (data: any) => {
    if (state.editingEntry) {
      mutations.updateCashEntryMutation.mutate({ id: state.editingEntry.id, data });
    } else {
      mutations.createCashEntryMutation.mutate(data);
    }

    if (!state.keepValues) {
      state.resetCashEntryForm();
    }
  };

  const handleBankAccountSubmit = (data: any) => {
    mutations.createBankAccountMutation.mutate(data);
    state.resetBankAccountForm();
  };

  const handleDeleteClick = (id: string) => {
    handleDeleteEntry(id, () => mutations.deleteCashEntryMutation.mutate(id));
  };

  const handleSettleClick = (id: string) => {
    handleSettleEntry(id, () => mutations.settleCashEntryMutation.mutate(id));
  };

  // ========== TOOLBAR ==========
  const toolbar = (
    <div className="flex gap-2 items-center w-full">
      <Input
        placeholder="Buscar contas, transações..."
        value={state.filters.searchQuery}
        onChange={e => state.setSearchQuery(e.target.value)}
        className="flex-1"
      />
      <Button
        variant="outline"
        size="sm"
        onClick={() => console.log('Filtros')}
        className="gap-2"
      >
        <Filter className="h-4 w-4" />
        Filtros
      </Button>
      {state.filters.searchQuery && (
        <Button
          variant="ghost"
          size="sm"
          onClick={state.resetFilters}
          className="gap-2"
        >
          <X className="h-4 w-4" />
          Limpar
        </Button>
      )}
    </div>
  );

  // ========== SECTIONS DEFINITION ==========
  const sections = [
    { id: 'dashboard', label: 'Dashboard', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'dre-gerencial', label: 'DRE Gerencial', icon: <FileText className="h-4 w-4" /> },
    { id: 'dre-projetada', label: 'DRE Projetada', icon: <Target className="h-4 w-4" /> },
    { id: 'fluxo-visualizado', label: 'Fluxo de Caixa', icon: <DollarSign className="h-4 w-4" /> },
    { id: 'planejamento', label: 'Planejamento', icon: <Target className="h-4 w-4" /> },
    { id: 'importar-completo', label: 'Importar Completo', icon: <FileText className="h-4 w-4" /> },
    { id: 'fluxo-caixa', label: 'Lançamentos', icon: <DollarSign className="h-4 w-4" /> },
    { id: 'contas', label: 'Contas', icon: <FileText className="h-4 w-4" /> },
    { id: 'configuracoes', label: 'Configurações', icon: <Building2 className="h-4 w-4" /> }
  ];

  // ========== RENDER ==========
  return (
    <ModulePageLayout
      title="Gestão Financeira"
      subtitle="Madeireira"
      icon={<DollarSign className="h-6 w-6" />}
      sections={sections}
      activeSection={pageState.activeSection}
      onSectionChange={pageState.setActiveSection}
      toolbar={toolbar}
    >
      {/* Dashboard Section */}
      {pageState.activeSection === 'dashboard' && (
        <div className="space-y-4">
          <FinanceiroDashboard
            cashEntries={cashEntries}
            companyName={currentCompany?.name}
          />
          <FinanceiroDialogs
            cashEntryForm={state.cashEntryForm}
            bankAccountForm={state.bankAccountForm}
            editDialogOpen={state.editDialogOpen}
            onEditDialogOpenChange={state.setEditDialogOpen}
            editingEntry={state.editingEntry}
            keepValues={state.keepValues}
            onKeepValuesChange={state.setKeepValues}
            isCreatingCashEntry={mutations.createCashEntryMutation.isPending}
            isUpdatingCashEntry={mutations.updateCashEntryMutation.isPending}
            isCreatingBankAccount={mutations.createBankAccountMutation.isPending}
            isResettingData={mutations.resetFinancialDataMutation.isPending}
            chartOfAccounts={chartOfAccounts}
            costCenters={costCenters}
            paymentMethods={paymentMethods}
            bankAccounts={bankAccounts}
            suppliers={suppliers}
            paymentRules={paymentRules}
            dynamicStatuses={dynamicStatuses}
            isLoadingStatuses={isLoadingStatuses}
            bankAccountTypeOptionsResolved={bankAccountTypeOptionsResolved}
            onCashEntrySubmit={handleCashEntrySubmit}
            onBankAccountSubmit={handleBankAccountSubmit}
            onResetFinancialData={() => mutations.resetFinancialDataMutation.mutate()}
            companyName={currentCompany?.name}
            isSuperAdmin={isSuperAdmin}
            resetDialogOpen={state.resetDialogOpen}
            onResetDialogOpenChange={state.setResetDialogOpen}
          />
        </div>
      )}

      {/* DRE Gerencial */}
      {pageState.activeSection === 'dre-gerencial' && (
        <DREGerencial sisterCompanyIds={sisterCompanyIds} />
      )}

      {/* DRE Projetada */}
      {pageState.activeSection === 'dre-projetada' && (
        <DREProjetada sisterCompanyIds={sisterCompanyIds} />
      )}

      {/* Fluxo Visualizado */}
      {pageState.activeSection === 'fluxo-visualizado' && (
        <FluxoCaixaVisualizado sisterCompanyIds={sisterCompanyIds} />
      )}

      {/* Planejamento */}
      {pageState.activeSection === 'planejamento' && (
        <PlanejamentoFinanceiro
          companyId={effectiveCompanyId || ''}
          companyName={currentCompany?.name}
          sisterCompanyIds={sisterCompanyIds}
        />
      )}

      {/* Importar Completo */}
      {pageState.activeSection === 'importar-completo' && (
        <ImportadorFinanceiroCompleto companyId={effectiveCompanyId || ''} />
      )}

      {/* Fluxo de Caixa (Lançamentos) */}
      {pageState.activeSection === 'fluxo-caixa' && (
        <FinanceiroCashFlow
          cashEntries={cashEntries}
          isLoading={cashEntriesLoading}
          error={cashEntriesError}
          searchQuery={state.filters.searchQuery}
          onSearchChange={state.setSearchQuery}
          statusFilter={state.filters.statusFilter}
          onStatusChange={state.setStatusFilter}
          typeFilter={state.filters.typeFilter}
          onTypeChange={state.setTypeFilter}
          filteredEntries={filteredEntries}
          selectedTransaction={state.selectedTransaction}
          onSelectTransaction={state.setSelectedTransaction}
          dynamicStatuses={dynamicStatuses}
          isLoadingStatuses={isLoadingStatuses}
          chartOfAccounts={chartOfAccounts}
          costCenters={costCenters}
          paymentMethods={paymentMethods}
          bankAccounts={bankAccounts}
          onEdit={handleEditEntry}
          onDelete={handleDeleteClick}
          onSettle={handleSettleClick}
          onClearFilters={state.resetFilters}
          isSettling={mutations.settleCashEntryMutation.isPending}
        />
      )}

      {/* Contas (A/R, A/P, Pagas) */}
      {pageState.activeSection === 'contas' && (
        <FinanceiroContas
          cashEntries={cashEntries}
          companyName={currentCompany?.name}
          onSettle={handleSettleClick}
          isSettling={mutations.settleCashEntryMutation.isPending}
        />
      )}

      {/* Configurações */}
      {pageState.activeSection === 'configuracoes' && (
        <ConfiguracoesFinanceiras
          companyId={effectiveCompanyId || ''}
          companyName={currentCompany?.name}
          sisterCompanyIds={sisterCompanyIds}
        />
      )}
    </ModulePageLayout>
  );
}

export default Financeiro;
