/**
 * @legacy This component is deprecated. Use src/modules/financeiro/contas/pages/Financeiro.tsx instead.
 */
import { useEffect, useMemo, useState } from 'react';
import { DollarSign, BarChart3, TrendingUp, Settings, Plus, Filter, X } from 'lucide-react';
import { startOfMonth, endOfMonth, format, subMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { ModulePageLayout, useModulePageState, useModuleFilters } from '@/core/ui/patterns';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Card, CardContent } from '@/core/ui/library/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/core/ui/library/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { Skeleton } from '@/core/ui/library/skeleton';
import { ConfiguracoesFinanceiras } from '@/modules/financeiro/contas/nicho/madereira/components/ConfiguracoesFinanceiras';
import { TransactionsList } from '@/modules/financeiro/contas/components/financial/TransactionsList';
import { TransactionForm } from '@/modules/financeiro/contas/components/financial/TransactionForm';
import { useFinancialMetrics } from '@/modules/financeiro/contas/hooks/useFinancialMetrics';
import { useLastTransactionMonth } from '@/modules/financeiro/contas/hooks/useLastTransactionMonth';
import { formatCurrency } from '@/modules/financeiro/contas/utils/formatters';

/**
 * Financeiro (Financial Management) Main Page — Lumber Niche (Madeiras + Móveis)
 *
 * Standard module page using unified ModulePageLayout pattern.
 * The toolbar "Nova Transação" button and the Contas tab share the same
 * dialog/form, so users can launch the form from either place.
 */

