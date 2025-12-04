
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
    case 'deal_won':
      return '🎉';
    case 'deal_lost':
      return '😞';
    case 'deal_created':
      return '🆕';
    case 'deal_updated':
      return '🔄';
    default:
      return '📝';
  }
};

const getActivityLabel = (type: Activity['type']) => {
  switch (type) {
    case 'deal_won':
      return 'Negócio fechado';
    case 'deal_lost':
      return 'Negócio perdido';
    case 'deal_created':
      return 'Novo negócio';
    case 'deal_updated':
      return 'Negócio atualizado';
    default:
      return 'Atividade';
  }
};


export const RecentActivity = ({ activities, loading, error }: RecentActivityProps) => {
  if (loading) {
    return (
      <Card className="hover-lift">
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
      <Card className="hover-lift border-red-200 dark:border-red-800">
        <CardHeader>
          <CardTitle className="text-red-600 dark:text-red-400">Atividades Recentes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-red-500">
            Erro ao carregar atividades
          </div>
        </CardContent>
      </Card>
    );
  }

  if (activities.length === 0) {
    return (
      <Card className="hover-lift">
        <CardHeader>
          <CardTitle>Atividades Recentes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 mp-text-soft">
            <div className="text-4xl mb-2">📝</div>
            <p>Nenhuma atividade recente</p>
            <p className="text-sm mt-1">Crie seu primeiro negócio para ver as atividades aqui</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="hover-lift">
      <CardHeader>
        <CardTitle>Atividades Recentes</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {activities.map((activity) => (
            <div key={activity.id} className="mp-glass-button p-4 rounded-2xl mp-hover-lift animate-fade-in-up-stagger">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gradient-to-r from-mp-lavender/20 to-mp-pastel-blue/20 rounded-2xl flex items-center justify-center text-lg mp-gentle-glow">
                  {getActivityIcon(activity.type)}
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold mp-text-gradient">
                    {getActivityLabel(activity.type)}
                  </div>
                  <div className="text-xs mp-text-soft">
                    {activity.title}
                    {activity.value && (
                      <span className="font-medium ml-2">
                        • {formatCurrency(activity.value)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-xs mp-text-soft font-medium">
                  {formatDistanceToNow(new Date(activity.created_at), {
                    addSuffix: true,
                    locale: ptBR,
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
