
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Clock, Edit, User } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { STATUS_LABELS } from "../../types/creative";

interface CreativeHistoryProps {
  creativeId: string;
}

export const CreativeHistory = ({ creativeId }: CreativeHistoryProps) => {
  const { data: history = [], isLoading } = useQuery({
    queryKey: ['creative-history', creativeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('creative_logs')
        .select(`
          *,
          profiles:user_id (
            first_name,
            last_name,
            email
          )
        `)
        .eq('creative_id', creativeId)
        .order('timestamp', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!creativeId
  });

  if (isLoading) {
    return <div className="flex items-center justify-center p-8">Carregando histórico...</div>;
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Histórico de Alterações
          </CardTitle>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              Nenhuma alteração registrada ainda.
            </p>
          ) : (
            <div className="space-y-4">
              {history.map((log: unknown) => (
                <div key={log.id} className="flex items-start gap-4 p-4 border rounded-lg">
                  <div className="flex-shrink-0">
                    <Edit className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="text-xs">
                        {log.action === 'status_change' ? 'Mudança de Status' : 
                         log.action === 'approval' ? 'Aprovação' : 
                         log.action}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(log.timestamp), { 
                          addSuffix: true, 
                          locale: ptBR 
                        })}
                      </span>
                    </div>
                    <p className="text-sm">
                      {log.action === 'status_change' && (
                        <>
                          Status alterado de{' '}
                          <Badge className="mx-1" variant="secondary">
                            {STATUS_LABELS[log.old_value as keyof typeof STATUS_LABELS] || log.old_value}
                          </Badge>
                          para{' '}
                          <Badge className="mx-1" variant="secondary">
                            {STATUS_LABELS[log.new_value as keyof typeof STATUS_LABELS] || log.new_value}
                          </Badge>
                        </>
                      )}
                      {log.action === 'approval' && (
                        <>
                          Aprovado por{' '}
                          <Badge className="mx-1" variant="secondary">
                            {log.new_value}
                          </Badge>
                        </>
                      )}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">
                        {log.profiles?.first_name} {log.profiles?.last_name}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
