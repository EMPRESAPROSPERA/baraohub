import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Progress } from "@/core/ui/library/progress";
import { TrendingUp, Target, CheckCircle, AlertTriangle, Calendar } from 'lucide-react';
import { useStrategicGoals } from '@/modules/gestao/gestao/gestao/nicho/madereira/planejamento/hooks/usePlanning';

export const ProgressReport = () => {
  const { data: goals } = useStrategicGoals();

  const calculateMetrics = () => {
    if (!goals) return { active: 0, avgProgress: 0, completed: 0, overdue: 0 };

    const active = goals.filter(g => g.status === 'active').length;
    const completed = goals.filter(g => g.status === 'completed').length;
    
    const today = new Date();
    const overdue = goals.filter(g => 
      g.status === 'active' && new Date(g.target_date) < today
    ).length;

    const progressSum = goals
      .filter(g => g.status === 'active')
      .reduce((sum, goal) => {
        if (!goal.target_value || goal.target_value === 0) return sum;
        return sum + Math.min((goal.current_value / goal.target_value) * 100, 100);
      }, 0);

    const activeGoalsCount = goals.filter(g => g.status === 'active').length;
    const avgProgress = activeGoalsCount > 0 ? progressSum / activeGoalsCount : 0;

    return { active, avgProgress, completed, overdue };
  };

  const metrics = calculateMetrics();
  const activeGoals = goals?.filter(g => g.status === 'active') || [];

  const getGoalProgress = (goal: any) => {
    if (!goal.target_value || goal.target_value === 0) return 0;
    return Math.min((goal.current_value / goal.target_value) * 100, 100);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return 'text-red-600';
      case 'high': return 'text-orange-600';
      case 'medium': return 'text-yellow-600';
      case 'low': return 'text-gray-600';
      default: return 'text-gray-600';
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Relatório de Progresso</h2>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="text-center p-6">
            <Target className="h-8 w-8 mx-auto mb-2 text-blue-600" />
            <div className="text-3xl font-bold text-blue-600 mb-2">{metrics.active}</div>
            <div className="text-sm text-muted-foreground dark:text-muted-foreground/80">Metas Ativas</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="text-center p-6">
            <TrendingUp className="h-8 w-8 mx-auto mb-2 text-green-600" />
            <div className="text-3xl font-bold text-green-600 mb-2">
              {metrics.avgProgress.toFixed(1)}%
            </div>
            <div className="text-sm text-muted-foreground dark:text-muted-foreground/80">Progresso Médio</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="text-center p-6">
            <CheckCircle className="h-8 w-8 mx-auto mb-2 text-purple-600" />
            <div className="text-3xl font-bold text-purple-600 mb-2">{metrics.completed}</div>
            <div className="text-sm text-muted-foreground dark:text-muted-foreground/80">Concluídas</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="text-center p-6">
            <AlertTriangle className="h-8 w-8 mx-auto mb-2 text-red-600" />
            <div className="text-3xl font-bold text-red-600 mb-2">{metrics.overdue}</div>
            <div className="text-sm text-muted-foreground dark:text-muted-foreground/80">Em Atraso</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Progresso por Meta</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {activeGoals.map((goal) => {
              const progress = getGoalProgress(goal);
              const isOverdue = new Date(goal.target_date) < new Date();
              
              return (
                <div key={goal.id} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium">{goal.title}</h4>
                      <span className={`text-xs font-medium ${getPriorityColor(goal.priority)}`}>
                        {goal.priority.toUpperCase()}
                      </span>
                      {isOverdue && (
                        <AlertTriangle className="h-4 w-4 text-red-500" />
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground dark:text-muted-foreground/70">
                      <Calendar className="h-4 w-4" />
                      {new Date(goal.target_date).toLocaleDateString('pt-BR')}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <Progress value={progress} className="flex-1 h-3" />
                    <span className="text-sm font-medium min-w-[3rem]">
                      {progress.toFixed(1)}%
                    </span>
                  </div>
                  
                  <div className="flex justify-between text-xs text-muted-foreground dark:text-muted-foreground/70">
                    <span>Atual: {goal.current_value} {goal.unit}</span>
                    {goal.target_value && (
                      <span>Meta: {goal.target_value} {goal.unit}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {activeGoals.length === 0 && (
            <div className="text-center py-8 text-muted-foreground dark:text-muted-foreground/70">
              <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Nenhuma meta ativa para mostrar progresso</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};