function DashboardContent({
  companyId,
  startDate,
  endDate,
}: {
  companyId: string | null;
  startDate: Date;
  endDate: Date;
}) {
  const { data: metrics, isLoading, error } = useFinancialMetrics(startDate, endDate, companyId);

  const cards = [
    { label: 'Receita Total', value: metrics?.totalReceita ?? 0, color: 'text-green-600' },
    { label: 'Despesa Total', value: metrics?.totalDespesa ?? 0, color: 'text-red-600' },
    { label: 'Saldo Disponível', value: metrics?.saldo ?? 0, color: 'text-blue-600' },
  ];

  const isEmpty =
    !isLoading &&
    !error &&
    (metrics?.totalReceita ?? 0) === 0 &&
    (metrics?.totalDespesa ?? 0) === 0;

  return (
    <div className="p-6 space-y-4">
      {error && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardContent className="pt-6">
            <p className="text-sm text-destructive">
              Erro ao carregar métricas financeiras: {(error as Error).message}
            </p>
          </CardContent>
        </Card>
      )}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cards.map((c) => (
          <Card key={c.label}>
            <CardContent className="pt-6">
              <div className="text-center">
                {isLoading ? (
                  <Skeleton className="h-9 w-32 mx-auto" />
                ) : (
                  <div className={`text-3xl font-bold ${c.color}`}>{formatCurrency(c.value)}</div>
                )}
                <p className="text-sm text-muted-foreground mt-2">{c.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      {isEmpty && (
        <p className="text-center text-sm text-muted-foreground">
          Sem lançamentos no período selecionado.
        </p>
      )}
    </div>
  );
}

function FluxoCaixaContent() {
  return (
    <Card className="m-6">
      <CardContent className="pt-6">
        <p className="text-muted-foreground">Fluxo de Caixa em desenvolvimento</p>
      </CardContent>
    </Card>
  );
}

function RelatoriosContent() {
  return (
    <Card className="m-6">
      <CardContent className="pt-6">
        <p className="text-muted-foreground">Relatórios Financeiros em desenvolvimento</p>
      </CardContent>
    </Card>
  );
}

export function Financeiro() {
  const { companyId } = useCompanyScope();
  const [isNewTxOpen, setIsNewTxOpen] = useState(false);

  const pageState = useModulePageState('dashboard');
  const filters = useModuleFilters(50);

  // Mês selecionado para o Dashboard (formato YYYY-MM).
  // Default = mês corrente; assim que descobrirmos o mês da última transação
  // da empresa, sincronizamos para evitar abrir o dashboard num mês vazio.
  const [selectedMonth, setSelectedMonth] = useState<string>(format(new Date(), 'yyyy-MM'));
  const [userPickedMonth, setUserPickedMonth] = useState(false);

  const { data: lastDataMonth } = useLastTransactionMonth(companyId);

  useEffect(() => {
    if (!userPickedMonth && lastDataMonth && lastDataMonth !== selectedMonth) {
      setSelectedMonth(lastDataMonth);
    }
  }, [lastDataMonth, userPickedMonth, selectedMonth]);

  const handleMonthChange = (value: string) => {
    setUserPickedMonth(true);
    setSelectedMonth(value);
  };

  const monthOptions = useMemo(() => {
    const opts: { value: string; label: string }[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const d = subMonths(new Date(), i);
      const value = format(d, 'yyyy-MM');
      if (seen.has(value)) continue;
      seen.add(value);
      opts.push({ value, label: format(d, "MMMM 'de' yyyy", { locale: ptBR }) });
    }
    // Garante que o mês selecionado (e o último com dados) sempre apareça
    const ensure = (value?: string | null) => {
      if (!value || seen.has(value)) return;
      const [y, m] = value.split('-').map(Number);
      if (!y || !m) return;
      const d = new Date(y, m - 1, 1);
      seen.add(value);
      opts.push({ value, label: format(d, "MMMM 'de' yyyy", { locale: ptBR }) });
    };
    ensure(selectedMonth);
    ensure(lastDataMonth);
    return opts.sort((a, b) => (a.value < b.value ? 1 : -1));
  }, [selectedMonth, lastDataMonth]);

  const { dashStart, dashEnd } = useMemo(() => {
    const [year, month] = selectedMonth.split('-').map(Number);
    const ref = new Date(year, month - 1, 1);
    return { dashStart: startOfMonth(ref), dashEnd: endOfMonth(ref) };
  }, [selectedMonth]);

  const sections = [
    { id: 'dashboard', label: 'Dashboard', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'contas', label: 'Contas', icon: <DollarSign className="h-4 w-4" /> },
    { id: 'fluxo-caixa', label: 'Fluxo de Caixa', icon: <TrendingUp className="h-4 w-4" /> },
    { id: 'relatorios', label: 'Relatórios', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'configuracoes', label: 'Configurações', icon: <Settings className="h-4 w-4" /> },
  ];

  const isDashboard = pageState.activeSection === 'dashboard';

  const toolbar = (
    <div className="flex gap-2 items-center">
      <Input
        placeholder="Buscar contas, transações..."
        value={filters.search}
        onChange={(e) => filters.setSearch(e.target.value)}
        className="flex-1"
      />
      {isDashboard && (
        <Select value={selectedMonth} onValueChange={handleMonthChange}>
          <SelectTrigger className="w-[200px] capitalize">
            <SelectValue placeholder="Selecionar mês" />
          </SelectTrigger>
          <SelectContent>
            {monthOptions.map((opt) => (
              <SelectItem key={opt.value} value={opt.value} className="capitalize">
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <Button
        variant="outline"
        size="sm"
        onClick={() => filters.setIsFiltersOpen(!filters.isFiltersOpen)}
        className="gap-2"
      >
        <Filter className="h-4 w-4" />
        Filtros
        {filters.activeFilterCount > 0 && (
          <span className="ml-1 inline-flex items-center justify-center h-5 w-5 bg-primary text-primary-foreground text-xs rounded-full">
            {filters.activeFilterCount}
          </span>
        )}
      </Button>
      {filters.activeFilterCount > 0 && (
        <Button variant="ghost" size="sm" onClick={filters.resetFilters} className="gap-2">
          <X className="h-4 w-4" />
          Limpar
        </Button>
      )}
      <Button size="sm" className="gap-2" onClick={() => setIsNewTxOpen(true)}>
        <Plus className="h-4 w-4" />
        Nova Transação
      </Button>
    </div>
  );

  return (
    <>
      <ModulePageLayout
        title="Gestão Financeira"
        subtitle="Madeireira"
        icon={<DollarSign className="h-6 w-6" />}
        sections={sections}
        activeSection={pageState.activeSection}
        onSectionChange={pageState.setActiveSection}
        toolbar={toolbar}
      >
        {pageState.activeSection === 'dashboard' && (
          <DashboardContent companyId={companyId} startDate={dashStart} endDate={dashEnd} />
        )}
        {pageState.activeSection === 'contas' && (
          <div className="p-6">
            <TransactionsList />
          </div>
        )}
        {pageState.activeSection === 'fluxo-caixa' && <FluxoCaixaContent />}
        {pageState.activeSection === 'relatorios' && <RelatoriosContent />}
        {pageState.activeSection === 'configuracoes' && (
          <div className="p-6">
            <ConfiguracoesFinanceiras companyId={companyId || ''} />
          </div>
        )}
      </ModulePageLayout>

      <Dialog open={isNewTxOpen} onOpenChange={setIsNewTxOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Nova Transação</DialogTitle>
          </DialogHeader>
          <TransactionForm onSuccess={() => setIsNewTxOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}

export default Financeiro;
