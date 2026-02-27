
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/core/ui/library/chart";
import { Bar, BarChart, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { Skeleton } from "@/core/ui/library/skeleton";

interface FinancialChartProps {
  data: unknown[];
  type: 'bar' | 'line' | 'pie';
  title: string;
  loading?: boolean;
  error?: boolean;
}

const COLORS = ['#10B981', '#EF4444', '#F59E0B', '#8B5CF6', '#06B6D4', '#F97316'];

export const FinancialChart = ({ data, type, title, loading, error }: FinancialChartProps) => {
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
      <Card className="hover-lift border-red-200">
        <CardHeader>
          <CardTitle className="text-red-600">{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center text-red-500">
            Erro ao carregar gráfico
          </div>
        </CardContent>
      </Card>
    );
  }

  const renderChart = () => {
    switch (type) {
      case 'bar':
        return (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="receitas" fill="#10B981" name="Receitas" radius={[2, 2, 0, 0]} />
              <Bar dataKey="despesas" fill="#EF4444" name="Despesas" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        );
      
      case 'line':
        return (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line 
                type="monotone" 
                dataKey="saldo" 
                stroke="#8B5CF6" 
                strokeWidth={2}
                name="Saldo"
              />
            </LineChart>
          </ResponsiveContainer>
        );
      
      case 'pie':
        return (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={40}
                outerRadius={80}
                paddingAngle={2}
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <ChartTooltip content={<ChartTooltipContent />} />
            </PieChart>
          </ResponsiveContainer>
        );
      
      default:
        return null;
    }
  };

  return (
    <Card className="hover-lift">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={{
            receitas: { label: "Receitas", color: "#10B981" },
            despesas: { label: "Despesas", color: "#EF4444" },
            saldo: { label: "Saldo", color: "#8B5CF6" },
          }}
          className="h-64"
        >
          {renderChart()}
        </ChartContainer>
      </CardContent>
    </Card>
  );
};
