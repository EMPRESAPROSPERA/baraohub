import { useState, useEffect } from "react";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Badge } from "@/core/ui/library/badge";
import { 
  Clock, 
  Play, 
  Pause, 
  StopCircle, 
  CheckCircle2, 
  AlertTriangle,
  FileText,
  Plus,
  User
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface ProductionHistoryTimelineProps {
  productionOrderId: string;
  compact?: boolean;
}

interface HistoryEntry {
  id: string;
  action_type: string;
  action_description: string;
  action_details: any;
  performed_by_name: string;
  created_at: string;
}

export function ProductionHistoryTimeline({ productionOrderId, compact = false }: ProductionHistoryTimelineProps) {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHistory();

    // Subscription para atualizações em tempo real
    const channel = supabase
      .channel(`mod_production_order_history_${productionOrderId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'production_order_history',
          filter: `production_order_id=eq.${productionOrderId}`
        },
        () => {
          loadHistory();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [productionOrderId]);

  const loadHistory = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('production_order_history')
      .select('*')
      .eq('production_order_id', productionOrderId)
      .order('created_at', { ascending: false })
      .limit(compact ? 5 : 50);

    if (error) {
      console.error('Erro ao carregar histórico:', error);
    } else {
      setHistory(data || []);
    }
    setLoading(false);
  };

  const getActionIcon = (actionType: string) => {
    const icons: Record<string, any> = {
      status_change: AlertTriangle,
      production_started: Play,
      production_paused: Pause,
      production_paused_reason: Pause,
      production_resumed: Play,
      production_resumed_detail: Play,
      production_finished: StopCircle,
      step_completed: CheckCircle2,
      step_reopened: AlertTriangle,
      step_created: Plus,
      vendor_observation_added: FileText,
      executor_observation_added: FileText,
    };
    return icons[actionType] || Clock;
  };

  const getActionColor = (actionType: string) => {
    const colors: Record<string, string> = {
      status_change: "text-blue-600",
      production_started: "text-green-600",
      production_paused: "text-orange-600",
      production_paused_reason: "text-orange-600",
      production_resumed: "text-green-600",
      production_resumed_detail: "text-green-600",
      production_finished: "text-purple-600",
      step_completed: "text-green-600",
      step_reopened: "text-amber-600",
      step_created: "text-blue-600",
      vendor_observation_added: "text-cyan-600",
      executor_observation_added: "text-indigo-600",
    };
    return colors[actionType] || "text-muted-foreground dark:text-muted-foreground/80";
  };

  if (loading) {
    return (
      <div className="text-center py-4 text-muted-foreground">
        Carregando histórico...
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <Clock className="w-12 h-12 mx-auto mb-2 opacity-20" />
        <p>Nenhuma ação registrada ainda</p>
      </div>
    );
  }

  return (
    <ScrollArea className={compact ? "h-48" : "h-96"}>
      <div className="space-y-3 pr-4">
        {history.map((entry, index) => {
          const Icon = getActionIcon(entry.action_type);
          const color = getActionColor(entry.action_type);
          
          return (
            <div key={entry.id} className="relative pl-6 pb-3">
              {/* Linha de conexão */}
              {index < history.length - 1 && (
                <div className="absolute left-2 top-6 bottom-0 w-0.5 bg-border" />
              )}
              
              {/* Ícone */}
              <div className={`absolute left-0 top-1 w-4 h-4 rounded-full bg-background border-2 flex items-center justify-center ${color}`}>
                <Icon className="w-2.5 h-2.5" />
              </div>

              {/* Conteúdo */}
              <div className={compact ? "space-y-0.5" : "space-y-1"}>
                <div className="flex items-start justify-between gap-2">
                  <p className={`font-medium ${compact ? 'text-xs' : 'text-sm'}`}>
                    {entry.action_description}
                  </p>
                  <span className={`text-xs text-muted-foreground whitespace-nowrap ${compact ? 'hidden' : ''}`}>
                    {new Date(entry.created_at).toLocaleString('pt-BR', {
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </div>

                {!compact && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <User className="w-3 h-3" />
                    <span>{entry.performed_by_name}</span>
                    {compact && (
                      <span>• {new Date(entry.created_at).toLocaleTimeString('pt-BR', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}</span>
                    )}
                  </div>
                )}

                {/* Detalhes adicionais para alguns tipos */}
                {entry.action_details && entry.action_type === 'production_paused_reason' && (
                  <Badge variant="outline" className="text-xs mt-1">
                    {entry.action_details.pause_reason}
                  </Badge>
                )}

                {entry.action_details && entry.action_type === 'production_resumed_detail' && (
                  <Badge variant="outline" className="text-xs mt-1">
                    Pausa: {entry.action_details.duration_minutes} minutos
                  </Badge>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </ScrollArea>
  );
}
