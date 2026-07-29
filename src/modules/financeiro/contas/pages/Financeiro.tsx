/**
 * Financeiro Page Component
 * Main financial management page with horizontal tabs navigation
 */

import { useState } from 'react';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useModulePageState } from '@/core/ui/patterns';
import { ModularLayout } from '@/core/ui/Layout/ModularLayout';
import { ModuleHeader } from '@/core/ui/Layout/module-ui';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/core/ui/library/tabs';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Filter, Plus, X, BarChart3, DollarSign, FileText, Target, Building2, ShieldCheck, ReceiptText } from 'lucide-react';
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
import { BatchReclassificationManager } from '@/modules/financeiro/contas/comum/components/financial/BatchReclassificationManager';
import { DuplicateEntriesReview } from '@/modules/financeiro/contas/components/DuplicateEntriesReview';
import { SalesReconciliationPanel } from '@/modules/financeiro/contas/components/SalesReconciliationPanel';
import { useMoveisInstallmentSummary } from '@/modules/financeiro/contas/hooks/useMoveisSalesReconciliation';

import { ClassificationReviewQueue } from '@/modules/financeiro/contas/comum/components/financial/ClassificationReviewQueue';
import { MoveisReceivablesPanel } from '@/modules/financeiro/contas/components/MoveisReceivablesPanel';
import { FinanceiroRelatorios } from '@/modules/financeiro/contas/components/FinanceiroRelatorios';


