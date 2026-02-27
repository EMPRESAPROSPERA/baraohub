/**
 * Gerenciador de Metas de Vendas - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React, { useState } from 'react';
import { Button } from '@/core/ui/library/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Badge } from '@/core/ui/library/badge';
import { Progress } from '@/core/ui/library/progress';
import { Calendar, Plus, Target, TrendingUp } from 'lucide-react';
import { useSalesGoals } from '../hooks/useSalesGoals';
import { formatCurrency } from '../utils/formatters';

export const GoalsManager = () => {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const { data: goals, isLoading } = useSalesGoals();

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active': return 'Ativa';
      case 'completed': return 'Concluída';
      case 'cancelled': return 'Cancelada';
      default: return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-[--color-primary]/20 text-[--color-primary]';
      case 'completed': return 'bg-[--color-success]/20 text-[--color-success]';
      case 'cancelled': return 'bg-[--color-destructive]/20 text-[--color-destructive]';
      default: return 'bg-[--color-muted] text-[--color-muted-foreground]';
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
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-[--color-primary]"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[--color-foreground]">Metas de Vendas</h1>
          <p className="text-[--color-muted-foreground]">Gerencie e acompanhe suas metas</p>
        </div>
        <Button
          onClick={() => setIsCreateModalOpen(true)}
          className="bg-[--color-primary] text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          Nova Meta
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {goals?.map((goal) => {
          const progress = calculateProgress(goal.current_value, goal.target_value);
          
          return (
            <Card key={goal.id} className="hover:shadow-lg transition-all duration-200 bg-[--color-card] border-[--color-border]">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-lg text-[--color-foreground]">{goal.title}</CardTitle>
                    <CardDescription className="text-sm text-[--color-muted-foreground]">
                      {getTypeText(goal.goal_type)} • {goal.target_year}
                      {goal.target_month && ` • ${goal.target_month.toString().padStart(2, '0')}`}
                    </CardDescription>
                  </div>
                  <Badge className={getStatusColor(goal.status)}>
                    {getStatusText(goal.status)}
                  </Badge>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm text-[--color-foreground]">
                    <span>Progresso</span>
                    <span>{progress.toFixed(1)}%</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                  <div className="flex justify-between text-sm text-[--color-muted-foreground]">
                    <span>{formatCurrency(goal.current_value)}</span>
                    <span>{formatCurrency(goal.target_value)}</span>
                  </div>
                </div>

                {goal.deadline && (
                  <div className="flex items-center text-xs text-[--color-muted-foreground]">
                    <Calendar className="w-4 h-4 mr-1" />
                    Prazo: {new Date(goal.deadline).toLocaleDateString('pt-BR')}
                  </div>
                )}

                <div className="text-xs text-[--color-muted-foreground]">
                  Criada em: {new Date(goal.created_at).toLocaleDateString('pt-BR')}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {(!goals || goals.length === 0) && (
        <div className="text-center py-12">
          <Target className="w-12 h-12 text-[--color-muted-foreground] mx-auto mb-4" />
          <h3 className="text-lg font-medium text-[--color-foreground] mb-2">
            Nenhuma meta encontrada
          </h3>
          <p className="text-[--color-muted-foreground] mb-4">
            Comece criando sua primeira meta de vendas
          </p>
          <Button
            onClick={() => setIsCreateModalOpen(true)}
            className="bg-[--color-primary] text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            Nova Meta
          </Button>
        </div>
      )}

      {/* Modal placeholder */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md m-4 bg-[--color-card] border-[--color-border]">
            <CardHeader>
              <CardTitle className="text-[--color-foreground]">Nova Meta</CardTitle>
              <CardDescription className="text-[--color-muted-foreground]">
                Formulário de criação será implementado aqui
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => setIsCreateModalOpen(false)} variant="outline">
                Fechar
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

