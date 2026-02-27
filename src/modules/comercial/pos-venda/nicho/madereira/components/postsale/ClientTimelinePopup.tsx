import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Badge } from "@/core/ui/library/badge";
import { Card, CardContent } from "@/core/ui/library/card";
import { AlertCircle, Calendar, CheckCircle, Clock, Pause, Target, User, XCircle } from 'lucide-react';
import { usePostSaleEvents } from '@/modules/comercial/pos-venda/nicho/madereira/hooks/usePostSaleClients';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface ClientTimelinePopupProps {
  clientId: string;
  clientName: string;
  isOpen: boolean;
  onClose: () => void;
}

export const ClientTimelinePopup: React.FC<ClientTimelinePopupProps> = ({
  clientId,
  clientName,
  isOpen,
  onClose
}) => {
  const { data: events, isLoading } = usePostSaleEvents(clientId);

  const getEventIcon = (tipoEvento: string) => {
    switch (tipoEvento) {
      case 'Contato':
        return <User className="w-4 h-4" />;
      case 'Reuni�o':
        return <Calendar className="w-4 h-4" />;
      case 'Follow-up':
        return <Target className="w-4 h-4" />;
      case 'Observa��o':
        return <Clock className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const getEventColor = (tipoEvento: string) => {
    switch (tipoEvento) {
      case 'Contato':
        return 'bg-blue-100 text-blue-800';
      case 'Reuni�o':
        return 'bg-green-100 text-green-800';
      case 'Follow-up':
        return 'bg-orange-100 text-orange-800';
      case 'Observa��o':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-muted/50 dark:bg-muted/30 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'conclu�do':
      case 'concluido':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'pendente':
        return <Pause className="w-4 h-4 text-yellow-600" />;
      case 'cancelado':
        return <XCircle className="w-4 h-4 text-red-600" />;
      case 'em andamento':
        return <AlertCircle className="w-4 h-4 text-blue-600" />;
      default:
        return <Clock className="w-4 h-4 text-muted-foreground dark:text-muted-foreground/80" />;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Hist�rico de {clientName}
          </DialogTitle>
        </DialogHeader>

        <div className="max-h-[60vh] overflow-y-auto">
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="p-4">
                    <div className="h-4 bg-muted dark:bg-muted/50 rounded w-1/4 mb-2"></div>
                    <div className="h-3 bg-muted dark:bg-muted/50 rounded w-3/4 mb-1"></div>
                    <div className="h-3 bg-muted dark:bg-muted/50 rounded w-1/2"></div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : events && events.length > 0 ? (
            <div className="space-y-4">
              {events.map((event) => (
                <Card key={event.id} className="border-l-4 border-l-blue-500">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {getEventIcon(event.tipo_evento)}
                        <Badge className={getEventColor(event.tipo_evento)} variant="secondary">
                          {event.tipo_evento}
                        </Badge>
                        {event.status && (
                          <div className="flex items-center gap-1">
                            {getStatusIcon(event.status)}
                            <span className="text-xs text-muted-foreground">{event.status}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <h4 className="font-medium text-sm mb-1">{event.titulo}</h4>
                    
                    {event.descricao && (
                      <p className="text-sm text-muted-foreground mb-2">{event.descricao}</p>
                    )}

                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>
                          {format(new Date(event.data_evento), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
                        </span>
                      </div>
                      
                      {event.created_at && (
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>
                            Criado em {format(new Date(event.created_at), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
                          </span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Clock className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium text-muted-foreground mb-2">
                Nenhum evento registrado
              </h3>
              <p className="text-sm text-muted-foreground">
                Este cliente ainda n�o possui hist�rico de eventos.
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};