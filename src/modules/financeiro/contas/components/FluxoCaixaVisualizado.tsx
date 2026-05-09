import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { TABLES } from "@/core/utils/supabase-tables";
import { Calendar, Download, Droplet, TrendingDown, TrendingUp } from "lucide-react";
import { addDays, eachDayOfInterval, endOfMonth, format, startOfMonth, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";

interface FluxoCaixaVisualizadoProps {
  sisterCompanyIds?: string[];
}

export const FluxoCaixaVisualizado = ({ sisterCompanyIds }: FluxoCaixaVisualizadoProps) => {
  const { data: companyData } = useCompanyScope();
  const effectiveCompanyId = companyData.companyId;
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const [viewType, setViewType] = useState<'diario' | 'semanal' | 'mensal'>('diario');

  const { data: fluxoData, isLoading } = useQuery({
    queryKey: ['fluxo-caixa', effectiveCompanyId, selectedMonth, viewType, sisterCompanyIds],
    queryFn: async () => {
      if (!effectiveCompanyId) return null;

      const targetIds = sisterCompanyIds && sisterCompanyIds.length > 0 ? sisterCompanyIds : [effectiveCompanyId];
      const monthStart = startOfMonth(selectedMonth);
      const monthEnd = endOfMonth(selectedMonth);

      // Buscar saldo inicial (saldo das contas bancárias)
      const { data: bankAccounts } = await supabase
        .from('vw_mod_finance_bank_accounts')
        .select('current_balance')
        .in('hub_company_id', targetIds) // bank_accounts usa hub_company_id nas views públicas padronizadas
        .eq('is_active', true);

      const saldoInicial = bankAccounts?.reduce((sum, acc) => sum + parseFloat(acc.current_balance.toString()), 0) || 0;

      // Buscar todas as entradas do mês (sem JOINs - views não suportam hints de FK)
      const { data: entries, error: entriesError } = await supabase
        .from('vw_mod_finance_transactions')
        .select('*')
        .in('hub_company_id', targetIds)
        .gte('date', monthStart.toISOString())
        .lte('date', monthEnd.toISOString())
        .order('date', { ascending: true });

      if (entriesError) {
        console.error('[FluxoCaixaVisualizado] ❌ Erro ao buscar entradas:', entriesError);
        throw entriesError;
      }

      console.log('[FluxoCaixaVisualizado] ✅ Entradas encontradas:', entries?.length || 0);

      // Organizar por dia
      const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
      const fluxoDiario = days.map(day => {
        const dayStr = format(day, 'yyyy-MM-dd');
        const dayEntries = entries?.filter(e => e.date.startsWith(dayStr)) || [];

        // Realizados (status: pago ou conciliado)
        const statusRealizado = ['pago', 'conciliado'];
        
        const entradasRealizadas = dayEntries
          .filter(e => ['in', 'receita'].includes(e.type) && statusRealizado.includes(e.status))
          .reduce((sum, e) => sum + parseFloat(e.amount.toString()), 0);

        const saidasRealizadas = dayEntries
          .filter(e => ['out', 'despesa'].includes(e.type) && statusRealizado.includes(e.status))
          .reduce((sum, e) => sum + parseFloat(e.amount.toString()), 0);

        // Previstos (status: pendente ou outro não finalizado)
        const statusPrevisto = ['pendente', 'aguardando', 'processando'];
        
        const entradasPrevistas = dayEntries
          .filter(e => ['in', 'receita'].includes(e.type) && statusPrevisto.includes(e.status))
          .reduce((sum, e) => sum + parseFloat(e.amount.toString()), 0);

        const saidasPrevistas = dayEntries
          .filter(e => ['out', 'despesa'].includes(e.type) && statusPrevisto.includes(e.status))
          .reduce((sum, e) => sum + parseFloat(e.amount.toString()), 0);

        return {
          dia: day,
          entradasRealizadas,
          saidasRealizadas,
          entradasPrevistas,
          saidasPrevistas,
          saldoDia: entradasRealizadas - saidasRealizadas,
          hasMovimento: dayEntries.length > 0
        };
      });

      // Calcular saldo acumulado considerando apenas realizados
      let saldoAcumulado = saldoInicial;
      const fluxoComAcumulado = fluxoDiario.map(f => {
        saldoAcumulado += f.saldoDia;
        return { ...f, saldoAcumulado };
      });

      return {
        saldoInicial,
        fluxoDiario: fluxoComAcumulado,
        totalEntradas: fluxoDiario.reduce((sum, f) => sum + f.entradasRealizadas, 0),
        totalSaidas: fluxoDiario.reduce((sum, f) => sum + f.saidasRealizadas, 0),
        totalEntradasPrevistas: fluxoDiario.reduce((sum, f) => sum + f.entradasPrevistas, 0),
        totalSaidasPrevistas: fluxoDiario.reduce((sum, f) => sum + f.saidasPrevistas, 0),
        saldoFinal: saldoAcumulado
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
    setSelectedMonth(prev => addDays(endOfMonth(prev), 1));
  };

  const getSaldoColor = (saldo: number) => {
    if (saldo >= 10000) return 'text-green-600 bg-green-50';
    if (saldo >= 0) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  if (isLoading) {
    return <div className="text-center py-8">Carregando Fluxo de Caixa...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Droplet className="h-6 w-6 text-primary" />
            Fluxo de Caixa Visualizado
          </h2>
          <p className="text-muted-foreground">Acompanhamento diário de entradas e saídas</p>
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
        </div>
      </div>

      {/* Cards de Resumo */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Saldo Inicial</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{formatCurrency(fluxoData?.saldoInicial || 0)}</p>
          </CardContent>
        </Card>

        <Card className="border-green-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-600" />
              Total Entradas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-600">{formatCurrency(fluxoData?.totalEntradas || 0)}</p>
          </CardContent>
        </Card>

        <Card className="border-red-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-red-600" />
              Total Saídas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-red-600">{formatCurrency(fluxoData?.totalSaidas || 0)}</p>
          </CardContent>
        </Card>

        <Card className={`border-2 ${fluxoData?.saldoFinal && fluxoData.saldoFinal >= 0 ? 'border-green-500' : 'border-red-500'}`}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Saldo Final</CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-2xl font-bold ${fluxoData?.saldoFinal && fluxoData.saldoFinal >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {formatCurrency(fluxoData?.saldoFinal || 0)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Visualização Diária */}
      <Card>
        <CardHeader>
          <CardTitle>Movimento Diário</CardTitle>
          <CardDescription>Entradas, saídas e saldo acumulado por dia</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 max-h-[600px] overflow-y-auto">
            {fluxoData?.fluxoDiario.map((dia, index) => {
              if (!dia.hasMovimento && dia.saldo === 0) return null;

              return (
                <div key={index} className="grid grid-cols-6 gap-4 p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="font-semibold">{format(dia.dia, "dd/MM")}</p>
                      <p className="text-xs text-muted-foreground">{format(dia.dia, "EEE", { locale: ptBR })}</p>
                    </div>
                  </div>

                  <div className="text-center">
                    <p className="text-xs text-muted-foreground">Entradas</p>
                    <p className="font-bold text-green-600">{formatCurrency(dia.entradas)}</p>
                    {dia.entradasPendentes > 0 && (
                      <p className="text-xs text-muted-foreground">+{formatCurrency(dia.entradasPendentes)} pend.</p>
                    )}
                  </div>

                  <div className="text-center">
                    <p className="text-xs text-muted-foreground">Saídas</p>
                    <p className="font-bold text-red-600">{formatCurrency(dia.saidas)}</p>
                    {dia.saidasPendentes > 0 && (
                      <p className="text-xs text-muted-foreground">+{formatCurrency(dia.saidasPendentes)} pend.</p>
                    )}
                  </div>

                  <div className="text-center">
                    <p className="text-xs text-muted-foreground">Saldo Dia</p>
                    <p className={`font-bold ${dia.saldo >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {formatCurrency(dia.saldo)}
                    </p>
                  </div>

                  <div className="col-span-2 text-right">
                    <p className="text-xs text-muted-foreground">Saldo Acumulado</p>
                    <p className={`text-xl font-bold p-2 rounded ${getSaldoColor(dia.saldoAcumulado)}`}>
                      {formatCurrency(dia.saldoAcumulado)}
                    </p>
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
