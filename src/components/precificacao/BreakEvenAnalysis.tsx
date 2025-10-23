import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useUserCompany } from '@/hooks/useUserCompany';
import { useFixedExpenses } from '@/hooks/useFixedExpenses';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { TrendingUp, Target, DollarSign } from 'lucide-react';

interface BreakEvenAnalysisProps {
  averageMC?: number; // Margem de contribuição média (em %)
  averageTicket?: number; // Ticket médio por venda
}

export const BreakEvenAnalysis = ({ averageMC = 25, averageTicket = 1000 }: BreakEvenAnalysisProps) => {
  const { data: userData } = useUserCompany();
  const { totalMonthlyExpenses, expenses } = useFixedExpenses(userData?.companyId || '');

  // Cálculo do Ponto de Equilíbrio
  const breakEvenRevenue = totalMonthlyExpenses / (averageMC / 100);
  const breakEvenUnits = breakEvenRevenue / averageTicket;
  const dailyBreakEven = breakEvenRevenue / 22; // 22 dias úteis
  const dailyUnits = breakEvenUnits / 22;

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const formatNumber = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      maximumFractionDigits: 0
    }).format(value);
  };

  return (
    <div className="space-y-6">
      <Alert>
        <AlertDescription>
          <strong>Ponto de Equilíbrio (Break-Even):</strong> É o faturamento mínimo necessário para cobrir 
          todas as despesas fixas e variáveis, sem lucro nem prejuízo. Abaixo deste valor, a empresa opera 
          no prejuízo. Acima, gera lucro.
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Despesas Fixas Mensais</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalMonthlyExpenses)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {expenses?.length || 0} despesas cadastradas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">MC Média Atual</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{averageMC.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground mt-1">
              Margem de Contribuição
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ticket Médio</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(averageTicket)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Valor médio por venda
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-primary">
        <CardHeader>
          <CardTitle className="text-xl">Ponto de Equilíbrio</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div>
              <h3 className="font-semibold text-lg mb-4">Mensal</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-muted p-4 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">Faturamento Necessário</p>
                  <p className="text-3xl font-bold text-primary">{formatCurrency(breakEvenRevenue)}</p>
                </div>
                <div className="bg-muted p-4 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">Unidades a Vender</p>
                  <p className="text-3xl font-bold text-primary">{formatNumber(breakEvenUnits)} un</p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-lg mb-4">Diário (22 dias úteis)</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-muted p-4 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">Faturamento Diário</p>
                  <p className="text-2xl font-bold">{formatCurrency(dailyBreakEven)}</p>
                </div>
                <div className="bg-muted p-4 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">Unidades por Dia</p>
                  <p className="text-2xl font-bold">{formatNumber(dailyUnits)} un</p>
                </div>
              </div>
            </div>

            <Alert>
              <AlertDescription>
                <strong>Interpretação:</strong> Para cobrir todas as despesas fixas de {formatCurrency(totalMonthlyExpenses)}, 
                você precisa faturar pelo menos {formatCurrency(breakEvenRevenue)} por mês, o que equivale a 
                aproximadamente {formatNumber(breakEvenUnits)} vendas (considerando ticket médio de {formatCurrency(averageTicket)}).
                <br /><br />
                <strong>Meta diária:</strong> {formatCurrency(dailyBreakEven)} de faturamento ou {formatNumber(dailyUnits)} vendas por dia.
              </AlertDescription>
            </Alert>

            <div className="bg-primary/10 p-4 rounded-lg">
              <h4 className="font-semibold mb-2">💡 Dica para Melhorar o Break-Even:</h4>
              <ul className="list-disc list-inside space-y-1 text-sm">
                <li>Aumentar a Margem de Contribuição reduzindo custos variáveis</li>
                <li>Aumentar o ticket médio com up-sell e cross-sell</li>
                <li>Reduzir despesas fixas onde possível</li>
                <li>Aumentar o volume de vendas</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
