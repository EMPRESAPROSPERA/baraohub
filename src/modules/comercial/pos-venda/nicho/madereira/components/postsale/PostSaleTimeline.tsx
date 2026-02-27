
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { AlertCircle, Calendar, CheckCircle, Clock, DollarSign, XCircle } from 'lucide-react';
import { usePostSaleEvents } from '@/modules/comercial/pos-venda/nicho/madereira/hooks/usePostSale';
import { formatCurrency } from '../../utils/formatters';

const statusIcons = {
  pending: AlertCircle,
  in_progress: Clock,
  completed: CheckCircle,
  cancelled: XCircle,
};

const statusColors = {
  pending: 'bg-yellow-500',
  in_progress: 'bg-blue-500',
  completed: 'bg-green-500',
  cancelled: 'bg-red-500',
};

const typeLabels = {
  assembly: 'Assembleia',
  refund: 'Reembolso',
  cancellation: 'Cancelamento',
  complaint: 'Reclamação',
  maintenance: 'Manutenção',
};

export const PostSaleTimeline = () => {
  const { data: events, isLoading } = usePostSaleEvents();

  if (isLoading) {
    return <div className="flex justify-center p-8">Carregando eventos...</div>;
  }

  return (
    <div className="space-y-4">
      {events?.map((event) => {
        const StatusIcon = statusIcons[event.status];
        return (
          <Card key={event.id} className="relative">
            <div className={`absolute left-0 top-0 bottom-0 w-1 ${statusColors[event.status]} rounded-l`} />
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <StatusIcon className="h-5 w-5 text-muted-foreground dark:text-muted-foreground/80" />
                  <CardTitle className="text-lg">{event.title}</CardTitle>
                </div>
                <Badge variant="outline">
                  {typeLabels[event.event_type]}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {event.description && (
                  <p className="text-muted-foreground dark:text-muted-foreground/80">{event.description}</p>
                )}
                
                <div className="flex flex-wrap gap-4 text-sm text-muted-foreground dark:text-muted-foreground/70">
                  {event.scheduled_date && (
                    <div className="flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      <span>Agendado: {new Date(event.scheduled_date).toLocaleDateString('pt-BR')}</span>
                    </div>
                  )}
                  
                  {event.amount > 0 && (
                    <div className="flex items-center gap-1">
                      <DollarSign className="h-4 w-4" />
                      <span>Valor: {formatCurrency(event.amount)}</span>
                    </div>
                  )}
                  
                  <Badge 
                    variant={event.status === 'completed' ? 'default' : 'secondary'}
                    className="capitalize"
                  >
                    {event.status.replace('_', ' ')}
                  </Badge>
                </div>

                {event.status === 'pending' && (
                  <div className="flex gap-2 pt-2">
                    <Button size="sm" variant="outline">
                      Iniciar
                    </Button>
                    <Button size="sm" variant="outline">
                      Reagendar
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
      
      {!events?.length && (
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-muted-foreground dark:text-muted-foreground/70">Nenhum evento pós-venda encontrado</p>
            <Button className="mt-4">Criar Primeiro Evento</Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
