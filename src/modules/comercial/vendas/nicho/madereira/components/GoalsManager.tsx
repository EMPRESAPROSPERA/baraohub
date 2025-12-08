
import React, { useState } from 'react';
import { Button } from "@/core/ui/library/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Progress } from "@/core/ui/library/progress";
import { Plus, Target, TrendingUp, Calendar } from 'lucide-react';
import { useSalesGoals } from '@/modules/comercial/vendas/nicho/madereira/hooks/useSalesGoals';
import { CreateGoalModal } from './CreateGoalModal';
import { formatCurrency } from '../utils/formatters';
import { getStatusColorClass } from '../utils/stageUtils';

export const GoalsManager = () => {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const { data: goals, isLoading } = useSalesGoals();


  const getStatusText = (status: string) => {
    switch (status) {
      case 'active': return 'Ativa';
      case 'completed': return 'Conclu�da';
      case 'cancelled': return 'Cancelada';
      default: return status;
    }
  };

  const getTypeText = (type: string) => {
    switch (type) {
      case 'monthly': return 'Mensal';
      case 'quarterly': return 'Trimestral';
      case 'yearly': return 'Anual';
      default: return type;
    }
  };

  const calculateProgress = (current: number, target: number) => {
    return Math.min((current / target) * 100, 100);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground dark:text-foreground">Metas de Vendas</h1>
          <p className="text-muted-foreground dark:text-muted-foreground/80">Gerencie e acompanhe suas metas</p>
        </div>
        <Button
          onClick={() => setIsCreateModalOpen(true)}
          className="mp-glass-button"
        >
          <Plus className="w-4 h-4 mr-2" />
          Nova Meta
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {goals?.map((goal) => {
          const progress = calculateProgress(goal.current_value, goal.target_value);
          
          return (
            <Card key={goal.id} className="mp-glass-card hover:shadow-lg transition-all duration-200">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-lg">{goal.title}</CardTitle>
                    <CardDescription className="text-sm">
                      {getTypeText(goal.goal_type)} � {goal.target_year}
                      {goal.target_month && ` � ${goal.target_month.toString().padStart(2, '0')}`}
                    </CardDescription>
                  </div>
                  <Badge className={getStatusColorClass(goal.status)}>
                    {getStatusText(goal.status)}
                  </Badge>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Progresso</span>
                    <span>{progress.toFixed(1)}%</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                  <div className="flex justify-between text-sm text-muted-foreground dark:text-muted-foreground/80">
                    <span>{formatCurrency(goal.current_value)}</span>
                    <span>{formatCurrency(goal.target_value)}</span>
                  </div>
                </div>

                {goal.deadline && (
                  <div className="flex items-center text-xs text-muted-foreground dark:text-muted-foreground/70">
                    <Calendar className="w-4 h-4 mr-1" />
                    Prazo: {new Date(goal.deadline).toLocaleDateString('pt-BR')}
                  </div>
                )}

                <div className="text-xs text-muted-foreground dark:text-muted-foreground/70">
                  Criada em: {new Date(goal.created_at).toLocaleDateString('pt-BR')}
                </div>

                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1">
                    <TrendingUp className="w-4 h-4 mr-1" />
                    Atualizar
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {(!goals || goals.length === 0) && (
        <div className="text-center py-12">
          <Target className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-foreground dark:text-foreground mb-2">
            Nenhuma meta encontrada
          </h3>
          <p className="text-muted-foreground dark:text-muted-foreground/80 mb-4">
            Comece criando sua primeira meta de vendas
          </p>
          <Button
            onClick={() => setIsCreateModalOpen(true)}
            className="mp-glass-button"
          >
            <Plus className="w-4 h-4 mr-2" />
            Nova Meta
          </Button>
        </div>
      )}

      <CreateGoalModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
    </div>
  );
};
