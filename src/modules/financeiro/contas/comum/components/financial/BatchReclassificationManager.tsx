
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Badge } from "@/core/ui/library/badge";
import { Loader2, Play, Search, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";

interface SimulationResult {
  rule_used: string;
  qtd: number;
  total_financeiro: number;
}

interface IntegrityResult {
  categoria: string;
  is_active: boolean;
  cat_owner: string;
  entry_owner: string;
  ocorrencias: number;
}

export const BatchReclassificationManager = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [simulationData, setSimulationData] = useState<{
    counts: SimulationResult[];
    integrity: IntegrityResult[];
    leakedRecords: number;
  } | null>(null);
  const { toast } = useToast();

  const runSimulation = async () => {
    setIsLoading(true);
    try {
      // 1. Validar quantidades por regra (Strito por Company ID)
      const { data: counts, error: countError } = await supabase.rpc('execute_sql', {
        sql_query: `
          SELECT 
              rule_used, 
              COUNT(*) as qtd,
              SUM(amount) as total_financeiro
          FROM mod_finance.cash_entries_backup_classificacao_20260509
          WHERE hub_company_id = 'f7e8d9c0-1234-5678-9abc-def012345678'
          GROUP BY rule_used
          ORDER BY rule_used;
        `
      });

      if (countError) throw countError;

      // 2. Validar integridade (categorias ativas/empresa)
      const { data: integrity, error: integrityError } = await supabase.rpc('execute_sql', {
        sql_query: `
          SELECT 
              ca.name as categoria,
              ca.is_active,
              ca.hub_company_id::text as cat_owner,
              b.hub_company_id::text as entry_owner,
              COUNT(*) as ocorrencias
          FROM mod_finance.cash_entries_backup_classificacao_20260509 b
          JOIN mod_finance.chart_of_accounts ca ON b.suggested_chart_account_id = ca.id
          WHERE 
              (ca.is_active IS NOT TRUE)
              OR (ca.hub_company_id != b.hub_company_id AND ca.is_shared IS NOT TRUE)
          GROUP BY 1, 2, 3, 4;
        `
      });

      if (integrityError) throw integrityError;

      // 3. Leak check (outras empresas no backup)
      const { data: leak, error: leakError } = await supabase.rpc('execute_sql', {
        sql_query: `
          SELECT COUNT(*) as qtd
          FROM mod_finance.cash_entries_backup_classificacao_20260509
          WHERE hub_company_id != 'f7e8d9c0-1234-5678-9abc-def012345678';
        `
      });

      if (leakError) throw leakError;

      setSimulationData({
        counts: counts || [],
        integrity: integrity || [],
        leakedRecords: leak?.[0]?.qtd || 0
      });

      toast({
        title: "Simulação concluída",
        description: "Os dados foram validados com sucesso.",
      });
    } catch (error: any) {
      console.error('Erro na simulação:', error);
      toast({
        title: "Erro na simulação",
        description: error.message || "Não foi possível validar os dados.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const executeUpdate = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.rpc('execute_sql', {
        sql_query: `
          BEGIN;
          DO $$
          DECLARE
              v_vendas INTEGER;
              v_juros INTEGER;
              v_tarifas INTEGER;
              v_inativas INTEGER;
              v_empresa_errada INTEGER;
          BEGIN
              SELECT COUNT(*) INTO v_vendas FROM mod_finance.cash_entries_backup_classificacao_20260509 WHERE rule_used = 'Receita de Vendas';
              SELECT COUNT(*) INTO v_juros FROM mod_finance.cash_entries_backup_classificacao_20260509 WHERE rule_used = 'Juros e Multas';
              SELECT COUNT(*) INTO v_tarifas FROM mod_finance.cash_entries_backup_classificacao_20260509 WHERE rule_used = 'Tarifas Bancárias';
              IF v_vendas != 26 OR v_juros != 10 OR v_tarifas != 9 THEN
                  RAISE EXCEPTION 'Simulação divergiu! Esperado (26,10,9), Encontrado (%,%,%)', v_vendas, v_juros, v_tarifas;
              END IF;
              SELECT COUNT(*) INTO v_inativas FROM mod_finance.cash_entries_backup_classificacao_20260509 b JOIN mod_finance.chart_of_accounts ca ON b.suggested_chart_account_id = ca.id WHERE ca.is_active IS NOT TRUE;
              IF v_inativas > 0 THEN RAISE EXCEPTION 'Abortado: Encontradas % categorias inativas.', v_inativas; END IF;
              SELECT COUNT(*) INTO v_empresa_errada FROM mod_finance.cash_entries_backup_classificacao_20260509 WHERE hub_company_id != 'f7e8d9c0-1234-5678-9abc-def012345678';
              IF v_empresa_errada > 0 THEN RAISE EXCEPTION 'Abortado: Lote contém registros de outra empresa.'; END IF;
          END $$;
          UPDATE mod_finance.cash_entries ce SET chart_account_id = b.suggested_chart_account_id, updated_at = NOW() FROM mod_finance.cash_entries_backup_classificacao_20260509 b WHERE ce.id = b.id AND ce.hub_company_id = 'f7e8d9c0-1234-5678-9abc-def012345678';
          COMMIT;
        `
      });

      if (error) throw error;

      toast({
        title: "Sucesso!",
        description: "Os 45 registros foram reclassificados com sucesso.",
      });
      setSimulationData(null);
    } catch (error: any) {
      console.error('Erro na execução:', error);
      toast({
        title: "Erro na execução",
        description: error.message || "Ocorreu um erro ao atualizar os registros.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  const totalQtd = simulationData?.counts.reduce((acc, curr) => acc + curr.qtd, 0) || 0;
  const isValidationOk = totalQtd === 45 && 
    simulationData?.counts.find(c => c.rule_used === 'Receita de Vendas')?.qtd === 26 &&
    simulationData?.counts.find(c => c.rule_used === 'Juros e Multas')?.qtd === 10 &&
    simulationData?.counts.find(c => c.rule_used === 'Tarifas Bancárias')?.qtd === 9 &&
    simulationData?.integrity.length === 0 &&
    simulationData?.leakedRecords === 0;

  return (
    <div className="space-y-6 max-w-5xl mx-auto p-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5 text-blue-600" />
            Reclassificação em Lote - Barão dos Móveis
          </CardTitle>
          <CardDescription>
            Ferramenta de segurança para aplicação de categorias sugeridas via backup.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-3">
            <Button 
              onClick={runSimulation} 
              disabled={isLoading}
              variant="outline"
              className="flex-1"
            >
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />}
              Executar Simulação de Dados
            </Button>
            
            <Button 
              onClick={executeUpdate} 
              disabled={isLoading || !isValidationOk}
              className="flex-1 bg-green-600 hover:bg-green-700"
            >
              <CheckCircle2 className="mr-2 h-4 w-4" />
              Executar Atualização Final
            </Button>
          </div>

          {!isValidationOk && simulationData && (
            <Alert variant="destructive" className="bg-red-50 border-red-200">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                A simulação não atingiu os critérios de segurança:
                <ul className="list-disc pl-5 mt-2 space-y-1 text-xs">
                  {totalQtd !== 45 && <li>Total de registros ({totalQtd}) deve ser exatamente 45.</li>}
                  {simulationData.counts.find(c => c.rule_used === 'Receita de Vendas')?.qtd !== 26 && <li>Receita de Vendas ({simulationData.counts.find(c => c.rule_used === 'Receita de Vendas')?.qtd || 0}) deve ser 26.</li>}
                  {simulationData.counts.find(c => c.rule_used === 'Juros e Multas')?.qtd !== 10 && <li>Juros e Multas ({simulationData.counts.find(c => c.rule_used === 'Juros e Multas')?.qtd || 0}) deve ser 10.</li>}
                  {simulationData.counts.find(c => c.rule_used === 'Tarifas Bancárias')?.qtd !== 9 && <li>Tarifas Bancárias ({simulationData.counts.find(c => c.rule_used === 'Tarifas Bancárias')?.qtd || 0}) deve ser 9.</li>}
                  {simulationData.integrity.length > 0 && <li>Existem {simulationData.integrity.length} problemas de integridade (categorias inativas ou empresa incorreta).</li>}
                  {simulationData.leakedRecords > 0 && <li>Lote contaminado: {simulationData.leakedRecords} registros de outra empresa encontrados no backup.</li>}
                </ul>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {simulationData && (
        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">Quantidades por Regra</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Regra</TableHead>
                    <TableHead className="text-right">Qtd</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {simulationData.counts.map((item) => (
                    <TableRow key={item.rule_used}>
                      <TableCell className="font-medium">{item.rule_used}</TableCell>
                      <TableCell className="text-right">
                        <Badge variant={
                          (item.rule_used === 'Receita de Vendas' && item.qtd === 26) ||
                          (item.rule_used === 'Juros e Multas' && item.qtd === 10) ||
                          (item.rule_used === 'Tarifas Bancárias' && item.qtd === 9)
                          ? "outline" : "destructive"
                        }>
                          {item.qtd}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">{formatCurrency(item.total_financeiro)}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-muted/50 font-bold">
                    <TableCell>Total Geral</TableCell>
                    <TableCell className="text-right">
                      <Badge variant={totalQtd === 45 ? "default" : "destructive"}>
                        {totalQtd} / 45
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(simulationData.counts.reduce((acc, curr) => acc + curr.total_financeiro, 0))}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">Integridade e Segurança</CardTitle>
            </CardHeader>
            <CardContent>
              {simulationData.integrity.length === 0 && simulationData.leakedRecords === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-green-600">
                  <CheckCircle2 className="h-12 w-12 mb-2" />
                  <p className="font-medium">Tudo limpo!</p>
                  <p className="text-xs text-muted-foreground text-center">
                    Categorias ativas, empresa correta e lote isolado com sucesso.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {simulationData.leakedRecords > 0 && (
                    <div className="p-2 border rounded bg-red-50 text-xs border-red-200">
                      <p className="text-red-600 font-bold flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" /> 
                        CONTAMINAÇÃO DETECTADA
                      </p>
                      <p>Existem {simulationData.leakedRecords} registros no backup que não pertencem à Barão dos Móveis.</p>
                    </div>
                  )}
                  <p className="text-sm text-red-600 font-medium">Problemas encontrados:</p>
                  {simulationData.integrity.map((err, idx) => (
                    <div key={idx} className="p-2 border rounded bg-red-50 text-xs">
                      <p><strong>Categoria:</strong> {err.categoria}</p>
                      <p><strong>Erro:</strong> {!err.is_active ? 'Inativa' : 'Empresa divergente'}</p>
                      <p><strong>Ocorrências:</strong> {err.ocorrencias}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};
