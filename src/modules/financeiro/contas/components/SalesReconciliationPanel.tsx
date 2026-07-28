/**
 * Painel de Conciliação de Vendas — Barão dos Móveis (somente leitura).
 *
 * Mostra, por orçamento, se o lançamento de venda (título no caixa) está
 * coerente com as parcelas geradas e recebidas. Nenhuma ação destrutiva:
 * o painel serve para auditoria e para provar que uma venda corresponde a
 * um único título de receita.
 */
import { useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { AlertCircle, CheckCircle2, RefreshCw, Scale } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { COMPANY_IDS } from '@/core/constants/companies';
import {
  useMoveisSalesReconciliation,
  type ReconciliationStatus,
} from '../hooks/useMoveisSalesReconciliation';

interface SalesReconciliationPanelProps {
  companyId: string;
}

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const STATUS_LABEL: Record<ReconciliationStatus, string> = {
  ok: 'Conciliado',
  valor_divergente: 'Valor divergente',
  sem_parcelas: 'Sem parcelas',
  sem_lancamento: 'Sem lançamento',
  receita_duplicada: 'Receita duplicada',
};

const STATUS_VARIANT: Record<ReconciliationStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  ok: 'outline',
  valor_divergente: 'destructive',
  sem_parcelas: 'secondary',
  sem_lancamento: 'destructive',
  receita_duplicada: 'destructive',
};

export function SalesReconciliationPanel({ companyId }: SalesReconciliationPanelProps) {
  const queryClient = useQueryClient();
  const { data, isLoading } = useMoveisSalesReconciliation(companyId);
  const [search, setSearch] = useState('');
  const [onlyIssues, setOnlyIssues] = useState(true);

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (data || []).filter((row) => {
      if (onlyIssues && row.reconciliation_status === 'ok') return false;
      if (!term) return true;
      return (row.quote_number || row.quote_id).toLowerCase().includes(term);
    });
  }, [data, search, onlyIssues]);

  const totals = useMemo(() => {
    const list = data || [];
    return {
      total: list.length,
      ok: list.filter((r) => r.reconciliation_status === 'ok').length,
      issues: list.filter((r) => r.reconciliation_status !== 'ok').length,
      received: list.reduce((acc, r) => acc + r.received_total, 0),
      titles: list.reduce((acc, r) => acc + r.entry_amount, 0),
    };
  }, [data]);

  if (companyId !== COMPANY_IDS.MOVEIS) return null;

  return (
    <Card className="border-l-4 border-l-blue-500">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <Scale className="h-5 w-5 text-blue-600" />
            Conciliação de Vendas (Móveis)
          </CardTitle>
          <CardDescription>
            Cada venda deve ter um único título de receita nos Lançamentos, com valor igual ao total
            das parcelas em Recebimentos.
          </CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            queryClient.invalidateQueries({ queryKey: ['moveis-sales-reconciliation', companyId] })
          }
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          Atualizar
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-4">
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Vendas analisadas</p>
            <p className="text-xl font-bold">{totals.total}</p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Conciliadas</p>
            <p className="text-xl font-bold text-emerald-600">{totals.ok}</p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Com divergência</p>
            <p className="text-xl font-bold text-amber-600">{totals.issues}</p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Recebido / Títulos</p>
            <p className="text-sm font-semibold">
              {brl(totals.received)} <span className="text-muted-foreground">/ {brl(totals.titles)}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Input
            placeholder="Buscar por número do orçamento..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-xs"
          />
          <Button
            variant={onlyIssues ? 'default' : 'outline'}
            size="sm"
            onClick={() => setOnlyIssues((v) => !v)}
          >
            {onlyIssues ? 'Mostrando só divergências' : 'Mostrando todas'}
          </Button>
        </div>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Carregando conciliação...</p>
        ) : rows.length === 0 ? (
          <div className="flex items-center gap-2 rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            {onlyIssues
              ? 'Nenhuma divergência entre vendas, títulos e parcelas.'
              : 'Nenhuma venda encontrada.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="py-2 pr-3">Orçamento</th>
                  <th className="py-2 pr-3">Data</th>
                  <th className="py-2 pr-3 text-right">Pedido</th>
                  <th className="py-2 pr-3 text-right">Título</th>
                  <th className="py-2 pr-3 text-right">Parcelas</th>
                  <th className="py-2 pr-3 text-right">Recebido</th>
                  <th className="py-2">Situação</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.quote_id} className="border-b last:border-0">
                    <td className="py-2 pr-3 font-medium">{row.quote_number || row.quote_id.slice(0, 8)}</td>
                    <td className="py-2 pr-3 text-muted-foreground">
                      {row.entry_date ? new Date(row.entry_date + 'T00:00:00').toLocaleDateString('pt-BR') : '—'}
                    </td>
                    <td className="py-2 pr-3 text-right">{brl(row.quote_amount)}</td>
                    <td className="py-2 pr-3 text-right">{brl(row.entry_amount)}</td>
                    <td className="py-2 pr-3 text-right">
                      {brl(row.installments_total)}
                      <span className="ml-1 text-xs text-muted-foreground">({row.installments_count}x)</span>
                    </td>
                    <td className="py-2 pr-3 text-right text-emerald-600">{brl(row.received_total)}</td>
                    <td className="py-2">
                      <Badge
                        variant={STATUS_VARIANT[row.reconciliation_status]}
                        className="text-[10px]"
                      >
                        {row.reconciliation_status !== 'ok' && (
                          <AlertCircle className="mr-1 h-3 w-3" />
                        )}
                        {STATUS_LABEL[row.reconciliation_status]}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
