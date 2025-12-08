
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/core/ui/library/chart";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, BarChart, Bar, ReferenceLine } from 'recharts';
import { useCashFlowReports } from '@/modules/financeiro/financeiro/hooks/useFinancialReports';
import { formatCurrency } from '../../utils/formatters';
import { Loader2, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';

interface CashFlowChartProps {
  startDate?: string;
  endDate?: string;
}

export const CashFlowChart = ({ startDate, endDate }: CashFlowChartProps) => {
  const { data: cashFlowData, isLoading, error } = useCashFlowReports(startDate, endDate);

  if (isLoading) {
    return (
      <Card className="hover-lift">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Loader2 className="h-5 w-5 animate-spin" />
            Carregando Fluxo de Caixa...
          </CardTitle>
        </CardHeader>
      </Card>
    );
  }

  if (error || !cashFlowData) {
    return (
      <Card className="hover-lift border-red-200">
        <CardHeader>
          <CardTitle className="text-red-600">Fluxo de Caixa</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center text-red-500">
            Erro ao carregar dados do fluxo de caixa
          </div>
        </CardContent>
      </Card>
    );
  }

  const latestData = cashFlowData[cashFlowData.length - 1];
  const currentBalance = latestData?.saldo_acumulado || 0;
  
  // Calcular tend�ncia
  const previousBalance = cashFlowData.length > 1 
    ? cashFlowData[cashFlowData.length - 2]?.saldo_acumulado || 0 
    : 0;
  const trend = currentBalance - previousBalance;

  return (
    <div className="space-y-6">
      {/* Cards de Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="hover-lift">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground dark:text-muted-foreground/80">Saldo Atual</p>
                <p className={`text-2xl font-bold ${
                  currentBalance >= 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {formatCurrency(currentBalance)}
                </p>
              </div>
              <DollarSign className={`h-8 w-8 ${
                currentBalance >= 0 ? 'text-green-600' : 'text-red-600'
              }`} />
            </div>
          </CardContent>
        </Card>

        <Card className="hover-lift">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground dark:text-muted-foreground/80">Entradas do M�s</p>
                <p className="text-2xl font-bold text-green-600">
                  {formatCurrency(latestData?.entradas || 0)}
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="hover-lift">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground dark:text-muted-foreground/80">Sa�das do M�s</p>
                <p className="text-2xl font-bold text-red-600">
                  {formatCurrency(latestData?.saidas || 0)}
                </p>
              </div>
              <TrendingDown className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Gr�fico de Fluxo de Caixa */}
      <Card className="hover-lift">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Evolu��o do Fluxo de Caixa</span>
            {trend !== 0 && (
              <div className="flex items-center gap-1 text-sm">
                {trend > 0 ? (
                  <TrendingUp className="h-4 w-4 text-green-600" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-red-600" />
                )}
                <span className={trend > 0 ? 'text-green-600' : 'text-red-600'}>
                  {formatCurrency(Math.abs(trend))}
                </span>
              </div>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer
            config={{
              saldo_acumulado: { label: "Saldo Acumulado", color: "#8B5CF6" },
              entradas: { label: "Entradas", color: "#10B981" },
              saidas: { label: "Sa�das", color: "#EF4444" },
            }}
            className="h-80"
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={cashFlowData}>
                <XAxis 
                  dataKey="month" 
                  tick={{ fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis 
                  tick={{ fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value) => 
                    new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                      notation: 'compact',
                    }).format(value)
                  }
                />
                <ChartTooltip 
                  content={<ChartTooltipContent />}
                  formatter={(value, name) => [
                    formatCurrency(Number(value)),
                    name === 'saldo_acumulado' ? 'Saldo Acumulado' :
                    name === 'entradas' ? 'Entradas' : 'Sa�das'
                  ]}
                />
                <ReferenceLine y={0} stroke="#666" strokeDasharray="3 3" />
                <Line 
                  type="monotone" 
                  dataKey="saldo_acumulado" 
                  stroke="#8B5CF6" 
                  strokeWidth={3}
                  dot={{ fill: '#8B5CF6', strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, stroke: '#8B5CF6', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartContainer>
        </CardContent>
      </Card>

      {/* Gr�fico de Barras - Entradas vs Sa�das */}
      <Card className="hover-lift">
        <CardHeader>
          <CardTitle>Entradas vs Sa�das por Per�odo</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer
            config={{
              entradas: { label: "Entradas", color: "#10B981" },
              saidas: { label: "Sa�das", color: "#EF4444" },
            }}
            className="h-64"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cashFlowData}>
                <XAxis 
                  dataKey="month" 
                  tick={{ fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis 
                  tick={{ fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value) => 
                    new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                      notation: 'compact',
                    }).format(value)
                  }
                />
                <ChartTooltip 
                  content={<ChartTooltipContent />}
                  formatter={(value, name) => [
                    formatCurrency(Number(value)),
                    name === 'entradas' ? 'Entradas' : 'Sa�das'
                  ]}
                />
                <Bar 
                  dataKey="entradas" 
                  fill="#10B981" 
                  name="Entradas"
                  radius={[2, 2, 0, 0]}
                />
                <Bar 
                  dataKey="saidas" 
                  fill="#EF4444" 
                  name="Sa�das"
                  radius={[2, 2, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  );
};
