import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Building, DollarSign, Edit, Filter, Mail, Phone, Trash2, User, Users } from 'lucide-react';
import { Badge } from "@/core/ui/library/badge";
import { DragDropContext, Draggable, Droppable } from '@hello-pangea/dnd';
import { toast } from 'sonner';
import { type PartnerClient, useDeletePartnerClient, usePartnerClients, useUpdatePartnerClient } from '@/modules/gestao/parceiros/nicho/madereira/hooks/usePartnerClients';
import { CreatePartnerClientModal } from './CreatePartnerClientModal';
import { formatCurrency } from '../../utils/formatters';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";

// Mapeamento de status do banco para o Kanban
const statusMapping = {
  'lead': 'cliente',
  'prospect': 'proposta', 
  'cliente': 'aprovado',
  'inativo': 'perdido'
} as const;

const reverseStatusMapping = {
  'cliente': 'lead',
  'proposta': 'prospect',
  'aprovado': 'cliente', 
  'perdido': 'inativo',
  'ganho': 'cliente'
} as const;

const columns = {
  cliente: { title: 'Prospecção', color: 'bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800' },
  proposta: { title: 'Proposta', color: 'bg-yellow-50 dark:bg-yellow-950/20 border-yellow-200 dark:border-yellow-800' },
  aprovado: { title: 'Cliente', color: 'bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800' },
  perdido: { title: 'Inativo', color: 'bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800' },
  ganho: { title: 'Finalizado', color: 'bg-purple-50 dark:bg-purple-950/20 border-purple-200 dark:border-purple-800' }
};

