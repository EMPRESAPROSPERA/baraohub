
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { PostSaleClient } from '@/modules/comercial/pos-venda/nicho/madereira/hooks/usePostSaleClients';
import { ClientCard } from './ClientCard';
import { ClientActionModals } from './ClientActionModals';
import { ClientDetailsPopup } from './ClientDetailsPopup';
import { IniciarAtendimentoModal } from './IniciarAtendimentoModal';
import { AssignParceiroVendedorModal } from './AssignParceiroVendedorModal';
import { ClientTimelinePopup } from './ClientTimelinePopup';

interface ClientPortfolioKanbanProps {
  clients: PostSaleClient[];
  isLoading?: boolean;
}

export const ClientPortfolioKanban: React.FC<ClientPortfolioKanbanProps> = ({
  clients,
  isLoading,
}) => {
  const [selectedClient, setSelectedClient] = useState<PostSaleClient | null>(null);
  const [modalType, setModalType] = useState<'contact' | 'observation' | 'move' | null>(null);
  
  // Novos estados para os modais
  const [showDetailsPopup, setShowDetailsPopup] = useState(false);
  const [showAtendimentoModal, setShowAtendimentoModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showTimelineModal, setShowTimelineModal] = useState(false);

  const handleOpenModal = (client: PostSaleClient, type: 'contact' | 'observation' | 'move') => {
    setSelectedClient(client);
    setModalType(type);
  };

  const handleCloseModal = () => {
    setSelectedClient(null);
    setModalType(null);
  };

  // Novos handlers
  const handleCardClick = (client: PostSaleClient) => {
    setSelectedClient(client);
    setShowDetailsPopup(true);
  };

  const handleAtender = (client: PostSaleClient) => {
    setSelectedClient(client);
    setShowDetailsPopup(false);
    setShowAtendimentoModal(true);
  };

  const handleAssignParceiro = (client: PostSaleClient) => {
    setSelectedClient(client);
    setShowDetailsPopup(false);
    setShowAssignModal(true);
  };

  const handleViewTimeline = (client: PostSaleClient) => {
    setSelectedClient(client);
    setShowDetailsPopup(false);
    setShowTimelineModal(true);
  };

  const handleCloseAllModals = () => {
    setSelectedClient(null);
    setShowDetailsPopup(false);
    setShowAtendimentoModal(false);
    setShowAssignModal(false);
    setShowTimelineModal(false);
  };

  // L�GICA DE AGRUPAMENTO DEFINITIVA - Baseada nos dados reais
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

  console.log('?? KANBAN SOLU��O DEFINITIVA - Distribui��o dos clientes:', {
    total: clients.length,
    ativo: ativoClients.length,
    emRisco: emRiscoClients.length,
    perdido: perdidoClients.length,
    validacao: ativoClients.length + perdidoClients.length === clients.length ? '?' : '?'
  });

  const KanbanColumn: React.FC<{
    title: string;
    clients: PostSaleClient[];
    color: string;
    bgColor: string;
  }> = ({ title, clients, color, bgColor }) => (
    <div className="flex-1 min-w-0">
      <Card className="h-full bg-gradient-to-br from-white to-muted/30 dark:to-muted/20/50 shadow-md border border-border/60 dark:border-border/40 hover:shadow-lg transition-all duration-200">
        <CardHeader className="py-2 px-3 pb-1.5 bg-gradient-to-r from-muted/30 dark:from-muted/20/50 to-white border-b border-border/60 dark:border-border/40">
          <CardTitle className="flex items-center justify-between text-xs">
            <span className="font-semibold text-foreground dark:text-foreground">{title}</span>
            <Badge variant="secondary" className={`${bgColor} ${color} text-[10px] px-1.5 py-0.5`}>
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
                onRegisterContact={(client) => handleOpenModal(client, 'contact')}
                onAddObservation={(client) => handleOpenModal(client, 'observation')}
                onMoveStage={(client) => handleOpenModal(client, 'move')}
              />
            ))}
            {clients.length === 0 && (
              <div className="text-center py-8 text-muted-foreground dark:text-muted-foreground/70">
                <div className="text-3xl mb-2">??</div>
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
          <Card key={i} className="h-full">
            <CardContent className="p-6">
              <div className="animate-pulse space-y-4">
                <div className="h-4 bg-muted dark:bg-muted/50 rounded w-1/2"></div>
                <div className="space-y-3">
                  {[...Array(3)].map((_, j) => (
                    <div key={j} className="h-20 bg-muted dark:bg-muted/50 rounded"></div>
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
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <KanbanColumn
          title={`Ativo (Normal) - ${ativoClients.length}`}
          clients={ativoClients}
          color="text-green-700"
          bgColor="bg-green-100"
        />
        <KanbanColumn
          title={`Em Risco (Normal + Atraso) - ${emRiscoClients.length}`}
          clients={emRiscoClients}
          color="text-yellow-700"
          bgColor="bg-yellow-100"
        />
        <KanbanColumn
          title={`Perdido (Cancelada) - ${perdidoClients.length}`}
          clients={perdidoClients}
          color="text-red-700"
          bgColor="bg-red-100"
        />
      </div>

      <ClientActionModals
        client={selectedClient}
        modalType={modalType}
        onClose={handleCloseModal}
      />

      <ClientDetailsPopup
        client={selectedClient}
        isOpen={showDetailsPopup}
        onClose={handleCloseAllModals}
        onAtender={handleAtender}
        onRegisterContact={(client) => {
          setShowDetailsPopup(false);
          handleOpenModal(client, 'contact');
        }}
        onAddObservation={(client) => {
          setShowDetailsPopup(false);
          handleOpenModal(client, 'observation');
        }}
        onMoveStage={(client) => {
          setShowDetailsPopup(false);
          handleOpenModal(client, 'move');
        }}
        onAssignParceiro={handleAssignParceiro}
        onViewTimeline={handleViewTimeline}
      />

      <IniciarAtendimentoModal
        isOpen={showAtendimentoModal}
        onClose={handleCloseAllModals}
        cliente={selectedClient ? {
          id: selectedClient.id,
          pessoa: selectedClient.pessoa,
          telefone: selectedClient.telefone
        } : null}
      />

      <AssignParceiroVendedorModal
        isOpen={showAssignModal}
        onClose={handleCloseAllModals}
        client={selectedClient}
      />

      <ClientTimelinePopup
        clientId={selectedClient?.id || ''}
        clientName={selectedClient?.pessoa || ''}
        isOpen={showTimelineModal}
        onClose={handleCloseAllModals}
      />
    </>
  );
};
