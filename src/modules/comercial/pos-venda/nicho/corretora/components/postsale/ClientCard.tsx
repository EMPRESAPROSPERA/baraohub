/**
 * Card de Cliente Pós-venda - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React from 'react';
import { Card, CardContent } from '@/core/ui/library/card';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { AlertCircle, Calendar, MessageSquare, MoveRight, User } from 'lucide-react';
import { PostSaleClient } from '../../hooks/usePostSaleClients';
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
  const getSituacaoColor = (situacao?: string) => {
    if (!situacao) return 'bg-[--color-muted] text-[--color-muted-foreground]';
    
    const lower = situacao.toLowerCase();
    if (lower.includes('ativo') || lower.includes('normal')) return 'bg-[--color-success]/20 text-[--color-success]';
    if (lower.includes('atraso') || lower.includes('risco')) return 'bg-[--color-warning]/20 text-[--color-warning]';
    if (lower.includes('perdido') || lower.includes('cancelado')) return 'bg-[--color-destructive]/20 text-[--color-destructive]';
    return 'bg-[--color-primary]/20 text-[--color-primary]';
  };

  const getProductIcon = (produto: string) => {
    switch (produto) {
      case 'AUT': return '🚗';
      case 'IMV': return '🏠';
      case 'PES': return '👤';
      case 'Seguro': return '🛡️';
      case 'Plano de Saúde': return '🏥';
      default: return '📋';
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
      className={`mb-3 hover:shadow-md transition-all duration-200 border-l-4 border-l-[--color-primary] bg-[--color-card] border-[--color-border] ${
        onClick ? 'cursor-pointer hover:shadow-lg hover:scale-[1.02]' : ''
      }`}
      onClick={handleCardClick}
    >
      <CardContent className="p-4">
        {/* Header com nome e produto */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <h3 className="font-semibold text-sm text-[--color-foreground] mb-1">{client.pessoa}</h3>
            <div className="flex items-center gap-2 text-xs text-[--color-muted-foreground]">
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

        {/* Informações do cliente */}
        <div className="space-y-2 mb-3">
          {client.telefone && (
            <div className="flex items-center gap-2 text-xs text-[--color-muted-foreground]">
              <User className="h-3 w-3" />
              {client.telefone}
            </div>
          )}
          
          {client.credito && (
            <div className="text-sm font-semibold text-[--color-success]">
              {formatCurrency(client.credito)}
            </div>
          )}

          {client.parcelas_atraso && client.parcelas_atraso > 0 && (
            <div className="flex items-center gap-2 text-xs text-[--color-warning]">
              <AlertCircle className="h-3 w-3" />
              {client.parcelas_atraso} parcela(s) em atraso
            </div>
          )}
        </div>

        {/* Ações */}
        <div className="flex gap-1 pt-2 border-t border-[--color-border]">
          <Button
            size="sm"
            variant="ghost"
            className="flex-1 text-xs h-7"
            onClick={(e) => handleButtonClick(e, () => onRegisterContact(client))}
          >
            <MessageSquare className="h-3 w-3 mr-1" />
            Contato
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="flex-1 text-xs h-7"
            onClick={(e) => handleButtonClick(e, () => onAddObservation(client))}
          >
            <Calendar className="h-3 w-3 mr-1" />
            Observação
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

