/**
 * Importador unificado de movimentações financeiras.
 *
 * Modo A — Extrato bancário (Bradesco/.xls/.xlsx/.csv)
 * Modo B — Relatório PagBank (.pdf)
 *
 * Recursos:
 * - Parsing fora da thread principal de render (microtasks + setTimeout entre lotes)
 * - Pré-visualização paginada
 * - Importação em lotes com barra de progresso e cancelamento
 * - Deduplicação por `external_ref` (gravado em document_number)
 */
import { useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Badge } from '@/core/ui/library/badge';
import { Label } from '@/core/ui/library/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { Checkbox } from '@/core/ui/library/checkbox';
import { Progress } from '@/core/ui/library/progress';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/core/ui/library/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/core/ui/library/dialog';
import { useToast } from '@/core/ui/hooks/useToast';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowDownCircle,
  ArrowUpCircle,
  CheckCircle,
  FileSpreadsheet,
  FileText,
  Info,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { parseBradescoXls, type ParsedBankRow } from '../utils/bradescoParser';
import type { PagBankSale } from '../utils/pagbankParser';
import { useBatchImport, type ImportPayload } from '../hooks/useBatchImport';

interface UnifiedRow {
  id: string;
  data: string;
  descricao: string;
  documento: string;
  valor: number;
  tipo: 'entrada' | 'saida';
  externalRef: string;
  selected: boolean;
  status: 'pendente' | 'sucesso' | 'erro' | 'duplicado';
  erro?: string;
  /** Já existe um lançamento com mesma data + valor + descrição (pode ser legítimo) */
  suspeito?: boolean;
  // Campos extras só usados para PagBank
  taxa?: number;
  valorBruto?: number;
  valorLiquido?: number;
}

