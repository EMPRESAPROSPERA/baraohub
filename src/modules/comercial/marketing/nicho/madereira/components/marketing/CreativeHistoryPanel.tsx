
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { 
  AlertCircle, 
  ArrowRight, 
  CheckCircle, 
  Clock, 
  Edit, 
  MessageSquare,
  User
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { WorkflowStatus, getWorkflowStatusConfig } from '../../utils/workflowStatusUtils';

interface CreativeHistoryPanelProps {
  creativeId: string;
}

export function CreativeHistoryPanel({ creativeId }: CreativeHistoryPanelProps) {
  const { data: logs, isLoading } = useQuery({
    queryKey: ['creative-logs', creativeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('creative_logs')
        .select('*')
        .eq('creative_id', creativeId)
        .order('timestamp', { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'status_change':
        return <ArrowRight className="h-4 w-4 text-blue-500" />;
      case 'approval':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'comment':
        return <MessageSquare className="h-4 w-4 text-orange-500" />;
      default:
        return <Edit className="h-4 w-4 text-muted-foreground dark:text-muted-foreground/70" />;
    }
  };

  const getActionLabel = (action: string, fieldChanged?: string, oldValue?: string, newValue?: string) => {
    switch (action) {
      case 'status_change':
        return `Status alterado: ${oldValue || 'N/A'} → ${newValue || 'N/A'}`;
      case 'approval':
        return `Aprovado por ${newValue}`;
      case 'comment':
        return 'Comentário adicionado';
      default:
        return `${fieldChanged} alterado`;
    }
  };

  const getStatusColor = (status: string) => {
    // Validar se o status é um WorkflowStatus válido
    const validStatuses: WorkflowStatus[] = [
      'planejamento',
      'pronto_para_desenvolvimento',
      'em_desenvolvimento',
      'pronto_para_aprovacao',
      'aprovado_marketing',
      'publicado'
    ];
    
    if (validStatuses.includes(status as WorkflowStatus)) {
      const config = getWorkflowStatusConfig(status as WorkflowStatus);
      return config.color;
    }
    
    return 'text-gray-500';
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Histórico de Alterações</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 p-3 border rounded-lg animate-pulse">
                <div className="h-5 w-5 bg-muted rounded-full" />
                <div className="flex-1">
                  <div className="h-4 bg-muted rounded w-3/4 mb-1" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Histórico de Alterações</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {logs?.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Nenhum histórico disponível</p>
            </div>
          ) : (
            logs?.map((log) => (
              <div key={log.id} className="flex items-start gap-3 p-3 border rounded-lg">
                {getActionIcon(log.action)}
                <div className="flex-1">
                  <p className="text-sm font-medium">
                    {getActionLabel(log.action, log.field_changed, log.old_value, log.new_value)}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <p className="text-xs text-muted-foreground">
                      {new Date(log.timestamp).toLocaleString()}
                    </p>
                    {log.action === 'status_change' && log.new_value && (
                      <Badge variant="outline" className="text-xs">
                        <span className={getStatusColor(log.new_value)}>
                          {log.new_value}
                        </span>
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
