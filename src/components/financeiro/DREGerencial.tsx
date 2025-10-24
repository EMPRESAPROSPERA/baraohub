import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/hooks/useCompanyScope";
import { TrendingUp, TrendingDown, DollarSign, Percent, FileText, Download } from "lucide-react";
import { format, startOfMonth, endOfMonth, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";

export const DREGerencial = () => {
  const { data: companyData } = useCompanyScope();
  const effectiveCompanyId = companyData.companyId;
  const [selectedMonth, setSelectedMonth] = useState(new Date());

  const { data: dreData, isLoading } = useQuery({
    queryKey: ['dre-gerencial', effectiveCompanyId, selectedMonth],
    queryFn: async () => {
      if (!effectiveCompanyId) return null;

      const monthStart = startOfMonth(selectedMonth).toISOString();
      const monthEnd = endOfMonth(selectedMonth).toISOString();

      // Buscar receitas
      const { data: receitas } = await supabase
        .from('cash_entries')
        .select('amount, chart_of_accounts(name, category, subcategory)')
        .eq('company_id', effectiveCompanyId)
        .in('type', ['in', 'receita'])
        .eq('status', 'pago')
        .gte('date', monthStart)
        .lte('date', monthEnd);

      // Buscar despesas
      const { data: despesas } = await supabase
        .from('cash_entries')
        .select('amount, chart_of_accounts(name, category, subcategory), cost_centers(name)')
        .eq('company_id', effectiveCompanyId)
        .in('type', ['out', 'despesa'])
        .eq('status', 'pago')
        .gte('date', monthStart)
        .lte('date', monthEnd);

      // Calcular totais
      const receitaBruta = receitas?.reduce((sum, r) => sum + parseFloat(r.amount.toString()), 0) || 0;
      
      // Categorizar despesas
      const custosMercadoria = despesas?.filter(d => 
        d.chart_of_accounts?.category?.toLowerCase().includes('custo') ||
        d.chart_of_accounts?.subcategory?.toLowerCase().includes('mercadoria')
      ).reduce((sum, d) => sum + parseFloat(d.amount.toString()), 0) || 0;

      const despesasOperacionais = despesas?.filter(d => 
        d.chart_of_accounts?.category?.toLowerCase().includes('operacional') ||
        d.chart_of_accounts?.category?.toLowerCase().includes('administrativa')
      ).reduce((sum, d) => sum + parseFloat(d.amount.toString()), 0) || 0;

      const despesasVendas = despesas?.filter(d => 
        d.chart_of_accounts?.category?.toLowerCase().includes('venda') ||
        d.chart_of_accounts?.category?.toLowerCase().includes('comercial')
      ).reduce((sum, d) => sum + parseFloat(d.amount.toString()), 0) || 0;

      const despesasFinanceiras = despesas?.filter(d => 
        d.chart_of_accounts?.category?.toLowerCase().includes('financeira') ||
        d.chart_of_accounts?.subcategory?.toLowerCase().includes('juros') ||
        d.chart_of_accounts?.subcategory?.toLowerCase().includes('taxa')
      ).reduce((sum, d) => sum + parseFloat(d.amount.toString()), 0) || 0;

      const outrasDespesas = despesas?.reduce((sum, d) => sum + parseFloat(d.amount.toString()), 0) || 0;
      const despesasNaoCategorizadas = outrasDespesas - (custosMercadoria + despesasOperacionais + despesasVendas + despesasFinanceiras);

      const lucroLiquido = receitaBruta - (custosMercadoria + despesasOperacionais + despesasVendas + despesasFinanceiras + despesasNaoCategorizadas);

      // Análise por centro de custo
      const porCentroCusto = despesas?.reduce((acc: any, d) => {
        const centro = d.cost_centers?.name || 'Sem Centro';
        if (!acc[centro]) acc[centro] = 0;
        acc[centro] += parseFloat(d.amount.toString());
        return acc;
      }, {});

      return {
        receitaBruta,
        custosMercadoria,
        lucroBruto: receitaBruta - custosMercadoria,
        despesasOperacionais,
        despesasVendas,
        despesasFinanceiras,
        despesasNaoCategorizadas,
        lucroOperacional: receitaBruta - custosMercadoria - despesasOperacionais - despesasVendas,
        lucroLiquido,
        margemBruta: receitaBruta > 0 ? ((receitaBruta - custosMercadoria) / receitaBruta) * 100 : 0,
        margemOperacional: receitaBruta > 0 ? ((receitaBruta - custosMercadoria - despesasOperacionais - despesasVendas) / receitaBruta) * 100 : 0,
        margemLiquida: receitaBruta > 0 ? (lucroLiquido / receitaBruta) * 100 : 0,
        porCentroCusto
      };
    },
    enabled: !!effectiveCompanyId
  });

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const handlePreviousMonth = () => {
    setSelectedMonth(prev => subMonths(prev, 1));
  };

  const handleNextMonth = () => {
    setSelectedMonth(prev => subMonths(prev, -1));
  };

  const handleDownloadDRE = () => {
    // Implementar exportação para PDF/Excel
    console.log('Exportar DRE', dreData);
  };

  if (isLoading) {
    return <div className="text-center py-8">Carregando DRE Gerencial...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <FileText className="h-6 w-6 text-primary" />
            DRE Gerencial
          </h2>
          <p className="text-muted-foreground">Demonstrativo de Resultados do Exercício</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={handlePreviousMonth}>
            ← Anterior
          </Button>
          <Badge variant="outline" className="px-4 py-2">
            {format(selectedMonth, "MMMM 'de' yyyy", { locale: ptBR })}
          </Badge>
          <Button variant="outline" onClick={handleNextMonth}>
            Próximo →
          </Button>
          <Button variant="default" onClick={handleDownloadDRE}>
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Margem Bruta</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Percent className="h-5 w-5 text-blue-600" />
              <span className="text-2xl font-bold">{dreData?.margemBruta.toFixed(2)}%</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Margem Operacional</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Percent className="h-5 w-5 text-orange-600" />
              <span className="text-2xl font-bold">{dreData?.margemOperacional.toFixed(2)}%</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Margem Líquida</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Percent className="h-5 w-5 text-green-600" />
              <span className="text-2xl font-bold">{dreData?.margemLiquida.toFixed(2)}%</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Demonstrativo Detalhado</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Receita Bruta */}
          <div className="border-b pb-3">
            <div className="flex justify-between items-center font-semibold text-lg">
              <span className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-green-600" />
                Receita Bruta
              </span>
              <span className="text-green-600">{formatCurrency(dreData?.receitaBruta || 0)}</span>
            </div>
          </div>

          {/* Custos */}
          <div className="pl-6 space-y-2">
            <div className="flex justify-between items-center text-red-600">
              <span>(-) Custos de Mercadorias/Serviços</span>
              <span>{formatCurrency(dreData?.custosMercadoria || 0)}</span>
            </div>
          </div>

          {/* Lucro Bruto */}
          <div className="border-b pb-3">
            <div className="flex justify-between items-center font-semibold bg-blue-50 p-2 rounded">
              <span>= Lucro Bruto</span>
              <span className="text-blue-600">{formatCurrency(dreData?.lucroBruto || 0)}</span>
            </div>
          </div>

          {/* Despesas Operacionais */}
          <div className="pl-6 space-y-2">
            <div className="flex justify-between items-center text-red-600">
              <span>(-) Despesas Operacionais</span>
              <span>{formatCurrency(dreData?.despesasOperacionais || 0)}</span>
            </div>
            <div className="flex justify-between items-center text-red-600">
              <span>(-) Despesas com Vendas</span>
              <span>{formatCurrency(dreData?.despesasVendas || 0)}</span>
            </div>
          </div>

          {/* Lucro Operacional */}
          <div className="border-b pb-3">
            <div className="flex justify-between items-center font-semibold bg-orange-50 p-2 rounded">
              <span>= Lucro Operacional</span>
              <span className="text-orange-600">{formatCurrency(dreData?.lucroOperacional || 0)}</span>
            </div>
          </div>

          {/* Despesas Financeiras */}
          <div className="pl-6 space-y-2">
            <div className="flex justify-between items-center text-red-600">
              <span>(-) Despesas Financeiras</span>
              <span>{formatCurrency(dreData?.despesasFinanceiras || 0)}</span>
            </div>
            {(dreData?.despesasNaoCategorizadas || 0) > 0 && (
              <div className="flex justify-between items-center text-red-600">
                <span>(-) Outras Despesas</span>
                <span>{formatCurrency(dreData?.despesasNaoCategorizadas || 0)}</span>
              </div>
            )}
          </div>

          {/* Lucro Líquido */}
          <div className="border-t-2 pt-3">
            <div className="flex justify-between items-center font-bold text-xl bg-green-50 p-3 rounded">
              <span className="flex items-center gap-2">
                <DollarSign className="h-6 w-6 text-green-600" />
                = Lucro Líquido
              </span>
              <span className={dreData?.lucroLiquido && dreData.lucroLiquido >= 0 ? "text-green-600" : "text-red-600"}>
                {formatCurrency(dreData?.lucroLiquido || 0)}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Análise por Centro de Custo */}
      <Card>
        <CardHeader>
          <CardTitle>Despesas por Centro de Custo</CardTitle>
          <CardDescription>Distribuição das despesas por área</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {dreData?.porCentroCusto && Object.entries(dreData.porCentroCusto).map(([centro, valor]: [string, any]) => {
              const total = Object.values(dreData.porCentroCusto).reduce((sum: number, v: any) => sum + v, 0) as number;
              const percentual = total > 0 ? (valor / total) * 100 : 0;
              
              return (
                <div key={centro} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">{centro}</span>
                    <span>{formatCurrency(valor)} ({percentual.toFixed(1)}%)</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div 
                      className="bg-primary h-2 rounded-full transition-all" 
                      style={{ width: `${percentual}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
