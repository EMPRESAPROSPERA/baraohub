
import React, { useState } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Calendar, Eye, Mail, MessageCircle, Phone, Target, UserCheck, Users } from 'lucide-react';
import { PostSaleClient, usePostSaleEvents } from '@/modules/comercial/pos-venda/nicho/madereira/hooks/usePostSaleClients';
import { ClientTimelineModal } from './ClientTimelineModal';
import { AssignParceiroVendedorModal } from './AssignParceiroVendedorModal';
import { IniciarAtendimentoModal } from './IniciarAtendimentoModal';
import { useIsAdmin } from '@/core/modules/users/hooks/useUserPermissions';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface ClientsTableProps {
  clients: PostSaleClient[];
  isLoading?: boolean;
}

export const ClientsTable: React.FC<ClientsTableProps> = ({ clients, isLoading }) => {
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [selectedClientForAssign, setSelectedClientForAssign] = useState<PostSaleClient | null>(null);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedClientForAtendimento, setSelectedClientForAtendimento] = useState<PostSaleClient | null>(null);
  const [isAtendimentoModalOpen, setIsAtendimentoModalOpen] = useState(false);
  const isAdmin = useIsAdmin();

  // L�GICA DE CORES DEFINITIVA - Baseada nos dados reais do banco
  const getSituacaoColor = (situacao: string | undefined) => {
    if (!situacao) return 'bg-muted/50 dark:bg-muted/30 text-gray-800';
    
    // Mapeamento correto: Normal = Verde (Ativo), Cancelada = Vermelho (Perdido)
    if (situacao === 'Normal') return 'bg-green-100 text-green-800';
    if (situacao === 'Cancelada') return 'bg-red-100 text-red-800';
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

  const handleAssignClick = (client: PostSaleClient) => {
    setSelectedClientForAssign(client);
    setIsAssignModalOpen(true);
  };

  const handleAtendimentoClick = (client: PostSaleClient) => {
    setSelectedClientForAtendimento(client);
    setIsAtendimentoModalOpen(true);
  };

  console.log('?? TABELA SOLU��O DEFINITIVA - Renderizando', clients.length, 'clientes');
  console.log('?? Admin access:', isAdmin);

  if (isLoading) {
    return (
      <Card className="mp-glass-card">
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex space-x-4">
                <div className="h-4 bg-muted dark:bg-muted/50 rounded w-1/4"></div>
                <div className="h-4 bg-muted dark:bg-muted/50 rounded w-1/6"></div>
                <div className="h-4 bg-muted dark:bg-muted/50 rounded w-1/6"></div>
                <div className="h-4 bg-muted dark:bg-muted/50 rounded w-1/6"></div>
                <div className="h-4 bg-muted dark:bg-muted/50 rounded w-1/6"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (clients.length === 0) {
    return (
      <Card className="mp-glass-card">
        <CardContent className="p-8 text-center">
          <div className="text-muted-foreground dark:text-muted-foreground/70 space-y-2">
            <div className="text-4xl">??</div>
            <p className="text-lg font-medium">Nenhum cliente encontrado</p>
            <p className="text-sm">Tente ajustar os filtros ou importe uma planilha com os dados dos clientes.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mp-glass-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <span className="text-2xl">??</span>
          Clientes - Solu��o Definitiva ({clients.length} registros)
        </CardTitle>
        <CardDescription>
          {clients.length} cliente{clients.length !== 1 ? 's' : ''} carregados com sucesso
          {clients.length === 1092 && ' ? TODOS OS DADOS CARREGADOS!'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pessoa</TableHead>
                <TableHead>Produto</TableHead>
                <TableHead>Telefone</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>CPF/CNPJ</TableHead>
                <TableHead>Situa��o</TableHead>
                <TableHead>Parcelas</TableHead>
                <TableHead>Cr�dito</TableHead>
                <TableHead>Parceiro/Vendedor</TableHead>
                <TableHead className="text-center">A��es</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.map((client) => (
                <TableRow key={client.id} className="hover:bg-gray-50/50">
                  <TableCell className="font-medium">
                    <div className="flex flex-col">
                      <span className="font-semibold">{client.pessoa}</span>
                      {client.grupo && (
                        <span className="text-xs text-muted-foreground dark:text-muted-foreground/70">
                          Grupo: {client.grupo}
                        </span>
                      )}
                      {client.cota && (
                        <span className="text-xs text-muted-foreground dark:text-muted-foreground/70">
                          Cota: {client.cota}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{getProductIcon(client.produto)}</span>
                      <span className="font-medium">{client.produto}</span>
                    </div>
                  </TableCell>
                  <TableCell>{client.telefone || '-'}</TableCell>
                  <TableCell>{client.email || '-'}</TableCell>
                  <TableCell>{client.cpf_cnpj || '-'}</TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      {client.situacao_atual && (
                        <Badge className={getSituacaoColor(client.situacao_atual)} variant="secondary">
                          {client.situacao_atual}
                        </Badge>
                      )}
                      {client.situacao_cobranca && (
                        <span className="text-xs text-muted-foreground dark:text-muted-foreground/80">
                          {client.situacao_cobranca}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col text-sm">
                      <span className="text-green-600">
                        ? Pagas: {client.parcelas_pagas || 0}
                      </span>
                      <span className="text-red-600">
                        ?? Atraso: {client.parcelas_atraso || 0}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-blue-600">
                      {client.credito ? `R$ ${client.credito.toLocaleString('pt-BR')}` : '-'}
                    </div>
                  </TableCell>
                  <TableCell>
                    {client.parceiro_vendedor_nome ? (
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <Badge variant={client.parceiro_vendedor_tipo === 'vendedor' ? 'default' : 'secondary'}>
                            {client.parceiro_vendedor_tipo === 'vendedor' ? 'Vendedor' : 'Parceiro'}
                          </Badge>
                          <span className="text-sm font-medium">{client.parceiro_vendedor_nome}</span>
                        </div>
                        {isAdmin && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleAssignClick(client)}
                            className="text-xs h-6 px-2 text-blue-600 hover:text-blue-700"
                          >
                            Alterar
                          </Button>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-col gap-1">
                        <span className="text-sm text-muted-foreground dark:text-muted-foreground/70">N�o atribu�do</span>
                        {isAdmin && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleAssignClick(client)}
                            className="text-xs h-6 px-2 text-green-600 hover:text-green-700"
                          >
                            <Users className="w-3 h-3 mr-1" />
                            Atribuir
                          </Button>
                        )}
                      </div>
                    )}
                  </TableCell>
                   <TableCell className="text-center">
                    <div className="flex gap-1 justify-center">
                      <ClientTimelineModal
                        clientId={client.id}
                        clientName={client.pessoa}
                        trigger={
                          <Button variant="outline" size="sm" className="gap-1">
                            <Eye className="w-4 h-4" />
                            Ver
                          </Button>
                        }
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleAtendimentoClick(client)}
                        className="gap-1 text-blue-600 hover:text-blue-700 border-blue-200 hover:border-blue-300"
                      >
                        <MessageCircle className="w-4 h-4" />
                        Atender
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Modal de Atribui��o */}
        <AssignParceiroVendedorModal
          isOpen={isAssignModalOpen}
          onClose={() => {
            setIsAssignModalOpen(false);
            setSelectedClientForAssign(null);
          }}
          client={selectedClientForAssign}
        />

        {/* Modal de Iniciar Atendimento */}
        <IniciarAtendimentoModal
          isOpen={isAtendimentoModalOpen}
          onClose={() => {
            setIsAtendimentoModalOpen(false);
            setSelectedClientForAtendimento(null);
          }}
          cliente={selectedClientForAtendimento}
        />
      </CardContent>
    </Card>
  );
};