/** Normaliza descrição para comparação (acentos, espaços e caixa) */
const normalizeDesc = (s: string) =>
  (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

const matchKey = (date: string, amount: number, description: string) =>
  `${String(date).slice(0, 10)}|${Number(amount).toFixed(2)}|${normalizeDesc(description)}`;

interface ImportadorExtratoBancarioProps {
  companyId: string;
}

type ImportMode = 'extrato' | 'pagbank';
type PagBankStrategy = 'bruto-taxa' | 'liquido';

const PAGE_SIZE = 50;

export const ImportadorExtratoBancario = ({ companyId }: ImportadorExtratoBancarioProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [mode, setMode] = useState<ImportMode>('extrato');
  const [pagbankStrategy, setPagbankStrategy] = useState<PagBankStrategy>('bruto-taxa');

  const [rows, setRows] = useState<UnifiedRow[]>([]);
  const [selectedBankAccount, setSelectedBankAccount] = useState<string>('');
  const [defaultChartAccount, setDefaultChartAccount] = useState<string>('none');
  const [defaultCostCenter, setDefaultCostCenter] = useState<string>('none');
  const [feeChartAccount, setFeeChartAccount] = useState<string>('none');
  const [revenueChartAccount, setRevenueChartAccount] = useState<string>('none');
  const [selectAll, setSelectAll] = useState(true);
  const [parsing, setParsing] = useState(false);
  const [page, setPage] = useState(0);
  const [lastErrors, setLastErrors] = useState<Array<{ ref: string; message: string }>>([]);
  const [errorsDialogOpen, setErrorsDialogOpen] = useState(false);
  const [lastResult, setLastResult] = useState<{ inserted: number; duplicated: number; failed: number } | null>(null);

  const { run: runBatchImport, cancel: cancelImport, importing, progress } = useBatchImport();

  const { data: bankAccounts } = useQuery({
    queryKey: ['bank-accounts', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_mod_finance_bank_accounts')
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('is_active', true);
      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId,
  });

  const { data: chartAccounts } = useQuery({
    queryKey: ['chart-accounts', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_mod_finance_chart_of_accounts')
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('is_active', true);
      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId,
  });

  const { data: costCenters } = useQuery({
    queryKey: ['cost-centers', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_mod_finance_cost_centers')
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('is_active', true);
      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId,
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // Detecção de duplicatas ANTES de importar
  // Consulta os lançamentos já existentes da empresa no período do arquivo e marca:
  //  - status 'duplicado'  → mesma chave de idempotência (source_ref/document_number)
  //  - suspeito            → mesma data + valor + descrição (pode ser legítimo)
  // ─────────────────────────────────────────────────────────────────────────────
  const flagExistingEntries = async (list: UnifiedRow[]): Promise<UnifiedRow[]> => {
    if (!companyId || list.length === 0) return list;
    try {
      const dates = list.map((r) => r.data).sort();
      const { data, error } = await supabase
        .from('vw_mod_finance_transactions')
        .select('date, amount, description, source_ref, document_number')
        .eq('hub_company_id', companyId)
        .gte('date', dates[0])
        .lte('date', dates[dates.length - 1])
        .limit(5000);
      if (error) throw error;

      const refs = new Set<string>();
      const keys = new Set<string>();
      (data || []).forEach((t: any) => {
        if (t.source_ref) refs.add(String(t.source_ref));
        if (t.document_number) refs.add(String(t.document_number));
        keys.add(matchKey(t.date, Math.abs(Number(t.amount) || 0), t.description || ''));
      });

      return list.map((r) => {
        if (refs.has(r.externalRef)) {
          return { ...r, status: 'duplicado' as const, selected: false, suspeito: true };
        }
        if (keys.has(matchKey(r.data, r.valor, r.descricao))) {
          return { ...r, suspeito: true, selected: false };
        }
        return r;
      });
    } catch (err) {
      console.error('[Importador] Falha ao checar duplicatas:', err);
      return list;
    }
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // Upload (extrato bancário)
  // ─────────────────────────────────────────────────────────────────────────────
  const handleExtratoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setParsing(true);
    try {
      const buffer = await file.arrayBuffer();
      // ceder para a UI antes de parse pesado
      await new Promise((r) => setTimeout(r, 0));
      const parsed: ParsedBankRow[] = parseBradescoXls(buffer);
      const unified: UnifiedRow[] = parsed.map((p) => ({
        id: p.id,
        data: p.data,
        descricao: p.descricao,
        documento: p.documento,
        valor: p.valor,
        tipo: p.tipo,
        externalRef: p.externalRef,
        selected: true,
        status: 'pendente',
      }));
      const checked = await flagExistingEntries(unified);
      setRows(checked);
      setPage(0);
      setSelectAll(false);
      const suspeitas = checked.filter((r) => r.suspeito).length;
      toast({
        title: 'Extrato carregado',
        description:
          `${checked.length} transações identificadas (${checked.filter((r) => r.tipo === 'entrada').length} entradas, ${checked.filter((r) => r.tipo === 'saida').length} saídas)` +
          (suspeitas > 0 ? ` · ${suspeitas} possível(is) duplicata(s) desmarcada(s)` : ''),
      });
    } catch (err: any) {
      console.error('[Importador] Erro extrato:', err);
      toast({ title: 'Erro ao processar extrato', description: err.message, variant: 'destructive' });
    } finally {
      setParsing(false);
      // limpar input para permitir re-upload do mesmo arquivo
      event.target.value = '';
    }
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // Upload (PagBank PDF)
  // ─────────────────────────────────────────────────────────────────────────────
  const handlePagbankUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setParsing(true);
    try {
      const buffer = await file.arrayBuffer();
      await new Promise((r) => setTimeout(r, 0));
      const { parsePagBankPdf } = await import('../utils/pagbankParser');
      const sales: PagBankSale[] = await parsePagBankPdf(buffer);
      const unified: UnifiedRow[] = sales.map((s) => {
        const parcelasStr = s.parcelas && s.parcelas > 1 ? ` ${s.parcelas}x` : '';
        const desc = `PagBank ${s.bandeira || s.tipo}${parcelasStr} NSU ${s.nsu}`.trim();
        return {
          id: s.id,
          data: s.data,
          descricao: desc,
          documento: s.nsu,
          valor: s.valorBruto,
          tipo: 'entrada' as const,
          externalRef: s.externalRef,
          selected: true,
          status: 'pendente' as const,
          taxa: s.taxa,
          valorBruto: s.valorBruto,
          valorLiquido: s.valorLiquido,
        };
      });
      setRows(unified);
      setPage(0);
      setSelectAll(true);
      toast({
        title: 'Relatório PagBank carregado',
        description: `${unified.length} vendas identificadas`,
      });
    } catch (err: any) {
      console.error('[Importador] Erro PagBank:', err);
      toast({
        title: 'Erro ao processar PDF do PagBank',
        description: err.message || 'Falha ao ler o PDF',
        variant: 'destructive',
      });
    } finally {
      setParsing(false);
      event.target.value = '';
    }
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // Seleção
  // ─────────────────────────────────────────────────────────────────────────────
  const toggleRowSelection = (id: string) => {
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, selected: !row.selected } : row)));
  };
  const handleSelectAll = (checked: boolean) => {
    setSelectAll(checked);
    setRows((prev) => prev.map((row) => ({ ...row, selected: checked })));
  };
  const removeRow = (id: string) => {
    setRows((prev) => prev.filter((row) => row.id !== id));
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // Importação
  // ─────────────────────────────────────────────────────────────────────────────
  const handleImport = async () => {
    const selected = rows.filter((r) => r.selected && r.status === 'pendente');
    if (selected.length === 0) {
      toast({ title: 'Nenhuma transação selecionada', variant: 'destructive' });
      return;
    }
    if (!selectedBankAccount) {
      toast({ title: 'Conta bancária obrigatória', variant: 'destructive' });
      return;
    }

    // Construir payloads conforme o modo
    const payloads: ImportPayload[] = [];

    if (mode === 'extrato') {
      for (const r of selected) {
        payloads.push({
          hub_company_id: companyId,
          company_id: companyId,
          type: r.tipo === 'entrada' ? 'receita' : 'despesa',
          amount: r.valor,
          description: r.descricao,
          date: r.data,
          payment_date: r.data,
          status: 'pago',
          bank_account_id: selectedBankAccount,
          chart_account_id:
            defaultChartAccount && defaultChartAccount !== 'none' ? defaultChartAccount : null,
          cost_center_id:
            defaultCostCenter && defaultCostCenter !== 'none' ? defaultCostCenter : null,
          external_ref: r.externalRef,
        });
      }
    } else {
      // PagBank
      for (const r of selected) {
        if (pagbankStrategy === 'liquido') {
          payloads.push({
            hub_company_id: companyId,
            company_id: companyId,
            type: 'receita',
            amount: r.valorLiquido ?? r.valor,
            description: r.descricao,
            date: r.data,
            payment_date: r.data,
            status: 'pago',
            bank_account_id: selectedBankAccount,
            chart_account_id:
              revenueChartAccount && revenueChartAccount !== 'none' ? revenueChartAccount : null,
            cost_center_id:
              defaultCostCenter && defaultCostCenter !== 'none' ? defaultCostCenter : null,
            external_ref: `${r.externalRef}-LIQ`,
          });
        } else {
          // bruto-taxa: 2 lançamentos
          payloads.push({
            hub_company_id: companyId,
            company_id: companyId,
            type: 'receita',
            amount: r.valorBruto ?? r.valor,
            description: `${r.descricao} (bruto)`,
            date: r.data,
            payment_date: r.data,
            status: 'pago',
            bank_account_id: selectedBankAccount,
            chart_account_id:
              revenueChartAccount && revenueChartAccount !== 'none' ? revenueChartAccount : null,
            cost_center_id:
              defaultCostCenter && defaultCostCenter !== 'none' ? defaultCostCenter : null,
            external_ref: `${r.externalRef}-REC`,
          });
          if ((r.taxa ?? 0) > 0) {
            payloads.push({
              hub_company_id: companyId,
              company_id: companyId,
              type: 'despesa',
              amount: r.taxa!,
              description: `${r.descricao} (taxa)`,
              date: r.data,
              payment_date: r.data,
              status: 'pago',
              bank_account_id: selectedBankAccount,
              chart_account_id:
                feeChartAccount && feeChartAccount !== 'none' ? feeChartAccount : null,
              cost_center_id:
                defaultCostCenter && defaultCostCenter !== 'none' ? defaultCostCenter : null,
              external_ref: `${r.externalRef}-TAX`,
            });
          }
        }
      }
    }

    // Janela de datas para pré-checagem de duplicados
    const dates = selected.map((r) => r.data).sort();
    const dateRange = dates.length ? { start: dates[0], end: dates[dates.length - 1] } : undefined;

    const result = await runBatchImport(payloads, {
      hubCompanyId: companyId,
      bankAccountId: selectedBankAccount,
      dateRange,
      batchSize: 50,
    });

    // Marcar status nas linhas (aproximado por external_ref base)
    const erroredRefs = new Set(result.errors.map((e) => e.ref));
    setRows((prev) =>
      prev.map((r) => {
        if (!r.selected || r.status !== 'pendente') return r;
        // se algum payload derivado deu erro
        const anyErr = [r.externalRef, `${r.externalRef}-REC`, `${r.externalRef}-TAX`, `${r.externalRef}-LIQ`].some(
          (k) => erroredRefs.has(k)
        );
        if (anyErr) return { ...r, status: 'erro', erro: 'Falha ao inserir' };
        return { ...r, status: 'sucesso' };
      })
    );

    queryClient.invalidateQueries({ queryKey: ['cash-entries'] });
    queryClient.invalidateQueries({ queryKey: ['cash-entries', companyId] });
    queryClient.invalidateQueries({ queryKey: ['financial-transactions'] });
    queryClient.invalidateQueries({ queryKey: ['financial-metrics'] });
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
    queryClient.invalidateQueries({ queryKey: ['dre-gerencial'] });
    queryClient.invalidateQueries({ queryKey: ['fluxo-caixa-visualizado'] });
    queryClient.invalidateQueries({ queryKey: ['planejamento-financeiro'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-gerencial'] });
    queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });

    setLastErrors(result.errors);
    setLastResult({ inserted: result.inserted, duplicated: result.duplicated, failed: result.failed });

    toast({
      title: 'Importação concluída',
      description: `${result.inserted} inseridos · ${result.duplicated} duplicados · ${result.failed} falhas`,
      variant: result.failed > 0 ? 'destructive' : 'default',
    });
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // Stats + paginação
  // ─────────────────────────────────────────────────────────────────────────────
  const stats = useMemo(
    () => ({
      total: rows.length,
      selecionados: rows.filter((r) => r.selected).length,
      entradas: rows.filter((r) => r.tipo === 'entrada').length,
      saidas: rows.filter((r) => r.tipo === 'saida').length,
      valorEntradas: rows.filter((r) => r.selected && r.tipo === 'entrada').reduce((acc, r) => acc + r.valor, 0),
      valorSaidas: rows.filter((r) => r.selected && r.tipo === 'saida').reduce((acc, r) => acc + r.valor, 0),
      valorTaxas: rows.filter((r) => r.selected).reduce((acc, r) => acc + (r.taxa || 0), 0),
      sucesso: rows.filter((r) => r.status === 'sucesso').length,
      erro: rows.filter((r) => r.status === 'erro').length,
      duplicado: rows.filter((r) => r.status === 'duplicado').length,
      suspeitas: rows.filter((r) => r.suspeito && r.status === 'pendente').length,
    }),
    [rows]
  );

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pageRows = useMemo(
    () => rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
    [rows, page]
  );

  const getStatusBadge = (row: UnifiedRow) => {
    switch (row.status) {
      case 'sucesso':
        return (
          <Badge variant="default" className="bg-green-600">
            <CheckCircle className="h-3 w-3 mr-1" />
            Importado
          </Badge>
        );
      case 'erro':
        return (
          <Badge variant="destructive">
            <AlertCircle className="h-3 w-3 mr-1" />
            Erro
          </Badge>
        );
      case 'duplicado':
        return (
          <Badge variant="secondary">
            <Info className="h-3 w-3 mr-1" />
            Duplicado
          </Badge>
        );
      default:
        if (row.suspeito) {
          return (
            <Badge variant="outline" className="text-amber-600 border-amber-600">
              <AlertCircle className="h-3 w-3 mr-1" />
              Possível duplicata
            </Badge>
          );
        }
        return row.tipo === 'entrada' ? (
          <Badge variant="outline" className="text-green-600 border-green-600">
            <ArrowUpCircle className="h-3 w-3 mr-1" />
            Entrada
          </Badge>
        ) : (
          <Badge variant="outline" className="text-red-600 border-red-600">
            <ArrowDownCircle className="h-3 w-3 mr-1" />
            Saída
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" />
            Importar Movimentações Financeiras
          </CardTitle>
          <CardDescription>
            Importe extratos bancários (.xls/.xlsx/.csv) ou relatórios de vendas PagBank (.pdf).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Tabs value={mode} onValueChange={(v) => { setMode(v as ImportMode); setRows([]); }}>
            <TabsList>
              <TabsTrigger value="extrato">
                <FileSpreadsheet className="h-4 w-4 mr-2" /> Extrato Bancário
              </TabsTrigger>
              <TabsTrigger value="pagbank">
                <FileText className="h-4 w-4 mr-2" /> PagBank (PDF)
              </TabsTrigger>
            </TabsList>

            <TabsContent value="extrato" className="space-y-3 pt-3">
              <Input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleExtratoUpload}
                disabled={parsing || importing}
              />
              {parsing && <p className="text-sm text-muted-foreground">Processando arquivo...</p>}
            </TabsContent>

            <TabsContent value="pagbank" className="space-y-3 pt-3">
              <Input
                type="file"
                accept=".pdf"
                onChange={handlePagbankUpload}
                disabled={parsing || importing}
              />
              {parsing && <p className="text-sm text-muted-foreground">Lendo PDF do PagBank...</p>}
              <div className="flex items-center gap-3 p-3 border rounded-lg bg-muted/40">
                <Label className="text-sm">Estratégia de lançamento:</Label>
                <Select value={pagbankStrategy} onValueChange={(v) => setPagbankStrategy(v as PagBankStrategy)}>
                  <SelectTrigger className="w-[320px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bruto-taxa">Receita bruta + Despesa da taxa (recomendado)</SelectItem>
                    <SelectItem value="liquido">Apenas receita líquida (1 lançamento)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </TabsContent>
          </Tabs>

          {/* Configurações */}
          {rows.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-4 bg-muted rounded-lg">
              <div className="space-y-2">
                <Label>Conta Bancária *</Label>
                <Select value={selectedBankAccount} onValueChange={setSelectedBankAccount}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a conta" />
                  </SelectTrigger>
                  <SelectContent>
                    {bankAccounts?.map((acc: any) => (
                      <SelectItem key={acc.id} value={acc.id}>
                        {acc.bank_name} - {acc.account_number}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {mode === 'extrato' ? (
                <div className="space-y-2">
                  <Label>Plano de Contas (padrão)</Label>
                  <Select value={defaultChartAccount} onValueChange={setDefaultChartAccount}>
                    <SelectTrigger>
                      <SelectValue placeholder="Opcional" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Nenhum</SelectItem>
                      {chartAccounts?.map((acc: any) => (
                        <SelectItem key={acc.id} value={acc.id}>
                          {acc.code} - {acc.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Opcional — você poderá categorizar cada lançamento depois.
                  </p>
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <Label>Plano de Contas (Receita)</Label>
                    <Select value={revenueChartAccount} onValueChange={setRevenueChartAccount}>
                      <SelectTrigger><SelectValue placeholder="Vendas Cartão" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Nenhum</SelectItem>
                        {chartAccounts?.map((acc: any) => (
                          <SelectItem key={acc.id} value={acc.id}>{acc.code} - {acc.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {pagbankStrategy === 'bruto-taxa' && (
                    <div className="space-y-2">
                      <Label>Plano de Contas (Taxa)</Label>
                      <Select value={feeChartAccount} onValueChange={setFeeChartAccount}>
                        <SelectTrigger><SelectValue placeholder="Taxas de Adquirente" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Nenhum</SelectItem>
                          {chartAccounts?.map((acc: any) => (
                            <SelectItem key={acc.id} value={acc.id}>{acc.code} - {acc.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </>
              )}

              <div className="space-y-2">
                <Label>Centro de Custo (padrão)</Label>
                <Select value={defaultCostCenter} onValueChange={setDefaultCostCenter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Opcional" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhum</SelectItem>
                    {costCenters?.map((cc: any) => (
                      <SelectItem key={cc.id} value={cc.id}>
                        {cc.code} - {cc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {/* Estatísticas */}
          {rows.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 p-4 bg-muted rounded-lg">
              <div className="text-center">
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-sm text-muted-foreground">Total</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-blue-600">{stats.selecionados}</p>
                <p className="text-sm text-muted-foreground">Selecionados</p>
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-green-600">
                  {stats.valorEntradas.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </p>
                <p className="text-sm text-muted-foreground">{stats.entradas} Entradas</p>
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-red-600">
                  {stats.valorSaidas.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </p>
                <p className="text-sm text-muted-foreground">{stats.saidas} Saídas</p>
              </div>
              {mode === 'pagbank' && (
                <div className="text-center">
                  <p className="text-xl font-bold text-orange-600">
                    {stats.valorTaxas.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </p>
                  <p className="text-sm text-muted-foreground">Taxas</p>
                </div>
              )}
              {stats.sucesso > 0 && (
                <div className="text-center">
                  <p className="text-2xl font-bold text-green-600">{stats.sucesso}</p>
                  <p className="text-sm text-muted-foreground">Importados</p>
                </div>
              )}
            </div>
          )}

          {/* Progresso */}
          {importing && (
            <div className="space-y-2 p-3 border rounded-lg bg-muted/30">
              <div className="flex items-center justify-between text-sm">
                <span>Importando: {progress.current} / {progress.total}</span>
                <Button variant="ghost" size="sm" onClick={cancelImport}>
                  <X className="h-4 w-4 mr-1" /> Cancelar
                </Button>
              </div>
              <Progress value={progress.total > 0 ? (progress.current / progress.total) * 100 : 0} />
            </div>
          )}

          {/* Resultado da última importação */}
          {lastResult && !importing && (
            <div className="flex items-center justify-between p-3 border rounded-lg bg-muted/30">
              <p className="text-sm">
                Última importação: <strong>{lastResult.inserted}</strong> inseridos ·{' '}
                <strong>{lastResult.duplicated}</strong> duplicados ·{' '}
                <strong className={lastResult.failed > 0 ? 'text-destructive' : ''}>{lastResult.failed}</strong> falhas
              </p>
              {lastErrors.length > 0 && (
                <Button variant="outline" size="sm" onClick={() => setErrorsDialogOpen(true)}>
                  <AlertCircle className="h-4 w-4 mr-1" /> Ver detalhes ({lastErrors.length})
                </Button>
              )}
            </div>
          )}

          {/* Aviso de possíveis duplicatas */}
          {(stats.suspeitas > 0 || stats.duplicado > 0) && (
            <div className="flex flex-col gap-2 p-3 border rounded-lg border-amber-500/40 bg-amber-500/10 md:flex-row md:items-center md:justify-between">
              <p className="text-sm">
                <strong>{stats.suspeitas + stats.duplicado}</strong> lançamento(s) já parecem existir no período
                {stats.duplicado > 0 && <> ({stats.duplicado} com chave idêntica, bloqueado(s))</>}. As linhas suspeitas
                foram <strong>desmarcadas</strong> — revise antes de importar.
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setRows((prev) =>
                      prev.map((r) => (r.suspeito && r.status === 'pendente' ? { ...r, selected: true } : r))
                    )
                  }
                >
                  Importar mesmo assim
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setRows((prev) => prev.filter((r) => !r.suspeito))}
                >
                  <Trash2 className="h-4 w-4 mr-1" /> Remover suspeitas
                </Button>
              </div>
            </div>
          )}

          {/* Botão importar */}
          {rows.length > 0 && (
            <div className="flex justify-end">
              <Button
                onClick={handleImport}
                disabled={importing || parsing || stats.selecionados === 0 || !selectedBankAccount}
                size="lg"
              >
                <Upload className="h-4 w-4 mr-2" />
                {importing ? 'Importando...' : `Importar ${stats.selecionados} Lançamentos`}
              </Button>
            </div>
          )}

          {/* Pré-visualização */}
          {rows.length > 0 && (
            <>
              <div className="max-h-[500px] overflow-auto border rounded-lg">
                <table className="w-full text-sm">
                  <thead className="bg-muted sticky top-0">
                    <tr>
                      <th className="p-2 text-center w-10">
                        <Checkbox checked={selectAll} onCheckedChange={(c) => handleSelectAll(!!c)} />
                      </th>
                      <th className="p-2 text-left">Data</th>
                      <th className="p-2 text-left">Descrição</th>
                      <th className="p-2 text-left">Documento</th>
                      {mode === 'pagbank' ? (
                        <>
                          <th className="p-2 text-right">Bruto</th>
                          <th className="p-2 text-right">Líquido</th>
                          <th className="p-2 text-right">Desconto</th>
                        </>
                      ) : (
                        <th className="p-2 text-right">Valor</th>
                      )}
                      <th className="p-2 text-center">Status</th>
                      <th className="p-2 text-center w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.map((row) => {
                      const bruto = row.valorBruto ?? row.valor;
                      const liquido = row.valorLiquido ?? row.valor;
                      const taxa = row.taxa ?? 0;
                      const pct = bruto > 0 ? (taxa / bruto) * 100 : 0;
                      return (
                      <tr
                        key={row.id}
                        className={`border-t hover:bg-muted/50 ${
                          row.status === 'sucesso'
                            ? 'bg-green-50'
                            : row.status === 'erro'
                            ? 'bg-red-50'
                            : row.status === 'duplicado'
                            ? 'bg-yellow-50'
                            : ''
                        }`}
                      >
                        <td className="p-2 text-center">
                          <Checkbox
                            checked={row.selected}
                            onCheckedChange={() => toggleRowSelection(row.id)}
                            disabled={row.status !== 'pendente'}
                          />
                        </td>
                        <td className="p-2">
                          {new Date(row.data + 'T00:00:00').toLocaleDateString('pt-BR')}
                        </td>
                        <td className="p-2 max-w-xs truncate" title={row.descricao}>
                          {row.descricao}
                        </td>
                        <td className="p-2 font-mono text-xs">{row.documento}</td>
                        {mode === 'pagbank' ? (
                          <>
                            <td className="p-2 text-right font-mono text-green-600">
                              {bruto.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                            </td>
                            <td className="p-2 text-right font-mono text-blue-600">
                              {liquido.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                            </td>
                            <td className="p-2 text-right font-mono text-orange-600">
                              <div>{taxa.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</div>
                              <div className="text-xs text-muted-foreground">{pct.toFixed(2)}%</div>
                            </td>
                          </>
                        ) : (
                          <td
                            className={`p-2 text-right font-mono ${
                              row.tipo === 'entrada' ? 'text-green-600' : 'text-red-600'
                            }`}
                          >
                            {row.tipo === 'entrada' ? '+' : '-'}
                            {row.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                          </td>
                        )}
                        <td className="p-2 text-center">
                          {getStatusBadge(row)}
                          {row.erro && <p className="text-xs text-red-500 mt-1">{row.erro}</p>}
                        </td>
                        <td className="p-2 text-center">
                          {row.status === 'pendente' && (
                            <Button variant="ghost" size="icon" onClick={() => removeRow(row.id)}>
                              <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                            </Button>
                          )}
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                  {mode === 'pagbank' && rows.length > 0 && (() => {
                    const sel = rows.filter((r) => r.selected);
                    const totBruto = sel.reduce((a, r) => a + (r.valorBruto ?? r.valor), 0);
                    const totLiquido = sel.reduce((a, r) => a + (r.valorLiquido ?? r.valor), 0);
                    const totTaxa = sel.reduce((a, r) => a + (r.taxa ?? 0), 0);
                    const pctMedio = totBruto > 0 ? (totTaxa / totBruto) * 100 : 0;
                    return (
                      <tfoot className="bg-muted sticky bottom-0 font-semibold">
                        <tr className="border-t-2">
                          <td className="p-2" colSpan={4}>Totais ({sel.length} selecionados)</td>
                          <td className="p-2 text-right font-mono text-green-600">
                            {totBruto.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                          </td>
                          <td className="p-2 text-right font-mono text-blue-600">
                            {totLiquido.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                          </td>
                          <td className="p-2 text-right font-mono text-orange-600">
                            <div>{totTaxa.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</div>
                            <div className="text-xs text-muted-foreground">{pctMedio.toFixed(2)}% médio</div>
                          </td>
                          <td colSpan={2} />
                        </tr>
                      </tfoot>
                    );
                  })()}
                </table>
              </div>
              {totalPages > 1 && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    Página {page + 1} de {totalPages} ({rows.length} linhas)
                  </span>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                      Anterior
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= totalPages - 1}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Próxima
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}

          {rows.length === 0 && !parsing && (
            <div className="text-center py-12 text-muted-foreground">
              <FileSpreadsheet className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Faça upload de um arquivo para começar</p>
              <p className="text-sm mt-2">
                {mode === 'extrato'
                  ? 'Formatos: .xls, .xlsx, .csv'
                  : 'Formato: .pdf (relatório detalhado PagBank)'}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={errorsDialogOpen} onOpenChange={setErrorsDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Detalhes das falhas</DialogTitle>
            <DialogDescription>
              {lastErrors.length} ocorrência(s). Os primeiros 50 são exibidos abaixo.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-auto border rounded-lg">
            <table className="w-full text-sm">
              <thead className="bg-muted sticky top-0">
                <tr>
                  <th className="p-2 text-left">Referência</th>
                  <th className="p-2 text-left">Mensagem</th>
                </tr>
              </thead>
              <tbody>
                {lastErrors.slice(0, 50).map((e, idx) => (
                  <tr key={idx} className="border-t">
                    <td className="p-2 font-mono text-xs break-all">{e.ref}</td>
                    <td className="p-2 text-xs">{e.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
