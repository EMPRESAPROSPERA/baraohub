import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { DollarSign, Download, FileText, Percent, TrendingDown, TrendingUp, AlertTriangle } from "lucide-react";
import { endOfMonth, format, startOfMonth, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";

interface DREGerencialProps {
  sisterCompanyIds?: string[];
}

export const DREGerencial = ({ sisterCompanyIds }: DREGerencialProps) => {
  const { data: companyData } = useCompanyScope();
  const effectiveCompanyId = companyData?.companyId;
  const [selectedMonth, setSelectedMonth] = useState(new Date());

  const { data: dreData, isLoading } = useQuery({
    queryKey: ['dre-gerencial', effectiveCompanyId, selectedMonth, sisterCompanyIds],
    queryFn: async () => {
      console.log('[DREGerencial] 🔍 Buscando DRE para company:', effectiveCompanyId, 'mês:', selectedMonth);
      
      if (!effectiveCompanyId) return null;

      const targetIds = sisterCompanyIds && sisterCompanyIds.length > 0 ? sisterCompanyIds : [effectiveCompanyId];
      const monthStart = startOfMonth(selectedMonth);
      const monthEnd = endOfMonth(selectedMonth);

      const { data: transactions, error } = await supabase
        .from('vw_mod_finance_transactions')
        .select('*')
        .in('hub_company_id', targetIds)
        .gte('date', monthStart.toISOString())
        .lte('date', monthEnd.toISOString())
        .eq('status', 'pago');

      if (error) {
        console.error('[DREGerencial] ❌ Erro ao buscar dados:', error);
        throw error;
      }
      
      console.log('[DREGerencial] 📊 Transações encontradas:', transactions?.length || 0);

      // Initialize DRE buckets based on requested structure
      let receitaBruta = 0;
      let deducoes = 0;
      let custos = 0;
      let despesas = 0;
      let resultadoFinanceiro = 0;
      let investimentos = 0;
      let outrosAjustes = 0;
      let semClassificacao = 0;
      
      const porCentroCusto: Record<string, number> = {};

      transactions?.forEach((t: any) => {
        const amount = parseFloat(t.amount || 0);
        const dreGroup = t.dre_group;
        const type = t.chart_account_type || t.type;
        const costCenter = t.cost_center_name || 'Geral';

        // Update Center of Cost Map for expenses
        if (type === 'out' || type === 'despesa') {
             porCentroCusto[costCenter] = (porCentroCusto[costCenter] || 0) + amount;
        }

        // 1. Check for unclassified
        if (!t.chart_account_id || !dreGroup) {
          semClassificacao += amount;
          return;
        }

        // 2. Logic to categorize into DRE lines based on dre_group
        switch (dreGroup) {
          case 'Receita Bruta':
            receitaBruta += amount;
            break;
          case 'Deduções':
            deducoes += amount;
            break;
          case 'Custos':
            custos += amount;
            break;
          case 'Despesas':
            despesas += amount;
            break;
          case 'Financeiro':
            // Can be positive (receita) or negative (despesa)
            if (type === 'receita' || t.type === 'in') {
              resultadoFinanceiro += amount;
            } else {
              resultadoFinanceiro -= amount;
            }
            break;
          case 'Investimentos':
          case 'Não Operacional':
            investimentos += amount;
            break;
          case 'Outros':
          case 'Ajustes':
            if (type === 'receita' || t.type === 'in') {
              outrosAjustes += amount;
            } else {
              outrosAjustes -= amount;
            }
            break;
          default:
            semClassificacao += amount;
        }
      });

      const receitaLiquida = receitaBruta - deducoes;
      const lucroBruto = receitaLiquida - custos;
      const resultadoOperacional = lucroBruto - despesas;
      const resultadoAntesInvestimentos = resultadoOperacional + resultadoFinanceiro;
      const resultadoGerencial = resultadoAntesInvestimentos - investimentos + outrosAjustes;

      return {
        receitaBruta,
        deducoes,
        receitaLiquida,
        custos,
        lucroBruto,
        despesas,
        resultadoOperacional,
        resultadoFinanceiro,
        resultadoAntesInvestimentos,
        investimentos,
        outrosAjustes,
        resultadoGerencial,
        semClassificacao,
        margemBruta: receitaLiquida > 0 ? (lucroBruto / receitaLiquida) * 100 : 0,
        margemOperacional: receitaLiquida > 0 ? (resultadoOperacional / receitaLiquida) * 100 : 0,
        margemLiquida: receitaLiquida > 0 ? (resultadoGerencial / receitaLiquida) * 100 : 0,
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
          {/* Alerta Sem Classificação */}
          {(dreData?.semClassificacao || 0) > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-center gap-3 text-amber-800 mb-4">
              <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
              <div>
                <span className="font-bold">Lançamentos sem classificação: </span>
                <span>{formatCurrency(dreData?.semClassificacao || 0)}</span>
                <p className="text-xs">Existem lançamentos sem categoria ou sem grupo de DRE definido.</p>
              </div>
            </div>
          )}

          {/* Receita Bruta */}
          <div className="border-b pb-2">
            <div className="flex justify-between items-center font-semibold">
              <span className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-green-600" />
                Receita Bruta
              </span>
              <span className="text-green-600">{formatCurrency(dreData?.receitaBruta || 0)}</span>
            </div>
          </div>

          {/* Deduções */}
          <div className="pl-6 space-y-1">
            <div className="flex justify-between items-center text-sm text-red-600">
              <span>(-) Deduções</span>
              <span>{formatCurrency(dreData?.deducoes || 0)}</span>
            </div>
          </div>

          {/* Receita Líquida */}
          <div className="border-b pb-2">
            <div className="flex justify-between items-center font-bold">
              <span>= Receita Líquida</span>
              <span>{formatCurrency(dreData?.receitaLiquida || 0)}</span>
            </div>
          </div>

          {/* Custos */}
          <div className="pl-6 space-y-1">
            <div className="flex justify-between items-center text-sm text-red-600">
              <span>(-) Custos</span>
              <span>{formatCurrency(dreData?.custos || 0)}</span>
            </div>
          </div>

          {/* Lucro Bruto */}
          <div className="border-b pb-2">
            <div className="flex justify-between items-center font-bold bg-muted/30 p-1 rounded">
              <span>= Lucro Bruto</span>
              <span className="text-blue-600">{formatCurrency(dreData?.lucroBruto || 0)}</span>
            </div>
          </div>

          {/* Despesas */}
          <div className="pl-6 space-y-1">
            <div className="flex justify-between items-center text-sm text-red-600">
              <span>(-) Despesas</span>
              <span>{formatCurrency(dreData?.despesas || 0)}</span>
            </div>
          </div>

          {/* Resultado Operacional */}
          <div className="border-b pb-2">
            <div className="flex justify-between items-center font-bold">
              <span>= Resultado Operacional</span>
              <span className={dreData?.resultadoOperacional && dreData.resultadoOperacional >= 0 ? "text-green-600" : "text-red-600"}>
                {formatCurrency(dreData?.resultadoOperacional || 0)}
              </span>
            </div>
          </div>

          {/* Financeiro */}
          <div className="pl-6 space-y-1">
            <div className="flex justify-between items-center text-sm">
              <span>(+/-) Financeiro</span>
              <span className={dreData?.resultadoFinanceiro && dreData.resultadoFinanceiro >= 0 ? "text-green-600" : "text-red-600"}>
                {formatCurrency(dreData?.resultadoFinanceiro || 0)}
              </span>
            </div>
          </div>

          {/* Resultado antes de Investimentos */}
          <div className="border-b pb-2">
            <div className="flex justify-between items-center font-bold bg-muted/50 p-1 rounded">
              <span>= Resultado antes de Investimentos</span>
              <span>{formatCurrency(dreData?.resultadoAntesInvestimentos || 0)}</span>
            </div>
          </div>

          {/* Investimentos */}
          <div className="pl-6 space-y-1">
            <div className="flex justify-between items-center text-sm text-blue-600">
              <span>(-) Investimentos</span>
              <span>{formatCurrency(dreData?.investimentos || 0)}</span>
            </div>
          </div>

          {/* Outros / Ajustes */}
          <div className="pl-6 space-y-1">
            <div className="flex justify-between items-center text-sm">
              <span>(+/-) Outros / Ajustes</span>
              <span className={dreData?.outrosAjustes && dreData.outrosAjustes >= 0 ? "text-green-600" : "text-red-600"}>
                {formatCurrency(dreData?.outrosAjustes || 0)}
              </span>
            </div>
          </div>

          {/* Resultado Gerencial */}
          <div className="border-t-2 pt-2">
            <div className="flex justify-between items-center font-bold text-lg bg-primary/10 p-2 rounded">
              <span className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-primary" />
                = Resultado Gerencial
              </span>
              <span className={dreData?.resultadoGerencial && dreData.resultadoGerencial >= 0 ? "text-green-600" : "text-red-600"}>
                {formatCurrency(dreData?.resultadoGerencial || 0)}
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
            {dreData?.porCentroCusto && Object.entries(dreData.porCentroCusto).map(([centro, valor]: [string, unknown]) => {
              const total = Object.values(dreData.porCentroCusto).reduce((sum: number, v: unknown) => sum + v, 0) as number;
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
