import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { usePartnerClients } from '@/modules/gestao/parceiros/nicho/madereira/hooks/usePartnerClients';
import { formatCurrency } from '../../utils/formatters';
import { TrendingUp, Users, DollarSign, Target } from 'lucide-react';

export const PartnerCommissionDashboard = () => {
  const { data: clients = [], isLoading } = usePartnerClients();

  if (isLoading) {
    return <div className="p-6">Carregando dashboard...</div>;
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
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Clientes</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalClients}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Clientes Ativos</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeClients}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Valor Total</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(stats.totalValue)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Taxa de Conversão</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.conversion.toFixed(1)}%</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};