/**
 * Kanban de Carteira de Clientes Pós-venda - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Badge } from '@/core/ui/library/badge';
import { PostSaleClient } from '../../hooks/usePostSaleClients';
import { ClientCard } from './ClientCard';

interface ClientPortfolioKanbanProps {
  clients: PostSaleClient[];
  isLoading?: boolean;
}

export const ClientPortfolioKanban: React.FC<ClientPortfolioKanbanProps> = ({
  clients,
  isLoading,
}) => {
  const [selectedClient, setSelectedClient] = useState<PostSaleClient | null>(null);

  // Lógica de agrupamento
  const getColumnClients = (tipo: string) => {
    switch (tipo) {
      case 'ativo':
        return clients.filter(c => c.situacao_atual === 'Normal');
      case 'em_risco':
        return clients.filter(c => 
          c.situacao_atual === 'Normal' && c.parcelas_atraso && c.parcelas_atraso > 0
        );
      case 'perdido':
        return clients.filter(c => c.situacao_atual === 'Cancelada');
      default:
        return [];
    }
  };

  const ativoClients = getColumnClients('ativo');
  const emRiscoClients = getColumnClients('em_risco');
  const perdidoClients = getColumnClients('perdido');

  const handleCardClick = (client: PostSaleClient) => {
    setSelectedClient(client);
    // TODO: Abrir modal de detalhes
  };

  const handleRegisterContact = (client: PostSaleClient) => {
    // TODO: Abrir modal de contato
    console.log('Registrar contato:', client);
  };

  const handleAddObservation = (client: PostSaleClient) => {
    // TODO: Abrir modal de observação
    console.log('Adicionar observação:', client);
  };

  const handleMoveStage = (client: PostSaleClient) => {
    // TODO: Abrir modal de mover estágio
    console.log('Mover estágio:', client);
  };

  const KanbanColumn: React.FC<{
    title: string;
    clients: PostSaleClient[];
    color: string;
  }> = ({ title, clients, color }) => (
    <div className="flex-1 min-w-0">
      <Card className="h-full bg-[--color-card] border-[--color-border] shadow-md hover:shadow-lg transition-all duration-200">
        <CardHeader className="py-2 px-3 pb-1.5 bg-[--color-muted]/50 border-b border-[--color-border]">
          <CardTitle className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[--color-foreground]">{title}</span>
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0.5" style={{ backgroundColor: `${color}20`, color }}>
              {clients.length}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-2 px-2 pb-1.5">
          <div className="space-y-2 max-h-[calc(100vh-16rem)] overflow-y-auto kanban-column-scroll">
            {clients.map((client) => (
              <ClientCard
                key={client.id}
                client={client}
                onClick={handleCardClick}
                onRegisterContact={handleRegisterContact}
                onAddObservation={handleAddObservation}
                onMoveStage={handleMoveStage}
              />
            ))}
            {clients.length === 0 && (
              <div className="text-center py-8 text-[--color-muted-foreground]">
                <div className="text-3xl mb-2">📋</div>
                <p className="text-sm">Nenhum cliente nesta etapa</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-96">
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="h-full bg-[--color-card] border-[--color-border]">
            <CardContent className="p-6">
              <div className="animate-pulse space-y-4">
                <div className="h-4 bg-[--color-muted] rounded w-1/2"></div>
                <div className="space-y-3">
                  {[...Array(3)].map((_, j) => (
                    <div key={j} className="h-20 bg-[--color-muted] rounded"></div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <KanbanColumn
        title="Ativos"
        clients={ativoClients}
        color="var(--color-success)"
      />
      <KanbanColumn
        title="Em Risco"
        clients={emRiscoClients}
        color="var(--color-warning)"
      />
      <KanbanColumn
        title="Perdidos"
        clients={perdidoClients}
        color="var(--color-destructive)"
      />
    </div>
  );
};

