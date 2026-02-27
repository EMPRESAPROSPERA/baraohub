/**
 * Página principal de Pós-venda - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { BarChart3, Calendar, FileX, Kanban, RefreshCw, Table, Users } from 'lucide-react';
import { ClientPortfolioKanban } from '../components/postsale/ClientPortfolioKanban';
import { ClientsTable } from '../components/postsale/ClientsTable';
import { ClientFilters, usePostSaleClients } from '../hooks/usePostSaleClients';

const PosVenda = () => {
  const [activeTab, setActiveTab] = useState('portfolio');
  const [filters, setFilters] = useState<ClientFilters>({});
  const [hasSearched, setHasSearched] = useState(false);
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [refreshKey, setRefreshKey] = useState(0);

  const { data: clients, isLoading, refetch } = usePostSaleClients(filters);

  const handleRefreshData = () => {
    refetch();
    setRefreshKey(prev => prev + 1);
  };

  // Contadores
  const clientCounts = {
    total: clients?.length || 0,
    ativo: clients?.filter(c => c.situacao_atual === 'Normal').length || 0,
    emRisco: clients?.filter(c => 
      c.situacao_atual === 'Normal' && c.parcelas_atraso && c.parcelas_atraso > 0
    ).length || 0,
    perdido: clients?.filter(c => c.situacao_atual === 'Cancelada').length || 0,
  };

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

  return (
    <div className="h-[calc(100vh-6rem)] bg-[--color-background] mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-[--color-border]">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-[--color-border] bg-[--color-card]">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-[--color-foreground]">
              Gestão Pós-venda - {clientCounts.total} Clientes
            </h1>
            <p className="text-sm text-[--color-muted-foreground]">
              {isLoading ? "Carregando dados..." : `${clientCounts.total} clientes carregados`}
            </p>
          </div>
          {activeTab === 'portfolio' && (
            <div className="flex items-center gap-2">
              <div className="flex items-center border border-[--color-border] rounded-md">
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
            </div>
          )}
        </div>
      </div>
      
      {/* Tabs Navigation */}
      <div className="flex-shrink-0 px-6 py-3 border-b border-[--color-border] bg-[--color-card]">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4 bg-[--color-muted] border border-[--color-border]">
            <TabsTrigger value="portfolio" className="flex items-center gap-2 data-[state=active]:bg-[--color-primary] data-[state=active]:text-white">
              <Users className="h-4 w-4" />
              Carteira de Clientes
            </TabsTrigger>
            <TabsTrigger value="timeline" className="flex items-center gap-2 data-[state=active]:bg-[--color-primary] data-[state=active]:text-white">
              <Calendar className="h-4 w-4" />
              Timeline
            </TabsTrigger>
            <TabsTrigger value="cancellations" className="flex items-center gap-2 data-[state=active]:bg-[--color-primary] data-[state=active]:text-white">
              <FileX className="h-4 w-4" />
              Cancelamentos
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2 data-[state=active]:bg-[--color-primary] data-[state=active]:text-white">
              <BarChart3 className="h-4 w-4" />
              Analytics
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 bg-[--color-background] p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
          <TabsContent value="portfolio" className="mt-0 flex-1 min-h-0 overflow-auto">
            <div className="space-y-4">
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
            <div className="text-center py-12 text-[--color-muted-foreground]">
              Timeline será implementada aqui
            </div>
          </TabsContent>

          <TabsContent value="cancellations" className="mt-0 flex-1 min-h-0 overflow-auto">
            <div className="text-center py-12 text-[--color-muted-foreground]">
              Gestão de cancelamentos será implementada aqui
            </div>
          </TabsContent>

          <TabsContent value="analytics" className="mt-0 flex-1 min-h-0 overflow-auto">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-6 border border-[--color-border] rounded-lg bg-[--color-card]">
                <div className="text-3xl font-bold text-[--color-success] mb-2">{clientCounts.ativo}</div>
                <div className="text-sm text-[--color-muted-foreground]">Clientes Ativos (Normal)</div>
              </div>
              <div className="text-center p-6 border border-[--color-border] rounded-lg bg-[--color-card]">
                <div className="text-3xl font-bold text-[--color-warning] mb-2">{clientCounts.emRisco}</div>
                <div className="text-sm text-[--color-muted-foreground]">Em Risco (Normal + Atraso)</div>
              </div>
              <div className="text-center p-6 border border-[--color-border] rounded-lg bg-[--color-card]">
                <div className="text-3xl font-bold text-[--color-destructive] mb-2">{clientCounts.perdido}</div>
                <div className="text-sm text-[--color-muted-foreground]">Perdidos (Cancelada)</div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default PosVenda;

