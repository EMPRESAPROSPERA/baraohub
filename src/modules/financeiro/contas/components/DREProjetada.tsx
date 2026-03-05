import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Badge } from "@/core/ui/library/badge";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useToast } from "@/core/ui/hooks/useToast";
import { Calendar, Plus, Save, Target, TrendingUp } from "lucide-react";
import { addMonths, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { TABLES } from "@/core/utils/supabase-tables";

interface ProjecaoMensal {
  mes: Date;
  receitaProjetada: number;
  custosProjetados: number;
  despesasProjetadas: number;
}

interface DREProjetadaProps {
  sisterCompanyIds?: string[];
}

export const DREProjetada = ({ sisterCompanyIds }: DREProjetadaProps) => {
  const { data: companyData } = useCompanyScope();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const effectiveCompanyId = companyData.companyId;
  
  const [projecoes, setProjecoes] = useState<ProjecaoMensal[]>([
    { mes: addMonths(new Date(), 1), receitaProjetada: 0, custosProjetados: 0, despesasProjetadas: 0 },
    { mes: addMonths(new Date(), 2), receitaProjetada: 0, custosProjetados: 0, despesasProjetadas: 0 },
    { mes: addMonths(new Date(), 3), receitaProjetada: 0, custosProjetados: 0, despesasProjetadas: 0 },
  ]);

  const [taxaCrescimento, setTaxaCrescimento] = useState(5);

  const { data: historicoData } = useQuery({
    queryKey: ['historico-financeiro', effectiveCompanyId],
    queryFn: async () => {
      if (!effectiveCompanyId) return null;

      // Buscar dados dos últimos 3 meses
      const threeMonthsAgo = new Date();
      threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

      const targetIds = sisterCompanyIds && sisterCompanyIds.length > 0 ? sisterCompanyIds : [effectiveCompanyId];

      const { data: receitas } = await supabase
        .schema('mod_finance')
        .from('vw_mod_finance_transactions')
        .select('amount, date')
        .in('hub_company_id', targetIds)
        .in('type', ['in', 'receita'])
        .eq('status', 'pago')
        .gte('date', threeMonthsAgo.toISOString());

      const { data: despesas } = await supabase
        .schema('mod_finance')
        .from('vw_mod_finance_transactions')
        .select('amount, date')
        .in('hub_company_id', targetIds)
        .in('type', ['out', 'despesa'])
        .eq('status', 'pago')
        .gte('date', threeMonthsAgo.toISOString());

      const mediaReceita = receitas?.reduce((sum, r) => sum + parseFloat(r.amount.toString()), 0) / 3 || 0;
      const mediaDespesas = despesas?.reduce((sum, d) => sum + parseFloat(d.amount.toString()), 0) / 3 || 0;

      return { mediaReceita, mediaDespesas };
    },
    enabled: !!effectiveCompanyId
  });

  const aplicarProjecaoAutomatica = () => {
    if (!historicoData) return;

    const novasProjecoes = projecoes.map((p, index) => {
      const fatorCrescimento = Math.pow(1 + taxaCrescimento / 100, index + 1);
      return {
        ...p,
        receitaProjetada: historicoData.mediaReceita * fatorCrescimento,
        custosProjetados: (historicoData.mediaDespesas * 0.4) * fatorCrescimento, // 40% custos
        despesasProjetadas: (historicoData.mediaDespesas * 0.6) * fatorCrescimento, // 60% despesas
      };
    });

    setProjecoes(novasProjecoes);
    toast({
      title: "Projeção aplicada",
      description: `Projeção automática com crescimento de ${taxaCrescimento}% ao mês.`
    });
  };

  const adicionarMes = () => {
    const ultimoMes = projecoes[projecoes.length - 1].mes;
    setProjecoes([
      ...projecoes,
      { mes: addMonths(ultimoMes, 1), receitaProjetada: 0, custosProjetados: 0, despesasProjetadas: 0 }
    ]);
  };

  const atualizarProjecao = (index: number, campo: keyof ProjecaoMensal, valor: number) => {
    const novasProjecoes = [...projecoes];
    (novasProjecoes[index] as unknown)[campo] = valor;
    setProjecoes(novasProjecoes);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const calcularTotais = () => {
    return projecoes.reduce((acc, p) => {
      const lucro = p.receitaProjetada - p.custosProjetados - p.despesasProjetadas;
      return {
        totalReceita: acc.totalReceita + p.receitaProjetada,
        totalCustos: acc.totalCustos + p.custosProjetados,
        totalDespesas: acc.totalDespesas + p.despesasProjetadas,
        totalLucro: acc.totalLucro + lucro
      };
    }, { totalReceita: 0, totalCustos: 0, totalDespesas: 0, totalLucro: 0 });
  };

  const totais = calcularTotais();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Target className="h-6 w-6 text-primary" />
            DRE Projetada
          </h2>
          <p className="text-muted-foreground">Planejamento financeiro para os próximos meses</p>
        </div>
        <Button onClick={adicionarMes} variant="outline">
          <Plus className="h-4 w-4 mr-2" />
          Adicionar Mês
        </Button>
      </div>

      {/* Projeção Automática */}
      <Card>
        <CardHeader>
          <CardTitle>Projeção Automática</CardTitle>
          <CardDescription>Baseado na média dos últimos 3 meses</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label>Taxa de Crescimento Mensal (%)</Label>
              <Input
                type="number"
                value={taxaCrescimento}
                onChange={(e) => setTaxaCrescimento(parseFloat(e.target.value))}
                step="0.5"
              />
            </div>
            <div className="flex items-end">
              <Button onClick={aplicarProjecaoAutomatica} className="w-full">
                <TrendingUp className="h-4 w-4 mr-2" />
                Aplicar Projeção
              </Button>
            </div>
          </div>

          {historicoData && (
            <div className="grid md:grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
              <div>
                <p className="text-sm text-muted-foreground">Média de Receita (últimos 3 meses)</p>
                <p className="text-xl font-bold text-green-600">{formatCurrency(historicoData.mediaReceita)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Média de Despesas (últimos 3 meses)</p>
                <p className="text-xl font-bold text-red-600">{formatCurrency(historicoData.mediaDespesas)}</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tabela de Projeções */}
      <Card>
        <CardHeader>
          <CardTitle>Projeções Mensais</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {projecoes.map((projecao, index) => {
              const lucroProjetado = projecao.receitaProjetada - projecao.custosProjetados - projecao.despesasProjetadas;
              const margemLiquida = projecao.receitaProjetada > 0 ? (lucroProjetado / projecao.receitaProjetada) * 100 : 0;

              return (
                <Card key={index} className="border-2">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Calendar className="h-5 w-5" />
                        {format(projecao.mes, "MMMM 'de' yyyy", { locale: ptBR })}
                      </CardTitle>
                      <Badge variant={lucroProjetado >= 0 ? "default" : "destructive"}>
                        Margem: {margemLiquida.toFixed(1)}%
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid md:grid-cols-4 gap-4">
                      <div>
                        <Label>Receita Projetada</Label>
                        <Input
                          type="number"
                          value={projecao.receitaProjetada}
                          onChange={(e) => atualizarProjecao(index, 'receitaProjetada', parseFloat(e.target.value) || 0)}
                          className="mt-1"
                        />
                        <p className="text-sm text-green-600 mt-1">{formatCurrency(projecao.receitaProjetada)}</p>
                      </div>
                      <div>
                        <Label>Custos Projetados</Label>
                        <Input
                          type="number"
                          value={projecao.custosProjetados}
                          onChange={(e) => atualizarProjecao(index, 'custosProjetados', parseFloat(e.target.value) || 0)}
                          className="mt-1"
                        />
                        <p className="text-sm text-red-600 mt-1">{formatCurrency(projecao.custosProjetados)}</p>
                      </div>
                      <div>
                        <Label>Despesas Projetadas</Label>
                        <Input
                          type="number"
                          value={projecao.despesasProjetadas}
                          onChange={(e) => atualizarProjecao(index, 'despesasProjetadas', parseFloat(e.target.value) || 0)}
                          className="mt-1"
                        />
                        <p className="text-sm text-red-600 mt-1">{formatCurrency(projecao.despesasProjetadas)}</p>
                      </div>
                      <div>
                        <Label>Lucro Líquido</Label>
                        <div className={`mt-1 p-2 rounded font-bold text-xl ${lucroProjetado >= 0 ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                          {formatCurrency(lucroProjetado)}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Totais */}
      <Card className="border-2 border-primary">
        <CardHeader>
          <CardTitle>Totais do Período</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-4 gap-6">
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-1">Receita Total</p>
              <p className="text-2xl font-bold text-green-600">{formatCurrency(totais.totalReceita)}</p>
            </div>
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-1">Custos Totais</p>
              <p className="text-2xl font-bold text-red-600">{formatCurrency(totais.totalCustos)}</p>
            </div>
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-1">Despesas Totais</p>
              <p className="text-2xl font-bold text-red-600">{formatCurrency(totais.totalDespesas)}</p>
            </div>
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-1">Lucro Total</p>
              <p className={`text-3xl font-bold ${totais.totalLucro >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(totais.totalLucro)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
