import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useFinancialExpenses } from "@/modules/financeiro/financeiro/hooks/useFinancialExpenses";
import { useSalesMetrics } from "@/modules/plataforma/home/_base/hooks/useSalesMetrics";
import { Card } from "@/core/ui/library/card";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Info, TrendingUp, DollarSign, Target, Loader2, AlertTriangle } from 'lucide-react';

export const BreakEvenAnalysis = () => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId || '';
  const { totalMonthly, byCategory, isLoading: loadingExpenses } = useFinancialExpenses(companyId);
  const { data: salesMetrics, isLoading: loadingSales } = useSalesMetrics(companyId);

  console.log('[BreakEven] 🎯 Dados carregados:', {
    companyId,
    totalMonthly,
    categoriesCount: byCategory.length,
    salesMetrics,
    loadingExpenses,
    loadingSales
  });

  const isLoading = loadingExpenses || loadingSales;
  const averageMC = salesMetrics?.averageMC || 25;
  const averageTicket = salesMetrics?.averageTicket || 1000;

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

      {/* Alerta se não houver dados de vendas */}
      {salesMetrics && salesMetrics.salesCount === 0 && (
        <Alert className="border-amber-500 bg-amber-50 dark:bg-amber-950/20">
          <AlertTriangle className="h-4 w-4 text-amber-600" />
          <AlertDescription className="text-amber-800 dark:text-amber-300">
            <strong>Atenção:</strong> Não foram encontradas vendas finalizadas neste mês. 
            Os valores de MC e Ticket Médio estão usando estimativas padrão. 
            Finalize orçamentos ou registre vendas para ter cálculos mais precisos.
          </AlertDescription>
        </Alert>
      )}

      {/* Badge informativo sobre fonte dos dados */}
      {salesMetrics && salesMetrics.salesCount > 0 && (
        <Alert className="border-green-500 bg-green-50 dark:bg-green-950/20">
          <Info className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800 dark:text-green-300">
            <strong>Dados Reais:</strong> Calculado com base em {salesMetrics.salesCount} {salesMetrics.salesCount === 1 ? 'venda finalizada' : 'vendas finalizadas'} neste mês.
            Total: {formatCurrency(salesMetrics.totalSales)}
          </AlertDescription>
        </Alert>
      )}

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

            <Card className="p-4 bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
              <div className="flex items-center gap-2 mb-2">
                <Target className="h-5 w-5 text-blue-600" />
                <h3 className="font-semibold text-sm">MC Média Atual</h3>
              </div>
              <p className="text-2xl font-bold text-blue-600">{averageMC.toFixed(1)}%</p>
              <p className="text-xs text-muted-foreground mt-1">
                {salesMetrics?.salesCount ? 'Calculada de vendas reais' : 'Estimativa padrão'}
              </p>
            </Card>

            <Card className="p-4 bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="h-5 w-5 text-green-600" />
                <h3 className="font-semibold text-sm">Ticket Médio</h3>
              </div>
              <p className="text-2xl font-bold text-green-600">{formatCurrency(averageTicket)}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {salesMetrics?.salesCount ? `Média de ${salesMetrics.salesCount} vendas` : 'Estimativa padrão'}
              </p>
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
