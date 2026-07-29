import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, DollarSign, Download, Truck, Users } from 'lucide-react';
import { Button } from '@/core/ui/library/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useUserPermissions } from '@/core/modules/users/hooks/useUserPermissions';

type MetricRow = { companyId: string; companyName: string; revenue: number; expenses: number; orders: number; deliveries: number };

const money = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

export function GroupControlDashboard() {
  const { data: scope, companies } = useCompanyScope();
  const { data: permissions } = useUserPermissions();
  const [selectedCompany, setSelectedCompany] = useState('all');
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const isGroupAdmin = permissions?.isSuperAdmin || permissions?.role === 'admin_grupo' || scope?.role === 'admin_grupo';

  const companyIds = useMemo(() => {
    if (!isGroupAdmin) return scope?.companyId ? [scope.companyId] : [];
    if (selectedCompany !== 'all') return [selectedCompany];
    return companies.map(company => company.id);
  }, [companies, isGroupAdmin, scope?.companyId, selectedCompany]);

  const { data, isLoading, error } = useQuery({
    queryKey: ['group-control-report', companyIds, selectedMonth],
    enabled: isGroupAdmin && companyIds.length > 0,
    queryFn: async () => {
      const start = `${selectedMonth}-01`;
      const end = new Date(Number(selectedMonth.slice(0, 4)), Number(selectedMonth.slice(5, 7)), 0).toISOString().slice(0, 10);
      const [transactions, sales, orders, deliveries] = await Promise.all([
        supabase.from(TABLES.FINANCIAL_TRANSACTIONS).select('hub_company_id,type,amount,status,date').in('hub_company_id', companyIds).gte('date', start).lte('date', `${end}T23:59:59`),
        supabase.from(TABLES.SALES).select('hub_company_id,amount,sale_date').in('hub_company_id', companyIds).gte('sale_date', start).lte('sale_date', `${end}T23:59:59`),
        supabase.from(TABLES.PRODUCTION_ORDERS).select('hub_company_id,id,created_at').in('hub_company_id', companyIds).gte('created_at', start).lte('created_at', `${end}T23:59:59`),
        supabase.from(TABLES.DELIVERIES).select('hub_company_id,id,created_at').in('hub_company_id', companyIds).gte('created_at', start).lte('created_at', `${end}T23:59:59`)
      ]);
      const firstError = [transactions, sales, orders, deliveries].find(result => result.error)?.error;
      if (firstError) throw firstError;
      const rows: MetricRow[] = companyIds.map(companyId => {
        const companyName = companies.find(company => company.id === companyId)?.name || companyId;
        const tx = transactions.data?.filter(row => row.hub_company_id === companyId) || [];
        const revenue = tx.filter(row => row.type === 'in' || row.type === 'receita').reduce((sum, row) => sum + Number(row.amount || 0), 0);
        const expenses = tx.filter(row => row.type === 'out' || row.type === 'despesa').reduce((sum, row) => sum + Number(row.amount || 0), 0);
        return { companyId, companyName, revenue, expenses, orders: orders.data?.filter(row => row.hub_company_id === companyId).length || 0, deliveries: deliveries.data?.filter(row => row.hub_company_id === companyId).length || 0 };
      });
      return { rows, sales: sales.data || [] };
    }
  });

  if (!isGroupAdmin) return null;
  const rows = data?.rows || [];
  const sales = data?.sales || [];
  const totals = rows.reduce((acc, row) => ({ revenue: acc.revenue + row.revenue, expenses: acc.expenses + row.expenses, orders: acc.orders + row.orders, deliveries: acc.deliveries + row.deliveries }), { revenue: 0, expenses: 0, orders: 0, deliveries: 0 });
  const salesTotal = sales.reduce((sum, sale) => sum + Number(sale.amount || 0), 0);
  const averageTicket = sales.length > 0 ? salesTotal / sales.length : 0;
  const exportCsv = () => {
    const escape = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const content = ['Empresa,Receitas,Despesas,Saldo,Pedidos,Entregas', ...rows.map(row => [row.companyName, row.revenue.toFixed(2), row.expenses.toFixed(2), (row.revenue - row.expenses).toFixed(2), row.orders, row.deliveries].map(escape).join(','))].join('\n');
    const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = `controle-grupo-${selectedMonth}.csv`; link.click(); URL.revokeObjectURL(url);
  };

  return <Card className="mb-6 border-primary/30">
    <CardHeader className="flex flex-row items-center justify-between gap-4">
      <div><CardTitle className="flex items-center gap-2"><BarChart3 className="h-5 w-5" /> Controle do Grupo</CardTitle><p className="text-sm text-muted-foreground">Visão consolidada somente para o admin do grupo</p></div>
      <div className="flex items-center gap-2"><Select value={selectedCompany} onValueChange={setSelectedCompany}><SelectTrigger className="w-[190px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Todas as empresas</SelectItem>{companies.map(company => <SelectItem key={company.id} value={company.id}>{company.name}</SelectItem>)}</SelectContent></Select><input type="month" value={selectedMonth} onChange={event => setSelectedMonth(event.target.value)} className="h-10 rounded-md border bg-background px-3 text-sm" /><Button variant="outline" onClick={exportCsv} disabled={!rows.length}><Download className="mr-2 h-4 w-4" />CSV</Button></div>
    </CardHeader>
    <CardContent className="space-y-4">
      {isLoading && <p className="text-sm text-muted-foreground">Carregando consolidado...</p>}
      {error && <p className="text-sm text-destructive">Não foi possível carregar o consolidado: {(error as Error).message}</p>}
      {!isLoading && !error && <>
        <div className="grid gap-4 md:grid-cols-5"><Card><CardContent className="pt-4"><DollarSign className="mb-2 h-4 w-4 text-green-600" /><p className="text-xs text-muted-foreground">Receitas</p><p className="text-xl font-bold">{money(totals.revenue)}</p></CardContent></Card><Card><CardContent className="pt-4"><DollarSign className="mb-2 h-4 w-4 text-red-600" /><p className="text-xs text-muted-foreground">Despesas</p><p className="text-xl font-bold">{money(totals.expenses)}</p></CardContent></Card><Card><CardContent className="pt-4"><Users className="mb-2 h-4 w-4 text-blue-600" /><p className="text-xs text-muted-foreground">Pedidos</p><p className="text-xl font-bold">{totals.orders}</p></CardContent></Card><Card><CardContent className="pt-4"><Truck className="mb-2 h-4 w-4 text-orange-600" /><p className="text-xs text-muted-foreground">Entregas</p><p className="text-xl font-bold">{totals.deliveries}</p></CardContent></Card><Card><CardContent className="pt-4"><DollarSign className="mb-2 h-4 w-4 text-cyan-600" /><p className="text-xs text-muted-foreground">Ticket médio</p><p className="text-xl font-bold">{money(averageTicket)}</p></CardContent></Card></div>
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b text-left"><th className="p-2">Empresa</th><th className="p-2">Receitas</th><th className="p-2">Despesas</th><th className="p-2">Saldo</th><th className="p-2">Pedidos</th><th className="p-2">Entregas</th></tr></thead><tbody>{rows.map(row => <tr key={row.companyId} className="border-b"><td className="p-2 font-medium">{row.companyName}</td><td className="p-2 text-green-700">{money(row.revenue)}</td><td className="p-2 text-red-700">{money(row.expenses)}</td><td className="p-2">{money(row.revenue - row.expenses)}</td><td className="p-2">{row.orders}</td><td className="p-2">{row.deliveries}</td></tr>)}</tbody></table></div>
      </>}
    </CardContent>
  </Card>;
}
