
import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { PostSaleTimeline } from '../components/postsale/PostSaleTimeline';
import { CancellationManager } from '../components/postsale/CancellationManager';
import { ClientSegmentationModal } from '../components/postsale/ClientSegmentationModal';
import { ClientsTable } from '../components/postsale/ClientsTable';
import { ClientPortfolioKanban } from '../components/postsale/ClientPortfolioKanban';
import { ClientPortfolioFilters } from '../components/postsale/ClientPortfolioFilters';
import { PostSaleImportModal } from '../components/postsale/PostSaleImportModal';
import { RealPostSaleImportModal } from '../components/postsale/RealPostSaleImportModal';
import { IniciarAtendimentoModal } from '../components/postsale/IniciarAtendimentoModal';
import { BarChart3, Calendar, FileSpreadsheet, FileX, Kanban, RefreshCw, Table, Upload, Users } from 'lucide-react';
import { ClientFilters, usePostSaleClients } from '../hooks/usePostSaleClients';

const PosVenda = () => {
  const [activeTab, setActiveTab] = useState('portfolio');
  const [filters, setFilters] = useState<ClientFilters>({});
  const [hasSearched, setHasSearched] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isRealImportModalOpen, setIsRealImportModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [refreshKey, setRefreshKey] = useState(0);
  const [isAtendimentoModalOpen, setIsAtendimentoModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<unknown>(null);

  // Buscar TODOS os clientes com a solução definitiva
  const { data: clients, isLoading, refetch, error } = usePostSaleClients();

  useEffect(() => {
    console.log('🎯 SOLUÇÃO DEFINITIVA - UI React Effect executado');
    console.log('📊 Total de clientes carregados na UI:', clients?.length || 0);
    console.log('🎯 Meta esperada: 1092 clientes');
    console.log('✅ Status:', clients?.length === 1092 ? 'PERFEITO! TODOS CARREGADOS!' : `INCOMPLETO: Faltam ${1092 - (clients?.length || 0)} clientes`);
    console.log('⚠️ Erro presente:', error ? 'SIM' : 'NÃO');
    console.log('⏳ Carregando:', isLoading ? 'SIM' : 'NÃO');
    
    if (clients && clients.length > 0) {
      console.log('🔍 Verificação dos dados na UI...');
      console.log('📋 Amostra dos primeiros 2 clientes:', clients.slice(0, 2));
      
      // Verificar integridade dos dados
      const normalCount = clients.filter(c => c.situacao_atual === 'Normal').length;
      const canceladaCount = clients.filter(c => c.situacao_atual === 'Cancelada').length;
      
      console.log('📈 Verificação de integridade dos dados:');
      console.log('✅ Normal:', normalCount);
      console.log('❌ Cancelada:', canceladaCount);
      console.log('📊 Total verificado:', normalCount + canceladaCount);
      console.log('🎯 Esperado: Normal(700) + Cancelada(392) = 1092');
    }
  }, [clients, isLoading, error]);

  const handleSearch = (newFilters: ClientFilters) => {
    console.log('🔧 SOLUÇÃO DEFINITIVA - Aplicando filtros:', newFilters);
    setFilters(newFilters);
    setHasSearched(true);
  };

  const handleImportComplete = () => {
    console.log('🔄 SOLUÇÃO DEFINITIVA - Callback de importação completa');
    setIsImportModalOpen(false);
    setIsRealImportModalOpen(false);
    refetch();
    setRefreshKey(prev => prev + 1);
    console.log('✅ Atualização pós-importação concluída');
  };

  const handleRefreshData = () => {
    console.log('🔄 SOLUÇÃO DEFINITIVA - Refresh manual executado');
    refetch();
    setRefreshKey(prev => prev + 1);
  };

  // CONTADORES DEFINITIVOS - Baseados nos dados reais do banco
  const clientCounts = {
    total: clients?.length || 0,
    ativo: clients?.filter(c => c.situacao_atual === 'Normal').length || 0,
    emRisco: clients?.filter(c => 
      c.situacao_atual === 'Normal' && c.parcelas_atraso && c.parcelas_atraso > 0
    ).length || 0,
    perdido: clients?.filter(c => c.situacao_atual === 'Cancelada').length || 0,
  };

  console.log('🎯 CONTADORES DEFINITIVOS DA UI:', clientCounts);
  console.log('🧮 Soma verificação:', clientCounts.ativo + clientCounts.perdido, '(Normal + Cancelada)');
  console.log('✅ Validação final:', clientCounts.total === 1092 ? 'SUCESSO TOTAL!' : 'AINDA INCOMPLETO');

  // Filtrar clientes se houver filtros aplicados
  const filteredClients = hasSearched && Object.keys(filters).length > 0 
    ? clients?.filter(client => {
        if (filters.produto && client.produto !== filters.produto) return false;
        if (filters.situacao_atual && client.situacao_atual !== filters.situacao_atual) return false;
        if (filters.pessoa && !client.pessoa.toLowerCase().includes(filters.pessoa.toLowerCase())) return false;
        if (filters.grupo && client.grupo && !client.grupo.toLowerCase().includes(filters.grupo.toLowerCase())) return false;
        if (filters.credito_min && (!client.credito || client.credito < filters.credito_min)) return false;
        if (filters.credito_max && (!client.credito || client.credito > filters.credito_max)) return false;
        if (filters.parcelas_atraso && (!client.parcelas_atraso || client.parcelas_atraso === 0)) return false;
        return true;
      }) || []
    : clients || [];

  const statusMessage = isLoading 
    ? "⏳ Carregando dados..." 
    : error 
    ? "❌ Erro ao carregar dados" 
    : clientCounts.total === 1092 
    ? "✅ TODOS OS 1092 CLIENTES CARREGADOS!" 
    : `⚠️ Carregados ${clientCounts.total}/1092 clientes`;

  // Ações do header condicionais por tab
  const headerActions = activeTab === 'portfolio' ? (
    <div className="flex items-center gap-2">
      <div className="flex items-center border rounded-md">
        <Button
          variant={viewMode === 'kanban' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setViewMode('kanban')}
          className="rounded-r-none"
        >
          <Kanban className="h-4 w-4 mr-1" />
          Kanban
        </Button>
        <Button
          variant={viewMode === 'table' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setViewMode('table')}
          className="rounded-l-none"
        >
          <Table className="h-4 w-4 mr-1" />
          Tabela
        </Button>
      </div>
      <Button 
        onClick={handleRefreshData}
        variant="outline"
        size="sm"
        className="flex items-center gap-2"
        disabled={isLoading}
      >
        <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
        Atualizar
      </Button>
      <Button 
        onClick={() => setIsRealImportModalOpen(true)}
        className="flex items-center gap-2 bg-gradient-to-r from-green-500 to-blue-600 text-white hover:from-green-600 hover:to-blue-700"
      >
        <FileSpreadsheet className="h-4 w-4" />
        Importar 14 Campos
      </Button>
    </div>
  ) : null;

  // Navegação por tabs como filtros
  const tabsNavigation = (
    <Tabs value={activeTab} onValueChange={setActiveTab}>
      <TabsList className="grid w-full grid-cols-4">
        <TabsTrigger value="portfolio" className="flex items-center gap-2">
          <Users className="h-4 w-4" />
          Carteira de Clientes
        </TabsTrigger>
        <TabsTrigger value="timeline" className="flex items-center gap-2">
          <Calendar className="h-4 w-4" />
          Timeline
        </TabsTrigger>
        <TabsTrigger value="cancellations" className="flex items-center gap-2">
          <FileX className="h-4 w-4" />
          Cancelamentos
        </TabsTrigger>
        <TabsTrigger value="analytics" className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4" />
          Analytics
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );

  return (
    <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border/60 dark:border-border/40">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-accent/20 dark:from-accent/10 via-background dark:via-background to-accent/20 dark:to-accent/10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Gestão Pós-venda - {clientCounts.total} Clientes
            </h1>
            <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
              {statusMessage}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {headerActions}
          </div>
        </div>
      </div>
      
      {/* Tabs Navigation */}
      <div className="flex-shrink-0 px-6 py-3 border-b border-border/60 dark:border-border/40 bg-card/50 dark:bg-card/30">
        {tabsNavigation}
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 bg-card/50 dark:bg-card/30 p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
          <TabsContent value="portfolio" className="mt-0 flex-1 min-h-0 overflow-auto">
            <div className="space-y-4">
              <div className="text-center">
                <ClientSegmentationModal 
                  onSearch={handleSearch} 
                  clientCount={clients?.length}
                  isLoading={isLoading}
                />
              </div>
              
              <ClientPortfolioFilters
                filters={filters}
                onFiltersChange={setFilters}
                clientCounts={clientCounts}
              />
              
              {viewMode === 'kanban' ? (
                <ClientPortfolioKanban 
                  clients={filteredClients} 
                  isLoading={isLoading}
                  key={`kanban-${refreshKey}`}
                />
              ) : (
                <ClientsTable 
                  clients={filteredClients} 
                  isLoading={isLoading}
                  key={`table-${refreshKey}`}
                />
              )}
            </div>
          </TabsContent>

          <TabsContent value="timeline" className="mt-0 flex-1 min-h-0 overflow-auto">
            <PostSaleTimeline />
          </TabsContent>

          <TabsContent value="cancellations" className="mt-0 flex-1 min-h-0 overflow-auto">
            <CancellationManager />
          </TabsContent>

          <TabsContent value="analytics" className="mt-0 flex-1 min-h-0 overflow-auto">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Analytics Definitivos - {clientCounts.total} Clientes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center p-6 border rounded-lg">
                    <div className="text-3xl font-bold text-green-600 mb-2">{clientCounts.ativo}</div>
                    <div className="text-sm text-muted-foreground dark:text-muted-foreground/80">Clientes Ativos (Normal)</div>
                  </div>
                  <div className="text-center p-6 border rounded-lg">
                    <div className="text-3xl font-bold text-yellow-600 mb-2">{clientCounts.emRisco}</div>
                    <div className="text-sm text-muted-foreground dark:text-muted-foreground/80">Em Risco (Normal + Atraso)</div>
                  </div>
                  <div className="text-center p-6 border rounded-lg">
                    <div className="text-3xl font-bold text-red-600 mb-2">{clientCounts.perdido}</div>
                    <div className="text-sm text-muted-foreground dark:text-muted-foreground/80">Perdidos (Cancelada)</div>
                  </div>
                </div>
                
                {/* Validação Visual Definitiva */}
                <div className="mt-4 p-4 bg-muted/30 dark:bg-muted/20 rounded-lg">
                  <h4 className="font-semibold mb-2">✅ Validação Final dos Dados:</h4>
                  <p className="text-sm">
                    Total carregado: <strong>{clientCounts.total}</strong> 
                    {clientCounts.total === 1092 ? ' ✅ PERFEITO!' : ` ⚠️ Faltam ${1092 - clientCounts.total}`}
                  </p>
                  <p className="text-sm">
                    Distribuição: Normal({clientCounts.ativo}) + Cancelada({clientCounts.perdido}) = {clientCounts.ativo + clientCounts.perdido}
                  </p>
                  <p className="text-sm">
                    Status geral: <strong>{clientCounts.total === 1092 ? 'SOLUÇÃO DEFINITIVA FUNCIONANDO!' : 'AINDA CORRIGINDO...'}</strong>
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Modals */}
      <PostSaleImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportComplete={handleImportComplete}
      />

      <RealPostSaleImportModal
        isOpen={isRealImportModalOpen}
        onClose={() => setIsRealImportModalOpen(false)}
        onImportComplete={handleImportComplete}
      />

      <IniciarAtendimentoModal
        isOpen={isAtendimentoModalOpen}
        onClose={() => setIsAtendimentoModalOpen(false)}
        cliente={selectedClient}
      />
    </div>
  );
};

export default PosVenda;
