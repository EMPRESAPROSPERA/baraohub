import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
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
      console.log('[DREGerencial] 🔍 Buscando DRE para company:', effectiveCompanyId, 'mês:', selectedMonth);
      
      if (!effectiveCompanyId) return null;

      const monthStart = startOfMonth(selectedMonth).toISOString().split('T')[0];
      const monthEnd = endOfMonth(selectedMonth).toISOString().split('T')[0];

      // ✅ CORRIGIDO: View v_dre_consolidada usa company_id (não hub_company_id)
      const { data: entries, error } = await supabase
        .from('v_dre_consolidada')
        .select('*')
        .eq('company_id', effectiveCompanyId)
        .gte('date', monthStart)
        .lte('date', monthEnd);

      if (error) {
        console.error('[DREGerencial] ❌ Erro ao buscar DRE:', error);
        throw error;
      }
      
      console.log('[DREGerencial] 📊 Entries da view:', entries?.length || 0);
      console.log('[DREGerencial] 🔍 Primeira entry:', entries?.[0]);

      // Agrupar por classificação DRE
      const receitaBruta = entries
        ?.filter(e => e.dre_classification === 'RECEITA_BRUTA')
        .reduce((sum, e) => sum + parseFloat(e.valor_total.toString()), 0) || 0;

      const deducoesReceita = entries
        ?.filter(e => e.dre_classification === 'DEDUCOES_RECEITA')
        .reduce((sum, e) => sum + parseFloat(e.valor_total.toString()), 0) || 0;

      const custosMercadoria = entries
        ?.filter(e => e.dre_classification === 'CUSTOS_MERCADORIA')
        .reduce((sum, e) => sum + parseFloat(e.valor_total.toString()), 0) || 0;

      const custosMOD = entries
        ?.filter(e => e.dre_classification === 'CUSTOS_MOD')
        .reduce((sum, e) => sum + parseFloat(e.valor_total.toString()), 0) || 0;

      const despesasAdministrativas = entries
        ?.filter(e => e.dre_classification === 'DESPESAS_ADMINISTRATIVAS')
        .reduce((sum, e) => sum + parseFloat(e.valor_total.toString()), 0) || 0;

      const despesasPessoalAdm = entries
        ?.filter(e => e.dre_classification === 'DESPESAS_PESSOAL_ADM')
        .reduce((sum, e) => sum + parseFloat(e.valor_total.toString()), 0) || 0;

      const despesasVendas = entries
        ?.filter(e => e.dre_classification === 'DESPESAS_VENDAS')
        .reduce((sum, e) => sum + parseFloat(e.valor_total.toString()), 0) || 0;

      const receitasFinanceiras = entries
        ?.filter(e => e.dre_classification === 'RECEITAS_FINANCEIRAS')
        .reduce((sum, e) => sum + parseFloat(e.valor_total.toString()), 0) || 0;

      const despesasFinanceiras = entries
        ?.filter(e => e.dre_classification === 'DESPESAS_FINANCEIRAS')
        .reduce((sum, e) => sum + parseFloat(e.valor_total.toString()), 0) || 0;

      const impostos = entries
        ?.filter(e => e.dre_classification === 'IMPOSTOS')
        .reduce((sum, e) => sum + parseFloat(e.valor_total.toString()), 0) || 0;

      const outrasDespesas = entries
        ?.filter(e => e.dre_classification === 'OUTRAS_DESPESAS')
        .reduce((sum, e) => sum + parseFloat(e.valor_total.toString()), 0) || 0;

      const receitaLiquida = receitaBruta - deducoesReceita;
      const custosTotais = custosMercadoria + custosMOD;
      const lucroBruto = receitaLiquida - custosTotais;
      const despesasOperacionais = despesasAdministrativas + despesasPessoalAdm + despesasVendas;
      const lucroOperacional = lucroBruto - despesasOperacionais;
      const resultadoFinanceiro = receitasFinanceiras - despesasFinanceiras;
      const lucroAntesImpostos = lucroOperacional + resultadoFinanceiro;
      const lucroLiquido = lucroAntesImpostos - impostos - outrasDespesas;

      // Análise por centro de custo (usar category como substituto temporário)
      const porCentroCusto = entries?.reduce((acc: any, e) => {
        const centro = e.category || 'Sem Centro';
        if (!acc[centro]) acc[centro] = 0;
        acc[centro] += parseFloat(e.valor_total.toString());
        return acc;
      }, {});

      return {
        receitaBruta,
        deducoesReceita,
        receitaLiquida,
        custosMercadoria,
        custosMOD,
        custosTotais,
        lucroBruto,
        despesasAdministrativas,
        despesasPessoalAdm,
        despesasVendas,
        despesasOperacionais,
        lucroOperacional,
        receitasFinanceiras,
        despesasFinanceiras,
        resultadoFinanceiro,
        lucroAntesImpostos,
        impostos,
        outrasDespesas,
        despesasNaoCategorizadas: outrasDespesas,
        lucroLiquido,
        margemBruta: receitaLiquida > 0 ? (lucroBruto / receitaLiquida) * 100 : 0,
        margemOperacional: receitaLiquida > 0 ? (lucroOperacional / receitaLiquida) * 100 : 0,
        margemLiquida: receitaLiquida > 0 ? (lucroLiquido / receitaLiquida) * 100 : 0,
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
