/**
 * Relatório de Progresso - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Progress } from "@/core/ui/library/progress";
import { useStrategicGoals } from '../../hooks/usePlanning';
import { TrendingUp, Target, Calendar } from 'lucide-react';

export const ProgressReport = () => {
  const { data: goals, isLoading } = useStrategicGoals();

  if (isLoading) {
    return <div className="flex justify-center p-8 text-[--color-muted-foreground]">Carregando relatório...</div>;
  }

  const activeGoals = goals?.filter(g => g.status === 'active') || [];
  const completedGoals = goals?.filter(g => g.status === 'completed') || [];
  
  const averageProgress = activeGoals.length > 0
    ? activeGoals.reduce((sum, g) => {
        const progress = g.target_value && g.target_value > 0
          ? (g.current_value / g.target_value) * 100
          : 0;
        return sum + progress;
      }, 0) / activeGoals.length
    : 0;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-[--color-foreground]">Relatório de Progresso</h2>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-[--color-card] border-[--color-border]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-[--color-muted-foreground]">Metas Ativas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-[--color-foreground]">{activeGoals.length}</div>
          </CardContent>
        </Card>

        <Card className="bg-[--color-card] border-[--color-border]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-[--color-muted-foreground]">Metas Concluídas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-[--color-success]">{completedGoals.length}</div>
          </CardContent>
        </Card>

        <Card className="bg-[--color-card] border-[--color-border]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-[--color-muted-foreground]">Progresso Médio</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-[--color-primary]">{averageProgress.toFixed(1)}%</div>
          </CardContent>
        </Card>
      </div>

      {/* Progresso por Meta */}
      <Card className="bg-[--color-card] border-[--color-border]">
        <CardHeader>
          <CardTitle className="text-[--color-foreground]">Progresso por Meta</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {activeGoals.map((goal) => {
            const progress = goal.target_value && goal.target_value > 0
              ? (goal.current_value / goal.target_value) * 100
              : 0;

            return (
              <div key={goal.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Target className="h-4 w-4 text-[--color-primary]" />
                    <span className="font-medium text-[--color-foreground]">{goal.title}</span>
                  </div>
                  <span className="text-sm text-[--color-muted-foreground]">{progress.toFixed(1)}%</span>
                </div>
                <Progress value={progress} className="h-2" />
                <div className="flex justify-between text-xs text-[--color-muted-foreground]">
                  <span>{goal.current_value} {goal.unit}</span>
                  {goal.target_value && <span>{goal.target_value} {goal.unit}</span>}
                </div>
              </div>
            );
          })}
          {activeGoals.length === 0 && (
            <div className="text-center py-8 text-[--color-muted-foreground]">
              Nenhuma meta ativa para exibir
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

