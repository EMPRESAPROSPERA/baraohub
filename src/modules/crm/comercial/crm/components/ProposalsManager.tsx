
import React, { useState } from 'react';
import { Button } from "@/core/ui/library/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Plus, ExternalLink, Edit, FileText } from 'lucide-react';
import { useProposals } from '../hooks/useProposals';
import { CreateProposalModal } from './CreateProposalModal';
import { formatCurrency } from '../utils/formatters';
import { getStatusColorClass } from '../utils/stageUtils';

export const ProposalsManager = () => {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const { data: proposals, isLoading } = useProposals();


  const getStatusText = (status: string) => {
    switch (status) {
      case 'draft': return 'Rascunho';
      case 'sent': return 'Enviada';
      case 'approved': return 'Aprovada';
      case 'rejected': return 'Rejeitada';
      default: return status;
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground dark:text-foreground">Propostas</h1>
          <p className="text-muted-foreground dark:text-muted-foreground/80">Gerencie suas propostas comerciais</p>
        </div>
        <Button
          onClick={() => setIsCreateModalOpen(true)}
          className="mp-glass-button"
        >
          <Plus className="w-4 h-4 mr-2" />
          Nova Proposta
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {proposals?.map((proposal) => (
          <Card key={proposal.id} className="mp-glass-card hover:shadow-lg transition-all duration-200">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <CardTitle className="text-lg">{proposal.title}</CardTitle>
                  <CardDescription className="text-sm">
                    {formatCurrency(proposal.value)}
                  </CardDescription>
                </div>
                <Badge className={getStatusColorClass(proposal.status)}>
                  {getStatusText(proposal.status)}
                </Badge>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-4">
              {proposal.description && (
                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 line-clamp-3">
                  {proposal.description}
                </p>
              )}
              
              <div className="text-xs text-muted-foreground dark:text-muted-foreground/70">
                Criada em: {new Date(proposal.created_at).toLocaleDateString('pt-BR')}
                {proposal.sent_date && (
                  <>
                    <br />
                    Enviada em: {new Date(proposal.sent_date).toLocaleDateString('pt-BR')}
                  </>
                )}
              </div>

              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="flex-1">
                  <Edit className="w-4 h-4 mr-1" />
                  Editar
                </Button>
                {proposal.webhook_url && (
                  <Button variant="outline" size="sm" className="flex-1">
                    <ExternalLink className="w-4 h-4 mr-1" />
                    Webhook
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {(!proposals || proposals.length === 0) && (
        <div className="text-center py-12">
          <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-foreground dark:text-foreground mb-2">
            Nenhuma proposta encontrada
          </h3>
          <p className="text-muted-foreground dark:text-muted-foreground/80 mb-4">
            Comece criando sua primeira proposta comercial
          </p>
          <Button
            onClick={() => setIsCreateModalOpen(true)}
            className="mp-glass-button"
          >
            <Plus className="w-4 h-4 mr-2" />
            Nova Proposta
          </Button>
        </div>
      )}

      <CreateProposalModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
    </div>
  );
};
