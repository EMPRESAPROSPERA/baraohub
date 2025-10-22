
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  CheckSquare, 
  Calendar, 
  TrendingUp, 
  Clock,
  Target,
  Activity
} from 'lucide-react';
import { useTasks } from '@/modules/comercial/crm/hooks/useTasks';
import { useScheduledContacts } from '@/modules/comercial/crm/hooks/useScheduledContacts';
import { useActivityLog } from '@/modules/comercial/crm/hooks/useActivityLog';

interface DealMetricsProps {
  dealId: string;
  dealValue?: number;
  estimatedCloseDate?: string;
}

export const DealMetrics: React.FC<DealMetricsProps> = ({ 
  dealId, 
  dealValue, 
  estimatedCloseDate 
}) => {
  const tasksResult = useTasks(dealId);
  const contactsResult = useScheduledContacts(dealId);
  const { activities } = useActivityLog(dealId);

  // Safely extract data with fallbacks
  const tasks = tasksResult?.data || [];
  const contacts = contactsResult?.data || [];

  const pendingTasks = tasks.filter(task => task.status !== 'completed').length;
  const completedTasks = tasks.filter(task => task.status === 'completed').length;
  const upcomingContacts = contacts.filter(contact => 
    contact.status === 'scheduled' && new Date(contact.scheduled_date) > new Date()
  ).length;
  const recentActivities = activities.filter(activity => 
    new Date(activity.created_at) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  ).length;

  const metrics = [
    {
      title: 'Tarefas Pendentes',
      value: pendingTasks,
      icon: CheckSquare,
      color: pendingTasks > 0 ? 'text-orange-600' : 'text-green-600',
      bgColor: pendingTasks > 0 ? 'bg-orange-50' : 'bg-green-50'
    },
    {
      title: 'Tarefas Concluídas',
      value: completedTasks,
      icon: Target,
      color: 'text-green-600',
      bgColor: 'bg-green-50'
    },
    {
      title: 'Próximos Contatos',
      value: upcomingContacts,
      icon: Calendar,
      color: upcomingContacts > 0 ? 'text-blue-600' : 'text-gray-600',
      bgColor: upcomingContacts > 0 ? 'bg-blue-50' : 'bg-gray-50'
    },
    {
      title: 'Atividades (7 dias)',
      value: recentActivities,
      icon: Activity,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50'
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {metrics.map((metric, index) => {
        const Icon = metric.icon;
        return (
          <Card key={index}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{metric.title}</p>
                  <p className="text-2xl font-bold">{metric.value}</p>
                </div>
                <div className={`p-3 rounded-full ${metric.bgColor}`}>
                  <Icon className={`h-5 w-5 ${metric.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
      
      {/* Valor do Negócio */}
      {dealValue && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Valor do Negócio</p>
                <p className="text-2xl font-bold">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                    minimumFractionDigits: 0
                  }).format(dealValue)}
                </p>
              </div>
              <div className="p-3 rounded-full bg-emerald-50">
                <TrendingUp className="h-5 w-5 text-emerald-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Dias para Fechamento */}
      {estimatedCloseDate && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Dias p/ Fechamento</p>
                <p className="text-2xl font-bold">
                  {Math.ceil((new Date(estimatedCloseDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))}
                </p>
              </div>
              <div className="p-3 rounded-full bg-indigo-50">
                <Clock className="h-5 w-5 text-indigo-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