export function Financeiro() {
  // ========== INITIALIZATION ==========
  const { data: companyData, isAdmin, companies, setCompanyId } = useCompanyScope();
  const effectiveCompanyId = companyData?.companyId ?? null;
  const [activeTab, setActiveTab] = useState('dashboard');
  const installmentSummary = useMoveisInstallmentSummary(effectiveCompanyId);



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
  const companyData_scope = companyData;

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
    const onSuccess = () => {
      if (!state.keepValues) {
        state.resetCashEntryForm();
        state.setEditDialogOpen(false);
      }
    };

    if (state.editingEntry) {
      mutations.updateCashEntryMutation.mutate({ id: state.editingEntry.id, data }, { onSuccess });
    } else {
      mutations.createCashEntryMutation.mutate(data, { onSuccess });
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

  // ========== RENDER ==========
  return (
    <ModularLayout useDynamicSidebar={false}>
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {/* Header */}
        <ModuleHeader
          title="Gestão Financeira"
          subtitle={currentCompany?.name || "Madeireira"}
          icon={DollarSign}
        />

        {/* Toolbar */}
        <div className="px-6 py-3 border-b border-border/40">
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
            <Button
              size="sm"
              onClick={() => {
                state.setEditingEntry(null);
                state.setEditDialogOpen(true);
              }}
              className="gap-2"
            >
              <Plus className="h-4 w-4" />
              Novo Lançamento
            </Button>
          </div>
        </div>


        {/* Horizontal Tabs Navigation */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
          <div className="px-6 border-b border-border/40 overflow-x-auto">
            <TabsList className="bg-transparent h-auto p-0 gap-0 w-full justify-start">
              <TabsTrigger value="dashboard" className="rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-3 font-medium text-muted-foreground data-[state=active]:border-primary data-[state=active]:bg-muted/30 data-[state=active]:text-foreground data-[state=active]:shadow-none">
                <BarChart3 className="h-4 w-4 mr-2" />
                Dashboard
              </TabsTrigger>
              <TabsTrigger value="dre-gerencial" className="rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-3 font-medium text-muted-foreground data-[state=active]:border-primary data-[state=active]:bg-muted/30 data-[state=active]:text-foreground data-[state=active]:shadow-none">
                <FileText className="h-4 w-4 mr-2" />
                DRE Gerencial
              </TabsTrigger>
              <TabsTrigger value="dre-projetada" className="rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-3 font-medium text-muted-foreground data-[state=active]:border-primary data-[state=active]:bg-muted/30 data-[state=active]:text-foreground data-[state=active]:shadow-none">
                <Target className="h-4 w-4 mr-2" />
                DRE Projetada
              </TabsTrigger>
              <TabsTrigger value="fluxo-visualizado" className="rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-3 font-medium text-muted-foreground data-[state=active]:border-primary data-[state=active]:bg-muted/30 data-[state=active]:text-foreground data-[state=active]:shadow-none">
                <DollarSign className="h-4 w-4 mr-2" />
                Fluxo de Caixa
              </TabsTrigger>
              <TabsTrigger value="planejamento" className="rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-3 font-medium text-muted-foreground data-[state=active]:border-primary data-[state=active]:bg-muted/30 data-[state=active]:text-foreground data-[state=active]:shadow-none">
                <Target className="h-4 w-4 mr-2" />
                Planejamento
              </TabsTrigger>
              <TabsTrigger value="importar-completo" className="rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-3 font-medium text-muted-foreground data-[state=active]:border-primary data-[state=active]:bg-muted/30 data-[state=active]:text-foreground data-[state=active]:shadow-none">
                <FileText className="h-4 w-4 mr-2" />
                Importar
              </TabsTrigger>
              <TabsTrigger value="fluxo-caixa" className="rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-3 font-medium text-muted-foreground data-[state=active]:border-primary data-[state=active]:bg-muted/30 data-[state=active]:text-foreground data-[state=active]:shadow-none">
                <DollarSign className="h-4 w-4 mr-2" />
                Lançamentos
              </TabsTrigger>
              <TabsTrigger value="contas" className="rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-3 font-medium text-muted-foreground data-[state=active]:border-primary data-[state=active]:bg-muted/30 data-[state=active]:text-foreground data-[state=active]:shadow-none">
                <FileText className="h-4 w-4 mr-2" />
                Contas
              </TabsTrigger>
              <TabsTrigger value="recebimentos" className="rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-3 font-medium text-muted-foreground data-[state=active]:border-primary data-[state=active]:bg-muted/30 data-[state=active]:text-foreground data-[state=active]:shadow-none">
                <ReceiptText className="h-4 w-4 mr-2" />
                Recebimentos
              </TabsTrigger>
              <TabsTrigger value="manutencao" className="rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-3 font-medium text-muted-foreground data-[state=active]:border-primary data-[state=active]:bg-muted/30 data-[state=active]:text-foreground data-[state=active]:shadow-none">
                <ShieldCheck className="h-4 w-4 mr-2" />
                Manutenção
              </TabsTrigger>
              <TabsTrigger value="relatorios" className="rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-3 font-medium text-muted-foreground data-[state=active]:border-primary data-[state=active]:bg-muted/30 data-[state=active]:text-foreground data-[state=active]:shadow-none">
                <BarChart3 className="h-4 w-4 mr-2" />
                Relatórios
              </TabsTrigger>
              <TabsTrigger value="configuracoes" className="rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-3 font-medium text-muted-foreground data-[state=active]:border-primary data-[state=active]:bg-muted/30 data-[state=active]:text-foreground data-[state=active]:shadow-none">
                <Building2 className="h-4 w-4 mr-2" />
                Configurações
              </TabsTrigger>
            </TabsList>

          </div>

          {/* Tab Contents */}
          <div className="flex-1 overflow-auto p-6">
            <TabsContent value="dashboard" className="mt-0 space-y-4">
              <DashboardGerencial
                companyId={effectiveCompanyId || ''}
                companyName={currentCompany?.name}
                sisterCompanyIds={sisterCompanyIds}
              />
            </TabsContent>

            <TabsContent value="dre-gerencial" className="mt-0 space-y-4">
              <DREGerencial sisterCompanyIds={sisterCompanyIds} />
            </TabsContent>

            <TabsContent value="dre-projetada" className="mt-0 space-y-4">
              <DREProjetada sisterCompanyIds={sisterCompanyIds} />
            </TabsContent>

            <TabsContent value="fluxo-visualizado" className="mt-0 space-y-4">
              <FluxoCaixaVisualizado sisterCompanyIds={sisterCompanyIds} />
            </TabsContent>

            <TabsContent value="planejamento" className="mt-0 space-y-4">
              <PlanejamentoFinanceiro
                companyId={effectiveCompanyId || ''}
                companyName={currentCompany?.name}
                sisterCompanyIds={sisterCompanyIds}
              />
            </TabsContent>

            <TabsContent value="importar-completo" className="mt-0 space-y-4">
              <ImportadorFinanceiroCompleto companyId={effectiveCompanyId || ''} />
            </TabsContent>

            <TabsContent value="fluxo-caixa" className="mt-0 space-y-4">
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
                reconciliationFilter={state.filters.reconciliationFilter}
                onReconciliationChange={state.setReconciliationFilter}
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
                installmentSummary={installmentSummary}
                onOpenReceivables={() => setActiveTab('recebimentos')}
              />
            </TabsContent>

            <TabsContent value="contas" className="mt-0 space-y-4">
              <FinanceiroContas
                cashEntries={cashEntries}
                companyName={currentCompany?.name}
                onSettle={handleSettleClick}
                isSettling={mutations.settleCashEntryMutation.isPending}
              />
            </TabsContent>

            <TabsContent value="recebimentos" className="mt-0 space-y-4">
              <MoveisReceivablesPanel
                companyId={effectiveCompanyId}
                paymentMethods={paymentMethods}
                bankAccounts={bankAccounts}
              />
            </TabsContent>

            <TabsContent value="manutencao" className="mt-0 space-y-6">
              <SalesReconciliationPanel companyId={effectiveCompanyId || ''} />
              <ClassificationReviewQueue />
              <BatchReclassificationManager />
              <DuplicateEntriesReview companyId={effectiveCompanyId || ''} />
            </TabsContent>

            <TabsContent value="relatorios" className="mt-0 space-y-4">
              <FinanceiroRelatorios companyId={effectiveCompanyId} />
            </TabsContent>


            <TabsContent value="configuracoes" className="mt-0 space-y-4">
              <ConfiguracoesFinanceiras
                companyId={effectiveCompanyId || ''}
                companyName={currentCompany?.name}
                sisterCompanyIds={sisterCompanyIds}
                onClearFinancialData={() => mutations.resetFinancialDataMutation.mutate()}
                isClearingData={mutations.resetFinancialDataMutation.isPending}
                isSuperAdmin={isSuperAdmin}
              />
            </TabsContent>
          </div>
        </Tabs>

        {/* Diálogos globais — fora dos TabsContent para que o botão "Editar"
            funcione em qualquer aba (Lançamentos, Contas, etc.). O Tabs do
            shadcn desmonta o conteúdo das abas inativas, então o Dialog
            precisa ficar aqui para estar sempre disponível. */}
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
          companyId={effectiveCompanyId}
          isSuperAdmin={isSuperAdmin}
          resetDialogOpen={state.resetDialogOpen}
          onResetDialogOpenChange={state.setResetDialogOpen}
        />
      </div>
    </ModularLayout>
  );
}

export default Financeiro;
