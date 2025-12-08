/**
 * Atividades Recentes do Dashboard - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Skeleton } from "@/core/ui/library/skeleton";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { formatCurrency } from "../../utils/formatters";

interface Activity {
  id: string;
  type: 'deal_created' | 'deal_updated' | 'deal_won' | 'deal_lost';
  title: string;
  value?: number;
  created_at: string;
}

interface RecentActivityProps {
  activities: Activity[];
  loading?: boolean;
  error?: boolean;
}

const getActivityIcon = (type: Activity['type']) => {
  switch (type) {
    case 'deal_won': return '🎉';
    case 'deal_lost': return '😞';
    case 'deal_created': return '🆕';
    case 'deal_updated': return '🔄';
    default: return '📝';
  }
};

const getActivityLabel = (type: Activity['type']) => {
  switch (type) {
    case 'deal_won': return 'Negócio fechado';
    case 'deal_lost': return 'Negócio perdido';
    case 'deal_created': return 'Novo negócio';
    case 'deal_updated': return 'Negócio atualizado';
    default: return 'Atividade';
  }
};

export const RecentActivity = ({ activities, loading, error }: RecentActivityProps) => {
  if (loading) {
    return (
      <Card className="hover:shadow-md transition-shadow bg-[--color-card] border-[--color-border]">
        <CardHeader>
          <Skeleton className="h-6 w-40" />
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center space-x-4">
                <Skeleton className="h-12 w-12 rounded-2xl" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-24 mt-1" />
                </div>
                <Skeleton className="h-3 w-16" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="hover:shadow-md transition-shadow bg-[--color-card] border-[--color-destructive]">
        <CardHeader>
          <CardTitle className="text-[--color-destructive]">Atividades Recentes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-[--color-destructive]">
            Erro ao carregar atividades
          </div>
        </CardContent>
      </Card>
    );
  }

  if (activities.length === 0) {
    return (
      <Card className="hover:shadow-md transition-shadow bg-[--color-card] border-[--color-border]">
        <CardHeader>
          <CardTitle className="text-[--color-foreground]">Atividades Recentes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-[--color-muted-foreground]">
            Nenhuma atividade recente
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="hover:shadow-md transition-shadow bg-[--color-card] border-[--color-border]">
      <CardHeader>
        <CardTitle className="text-[--color-foreground]">Atividades Recentes</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {activities.map((activity) => (
            <div key={activity.id} className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-[--color-muted] rounded-2xl flex items-center justify-center text-2xl">
                {getActivityIcon(activity.type)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[--color-foreground] truncate">
                  {activity.title}
                </p>
                {activity.value && (
                  <p className="text-xs text-[--color-muted-foreground]">
                    {formatCurrency(activity.value)}
                  </p>
                )}
              </div>
              <div className="text-xs text-[--color-muted-foreground] whitespace-nowrap">
                {formatDistanceToNow(new Date(activity.created_at), { 
                  addSuffix: true, 
                  locale: ptBR 
                })}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

