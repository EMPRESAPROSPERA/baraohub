import { useMemo, useState } from 'react';
import { AlertTriangle, Building2, CalendarCheck2, CheckCircle2, PackageSearch, RefreshCcw, Search } from 'lucide-react';
import { NoCompanyAccess } from '@/core/ui/components/NoCompanyAccess';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Input } from '@/core/ui/library/input';
import { Progress } from '@/core/ui/library/progress';
import { Skeleton } from '@/core/ui/library/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/core/ui/library/tabs';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { isMoveisCompanyCode } from '@/core/constants/companies';
import { RequirementDetailSheet } from '../components/RequirementDetailSheet';
import { useMoveisFulfillment } from '../hooks/useMoveisFulfillment';
import type { FulfillmentRequirement, FulfillmentView } from '../types';
import { calculateFulfillmentRisks, calculateOrderReadiness, groupFulfillmentRows, isDueToday, isRequirementReady } from '../utils/fulfillment';

const TYPE_LABEL = {
  stock: 'Pronta entrega',
  internal_production: 'Produção interna',
  supplier_order: 'Encomenda',
};

const STATUS_LABEL: Record<string, string> = {
  pending: 'Pendente', waiting_stock: 'Aguardando estoque', quoted: 'Em cotação', ordered: 'Pedido realizado', in_production: 'Em produção',
  partially_received: 'Recebido parcial', received: 'Recebido', inspection_pending: 'Em inspeção', ready: 'Pronto', blocked: 'Bloqueado', cancelled: 'Cancelado',
};

