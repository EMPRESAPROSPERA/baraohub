
import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Badge } from "@/core/ui/library/badge";
import { Card, CardContent } from "@/core/ui/library/card";
import { AlertCircle, Calendar, CheckCircle, Clock, Pause, Target, User, XCircle } from 'lucide-react';
import { usePostSaleEvents } from '@/modules/comercial/pos-venda/nicho/madereira/hooks/usePostSaleClients';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface ClientTimelineModalProps {
  clientId: string;
  clientName: string;
  trigger: React.ReactNode;
}

export const ClientTimelineModal: React.FC<ClientTimelineModalProps> = ({
  clientId,
  clientName,
  trigger
}) => {
  const { data: events, isLoading } = usePostSaleEvents(clientId);

  const getEventIcon = (tipo: string) => {
    switch (tipo) {
      case 'Contato':
        return <User className="w-4 h-4" />;
      case 'Reuni�o':
        return <Calendar className="w-4 h-4" />;
      case 'Follow-up':
        return <Clock className="w-4 h-4" />;
      case 'Venda':
        return <CheckCircle className="w-4 h-4" />;
      case 'Cancelamento':
        return <XCircle className="w-4 h-4" />;
      default:
        return <Target className="w-4 h-4" />;
    }
  };

  const getEventColor = (tipo: string) => {
    switch (tipo) {
      case 'Contato':
        return 'bg-blue-100 text-blue-800';
      case 'Reuni�o':
        return 'bg-green-100 text-green-800';
      case 'Follow-up':
        return 'bg-yellow-100 text-yellow-800';
      case 'Venda':
        return 'bg-purple-100 text-purple-800';
      case 'Cancelamento':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-muted/50 dark:bg-muted/30 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Conclu�do':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'Pendente':
        return <AlertCircle className="w-4 h-4 text-yellow-600" />;
      case 'Em andamento':
        return <Pause className="w-4 h-4 text-blue-600" />;
      case 'Cancelado':
        return <XCircle className="w-4 h-4 text-red-600" />;
      default:
        return <Clock className="w-4 h-4 text-muted-foreground dark:text-muted-foreground/80" />;
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        {trigger}
      </DialogTrigger>
      
      <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-y-auto mp-glass-card">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-bold mp-text-gradient">
            <User className="w-5 h-5" />
            Timeline - {clientName}
          </DialogTitle>
        </DialogHeader>
        
        <div className="py-4">
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="flex space-x-4">
                    <div className="w-4 h-4 bg-muted dark:bg-muted/50 rounded-full"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-muted dark:bg-muted/50 rounded w-3/4"></div>
                      <div className="h-3 bg-muted dark:bg-muted/50 rounded w-1/2"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : events && events.length > 0 ? (
            <div className="space-y-4">
              {events.map((event, index) => (
                <div key={event.id} className="relative">
                  {index !== events.length - 1 && (
                    <div className="absolute left-6 top-8 w-0.5 h-16 bg-muted dark:bg-muted/50"></div>
                  )}
                  
                  <Card className="relative ml-4 border-l-4 border-l-purple-400">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="absolute -left-6 bg-background dark:bg-background p-1 rounded-full border-2 border-border/60 dark:border-border/40">
                              {getEventIcon(event.tipo_evento)}
                            </div>
                            <Badge className={getEventColor(event.tipo_evento)}>
                              {event.tipo_evento}
                            </Badge>
                            <div className="flex items-center gap-1">
                              {getStatusIcon(event.status)}
                              <span className="text-sm font-medium">{event.status}</span>
                            </div>
                          </div>
                          
                          <h4 className="font-semibold text-lg mb-2">{event.titulo}</h4>
                          
                          {event.descricao && (
                            <p className="text-muted-foreground dark:text-muted-foreground/80 mb-3">{event.descricao}</p>
                          )}
                          
                          <div className="flex items-center gap-4 text-sm text-muted-foreground dark:text-muted-foreground/70 mb-2">
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {format(new Date(event.data_evento), 'dd/MM/yyyy', { locale: ptBR })}
                            </div>
                          </div>
                          
                          {event.proximo_contato && (
                            <div className="flex items-center gap-1 text-sm text-blue-600 mb-2">
                              <Clock className="w-3 h-3" />
                              Pr�ximo contato: {format(new Date(event.proximo_contato), 'dd/MM/yyyy', { locale: ptBR })}
                            </div>
                          )}
                          
                          {event.proxima_acao && (
                            <div className="flex items-center gap-1 text-sm text-green-600">
                              <Target className="w-3 h-3" />
                              Pr�xima a��o: {event.proxima_acao}
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground dark:text-muted-foreground/70">
              <div className="text-4xl mb-4">??</div>
              <p className="text-lg font-medium">Nenhum evento registrado</p>
              <p className="text-sm">Este cliente ainda n�o possui hist�rico de intera��es.</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
