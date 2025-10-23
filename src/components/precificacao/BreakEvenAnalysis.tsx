import { useUserCompany } from '@/hooks/useUserCompany';
import { useFinancialExpenses } from '@/hooks/useFinancialExpenses';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Info, TrendingUp, DollarSign, Target, Loader2 } from 'lucide-react';

interface BreakEvenAnalysisProps {
  averageMC?: number;
  averageTicket?: number;
}

export const BreakEvenAnalysis = ({ averageMC = 25, averageTicket = 1000 }: BreakEvenAnalysisProps) => {
  const { data: userData } = useUserCompany();
  const { totalMonthly, byCategory, isLoading } = useFinancialExpenses(userData?.companyId || '');

  const totalFixedExpenses = totalMonthly;
  const breakEvenRevenue = totalFixedExpenses / (averageMC / 100);
  const breakEvenUnits = breakEvenRevenue / averageTicket;
  const dailyBreakEven = breakEvenRevenue / 22;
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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          <strong>Ponto de Equilíbrio (Break-Even):</strong> É o faturamento mínimo necessário para cobrir 
          todas as despesas fixas e variáveis, sem lucro nem prejuízo. Abaixo deste valor, a empresa opera 
          no prejuízo. Acima, gera lucro.
        </AlertDescription>
      </Alert>

      <Card>
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <Card className="p-4 bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="h-5 w-5 text-red-600" />
                <h3 className="font-semibold text-sm">Despesas Fixas Mensais</h3>
              </div>
              <p className="text-2xl font-bold text-red-600">{formatCurrency(totalFixedExpenses)}</p>
              <p className="text-xs text-muted-foreground mt-1">Dados reais do financeiro</p>
            </Card>

            <Card className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Target className="h-5 w-5" />
                <h3 className="font-semibold text-sm">MC Média Atual</h3>
              </div>
              <p className="text-2xl font-bold">{averageMC.toFixed(1)}%</p>
              <p className="text-xs text-muted-foreground mt-1">Margem de Contribuição</p>
            </Card>

            <Card className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="h-5 w-5" />
                <h3 className="font-semibold text-sm">Ticket Médio</h3>
              </div>
              <p className="text-2xl font-bold">{formatCurrency(averageTicket)}</p>
              <p className="text-xs text-muted-foreground mt-1">Valor médio por venda</p>
            </Card>
          </div>

          {/* Breakdown por Categoria */}
          {byCategory.length > 0 && (
            <Card className="p-4 mb-6">
              <h3 className="font-semibold mb-3">Despesas por Categoria</h3>
              <div className="space-y-2">
                {byCategory.map((cat) => (
                  <div key={cat.category} className="flex justify-between items-center py-2 border-b last:border-0">
                    <span className="text-sm">{cat.category}</span>
                    <span className="font-semibold">{formatCurrency(cat.amount)}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Resultados do Break-Even */}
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
              <strong>Interpretação:</strong> Para cobrir todas as despesas fixas de {formatCurrency(totalFixedExpenses)}, 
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
      </Card>
    </div>
  );
};
