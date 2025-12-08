import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Progress } from "@/core/ui/library/progress";
import { Map, Calendar, Target, Flag } from 'lucide-react';
import { useStrategicGoals, useMilestones } from '@/modules/gestao/gestao/gestao/nicho/madereira/planejamento/hooks/usePlanning';

const categoryColors = {
  financial: 'bg-green-500',
  commercial: 'bg-blue-500',
  operational: 'bg-orange-500',
  strategic: 'bg-purple-500',
};

const priorityColors = {
  low: 'bg-gray-500',
  medium: 'bg-yellow-500',
  high: 'bg-orange-500',
  critical: 'bg-red-500',
};

export const StrategicRoadmap = () => {
  const { data: goals } = useStrategicGoals();

  const activeGoals = goals?.filter(g => g.status === 'active') || [];
  
  // Ordenar metas por data de início e depois por prioridade
  const sortedGoals = activeGoals.sort((a, b) => {
    const dateA = new Date(a.start_date);
    const dateB = new Date(b.start_date);
    if (dateA.getTime() === dateB.getTime()) {
      const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    }
    return dateA.getTime() - dateB.getTime();
  });

  const getGoalProgress = (goal: any) => {
    if (!goal.target_value || goal.target_value === 0) return 0;
    return Math.min((goal.current_value / goal.target_value) * 100, 100);
  };

  const getMonthsBetween = (startDate: string, endDate: string) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const months = [];
    
    const current = new Date(start);
    while (current <= end) {
      months.push(new Date(current));
      current.setMonth(current.getMonth() + 1);
    }
    
    return months;
  };

  const formatMonth = (date: Date) => {
    return date.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' });
  };

  const isCurrentMonth = (date: Date) => {
    const now = new Date();
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  };

  const getTimeline = () => {
    if (sortedGoals.length === 0) return [];
    
    const earliestStart = sortedGoals.reduce((earliest, goal) => {
      const goalStart = new Date(goal.start_date);
      return goalStart < earliest ? goalStart : earliest;
    }, new Date(sortedGoals[0].start_date));

    const latestEnd = sortedGoals.reduce((latest, goal) => {
      const goalEnd = new Date(goal.target_date);
      return goalEnd > latest ? goalEnd : latest;
    }, new Date(sortedGoals[0].target_date));

    return getMonthsBetween(earliestStart.toISOString().split('T')[0], latestEnd.toISOString().split('T')[0]);
  };

  const timeline = getTimeline();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Map className="h-6 w-6" />
          Roadmap Estratégico
        </h2>
      </div>

      {sortedGoals.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Map className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold mb-2">Nenhuma meta ativa</h3>
            <p className="text-muted-foreground dark:text-muted-foreground/70">
              Crie metas ativas para visualizar o roadmap estratégico
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Timeline Header */}
          <div className="overflow-x-auto">
            <div className="min-w-[800px]">
              <div className="flex items-center mb-4">
                <div className="w-64 flex-shrink-0"></div>
                <div className="flex-1 grid grid-cols-12 gap-2">
                  {timeline.slice(0, 12).map((month, index) => (
                    <div 
                      key={index}
                      className={`text-center text-xs p-2 rounded ${
                        isCurrentMonth(month) ? 'bg-primary text-primary-foreground' : 'bg-muted'
                      }`}
                    >
                      {formatMonth(month)}
                    </div>
                  ))}
                </div>
              </div>

              {/* Goals Timeline */}
              {sortedGoals.map((goal) => {
                const progress = getGoalProgress(goal);
                const startDate = new Date(goal.start_date);
                const endDate = new Date(goal.target_date);
                
                return (
                  <Card key={goal.id} className="mb-4">
                    <CardContent className="p-4">
                      <div className="flex items-center">
                        {/* Goal Info */}
                        <div className="w-64 flex-shrink-0 pr-4">
                          <div className="flex items-start gap-2">
                            <div className={`w-3 h-3 rounded-full ${categoryColors[goal.category]} mt-1`} />
                            <div className="flex-1">
                              <h4 className="font-medium text-sm">{goal.title}</h4>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge 
                                  className={`${priorityColors[goal.priority]} text-white text-xs`}
                                >
                                  {goal.priority}
                                </Badge>
                                <span className="text-xs text-muted-foreground dark:text-muted-foreground/70">
                                  {goal.current_value} / {goal.target_value} {goal.unit}
                                </span>
                              </div>
                              <Progress value={progress} className="h-1 mt-2" />
                            </div>
                          </div>
                        </div>

                        {/* Timeline Bar */}
                        <div className="flex-1 grid grid-cols-12 gap-2">
                          {timeline.slice(0, 12).map((month, index) => {
                            const monthStart = new Date(month.getFullYear(), month.getMonth(), 1);
                            const monthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 0);
                            
                            const isInPeriod = startDate <= monthEnd && endDate >= monthStart;
                            const isStartMonth = startDate.getMonth() === month.getMonth() && 
                                               startDate.getFullYear() === month.getFullYear();
                            const isEndMonth = endDate.getMonth() === month.getMonth() && 
                                             endDate.getFullYear() === month.getFullYear();
                            
                            return (
                              <div 
                                key={index}
                                className={`h-6 rounded relative ${
                                  isInPeriod 
                                    ? `${categoryColors[goal.category]} opacity-60` 
                                    : 'bg-gray-100'
                                }`}
                              >
                                {isStartMonth && (
                                  <Target className="absolute -left-1 top-0 h-6 w-4 text-green-600" />
                                )}
                                {isEndMonth && (
                                  <Flag className="absolute -right-1 top-0 h-6 w-4 text-red-600" />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Legend */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Legenda</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <h4 className="font-medium mb-2">Categorias</h4>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-green-500" />
                      <span className="text-sm">Financeiro</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-blue-500" />
                      <span className="text-sm">Comercial</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-orange-500" />
                      <span className="text-sm">Operacional</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-purple-500" />
                      <span className="text-sm">Estratégico</span>
                    </div>
                  </div>
                </div>
                
                <div>
                  <h4 className="font-medium mb-2">Marcos</h4>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Target className="h-4 w-4 text-green-600" />
                      <span className="text-sm">Início</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Flag className="h-4 w-4 text-red-600" />
                      <span className="text-sm">Meta</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};