
import React, { useState } from 'react';
import { Card, CardContent } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { AlertCircle, Calendar, MessageSquare, MoveRight, User } from 'lucide-react';
import { PostSaleClient } from '@/modules/comercial/pos-venda/nicho/madereira/hooks/usePostSaleClients';
import { format, isValid, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatCurrency } from '../../utils/formatters';

interface ClientCardProps {
  client: PostSaleClient;
  onRegisterContact: (client: PostSaleClient) => void;
  onAddObservation: (client: PostSaleClient) => void;
  onMoveStage: (client: PostSaleClient) => void;
  onClick?: (client: PostSaleClient) => void;
}

export const ClientCard: React.FC<ClientCardProps> = ({
  client,
  onRegisterContact,
  onAddObservation,
  onMoveStage,
  onClick,
}) => {
  const getSituacaoColor = (situacao: string | undefined) => {
    if (!situacao) return 'bg-muted/50 dark:bg-muted/30 text-gray-800';
    
    const lower = situacao.toLowerCase();
    if (lower.includes('ativo')) return 'bg-green-100 text-green-800';
    if (lower.includes('atraso') || lower.includes('risco')) return 'bg-yellow-100 text-yellow-800';
    if (lower.includes('perdido') || lower.includes('cancelado')) return 'bg-red-100 text-red-800';
    return 'bg-blue-100 text-blue-800';
  };

  const getProductIcon = (produto: string) => {
    switch (produto) {
      case 'AUT':
        return '??';
      case 'IMV':
        return '??';
      case 'PES':
        return '??';
      case 'Seguro':
        return '???';
      case 'Plano de Sa�de':
        return '??';
      default:
        return '??';
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return null;
    try {
      const date = parseISO(dateString);
      return isValid(date) ? format(date, 'dd/MM/yyyy', { locale: ptBR }) : dateString;
    } catch {
      return dateString;
    }
  };

  const handleCardClick = () => {
    if (onClick) {
      onClick(client);
    }
  };

  const handleButtonClick = (e: React.MouseEvent, action: () => void) => {
    e.stopPropagation();
    action();
  };

  return (
    <Card 
      className={`mb-3 hover:shadow-md transition-all duration-200 border-l-4 border-l-blue-500 ${
        onClick ? 'cursor-pointer hover:shadow-lg hover:scale-[1.02]' : ''
      }`}
      onClick={handleCardClick}
    >
      <CardContent className="p-4">
        {/* Header com nome e produto */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <h3 className="font-semibold text-sm text-foreground dark:text-foreground mb-1">{client.pessoa}</h3>
            <div className="flex items-center gap-2 text-xs text-muted-foreground dark:text-muted-foreground/80">
              <span className="text-lg">{getProductIcon(client.produto)}</span>
              <span>{client.produto}</span>
            </div>
          </div>
          
          {client.situacao_atual && (
            <Badge className={getSituacaoColor(client.situacao_atual)} variant="secondary">
              {client.situacao_atual}
            </Badge>
          )}
        </div>

        {/* Informa��es do cliente */}
        <div className="space-y-1 mb-3">
          {client.telefone && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground dark:text-muted-foreground/80">
              <span className="text-xs">??</span>
              <span>{client.telefone}</span>
            </div>
          )}
          {client.email && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground dark:text-muted-foreground/80">
              <span className="text-xs">??</span>
              <span>{client.email}</span>
            </div>
          )}
          {client.cpf_cnpj && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground dark:text-muted-foreground/80">
              <span className="text-xs">??</span>
              <span>{client.cpf_cnpj}</span>
            </div>
          )}
          {client.grupo && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground dark:text-muted-foreground/80">
              <User className="w-3 h-3" />
              <span>Grupo: {client.grupo}</span>
            </div>
          )}
          {client.cota && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground dark:text-muted-foreground/80">
              <span className="text-xs">??</span>
              <span>Cota: {client.cota}</span>
            </div>
          )}
          {client.contratos && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground dark:text-muted-foreground/80">
              <span className="text-xs">??</span>
              <span>Contrato: {client.contratos}</span>
            </div>
          )}
        </div>

        {/* Informa��es financeiras */}
        <div className="mb-3 p-2 bg-muted/30 dark:bg-muted/20 rounded text-xs">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="text-green-600">? Pagas: {client.parcelas_pagas || 0}</span>
            </div>
            <div>
              <span className="text-red-600">?? Atraso: {client.parcelas_atraso || 0}</span>
            </div>
            {client.credito && client.credito > 0 && (
              <div className="col-span-2">
                <span className="text-blue-600">?? Cr�dito: {formatCurrency(client.credito)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Parceiro/Vendedor */}
        {client.parceiro_vendedor_nome && (
          <div className="mb-3 p-2 bg-blue-50 rounded text-xs border border-blue-200">
            <div className="flex items-center gap-2">
              <User className="w-3 h-3 text-blue-600" />
              <span className="font-medium text-blue-700">
                {client.parceiro_vendedor_tipo === 'vendedor' ? 'Vendedor' : 'Parceiro'}:
              </span>
              <span className="text-blue-800">{client.parceiro_vendedor_nome}</span>
            </div>
          </div>
        )}

        {/* Data da venda */}
        {client.data_venda && (
          <div className="mb-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground dark:text-muted-foreground/80">
              <Calendar className="w-3 h-3" />
              <span>Venda: {formatDate(client.data_venda)}</span>
            </div>
          </div>
        )}

        {/* Situa��o de cobran�a */}
        {client.situacao_cobranca && (
          <div className="mb-3 p-2 bg-yellow-50 rounded text-xs">
            <p className="text-foreground dark:text-foreground">
              <strong>Cobran�a:</strong> {client.situacao_cobranca}
            </p>
          </div>
        )}

        {/* Bot�es de a��o */}
        <div className="flex gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => handleButtonClick(e, () => onRegisterContact(client))}
            className="flex-1 h-8 text-xs"
          >
            <User className="w-3 h-3 mr-1" />
            Contato
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => handleButtonClick(e, () => onAddObservation(client))}
            className="flex-1 h-8 text-xs"
          >
            <MessageSquare className="w-3 h-3 mr-1" />
            Obs
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => handleButtonClick(e, () => onMoveStage(client))}
            className="h-8 text-xs"
          >
            <MoveRight className="w-3 h-3" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
