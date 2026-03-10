import { useState } from 'react';
import { DollarSign, BarChart3, TrendingUp, Settings, Plus, Filter, X, RotateCcw } from 'lucide-react';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { ModulePageLayout, useModulePageState, useModuleFilters } from '@/core/ui/patterns';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Card, CardContent } from '@/core/ui/library/card';

/**
 * Financeiro (Financial Management) Main Page — Madereira Niche
 *
 * Standard module page using unified ModulePageLayout pattern
 * Ensures visual consistency across all Barão Hub modules
 *
 * Features:
 * - Dashboard with financial metrics
 * - Accounts management (A/R, A/P)
 * - Cash flow monitoring
 * - Financial reports
 * - Settings and configuration
 */

function DashboardContent() {
  return (
    <div className="p-6 space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-green-600">R$ 0,00</div>
              <p className="text-sm text-gray-600 mt-2">Receita Total</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-red-600">R$ 0,00</div>
              <p className="text-sm text-gray-600 mt-2">Despesa Total</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600">R$ 0,00</div>
              <p className="text-sm text-gray-600 mt-2">Saldo Disponível</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="pt-6">
          <p className="text-muted-foreground">Dashboard Financeiro em desenvolvimento</p>
        </CardContent>
      </Card>
    </div>
  );
}

function ContasContent() {
  return (
    <Card className="m-6">
      <CardContent className="pt-6">
        <p className="text-muted-foreground">Gestão de Contas (A/R, A/P) em desenvolvimento</p>
      </CardContent>
    </Card>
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

function ConfiguracoesContent() {
  return (
    <Card className="m-6">
      <CardContent className="pt-6">
        <p className="text-muted-foreground">Configurações Financeiras em desenvolvimento</p>
      </CardContent>
    </Card>
  );
}

export function Financeiro() {
  const { companyId } = useCompanyScope();

  // Use standard state management hooks from pattern library
  const pageState = useModulePageState('dashboard');
  const filters = useModuleFilters(50);

  // Define sections/tabs
  const sections = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <BarChart3 className="h-4 w-4" />,
    },
    {
      id: 'contas',
      label: 'Contas',
      icon: <DollarSign className="h-4 w-4" />,
    },
    {
      id: 'fluxo-caixa',
      label: 'Fluxo de Caixa',
      icon: <TrendingUp className="h-4 w-4" />,
    },
    {
      id: 'relatorios',
      label: 'Relatórios',
      icon: <BarChart3 className="h-4 w-4" />,
    },
    {
      id: 'configuracoes',
      label: 'Configurações',
      icon: <Settings className="h-4 w-4" />,
    },
  ];

  // Unified toolbar with search and filters
  const toolbar = (
    <div className="flex gap-2 items-center">
      <Input
        placeholder="Buscar contas, transações..."
        value={filters.search}
        onChange={(e) => filters.setSearch(e.target.value)}
        className="flex-1"
      />
      <Button
        variant="outline"
        size="sm"
        onClick={() => filters.setIsFiltersOpen(!filters.isFiltersOpen)}
        className="gap-2"
      >
        <Filter className="h-4 w-4" />
        Filtros
        {filters.activeFilterCount > 0 && (
          <span className="ml-1 inline-flex items-center justify-center h-5 w-5 bg-blue-600 text-white text-xs rounded-full">
            {filters.activeFilterCount}
          </span>
        )}
      </Button>
      {filters.activeFilterCount > 0 && (
        <Button
          variant="ghost"
          size="sm"
          onClick={filters.resetFilters}
          className="gap-2"
        >
          <X className="h-4 w-4" />
          Limpar
        </Button>
      )}
      <Button size="sm" className="gap-2">
        <Plus className="h-4 w-4" />
        Nova Transação
      </Button>
    </div>
  );

  return (
    <ModulePageLayout
      // Header Configuration
      title="Gestão Financeira"
      subtitle="Madeireira"
      icon={<DollarSign className="h-6 w-6" />}

      // Sections/Tabs Configuration
      sections={sections}
      activeSection={pageState.activeSection}
      onSectionChange={pageState.setActiveSection}

      // Layout Components
      toolbar={toolbar}

      // Content based on active section
    >
      {pageState.activeSection === 'dashboard' && <DashboardContent />}
      {pageState.activeSection === 'contas' && <ContasContent />}
      {pageState.activeSection === 'fluxo-caixa' && <FluxoCaixaContent />}
      {pageState.activeSection === 'relatorios' && <RelatoriosContent />}
      {pageState.activeSection === 'configuracoes' && <ConfiguracoesContent />}
    </ModulePageLayout>
  );
}

export default Financeiro;
