/**
 * Roadmap Estratégico - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { useStrategicGoals } from '../../hooks/usePlanning';
import { Map, Calendar, Target } from 'lucide-react';

export const StrategicRoadmap = () => {
  const { data: goals, isLoading } = useStrategicGoals();

  if (isLoading) {
    return <div className="flex justify-center p-8 text-[--color-muted-foreground]">Carregando roadmap...</div>;
  }

  const activeGoals = goals?.filter(g => g.status === 'active') || [];

  // Agrupar por data
  const goalsByDate = activeGoals.reduce((acc, goal) => {
    const date = new Date(goal.target_date).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    if (!acc[date]) acc[date] = [];
    acc[date].push(goal);
    return acc;
  }, {} as Record<string, typeof activeGoals>);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-[--color-foreground]">Roadmap Estratégico</h2>

      <div className="space-y-6">
        {Object.entries(goalsByDate).map(([date, goals]) => (
          <Card key={date} className="bg-[--color-card] border-[--color-border]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[--color-foreground]">
                <Calendar className="h-5 w-5 text-[--color-primary]" />
                {date}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {goals.map((goal) => (
                <div key={goal.id} className="flex items-center gap-3 p-3 rounded-lg bg-[--color-muted]/50 border border-[--color-border]">
                  <Target className="h-4 w-4 text-[--color-primary]" />
                  <div className="flex-1">
                    <p className="font-medium text-[--color-foreground]">{goal.title}</p>
                    <p className="text-sm text-[--color-muted-foreground]">
                      {new Date(goal.target_date).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
        {Object.keys(goalsByDate).length === 0 && (
          <Card className="bg-[--color-card] border-[--color-border]">
            <CardContent className="text-center py-12">
              <Map className="h-12 w-12 mx-auto mb-4 text-[--color-muted-foreground] opacity-50" />
              <p className="text-[--color-muted-foreground]">Nenhuma meta ativa para exibir no roadmap</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

