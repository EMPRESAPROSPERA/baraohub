import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, Calendar, DollarSign, Target, TrendingDown, TrendingUp } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { getColorValue } from "@/modules/comercial/crm/utils/colorMappings";
import { format, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";

interface DashboardGerencialProps {
  companyId: string;
  companyName?: string;
  sisterCompanyIds?: string[];
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

export const DashboardGerencial = ({ companyId, companyName, sisterCompanyIds }: DashboardGerencialProps) => {
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  // Query para dados do dashboard (flat select + lookup local de categoria/centro de custo)
  const { data: cashEntries = [] } = useQuery({
    queryKey: ['dashboard-cash-entries', companyId, sisterCompanyIds],
    queryFn: async () => {
      const ids = sisterCompanyIds && sisterCompanyIds.length > 0 ? sisterCompanyIds : [companyId];
      const { data, error } = await supabase
        .from('vw_mod_finance_transactions')
        .select('*')
        .in('hub_company_id', ids)
        .order('date', { ascending: false });
      if (error) throw error;

      const rows = (data ?? []) as any[];
      const chartIds = Array.from(new Set(rows.map(r => r.chart_account_id).filter(Boolean)));
      const ccIds = Array.from(new Set(rows.map(r => r.cost_center_id).filter(Boolean)));

      const chartById = new Map<string, { name: string; type?: string }>();
      const ccById = new Map<string, { name: string }>();

      if (chartIds.length > 0) {
        const { data: charts } = await supabase
          .from('vw_mod_finance_chart_of_accounts')
          .select('id, name, type')
          .in('id', chartIds);
        (charts ?? []).forEach((c: any) => chartById.set(c.id, { name: c.name, type: c.type }));
      }
      if (ccIds.length > 0) {
        const { data: ccs } = await supabase
          .from('vw_mod_finance_cost_centers')
          .select('id, name')
          .in('id', ccIds);
        (ccs ?? []).forEach((c: any) => ccById.set(c.id, { name: c.name }));
      }

      return rows.map(r => ({
        ...r,
        chart_of_accounts: r.chart_account_id ? chartById.get(r.chart_account_id) : undefined,
        cost_centers: r.cost_center_id ? ccById.get(r.cost_center_id) : undefined,
      }));
    },
    enabled: !!companyId
  });

  // Filtro de mês (formato yyyy-MM). Default = mês corrente.
  const [selectedMonth, setSelectedMonth] = useState<string>(format(new Date(), 'yyyy-MM'));

  const monthOptions = useMemo(() => {
    const opts: { value: string; label: string }[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const d = subMonths(new Date(), i);
      const value = format(d, 'yyyy-MM');
      if (seen.has(value)) continue;
      seen.add(value);
      opts.push({ value, label: format(d, "MMMM 'de' yyyy", { locale: ptBR }) });
    }
    if (selectedMonth && !seen.has(selectedMonth)) {
      const [y, m] = selectedMonth.split('-').map(Number);
      if (y && m) {
        const d = new Date(y, m - 1, 1);
        seen.add(selectedMonth);
        opts.push({ value: selectedMonth, label: format(d, "MMMM 'de' yyyy", { locale: ptBR }) });
      }
    }
    return opts.sort((a, b) => (a.value < b.value ? 1 : -1));
  }, [selectedMonth]);

  // Calcular métricas com base no mês selecionado
  const [selYear, selMonth] = selectedMonth.split('-').map(Number);
  const currentMonth = (selMonth ?? new Date().getMonth() + 1) - 1;
  const currentYear = selYear ?? new Date().getFullYear();

  const currentMonthEntries = cashEntries.filter(entry => {
    const entryDate = new Date(entry.date);
    return entryDate.getMonth() === currentMonth && entryDate.getFullYear() === currentYear;
  });

  const previousMonthEntries = cashEntries.filter(entry => {
    const entryDate = new Date(entry.date);
    const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
    return entryDate.getMonth() === prevMonth && entryDate.getFullYear() === prevYear;
  });

  const calculateTotals = (entries: typeof cashEntries) => {
    return entries.reduce((acc, entry) => {
      const amount = parseFloat(entry.amount.toString());
      // Suportar ambos os formatos: in/out e receita/despesa
      if (entry.type === 'in' || entry.type === 'receita') {
        acc.receitas += amount;
      } else if (entry.type === 'out' || entry.type === 'despesa') {
        acc.despesas += amount;
      }
      return acc;
    }, { receitas: 0, despesas: 0 });
  };

  const currentTotals = calculateTotals(currentMonthEntries);
  const previousTotals = calculateTotals(previousMonthEntries);
  
  const receitasGrowth = previousTotals.receitas > 0 
    ? ((currentTotals.receitas - previousTotals.receitas) / previousTotals.receitas) * 100 
    : 0;
  
  const despesasGrowth = previousTotals.despesas > 0 
    ? ((currentTotals.despesas - previousTotals.despesas) / previousTotals.despesas) * 100 
    : 0;

  // Dados para gráfico mensal (últimos 6 meses ancorados no mês selecionado)
  const monthlyData = Array.from({ length: 6 }, (_, i) => {
    const date = new Date(currentYear, currentMonth, 1);
    date.setMonth(date.getMonth() - (5 - i));
    const month = date.getMonth();
    const year = date.getFullYear();

    const monthEntries = cashEntries.filter(entry => {
      const entryDate = new Date(entry.date);
      return entryDate.getMonth() === month && entryDate.getFullYear() === year;
    });

    const totals = calculateTotals(monthEntries);

    return {
      name: date.toLocaleDateString('pt-BR', { month: 'short' }),
      receitas: totals.receitas,
      despesas: totals.despesas,
      saldo: totals.receitas - totals.despesas
    };
  });

  // Dados por categoria
  const categoryData = cashEntries
    .filter(entry => entry.chart_of_accounts?.name) // Fallback to name if type is null
    .reduce((acc, entry) => {
      const category = entry.chart_of_accounts.type || entry.chart_of_accounts.name; // Use type or name as category
      const amount = parseFloat(entry.amount.toString());
      
      if (!acc[category]) {
        acc[category] = 0;
      }
      acc[category] += amount;
      return acc;
    }, {} as Record<string, number>);

  const pieData = Object.entries(categoryData).map(([name, value]) => ({ name, value }));

  // Dados por centro de custo
  const costCenterData = cashEntries
    .filter(entry => entry.cost_centers?.name && (entry.type === 'out' || entry.type === 'despesa'))
    .reduce((acc, entry) => {
      const centerName = entry.cost_centers.name;
      const amount = parseFloat(entry.amount.toString());
      
      if (!acc[centerName]) {
        acc[centerName] = 0;
      }
      acc[centerName] += amount;
      return acc;
    }, {} as Record<string, number>);

  const costCenterChartData = Object.entries(costCenterData)
    .map(([name, value]) => ({ name, value: value as number }))
    .sort((a, b) => (b.value as number) - (a.value as number))
    .slice(0, 8);

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Dashboard Gerencial</h2>
          <p className="text-muted-foreground">
            Visão executiva completa - {companyName}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="w-[200px] capitalize">
              <SelectValue placeholder="Selecionar mês" />
            </SelectTrigger>
            <SelectContent>
              {monthOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value} className="capitalize">
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* KPIs Principais */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Receitas do Mês</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(currentTotals.receitas)}
            </div>
            <p className="text-xs text-muted-foreground">
              <span className={receitasGrowth >= 0 ? 'text-green-600' : 'text-red-600'}>
                {receitasGrowth >= 0 ? '+' : ''}{receitasGrowth.toFixed(1)}%
              </span> vs mês anterior
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Despesas do Mês</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {formatCurrency(currentTotals.despesas)}
            </div>
            <p className="text-xs text-muted-foreground">
              <span className={despesasGrowth >= 0 ? 'text-red-600' : 'text-green-600'}>
                {despesasGrowth >= 0 ? '+' : ''}{despesasGrowth.toFixed(1)}%
              </span> vs mês anterior
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Resultado Mensal</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${(currentTotals.receitas - currentTotals.despesas) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {formatCurrency(currentTotals.receitas - currentTotals.despesas)}
            </div>
            <p className="text-xs text-muted-foreground">
              Margem: {currentTotals.receitas > 0 ? (((currentTotals.receitas - currentTotals.despesas) / currentTotals.receitas) * 100).toFixed(1) : 0}%
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Alertas</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {cashEntries.filter(e => e.status === 'pendente' && e.payment_date && new Date(e.payment_date) < new Date()).length}
            </div>
            <p className="text-xs text-muted-foreground">
              Contas vencidas
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Evolução Mensal */}
        <Card className="col-span-full">
          <CardHeader>
            <CardTitle>Evolução Financeira - Últimos 6 Meses</CardTitle>
            <CardDescription>Acompanhamento de receitas, despesas e resultado</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis tickFormatter={(value) => formatCurrency(value)} />
                <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                <Legend />
                <Area type="monotone" dataKey="receitas" stackId="1" stroke={getColorValue('--color-success')} fill={getColorValue('--color-success')} fillOpacity={0.6} name="Receitas" />
                <Area type="monotone" dataKey="despesas" stackId="2" stroke={getColorValue('--color-destructive')} fill={getColorValue('--color-destructive')} fillOpacity={0.6} name="Despesas" />
                <Line type="monotone" dataKey="saldo" stroke={getColorValue('--color-primary')} strokeWidth={3} name="Saldo" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Distribuição por Categoria */}
        <Card>
          <CardHeader>
            <CardTitle>Distribuição por Categoria</CardTitle>
            <CardDescription>Movimentações por tipo de conta</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(Number(value))} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Despesas por Centro de Custo */}
        <Card>
          <CardHeader>
            <CardTitle>Despesas por Centro de Custo</CardTitle>
            <CardDescription>Top departamentos com maior gasto</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={costCenterChartData} layout="horizontal">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" tickFormatter={(value) => formatCurrency(value)} />
                <YAxis dataKey="name" type="category" width={100} />
                <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                <Bar dataKey="value" fill={getColorValue('--color-destructive')} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};