export const PartnerCRM = () => {
  const { data: clients = [], refetch } = usePartnerClients();
  const updateMutation = useUpdatePartnerClient();
  const deleteMutation = useDeletePartnerClient();
  
  const [editingClient, setEditingClient] = useState<PartnerClient | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'fisica' | 'juridica'>('all');
  const [selectedClient, setSelectedClient] = useState<PartnerClient | null>(null);

  const handleDragEnd = async (result: unknown) => {
    if (!result.destination) return;

    const clientId = result.draggableId;
    const newKanbanStatus = result.destination.droppableId;
    const newDbStatus = reverseStatusMapping[newKanbanStatus as keyof typeof reverseStatusMapping];

    try {
      await updateMutation.mutateAsync({
        id: clientId,
        status: newDbStatus
      });
      
      refetch();
      toast.success(`Cliente movido para ${columns[newKanbanStatus as keyof typeof columns].title}`);
    } catch (error) {
      toast.error('Erro ao mover cliente');
    }
  };

  const handleClientCreated = (client: PartnerClient) => {
    refetch();
    toast.success('Cliente criado com sucesso!');
  };

  const handleDeleteClient = async (clientId: string) => {
    try {
      await deleteMutation.mutateAsync(clientId);
      refetch();
      toast.success('Cliente removido com sucesso!');
    } catch (error) {
      toast.error('Erro ao remover cliente');
    }
  };

  const getFilteredClients = () => {
    let filtered = clients;
    
    if (filterType === 'fisica') {
      filtered = filtered.filter(client => client.client_type === 'pessoa_fisica');
    } else if (filterType === 'juridica') {
      filtered = filtered.filter(client => client.client_type === 'pessoa_juridica');
    }
    
    return filtered;
  };

  const getClientsByStatus = (status: keyof typeof columns) => {
    const filteredClients = getFilteredClients();
    const dbStatus = reverseStatusMapping[status];
    return filteredClients.filter(client => client.status === dbStatus);
  };

  const ClientCard = ({ client, index }: { client: PartnerClient; index: number }) => (
    <Draggable draggableId={client.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={`p-3 bg-background border rounded-lg shadow-sm hover:shadow-md transition-all duration-200 ${
            snapshot.isDragging ? 'rotate-3 scale-105 shadow-2xl' : ''
          }`}
        >
          <div className="flex items-start justify-between mb-2">
            <div className="flex items-center gap-1.5">
              {client.client_type === 'pessoa_juridica' ? (
                <Building className="h-3 w-3 text-primary" />
              ) : (
                <User className="h-3 w-3 text-primary" />
              )}
              <h4 className="font-semibold text-xs">{client.nome}</h4>
            </div>
            <div className="flex gap-0.5">
              <Button
                variant="ghost"
                size="icon"
                className="h-5 w-5"
                onClick={() => setSelectedClient(client)}
              >
                <Edit className="h-2.5 w-2.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-5 w-5 text-red-500 hover:text-red-700"
                onClick={() => handleDeleteClient(client.id)}
              >
                <Trash2 className="h-2.5 w-2.5" />
              </Button>
            </div>
          </div>
          
          <div className="space-y-1.5 text-[10px]">
            {client.email && (
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Mail className="h-2.5 w-2.5" />
                <span className="truncate">{client.email}</span>
              </div>
            )}
            
            {(client.telefone_fixo || client.telefone_celular) && (
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Phone className="h-2.5 w-2.5" />
                <span>{client.telefone_celular || client.telefone_fixo}</span>
              </div>
            )}
            
            {client.credit_value && (
              <div className="flex items-center gap-1.5 text-green-600 font-medium">
                <DollarSign className="h-2.5 w-2.5" />
                <span>{formatCurrency(client.credit_value)}</span>
              </div>
            )}
            
            <div className="flex items-center gap-1">
              <Badge variant={client.client_type === 'pessoa_fisica' ? 'default' : 'secondary'} className="text-[10px] px-1.5 py-0">
                {client.client_type === 'pessoa_fisica' ? 'PF' : 'PJ'}
              </Badge>
              {client.tags && client.tags.length > 0 && (
                <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                  {client.tags[0]}
                </Badge>
              )}
            </div>
            
            {(client.cpf || client.cnpj) && (
              <div className="text-[10px] text-muted-foreground">
                {client.client_type === 'pessoa_fisica' ? 'CPF' : 'CNPJ'}: {client.cpf || client.cnpj}
              </div>
            )}
          </div>
        </div>
      )}
    </Draggable>
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            CRM Interativo
          </h2>
          <p className="text-sm text-muted-foreground">Gerencie seus clientes por estágio</p>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Filtros */}
          <div className="flex items-center gap-2">
            <Filter className="h-3.5 w-3.5 text-muted-foreground" />
            <Select value={filterType} onValueChange={(value: 'all' | 'fisica' | 'juridica') => setFilterType(value)}>
              <SelectTrigger className="w-36 h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="fisica">Pessoa Física</SelectItem>
                <SelectItem value="juridica">Pessoa Jurídica</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <CreatePartnerClientModal onClientCreated={handleClientCreated} />
        </div>
      </div>

      {/* CRM Board */}
      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          {Object.entries(columns).map(([status, column]) => (
            <Card key={status} className={`${column.color} border-2 shadow-md bg-gradient-to-br from-white to-muted/30 dark:to-muted/20/50 hover:shadow-lg transition-all duration-200`}>
              <CardHeader className="py-2 px-3 pb-1.5 bg-gradient-to-r from-muted/30 dark:from-muted/20/50 to-white border-b border-border/60 dark:border-border/40">
                <CardTitle className="text-xs font-semibold flex items-center justify-between text-foreground dark:text-foreground">
                  {column.title}
                  <Badge variant="secondary" className="ml-2 text-[10px] px-1.5 py-0.5 bg-gradient-to-r from-blue-50 to-purple-50 border border-border/60 dark:border-border/40">
                    {getClientsByStatus(status as keyof typeof columns).length}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-2 px-2 pb-1.5">
                <Droppable droppableId={status}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`space-y-2 min-h-[200px] transition-colors duration-200 ${
                        snapshot.isDraggingOver ? 'bg-gradient-to-br from-blue-50/80 to-purple-50/80 rounded-lg ring-2 ring-blue-300' : ''
                      }`}
                    >
                      {getClientsByStatus(status as keyof typeof columns).map((client, index) => (
                        <ClientCard key={client.id} client={client} index={index} />
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </CardContent>
            </Card>
          ))}
        </div>
      </DragDropContext>

      {/* Modal de Visualização Detalhada */}
      {selectedClient && (
        <Dialog open={!!selectedClient} onOpenChange={() => setSelectedClient(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {selectedClient.client_type === 'pessoa_juridica' ? (
                  <Building className="h-5 w-5" />
                ) : (
                  <User className="h-5 w-5" />
                )}
                {selectedClient.nome}
                <Badge variant={selectedClient.client_type === 'pessoa_fisica' ? 'default' : 'secondary'}>
                  {selectedClient.client_type === 'pessoa_fisica' ? 'Pessoa Física' : 'Pessoa Jurídica'}
                </Badge>
              </DialogTitle>
            </DialogHeader>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Dados Pessoais/Empresariais */}
              <div className="space-y-3">
                <h3 className="font-semibold text-sm">Dados {selectedClient.client_type === 'pessoa_fisica' ? 'Pessoais' : 'Empresariais'}</h3>
                <div className="space-y-2 text-sm">
                  <div><strong>Nome:</strong> {selectedClient.nome}</div>
                  {(selectedClient.cpf || selectedClient.cnpj) && (
                    <div><strong>{selectedClient.client_type === 'pessoa_fisica' ? 'CPF' : 'CNPJ'}:</strong> {selectedClient.cpf || selectedClient.cnpj}</div>
                  )}
                  {selectedClient.email && <div><strong>Email:</strong> {selectedClient.email}</div>}
                  {selectedClient.telefone_fixo && <div><strong>Telefone:</strong> {selectedClient.telefone_fixo}</div>}
                  {selectedClient.telefone_celular && <div><strong>Celular:</strong> {selectedClient.telefone_celular}</div>}
                  {selectedClient.data_nascimento && (
                    <div><strong>Data Nascimento:</strong> {new Date(selectedClient.data_nascimento).toLocaleDateString()}</div>
                  )}
                </div>
              </div>

              {/* Endereço */}
              {selectedClient.endereco && (
                <div className="space-y-3">
                  <h3 className="font-semibold text-sm">Endereço</h3>
                  <div className="space-y-2 text-sm">
                    <div><strong>CEP:</strong> {selectedClient.cep}</div>
                    <div><strong>Endereço:</strong> {selectedClient.endereco}</div>
                    {selectedClient.numero && <div><strong>Número:</strong> {selectedClient.numero}</div>}
                    {selectedClient.bairro && <div><strong>Bairro:</strong> {selectedClient.bairro}</div>}
                    {selectedClient.cidade && <div><strong>Cidade:</strong> {selectedClient.cidade}</div>}
                  </div>
                </div>
              )}

              {/* Dados Financeiros */}
              <div className="space-y-3">
                <h3 className="font-semibold text-sm">Dados Financeiros</h3>
                <div className="space-y-2 text-sm">
                  {selectedClient.credit_value && (
                    <div><strong>Crédito:</strong> {formatCurrency(selectedClient.credit_value)}</div>
                  )}
                  {selectedClient.banco && <div><strong>Banco:</strong> {selectedClient.banco}</div>}
                  {selectedClient.agencia && <div><strong>Agência:</strong> {selectedClient.agencia}</div>}
                  {selectedClient.conta && <div><strong>Conta:</strong> {selectedClient.conta}</div>}
                </div>
              </div>

              {/* Tags */}
              {selectedClient.tags && selectedClient.tags.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-semibold text-sm">Tags</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedClient.tags.map((tag, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
            
            <div className="flex justify-end pt-4">
              <Button variant="outline" onClick={() => setSelectedClient(null)}>
                Fechar
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};