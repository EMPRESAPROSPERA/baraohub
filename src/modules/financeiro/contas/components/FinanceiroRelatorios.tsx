/**
 * Relatórios Financeiros (por empresa)
 *
 * Escopo:
 * - Admin de empresa: vê apenas a própria empresa
 * - Admin do grupo / Superadmin: pode ver todas as empresas ou filtrar uma
 */

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, Download } from 'lucide-react';
import { Button } from '@/core/ui/library/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/core/ui/library/select';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useUserPermissions } from '@/core/modules/users/hooks/useUserPermissions';

type MetricRow = {
  companyId: string;
  companyName: string;
  revenue: number;
  expenses: number;
  count: number;
};

const money = (value: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);

interface FinanceiroRelatoriosProps {
  companyId: string | null;
}

export function FinanceiroRelatorios({ companyId }: FinanceiroRelatoriosProps) {
  const { companies } = useCompanyScope();
  const { data: permissions } = useUserPermissions();

  const canSeeGroupData =
    !!permissions?.isSuperAdmin ||
    permissions?.role === 'admin_grupo' ||
    permissions?.role === 'superadmin';

  const [selectedCompany, setSelectedCompany] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().toISOString().slice(0, 7));

  const companyIds = useMemo(() => {
    if (!canSeeGroupData) return companyId ? [companyId] : [];
    if (selectedCompany !== 'all') return [selectedCompany];
    return companies.map(company => company.id);
  }, [canSeeGroupData, companies, companyId, selectedCompany]);

  const { data, isLoading, error } = useQuery({
    queryKey: ['financeiro-relatorios', companyIds, selectedMonth],
    enabled: companyIds.length > 0,
    queryFn: async () => {
      const year = Number(selectedMonth.slice(0, 4));
      const month = Number(selectedMonth.slice(5, 7));
      const start = `${selectedMonth}-01`;
      const end = new Date(year, month, 0).toISOString().slice(0, 10);

      const { data: entries, error: entriesError } = await supabase
        .from(TABLES.FINANCIAL_TRANSACTIONS)
        .select('hub_company_id,type,amount,status,date')
        .in('hub_company_id', companyIds)
        .gte('date', start)
        .lte('date', end);

      if (entriesError) throw entriesError;

      const rows: MetricRow[] = companyIds.map(id => {
        const companyName = companies.find(company => company.id === id)?.name || 'Empresa';
        const list = (entries || []).filter((row: any) => row.hub_company_id === id);
        const revenue = list
          .filter((row: any) => row.type === 'in' || row.type === 'receita' || row.type === 'entrada')
          .reduce((sum: number, row: any) => sum + Number(row.amount || 0), 0);
        const expenses = list
          .filter((row: any) => row.type === 'out' || row.type === 'despesa' || row.type === 'saida')
          .reduce((sum: number, row: any) => sum + Number(row.amount || 0), 0);
        return { companyId: id, companyName, revenue, expenses, count: list.length };
      });

      return rows;
    }
  });

  const rows = data || [];
  const totals = rows.reduce(
    (acc, row) => ({
      revenue: acc.revenue + row.revenue,
      expenses: acc.expenses + row.expenses,
      count: acc.count + row.count
    }),
    { revenue: 0, expenses: 0, count: 0 }
  );

  const exportCsv = () => {
    const escape = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const content = [
      'Empresa,Receitas,Despesas,Saldo,Lancamentos',
      ...rows.map(row =>
        [
          row.companyName,
          row.revenue.toFixed(2),
          row.expenses.toFixed(2),
          (row.revenue - row.expenses).toFixed(2),
          row.count
        ]
          .map(escape)
          .join(',')
      )
    ].join('\n');
    const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `relatorio-financeiro-${selectedMonth}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" /> Relatórios Financeiros
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            {canSeeGroupData
              ? 'Consolidado do grupo — filtre por empresa'
              : 'Consolidado da sua empresa'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canSeeGroupData && (
            <Select value={selectedCompany} onValueChange={setSelectedCompany}>
              <SelectTrigger className="w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as empresas</SelectItem>
                {companies.map(company => (
                  <SelectItem key={company.id} value={company.id}>
                    {company.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <input
            type="month"
            value={selectedMonth}
            onChange={event => setSelectedMonth(event.target.value)}
            className="h-10 rounded-md border bg-background px-3 text-sm"
          />
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={!rows.length}>
            <Download className="mr-2 h-4 w-4" />
            CSV
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading && <p className="text-sm text-muted-foreground">Carregando relatório...</p>}
        {error && (
          <p className="text-sm text-destructive">
            Não foi possível carregar o relatório: {(error as Error).message}
          </p>
        )}
        {!isLoading && !error && (
          <>
            <div className="grid gap-4 md:grid-cols-4">
              <Card>
                <CardContent className="pt-4">
                  <p className="text-xs text-muted-foreground">Receitas</p>
                  <p className="text-xl font-bold text-emerald-600">{money(totals.revenue)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4">
                  <p className="text-xs text-muted-foreground">Despesas</p>
                  <p className="text-xl font-bold text-destructive">{money(totals.expenses)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4">
                  <p className="text-xs text-muted-foreground">Saldo</p>
                  <p className="text-xl font-bold">{money(totals.revenue - totals.expenses)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4">
                  <p className="text-xs text-muted-foreground">Lançamentos</p>
                  <p className="text-xl font-bold">{totals.count}</p>
                </CardContent>
              </Card>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="p-2">Empresa</th>
                    <th className="p-2">Receitas</th>
                    <th className="p-2">Despesas</th>
                    <th className="p-2">Saldo</th>
                    <th className="p-2">Lançamentos</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(row => (
                    <tr key={row.companyId} className="border-b">
                      <td className="p-2 font-medium">{row.companyName}</td>
                      <td className="p-2 text-emerald-700">{money(row.revenue)}</td>
                      <td className="p-2 text-destructive">{money(row.expenses)}</td>
                      <td className="p-2">{money(row.revenue - row.expenses)}</td>
                      <td className="p-2">{row.count}</td>
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr>
                      <td className="p-2 text-muted-foreground" colSpan={5}>
                        Nenhum lançamento no período.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
