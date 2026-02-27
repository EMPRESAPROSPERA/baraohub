
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/core/ui/library/chart";
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { Skeleton } from "@/core/ui/library/skeleton";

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
  lead: '#A48CF0',
  qualified: '#91C8F6',
  proposal: '#B9FBC0',
  negotiation: '#FFB3B3',
  won: '#10B981',
  lost: '#EF4444',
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
      <Card className="hover-lift">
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
      <Card className="hover-lift border-red-200 dark:border-red-800">
        <CardHeader>
          <CardTitle className="text-red-600 dark:text-red-400">Pipeline de Vendas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center text-red-500">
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
      <Card className="hover-lift">
        <CardHeader>
          <CardTitle>Pipeline de Vendas</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer
            config={{
              count: {
                label: "Negócios",
                color: "hsl(var(--chart-1))",
              },
            }}
            className="h-64"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis 
                  dataKey="stage" 
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis tick={{ fontSize: 12 }} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar 
                  dataKey="count" 
                  radius={[4, 4, 0, 0]}
                  fill="#A48CF0"
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </CardContent>
      </Card>

      {/* Pie Chart */}
      <Card className="hover-lift">
        <CardHeader>
          <CardTitle>Distribuição por Estágio</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer
            config={{
              count: {
                label: "Negócios",
                color: "hsl(var(--chart-1))",
              },
            }}
            className="h-64"
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={80}
                  paddingAngle={2}
                  dataKey="count"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <ChartTooltip content={<ChartTooltipContent />} />
              </PieChart>
            </ResponsiveContainer>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  );
};
