import { useEffect, useState } from "react";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Badge } from "@/core/ui/library/badge";
import { supabase } from "@/integrations/supabase/client";
import { AlertCircle, CheckCircle2, Clock, Pause, Play, StepForward } from "lucide-react";
import { TABLES } from "@/core/utils/supabase-tables";

export interface ProductionHistoryTimelineProps {
  orderId: string;
  compact?: boolean;
}

export function ProductionHistoryTimeline({ orderId, compact = false }: ProductionHistoryTimelineProps) {
  const [history, setHistory] = useState<unknown[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (orderId) {
      loadHistory();
    }
  }, [orderId]);

  const loadHistory = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from(TABLES.PRODUCTION_ORDER_HISTORY)
        .select('*')
        .eq('production_order_id', orderId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setHistory(data || []);
    } catch (error) {
      console.error('Erro ao carregar histórico:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'criado': return <AlertCircle className="h-4 w-4 text-blue-500" />;
      case 'iniciado': return <Play className="h-4 w-4 text-green-500" />;
      case 'pausado': return <Pause className="h-4 w-4 text-orange-500" />;
      case 'retomado': return <StepForward className="h-4 w-4 text-green-500" />;
      case 'finalizado': return <CheckCircle2 className="h-4 w-4 text-green-600" />;
      case 'status_update': return <Clock className="h-4 w-4 text-muted-foreground" />;
      default: return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  if (isLoading) {
    return <div className="animate-pulse space-y-2">
      {[1, 2, 3].map(i => <div key={i} className="h-10 bg-muted rounded" />)}
    </div>;
  }

  return (
    <ScrollArea className={compact ? "h-48" : "h-96"}>
      <div className={compact ? "space-y-0.5" : "space-y-4"}>
        {history.length === 0 && (
          <div className="text-center text-muted-foreground text-sm py-8">
            Nenhum histórico encontrado para esta ordem
          </div>
        )}
        {history.map((entry) => (
          <div key={entry.id} className="flex gap-4 items-start relative pb-4 last:pb-0">
            {/* Timeline Line */}
            <div className="absolute left-[1.125rem] top-8 bottom-0 w-px bg-border group-last:hidden" />
            
            <div className="flex-shrink-0 bg-background border rounded-full p-2 relative z-10">
              {getActionIcon(entry.action)}
            </div>
            
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-medium text-sm capitalize">{entry.action.replace('_', ' ')}</span>
                <span className="text-[10px] text-muted-foreground">
                  {new Date(entry.created_at).toLocaleString('pt-BR', {
                    day: '2-digit',
                    month: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </span>
              </div>
              
              {entry.notes && (
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {entry.notes}
                </p>
              )}

              {/* Detalhes adicionais para alguns tipos de ação */}
              {entry.action_details && (
                <div className="flex flex-wrap gap-2 mt-1">
                  {entry.action_details.duration_minutes && (
                    <Badge variant="secondary" className="text-[10px]">
                      Duração: {entry.action_details.duration_minutes} minutos
                    </Badge>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}
