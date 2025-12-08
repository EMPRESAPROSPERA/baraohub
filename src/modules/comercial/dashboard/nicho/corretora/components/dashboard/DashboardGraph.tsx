/**
 * Gráfico do Dashboard - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Skeleton } from "@/core/ui/library/skeleton";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

interface DashboardGraphProps {
  dealsByStage: {
    lead: number;
    qualified: number;
    proposal: number;
    negotiation: number;
    won: number;
    lost: number;
  };
  loading?: boolean;
  error?: boolean;
}

const STAGE_COLORS = {
  lead: 'var(--color-primary)',
  qualified: 'var(--color-primary)/80',
  proposal: 'var(--color-warning)',
  negotiation: 'var(--color-warning)/80',
  won: 'var(--color-success)',
  lost: 'var(--color-destructive)',
};

const STAGE_LABELS = {
  lead: 'Leads',
  qualified: 'Qualificados',
  proposal: 'Propostas',
  negotiation: 'Negociação',
  won: 'Ganhos',
  lost: 'Perdidos',
};

export const DashboardGraph = ({ dealsByStage, loading, error }: DashboardGraphProps) => {
  if (loading) {
    return (
      <Card className="hover:shadow-md transition-shadow bg-[--color-card] border-[--color-border]">
        <CardHeader>
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="hover:shadow-md transition-shadow bg-[--color-card] border-[--color-destructive]">
        <CardHeader>
          <CardTitle className="text-[--color-destructive]">Pipeline de Vendas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center text-[--color-destructive]">
            Erro ao carregar gráfico
          </div>
        </CardContent>
      </Card>
    );
  }

  const chartData = Object.entries(dealsByStage).map(([stage, count]) => ({
    stage: STAGE_LABELS[stage as keyof typeof STAGE_LABELS],
    count,
    fill: STAGE_COLORS[stage as keyof typeof STAGE_COLORS],
  }));

  const pieData = chartData.filter(item => item.count > 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Bar Chart */}
      <Card className="hover:shadow-md transition-shadow bg-[--color-card] border-[--color-border]">
        <CardHeader>
          <CardTitle className="text-[--color-foreground]">Pipeline de Vendas</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <XAxis 
                dataKey="stage" 
                tick={{ fontSize: 12, fill: 'var(--color-foreground)' }}
                angle={-45}
                textAnchor="end"
                height={80}
              />
              <YAxis tick={{ fontSize: 12, fill: 'var(--color-foreground)' }} />
              <Bar dataKey="count" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Pie Chart */}
      <Card className="hover:shadow-md transition-shadow bg-[--color-card] border-[--color-border]">
        <CardHeader>
          <CardTitle className="text-[--color-foreground]">Distribuição por Estágio</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="count"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
};

