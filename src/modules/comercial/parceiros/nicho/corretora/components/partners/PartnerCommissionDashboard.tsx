/**
 * Dashboard de Comissões de Parceiros - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { usePartnerClients } from '../../hooks/usePartnerClients';
import { formatCurrency } from '../../utils/formatters';
import { TrendingUp, Users, DollarSign, Target } from 'lucide-react';

export const PartnerCommissionDashboard = () => {
  const { data: clients = [], isLoading } = usePartnerClients();

  if (isLoading) {
    return (
      <div className="p-6">
        <p className="text-[--color-muted-foreground]">Carregando dashboard...</p>
      </div>
    );
  }

  const stats = {
    totalClients: clients.length,
    activeClients: clients.filter(c => c.status === 'cliente').length,
    totalValue: clients.reduce((sum, c) => sum + (c.credit_value || 0), 0),
    conversion: clients.length > 0 ? (clients.filter(c => c.status === 'cliente').length / clients.length) * 100 : 0
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-[--color-card] border-[--color-border]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[--color-foreground]">Total de Clientes</CardTitle>
            <Users className="h-4 w-4 text-[--color-muted-foreground]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[--color-foreground]">{stats.totalClients}</div>
          </CardContent>
        </Card>

        <Card className="bg-[--color-card] border-[--color-border]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[--color-foreground]">Clientes Ativos</CardTitle>
            <Target className="h-4 w-4 text-[--color-muted-foreground]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[--color-foreground]">{stats.activeClients}</div>
          </CardContent>
        </Card>

        <Card className="bg-[--color-card] border-[--color-border]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[--color-foreground]">Valor Total</CardTitle>
            <DollarSign className="h-4 w-4 text-[--color-muted-foreground]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[--color-foreground]">{formatCurrency(stats.totalValue)}</div>
          </CardContent>
        </Card>

        <Card className="bg-[--color-card] border-[--color-border]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[--color-foreground]">Taxa de Conversão</CardTitle>
            <TrendingUp className="h-4 w-4 text-[--color-muted-foreground]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[--color-foreground]">{stats.conversion.toFixed(1)}%</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

