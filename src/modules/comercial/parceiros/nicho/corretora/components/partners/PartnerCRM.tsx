/**
 * CRM de Parceiros - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React, { useState } from 'react';
import { Card, CardContent } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Building, DollarSign, Edit, Filter, Mail, Phone, Trash2, Users } from 'lucide-react';
import { DragDropContext, Draggable, DropResult, Droppable } from '@hello-pangea/dnd';
import { PartnerClient, useDeletePartnerClient, usePartnerClients, useUpdatePartnerClient } from '../../hooks/usePartnerClients';
import { useToast } from '@/core/ui/hooks/useToast';
import { formatCurrency } from '../../utils/formatters';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";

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
  cliente: { title: 'Prospecção', color: 'bg-[--color-primary]/10 border-[--color-primary]' },
  proposta: { title: 'Proposta', color: 'bg-[--color-warning]/10 border-[--color-warning]' },
  aprovado: { title: 'Cliente', color: 'bg-[--color-success]/10 border-[--color-success]' },
  perdido: { title: 'Inativo', color: 'bg-[--color-destructive]/10 border-[--color-destructive]' },
} as const;

export const PartnerCRM = () => {
  const { data: clients = [], refetch } = usePartnerClients();
  const updateMutation = useUpdatePartnerClient();
  const deleteMutation = useDeletePartnerClient();
  const { toast } = useToast();
  
  const [filterType, setFilterType] = useState<'all' | 'fisica' | 'juridica'>('all');

  const handleDragEnd = async (result: DropResult) => {
    if (!result.destination) return;

    const clientId = result.draggableId;
    const newKanbanStatus = result.destination.droppableId as keyof typeof reverseStatusMapping;
    const newDbStatus = reverseStatusMapping[newKanbanStatus];

    try {
      await updateMutation.mutateAsync({
        id: clientId,
        status: newDbStatus
      });
      
      refetch();
      toast({
        title: "Sucesso",
        description: `Cliente movido para ${columns[newKanbanStatus]?.title || newKanbanStatus}`,
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro ao mover cliente",
        variant: "destructive",
      });
    }
  };

  const handleDeleteClient = async (clientId: string) => {
    try {
      await deleteMutation.mutateAsync(clientId);
      refetch();
      toast({
        title: "Sucesso",
        description: "Cliente removido com sucesso!",
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro ao remover cliente",
        variant: "destructive",
      });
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
    <Draggable key={client.id} draggableId={client.id} index={index}>
      {(provided, snapshot) => (
        <Card
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={`mb-2 bg-[--color-card] border-[--color-border] cursor-move ${
            snapshot.isDragging ? 'shadow-lg' : ''
          }`}
        >
          <CardContent className="p-4">
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1">
                <h4 className="font-semibold text-sm text-[--color-foreground] mb-1">
                  {client.nome}
                </h4>
                {client.email && (
                  <div className="flex items-center gap-1 text-xs text-[--color-muted-foreground] mb-1">
                    <Mail className="h-3 w-3" />
                    {client.email}
                  </div>
                )}
                {client.telefone_celular && (
                  <div className="flex items-center gap-1 text-xs text-[--color-muted-foreground]">
                    <Phone className="h-3 w-3" />
                    {client.telefone_celular}
                  </div>
                )}
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteClient(client.id);
                }}
                className="text-[--color-destructive] hover:text-[--color-destructive]"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            {client.credit_value && (
              <div className="flex items-center gap-1 text-sm font-semibold text-[--color-success] mt-2">
                <DollarSign className="h-4 w-4" />
                {formatCurrency(client.credit_value)}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </Draggable>
  );

  return (
    <div className="space-y-4">
      {/* Filtros */}
      <div className="flex items-center gap-4">
        <Select value={filterType} onValueChange={(value: 'all' | 'fisica' | 'juridica') => setFilterType(value)}>
          <SelectTrigger className="w-48">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder="Filtrar por tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="fisica">Pessoa Física</SelectItem>
            <SelectItem value="juridica">Pessoa Jurídica</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Kanban Board */}
      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.entries(columns).map(([status, config]) => {
            const statusClients = getClientsByStatus(status as keyof typeof columns);
            
            return (
              <div key={status} className="flex flex-col">
                <div className={`p-3 rounded-t-lg border ${config.color} mb-2`}>
                  <h3 className="font-semibold text-sm text-[--color-foreground]">
                    {config.title}
                  </h3>
                  <Badge variant="secondary" className="mt-1">
                    {statusClients.length}
                  </Badge>
                </div>
                <Droppable droppableId={status}>
                  {(provided) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className="flex-1 min-h-[200px] bg-[--color-muted]/20 rounded-b-lg p-2"
                    >
                      {statusClients.map((client, index) => (
                        <ClientCard key={client.id} client={client} index={index} />
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            );
          })}
        </div>
      </DragDropContext>
    </div>
  );
};

