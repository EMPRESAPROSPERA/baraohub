
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Badge } from "@/core/ui/library/badge";
import { Loader2, Play, Search, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";

interface SimulationPayload {
  total_registros: number;
  vendas_count: number;
  juros_count: number;
  tarifas_count: number;
  total_valor: number;
  categorias_inativas: number;
  registros_outra_empresa: number;
  is_valid: boolean;
  error_messages: string[];
}

export const BatchReclassificationManager = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [simulationData, setSimulationData] = useState<SimulationPayload | null>(null);
  const { toast } = useToast();

  const runSimulation = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.rpc('simulate_moveis_batch_reclassification' as any);
      if (error) throw error;

      const payload = data as unknown as SimulationPayload;
      setSimulationData(payload);

      console.log('[BatchReclassification] Simulação RPC payload:', payload);

      toast({
        title: payload.is_valid ? "Simulação OK" : "Simulação com divergências",
        description: payload.is_valid
          ? `45 registros validados com sucesso.`
          : `Encontradas ${payload.error_messages?.length || 0} divergência(s).`,
        variant: payload.is_valid ? "default" : "destructive",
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
      const { data, error } = await supabase.rpc('apply_moveis_batch_reclassification' as any);
      if (error) throw error;

      const result = data as unknown as { success: boolean; updated_count?: number; message: string };
      if (!result.success) throw new Error(result.message);

      toast({
        title: "Sucesso!",
        description: result.message,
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

  const isValidationOk = simulationData?.is_valid === true;
  const rules = simulationData
    ? [
        { label: 'Receita de Vendas', qtd: simulationData.vendas_count, expected: 26 },
        { label: 'Juros e Multas', qtd: simulationData.juros_count, expected: 10 },
        { label: 'Tarifas Bancárias', qtd: simulationData.tarifas_count, expected: 9 },
      ]
    : [];

  return (
    <div className="space-y-6 max-w-5xl mx-auto p-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5 text-blue-600" />
            Reclassificação em Lote - Barão dos Móveis
          </CardTitle>
          <CardDescription>
            Ferramenta de segurança via RPC <code className="text-xs">simulate_moveis_batch_reclassification</code>.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-3">
            <Button onClick={runSimulation} disabled={isLoading} variant="outline" className="flex-1">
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

          {simulationData && !isValidationOk && (
            <Alert variant="destructive" className="bg-red-50 border-red-200">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                A simulação não atingiu os critérios de segurança:
                <ul className="list-disc pl-5 mt-2 space-y-1 text-xs">
                  {simulationData.error_messages?.map((msg, i) => <li key={i}>{msg}</li>)}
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
                    <TableHead className="text-right">Esperado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rules.map((r) => (
                    <TableRow key={r.label}>
                      <TableCell className="font-medium">{r.label}</TableCell>
                      <TableCell className="text-right">
                        <Badge variant={r.qtd === r.expected ? "outline" : "destructive"}>{r.qtd}</Badge>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">{r.expected}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-muted/50 font-bold">
                    <TableCell>Total Geral</TableCell>
                    <TableCell className="text-right">
                      <Badge variant={simulationData.total_registros === 45 ? "default" : "destructive"}>
                        {simulationData.total_registros} / 45
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">{formatCurrency(Number(simulationData.total_valor) || 0)}</TableCell>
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
              {isValidationOk ? (
                <div className="flex flex-col items-center justify-center py-8 text-green-600">
                  <CheckCircle2 className="h-12 w-12 mb-2" />
                  <p className="font-medium">Tudo limpo!</p>
                  <p className="text-xs text-muted-foreground text-center">
                    Categorias ativas, empresa correta e lote isolado com sucesso.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 text-xs">
                  <div className="p-2 border rounded bg-muted/30">
                    <strong>Categorias inativas/inválidas:</strong> {simulationData.categorias_inativas}
                  </div>
                  <div className="p-2 border rounded bg-muted/30">
                    <strong>Registros de outra empresa no backup:</strong> {simulationData.registros_outra_empresa}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};