function formatDate(date: string | null) {
  if (!date) return 'Sem previsão';
  return new Date(`${date.slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR');
}

export default function EncomendasMoveis() {
  const { data: company, isAdmin } = useCompanyScope();
  const companyId = company.companyId || '';
  const query = useMoveisFulfillment(companyId);
  const [view, setView] = useState<FulfillmentView>('today');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<FulfillmentRequirement | null>(null);

  const allRows = useMemo(() => query.data || [], [query.data]);
  const allAllocations = useMemo(() => query.allocations.data || [], [query.allocations.data]);
  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('pt-BR');
    return allRows.filter((row) => {
      if (view === 'today' && !isDueToday(row)) return false;
      if (!term) return true;
      return [row.orderNumber, row.customerName, row.itemDescription, ...row.supplierNames]
        .some((value) => value.toLocaleLowerCase('pt-BR').includes(term));
    });
  }, [allRows, search, view]);

  const orders = useMemo(() => {
    const result = new Map<string, FulfillmentRequirement[]>();
    allRows.forEach((row) => result.set(row.orderId, [...(result.get(row.orderId) || []), row]));
    return result;
  }, [allRows]);

  const kpis = useMemo(() => ({
    today: allRows.filter((row) => isDueToday(row)).length,
    critical: allRows.filter((row) => calculateFulfillmentRisks(row).some((risk) => risk.severity === 'critical')).length,
    missingSupplier: allRows.filter((row) => calculateFulfillmentRisks(row).some((risk) => risk.code === 'missing_supplier')).length,
    readyOrders: [...orders.values()].filter((rows) => calculateOrderReadiness(rows).ready).length,
  }), [allRows, orders]);

  if (!isMoveisCompanyCode(company.companyCode)) return <NoCompanyAccess />;

  return (
    <div className="h-full overflow-y-auto bg-muted/10">
      <div className="mx-auto max-w-[1600px] space-y-5 p-4 md:p-6">
        <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div><h2 className="text-2xl font-semibold tracking-tight">Torre de Encomendas</h2><p className="text-sm text-muted-foreground">Acompanhamento diário por item, pedido e fornecedor.</p></div>
          <Button variant="outline" onClick={() => query.refetch()} disabled={query.isFetching}><RefreshCcw className={`mr-2 h-4 w-4 ${query.isFetching ? 'animate-spin' : ''}`} />Atualizar</Button>
        </header>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { title: 'Para hoje', value: kpis.today, icon: CalendarCheck2, tone: 'text-blue-600' },
            { title: 'Alertas críticos', value: kpis.critical, icon: AlertTriangle, tone: 'text-red-600' },
            { title: 'Sem fornecedor', value: kpis.missingSupplier, icon: Building2, tone: 'text-amber-600' },
            { title: 'Pedidos prontos', value: kpis.readyOrders, icon: CheckCircle2, tone: 'text-emerald-600' },
          ].map((kpi) => (
            <Card key={kpi.title}><CardContent className="flex items-center justify-between p-5"><div><p className="text-sm text-muted-foreground">{kpi.title}</p><p className="mt-1 text-3xl font-semibold">{kpi.value}</p></div><kpi.icon className={`h-7 w-7 ${kpi.tone}`} /></CardContent></Card>
          ))}
        </section>

        <Card>
          <CardHeader className="space-y-4 pb-3">
            <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
              <CardTitle className="flex items-center gap-2"><PackageSearch className="h-5 w-5" /> Necessidades abertas</CardTitle>
              <div className="relative w-full lg:w-80"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pl-9" placeholder="Pedido, cliente, item ou fornecedor" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
            </div>
            <Tabs value={view} onValueChange={(value) => setView(value as FulfillmentView)}>
              <TabsList><TabsTrigger value="today">Hoje</TabsTrigger><TabsTrigger value="order">Por pedido</TabsTrigger><TabsTrigger value="supplier">Por fornecedor</TabsTrigger></TabsList>
            </Tabs>
          </CardHeader>
          <CardContent className="space-y-4">
            {(query.isLoading || (view === 'supplier' && query.allocations.isLoading)) && <div className="space-y-3">{[1, 2, 3].map((item) => <Skeleton key={item} className="h-28 w-full" />)}</div>}
            {(query.isError || (view === 'supplier' && query.allocations.isError)) && <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{query.error instanceof Error ? query.error.message : query.allocations.error instanceof Error ? query.allocations.error.message : 'Falha ao carregar encomendas.'}</div>}
            {!query.isLoading && !query.isError && !(view === 'supplier' && query.allocations.isLoading) && filtered.length === 0 && <div className="py-14 text-center"><CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-emerald-500" /><p className="font-medium">Nenhuma pendência nesta visão</p><p className="text-sm text-muted-foreground">A operação está em dia com os filtros atuais.</p></div>}
            {!(view === 'supplier' && (query.allocations.isLoading || query.allocations.isError)) && groupFulfillmentRows(filtered, view, allAllocations).map(([group, entries]) => {
              const readiness = calculateOrderReadiness(entries.map((entry) => entry.requirement));
              return (
                <div key={group} className="overflow-hidden rounded-xl border">
                  <div className="flex flex-col justify-between gap-2 bg-muted/40 px-4 py-3 sm:flex-row sm:items-center">
                    <div><p className="font-semibold">{group}</p><p className="text-xs text-muted-foreground">{entries.length} {view === 'supplier' ? 'alocação(ões)' : 'necessidade(s)'}</p></div>
                    {view !== 'supplier' && <div className="flex min-w-48 items-center gap-3"><Progress value={readiness.percentage} className="h-2" /><span className="text-xs font-medium">{readiness.percentage}%</span></div>}
                  </div>
                  <div className="divide-y">
                    {entries.map(({ allocation, renderKey, requirement: row }) => {
                      const risks = calculateFulfillmentRisks(row);
                      return (
                        <button key={renderKey} type="button" className="grid w-full gap-3 p-4 text-left transition-colors hover:bg-muted/30 lg:grid-cols-[minmax(240px,1.5fr)_minmax(150px,1fr)_160px_minmax(230px,1fr)] lg:items-center" onClick={() => setSelected(row)}>
                          <div><div className="flex flex-wrap items-center gap-2"><p className="font-medium">{row.itemDescription}</p><Badge variant="outline">{TYPE_LABEL[row.requirementType]}</Badge></div><p className="mt-1 text-xs text-muted-foreground">Qtd. {row.quantityReceived}/{row.quantityRequired} · {STATUS_LABEL[row.status] || row.status}</p></div>
                          <div className="text-sm"><p>{allocation?.supplierName || row.supplierNames.join(', ') || row.ownerName || 'Não definido'}</p><p className="text-xs text-muted-foreground">{allocation ? `Alocado ${allocation.quantityAllocated} · recebido ${allocation.quantityReceived}` : 'Responsável / fornecedor'}</p></div>
                          <div className="text-sm"><p>{formatDate(row.expectedDate || row.promisedDate)}</p><p className="text-xs text-muted-foreground">Previsão</p></div>
                          <div className="flex flex-wrap gap-1.5">{isRequirementReady(row) ? <Badge className="bg-emerald-600">Pronto</Badge> : risks.length ? risks.map((risk) => <Badge key={risk.code} variant={risk.severity === 'critical' ? 'destructive' : 'secondary'}>{risk.label}</Badge>) : <Badge variant="secondary">Em andamento</Badge>}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      <RequirementDetailSheet requirement={selected} open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)} isAdmin={isAdmin || company.role === 'superadmin'} mutations={query} />
    </div>
  );
}
