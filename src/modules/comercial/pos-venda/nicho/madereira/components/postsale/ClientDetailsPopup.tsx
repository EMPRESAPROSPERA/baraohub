import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Separator } from "@/core/ui/library/separator";
import { User, Calendar, AlertCircle, MessageSquare, MoveRight, Phone, Mail, FileText, CreditCard, UserCheck, Clock } from 'lucide-react';
import { PostSaleClient } from '@/modules/comercial/pos-venda/nicho/madereira/hooks/usePostSaleClients';
import { format, isValid, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface ClientDetailsPopupProps {
  client: PostSaleClient | null;
  isOpen: boolean;
  onClose: () => void;
  onAtender: (client: PostSaleClient) => void;
  onRegisterContact: (client: PostSaleClient) => void;
  onAddObservation: (client: PostSaleClient) => void;
  onMoveStage: (client: PostSaleClient) => void;
  onAssignParceiro?: (client: PostSaleClient) => void;
  onViewTimeline?: (client: PostSaleClient) => void;
}

export const ClientDetailsPopup: React.FC<ClientDetailsPopupProps> = ({
  client,
  isOpen,
  onClose,
  onAtender,
  onRegisterContact,
  onAddObservation,
  onMoveStage,
  onAssignParceiro,
  onViewTimeline,
}) => {
  if (!client) return null;

  const getSituacaoColor = (situacao: string | undefined) => {
    if (!situacao) return 'bg-muted/50 dark:bg-muted/30 text-gray-800';
    
    const lower = situacao.toLowerCase();
    if (lower.includes('ativo') || lower === 'normal') return 'bg-green-100 text-green-800';
    if (lower.includes('atraso') || lower.includes('risco')) return 'bg-yellow-100 text-yellow-800';
    if (lower.includes('perdido') || lower.includes('cancelad')) return 'bg-red-100 text-red-800';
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

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Detalhes do Cliente
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Informa��es Principais */}
          <div className="bg-muted/50 p-4 rounded-lg">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-foreground mb-2">{client.pessoa}</h3>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span className="text-xl">{getProductIcon(client.produto)}</span>
                  <span className="font-medium">{client.produto}</span>
                </div>
              </div>
              
              {client.situacao_atual && (
                <Badge className={getSituacaoColor(client.situacao_atual)} variant="secondary">
                  {client.situacao_atual}
                </Badge>
              )}
            </div>

            {/* Bot�o Atender Principal */}
            <Button 
              onClick={() => onAtender(client)}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
              size="lg"
            >
              <Phone className="w-4 h-4 mr-2" />
              Iniciar Atendimento
            </Button>
          </div>

          {/* Contato */}
          {(client.telefone || client.email) && (
            <div className="space-y-2">
              <h4 className="font-medium text-sm text-foreground">Contato</h4>
              {client.telefone && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Phone className="w-4 h-4" />
                  <span>{client.telefone}</span>
                </div>
              )}
              {client.email && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Mail className="w-4 h-4" />
                  <span>{client.email}</span>
                </div>
              )}
            </div>
          )}

          {/* Documentos e Dados */}
          {(client.cpf_cnpj || client.grupo || client.cota || client.contratos) && (
            <>
              <Separator />
              <div className="space-y-2">
                <h4 className="font-medium text-sm text-foreground">Documentos e Dados</h4>
                {client.cpf_cnpj && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <FileText className="w-4 h-4" />
                    <span>CPF/CNPJ: {client.cpf_cnpj}</span>
                  </div>
                )}
                {client.grupo && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <User className="w-4 h-4" />
                    <span>Grupo: {client.grupo}</span>
                  </div>
                )}
                {client.cota && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <FileText className="w-4 h-4" />
                    <span>Cota: {client.cota}</span>
                  </div>
                )}
                {client.contratos && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <FileText className="w-4 h-4" />
                    <span>Contrato: {client.contratos}</span>
                  </div>
                )}
              </div>
            </>
          )}

          {/* Informa��es Financeiras */}
          <Separator />
          <div className="space-y-3">
            <h4 className="font-medium text-sm text-foreground">Informa��es Financeiras</h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-green-50 p-3 rounded border border-green-200">
                <div className="text-sm font-medium text-green-700">Parcelas Pagas</div>
                <div className="text-lg font-bold text-green-800">{client.parcelas_pagas || 0}</div>
              </div>
              <div className="bg-red-50 p-3 rounded border border-red-200">
                <div className="text-sm font-medium text-red-700">Parcelas em Atraso</div>
                <div className="text-lg font-bold text-red-800">{client.parcelas_atraso || 0}</div>
              </div>
            </div>
            {client.credito && client.credito > 0 && (
              <div className="bg-blue-50 p-3 rounded border border-blue-200">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-blue-600" />
                  <span className="text-sm font-medium text-blue-700">Cr�dito Dispon�vel</span>
                </div>
                <div className="text-lg font-bold text-blue-800">
                  R$ {client.credito.toLocaleString('pt-BR')}
                </div>
              </div>
            )}
          </div>

          {/* Situa��o de Cobran�a */}
          {client.situacao_cobranca && (
            <>
              <Separator />
              <div className="space-y-2">
                <h4 className="font-medium text-sm text-foreground">Situa��o de Cobran�a</h4>
                <div className="bg-yellow-50 p-3 rounded border border-yellow-200">
                  <p className="text-sm text-yellow-800">{client.situacao_cobranca}</p>
                </div>
              </div>
            </>
          )}

          {/* Parceiro/Vendedor */}
          {client.parceiro_vendedor_nome && (
            <>
              <Separator />
              <div className="space-y-2">
                <h4 className="font-medium text-sm text-foreground">Respons�vel</h4>
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-muted-foreground" />
                  <Badge variant={client.parceiro_vendedor_tipo === 'vendedor' ? 'default' : 'secondary'}>
                    {client.parceiro_vendedor_tipo === 'vendedor' ? 'Vendedor' : 'Parceiro'}
                  </Badge>
                  <span className="text-sm font-medium">{client.parceiro_vendedor_nome}</span>
                </div>
              </div>
            </>
          )}

          {/* Data da Venda */}
          {client.data_venda && (
            <>
              <Separator />
              <div className="space-y-2">
                <h4 className="font-medium text-sm text-foreground">Data da Venda</h4>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="w-4 h-4" />
                  <span>{formatDate(client.data_venda)}</span>
                </div>
              </div>
            </>
          )}

          {/* A��es */}
          <Separator />
          <div className="space-y-3">
            <h4 className="font-medium text-sm text-foreground">A��es</h4>
            
            {/* Primeira linha de a��es */}
            <div className="grid grid-cols-3 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onRegisterContact(client)}
                className="flex-1"
              >
                <User className="w-4 h-4 mr-1" />
                Contato
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onAddObservation(client)}
                className="flex-1"
              >
                <MessageSquare className="w-4 h-4 mr-1" />
                Observa��o
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onMoveStage(client)}
                className="flex-1"
              >
                <MoveRight className="w-4 h-4 mr-1" />
                Mover
              </Button>
            </div>

            {/* Segunda linha de a��es */}
            <div className="grid grid-cols-2 gap-2">
              {onAssignParceiro && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onAssignParceiro(client)}
                  className="flex-1"
                >
                  <UserCheck className="w-4 h-4 mr-1" />
                  {client.parceiro_vendedor_nome ? 'Alterar' : 'Atribuir'}
                </Button>
              )}
              {onViewTimeline && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onViewTimeline(client)}
                  className="flex-1"
                >
                  <Clock className="w-4 h-4 mr-1" />
                  Hist�rico
                </Button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};