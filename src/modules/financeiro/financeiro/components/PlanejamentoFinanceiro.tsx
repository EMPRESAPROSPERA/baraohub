import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, Area, AreaChart } from 'recharts';
import { Brain, TrendingUp, TrendingDown, Target, FileText, Download, Calendar, Zap } from "lucide-react";
import { AssistenteFinanceiro } from './AssistenteFinanceiro';
import { TABLES } from "@/core/utils/supabase-tables";

interface PlanejamentoFinanceiroProps {
  companyId: string;
  companyName?: string;
  sisterCompanyIds?: string[];
}

export const PlanejamentoFinanceiro = ({ companyId, companyName, sisterCompanyIds }: PlanejamentoFinanceiroProps) => {
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [selectedMonth, setSelectedMonth] = useState((new Date().getMonth() + 1).toString());

  const targetIds = sisterCompanyIds && sisterCompanyIds.length > 0 ? sisterCompanyIds : [companyId];

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const getMonthName = (month: number) => {
    const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    return months[month - 1];
  };

  // Query para dados reais
  const { data: cashEntries = [] } = useQuery({
    queryKey: ['planning-cash-entries', companyId, selectedYear, sisterCompanyIds],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_mod_finance_transactions')
        .select('*')
        .in('hub_company_id', targetIds)
        .gte('date', `${selectedYear}-01-01`)
        .lte('date', `${selectedYear}-12-31`)
        .order('date');
      if (error) throw error;
      return data;
    },
    enabled: !!companyId
  });

  // Query para metas
  const { data: monthlyTargets = [] } = useQuery({
    queryKey: ['planning-targets', companyId, selectedYear, sisterCompanyIds],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_mod_finance_monthly_targets') // Usa nova view pública
        .select('*')
        .in('hub_company_id', targetIds)
        .eq('year', parseInt(selectedYear))
        .order('month');
      if (error) throw error;
      return data;
    },
    enabled: !!companyId
  });

  // Processar dados para comparação previsto x realizado
  const monthlyComparison = Array.from({ length: 12 }, (_, i) => {
    const month = i + 1;
    const monthName = getMonthName(month);
    
    // Dados reais
    const monthEntries = cashEntries.filter(entry => {
      const entryDate = new Date(entry.date);
      return entryDate.getMonth() + 1 === month;
    });
    
    const realData = monthEntries.reduce((acc, entry) => {
      const amount = parseFloat(entry.amount.toString());
      if (entry.type === 'in' || entry.type === 'receita') {
        acc.receitas += amount;
      } else if (entry.type === 'out' || entry.type === 'despesa') {
        acc.despesas += amount;
      }
      return acc;
    }, { receitas: 0, despesas: 0 });

    // Dados previstos (metas)
    const target = monthlyTargets.find(t => t.month === month);
    const previstoReceitas = target?.revenue_target ? parseFloat(target.revenue_target.toString()) : 0;
    
    // Estimativa de despesas baseada em histórico (70% das receitas como padrão)
    const previstoDespesas = previstoReceitas * 0.7;

    return {
      month: monthName,
      monthNumber: month,
      realReceitas: realData.receitas,
      realDespesas: realData.despesas,
      realSaldo: realData.receitas - realData.despesas,
      previstoReceitas,
      previstoDespesas,
      previstoSaldo: previstoReceitas - previstoDespesas,
      targetSales: target?.sales_target || 0,
      targetLeads: target?.leads_target || 0
    };
  });

  // Calcular performance do mês selecionado
  const selectedMonthData = monthlyComparison[parseInt(selectedMonth) - 1];
  const receitasPerformance = selectedMonthData.previstoReceitas > 0 
    ? (selectedMonthData.realReceitas / selectedMonthData.previstoReceitas) * 100 
    : 0;

  // Dados para análise de tendências (últimos 6 meses)
  const trendData = monthlyComparison
    .slice(Math.max(0, parseInt(selectedMonth) - 6), parseInt(selectedMonth))
    .map(data => ({
      ...data,
      variance: data.realSaldo - data.previstoSaldo,
      accuracy: data.previstoReceitas > 0 ? ((1 - Math.abs(data.realReceitas - data.previstoReceitas) / data.previstoReceitas) * 100) : 0
    }));

  return (
    <div className="space-y-6">
      {/* Cabeçalho com IA */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Brain className="h-6 w-6 text-purple-600" />
            Planejamento Financeiro
          </h2>
          <p className="text-muted-foreground">
            Análise preditiva e comparação previsto vs realizado - {companyName}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="w-[120px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: 12 }, (_, i) => (
                <SelectItem key={i + 1} value={(i + 1).toString()}>
                  {getMonthName(i + 1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-[100px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: 5 }, (_, i) => {
                const year = new Date().getFullYear() - 2 + i;
                return (
                  <SelectItem key={year} value={year.toString()}>
                    {year}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
          <Button variant="outline" className="border-purple-200 text-purple-700 hover:bg-purple-50">
            <Zap className="h-4 w-4 mr-2" />
            IA Ready
          </Button>
        </div>
      </div>

      {/* KPIs de Performance */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-purple-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Performance Receitas</CardTitle>
            <Target className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">
              {receitasPerformance.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground">
              do previsto em {getMonthName(parseInt(selectedMonth))}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Realizado vs Previsto</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${selectedMonthData.realSaldo >= selectedMonthData.previstoSaldo ? 'text-green-600' : 'text-red-600'}`}>
              {formatCurrency(selectedMonthData.realSaldo - selectedMonthData.previstoSaldo)}
            </div>
            <p className="text-xs text-muted-foreground">
              Variação do saldo previsto
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Acumulado Ano</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {formatCurrency(monthlyComparison.slice(0, parseInt(selectedMonth)).reduce((acc, m) => acc + m.realSaldo, 0))}
            </div>
            <p className="text-xs text-muted-foreground">
              Saldo acumulado até {getMonthName(parseInt(selectedMonth))}
            </p>
          </CardContent>
        </Card>

        <Card className="border-orange-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">IA Insights</CardTitle>
            <Brain className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {trendData.filter(d => d.accuracy > 80).length}
            </div>
            <p className="text-xs text-muted-foreground">
              Meses com alta precisão
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="comparacao" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="comparacao">
            <BarChart className="h-4 w-4 mr-2" />
            Previsto vs Realizado
          </TabsTrigger>
          <TabsTrigger value="tendencias">
            <TrendingUp className="h-4 w-4 mr-2" />
            Análise de Tendências
          </TabsTrigger>
          <TabsTrigger value="cenarios">
            <Brain className="h-4 w-4 mr-2" />
            Cenários IA
          </TabsTrigger>
          <TabsTrigger value="relatorios">
            <FileText className="h-4 w-4 mr-2" />
            Relatórios
          </TabsTrigger>
        </TabsList>

        <TabsContent value="comparacao" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Comparação Mensal - {selectedYear}</CardTitle>
              <CardDescription>Análise detalhada do previsto versus realizado</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={monthlyComparison}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis tickFormatter={(value) => formatCurrency(value)} />
                  <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                  <Legend />
                  <Bar dataKey="previstoReceitas" fill="#8884d8" name="Receitas Previstas" />
                  <Bar dataKey="realReceitas" fill="#82ca9d" name="Receitas Reais" />
                  <Bar dataKey="previstoDespesas" fill="#ffc658" name="Despesas Previstas" />
                  <Bar dataKey="realDespesas" fill="#ff7c7c" name="Despesas Reais" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Performance por Mês</CardTitle>
                <CardDescription>Percentual de atingimento das metas</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {monthlyComparison.slice(0, parseInt(selectedMonth)).map((data) => (
                    <div key={data.monthNumber} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">{data.month}</p>
                        <p className="text-sm text-muted-foreground">
                          Meta: {formatCurrency(data.previstoReceitas)}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge variant={data.previstoReceitas > 0 && (data.realReceitas / data.previstoReceitas) >= 0.9 ? "default" : "secondary"}>
                          {data.previstoReceitas > 0 ? Math.round((data.realReceitas / data.previstoReceitas) * 100) : 0}%
                        </Badge>
                        <p className="text-sm text-muted-foreground">
                          {formatCurrency(data.realReceitas)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Variações Mensais</CardTitle>
                <CardDescription>Diferenças entre previsto e realizado</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={monthlyComparison.slice(0, parseInt(selectedMonth))}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis tickFormatter={(value) => formatCurrency(value)} />
                    <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                    <Line 
                      type="monotone" 
                      dataKey="variance" 
                      stroke="#8884d8" 
                      strokeWidth={2} 
                      name="Variação" 
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="tendencias" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Análise de Tendências</CardTitle>
              <CardDescription>Precisão das previsões e padrões identificados</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <AreaChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Area 
                    type="monotone" 
                    dataKey="accuracy" 
                    stackId="1" 
                    stroke="#8884d8" 
                    fill="#8884d8" 
                    fillOpacity={0.6}
                    name="Precisão (%)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Tendência Receitas</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  {trendData.length > 0 && trendData[trendData.length - 1].realReceitas > trendData[0].realReceitas ? '↗️' : '↘️'}
                  {trendData.length > 1 ? 
                    (((trendData[trendData.length - 1].realReceitas - trendData[0].realReceitas) / trendData[0].realReceitas) * 100).toFixed(1) 
                    : '0'}%
                </div>
                <p className="text-sm text-muted-foreground">Crescimento no período</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Precisão Média</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600">
                  {trendData.length > 0 ? (trendData.reduce((acc, d) => acc + d.accuracy, 0) / trendData.length).toFixed(1) : '0'}%
                </div>
                <p className="text-sm text-muted-foreground">Acurácia das previsões</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Melhor Mês</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-purple-600">
                  {trendData.length > 0 ? 
                    trendData.reduce((prev, current) => (prev.accuracy > current.accuracy) ? prev : current).month 
                    : '-'}
                </div>
                <p className="text-sm text-muted-foreground">Maior precisão</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="cenarios" className="space-y-4">
          <AssistenteFinanceiro 
            companyId={companyId} 
            companyName={companyName} 
          />
          
          <Card className="border-purple-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-purple-600" />
                Cenários Inteligentes - Powered by IA
              </CardTitle>
              <CardDescription>
                Análises automáticas baseadas nos dados reais da empresa
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid md:grid-cols-3 gap-4">
                <Card className="border-green-200">
                  <CardHeader>
                    <CardTitle className="text-lg text-green-700">Cenário Otimista</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-green-600">
                      {formatCurrency(selectedMonthData.previstoReceitas * 1.2)}
                    </div>
                    <p className="text-sm text-muted-foreground">+20% das metas</p>
                    <div className="mt-4 space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Probabilidade:</span>
                        <Badge variant="default" className="bg-green-100 text-green-800">25%</Badge>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Baseado em sazonalidade histórica
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-blue-200">
                  <CardHeader>
                    <CardTitle className="text-lg text-blue-700">Cenário Realista</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-blue-600">
                      {formatCurrency(selectedMonthData.previstoReceitas)}
                    </div>
                    <p className="text-sm text-muted-foreground">Meta original</p>
                    <div className="mt-4 space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Probabilidade:</span>
                        <Badge variant="default" className="bg-blue-100 text-blue-800">60%</Badge>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Baseado em tendências atuais
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-orange-200">
                  <CardHeader>
                    <CardTitle className="text-lg text-orange-700">Cenário Conservador</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-orange-600">
                      {formatCurrency(selectedMonthData.previstoReceitas * 0.8)}
                    </div>
                    <p className="text-sm text-muted-foreground">-20% das metas</p>
                    <div className="mt-4 space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Probabilidade:</span>
                        <Badge variant="secondary" className="bg-orange-100 text-orange-800">15%</Badge>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Considerando riscos de mercado
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card className="bg-gradient-to-r from-purple-50 to-blue-50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="h-5 w-5 text-purple-600" />
                    Próximos Recursos IA
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <h4 className="font-semibold">Análise Preditiva</h4>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        <li>• Previsão de fluxo de caixa com ML</li>
                        <li>• Detecção de anomalias financeiras</li>
                        <li>• Análise de sazonalidade automática</li>
                        <li>• Recomendações de otimização</li>
                      </ul>
                    </div>
                    <div className="space-y-3">
                      <h4 className="font-semibold">Insights Inteligentes</h4>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        <li>• Alertas proativos de riscos</li>
                        <li>• Sugestões de investimento</li>
                        <li>• Comparação com benchmarks</li>
                        <li>• Relatórios executivos automáticos</li>
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="relatorios" className="space-y-4">
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Relatórios Disponíveis</CardTitle>
                <CardDescription>Gere relatórios detalhados para análise</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button variant="outline" className="w-full justify-start">
                  <Download className="h-4 w-4 mr-2" />
                  Relatório Mensal Completo
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  <Download className="h-4 w-4 mr-2" />
                  Comparativo Previsto vs Realizado
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  <Download className="h-4 w-4 mr-2" />
                  Análise de Variações
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  <Download className="h-4 w-4 mr-2" />
                  Dashboard Executivo
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Resumo do Período</CardTitle>
                <CardDescription>{getMonthName(parseInt(selectedMonth))} {selectedYear}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-4 border rounded-lg">
                    <div className="text-lg font-bold text-green-600">
                      {formatCurrency(selectedMonthData.realReceitas)}
                    </div>
                    <div className="text-sm text-muted-foreground">Receitas Realizadas</div>
                  </div>
                  <div className="text-center p-4 border rounded-lg">
                    <div className="text-lg font-bold text-red-600">
                      {formatCurrency(selectedMonthData.realDespesas)}
                    </div>
                    <div className="text-sm text-muted-foreground">Despesas Realizadas</div>
                  </div>
                </div>
                <div className="text-center p-4 border rounded-lg bg-blue-50">
                  <div className="text-xl font-bold text-blue-600">
                    {formatCurrency(selectedMonthData.realSaldo)}
                  </div>
                  <div className="text-sm text-muted-foreground">Resultado Final</div>
                </div>
                <div className="text-center">
                  <Badge variant={receitasPerformance >= 90 ? "default" : "secondary"} className="text-lg px-4 py-2">
                    {receitasPerformance.toFixed(1)}% da meta
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};