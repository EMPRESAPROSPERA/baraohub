/**
 * Painel de auditoria de lançamentos duplicados.
 *
 * Agrupa lançamentos da empresa por (data + valor + descrição normalizada) e
 * lista os grupos com mais de um registro. O usuário revisa cada grupo e pode
 * excluir manualmente as cópias excedentes — o registro mais antigo é sempre
 * mantido como "original" e nunca é pré-selecionado para exclusão.
 *
 * Não há exclusão automática: toda remoção é confirmada pelo usuário.
 */
import { useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Button } from '@/core/ui/library/button';
import { Badge } from '@/core/ui/library/badge';
import { Checkbox } from '@/core/ui/library/checkbox';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/core/ui/library/alert-dialog';
import { useToast } from '@/core/ui/hooks/useToast';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle, Copy, RefreshCw, Trash2 } from 'lucide-react';

interface DuplicateEntriesReviewProps {
  companyId: string;
}

interface EntryRow {
  id: string;
  date: string;
  amount: number;
  type: string;
  description: string | null;
  source_ref: string | null;
  document_number: string | null;
  chart_account_name: string | null;
  created_at: string | null;
}

const normalizeDesc = (s: string | null) =>
  (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function DuplicateEntriesReview({ companyId }: DuplicateEntriesReviewProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const today = new Date();
  const defaultFrom = new Date(today.getFullYear(), today.getMonth() - 6, 1)
    .toISOString()
    .slice(0, 10);

  const [dateFrom, setDateFrom] = useState(defaultFrom);
  const [dateTo, setDateTo] = useState(today.toISOString().slice(0, 10));
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { data: entries = [], isLoading, refetch, isFetching } = useQuery({
    queryKey: ['finance-duplicates', companyId, dateFrom, dateTo],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_mod_finance_transactions')
        .select('id, date, amount, type, description, source_ref, document_number, chart_account_name, created_at')
        .eq('hub_company_id', companyId)
        .gte('date', dateFrom)
        .lte('date', dateTo)
        .order('date', { ascending: false })
        .limit(5000);
      if (error) throw error;
      return (data || []) as EntryRow[];
    },
    enabled: !!companyId,
  });

  const groups = useMemo(() => {
    const map = new Map<string, EntryRow[]>();
    entries.forEach((e) => {
      const key = `${String(e.date).slice(0, 10)}|${Math.abs(Number(e.amount) || 0).toFixed(2)}|${normalizeDesc(
        e.description
      )}`;
      const list = map.get(key) || [];
      list.push(e);
      map.set(key, list);
    });
    return Array.from(map.entries())
      .filter(([, list]) => list.length > 1)
      .map(([key, list]) => ({
        key,
        items: [...list].sort((a, b) => String(a.created_at || '').localeCompare(String(b.created_at || ''))),
      }))
      .sort((a, b) => String(b.items[0].date).localeCompare(String(a.items[0].date)));
  }, [entries]);

  const surplus = groups.reduce((acc, g) => acc + g.items.length - 1, 0);

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const selectAllSurplus = () => {
    const next = new Set<string>();
    groups.forEach((g) => g.items.slice(1).forEach((i) => next.add(i.id)));
    setSelected(next);
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const ids = Array.from(selected);
      const { error } = await supabase.from('vw_mod_finance_transactions').delete().in('id', ids);
      if (error) throw error;
      toast({ title: 'Duplicatas removidas', description: `${ids.length} lançamento(s) excluído(s).` });
      setSelected(new Set());
      await refetch();
      queryClient.invalidateQueries({ queryKey: ['finance-data', companyId] });
      queryClient.invalidateQueries({ queryKey: ['transactions', companyId] });
    } catch (err: any) {
      console.error('[DuplicateEntriesReview] erro ao excluir:', err);
      toast({ title: 'Erro ao excluir', description: err.message, variant: 'destructive' });
    } finally {
      setDeleting(false);
      setConfirmOpen(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Copy className="h-5 w-5" />
          Auditoria de Duplicatas
        </CardTitle>
        <CardDescription>
          Lançamentos com a mesma data, valor e descrição. O registro mais antigo de cada grupo é tratado como
          original — revise antes de excluir, pois algumas repetições são legítimas (tarifas, parcelas iguais).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <Label className="text-xs">De</Label>
            <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-[160px]" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Até</Label>
            <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-[160px]" />
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`h-4 w-4 mr-1 ${isFetching ? 'animate-spin' : ''}`} /> Atualizar
          </Button>
          {groups.length > 0 && (
            <>
              <Button variant="outline" size="sm" onClick={selectAllSurplus}>
                Marcar excedentes
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={selected.size === 0 || deleting}
                onClick={() => setConfirmOpen(true)}
              >
                <Trash2 className="h-4 w-4 mr-1" /> Excluir {selected.size > 0 ? `(${selected.size})` : ''}
              </Button>
            </>
          )}
        </div>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Carregando lançamentos...</p>
        ) : groups.length === 0 ? (
          <div className="flex items-center gap-2 p-4 border rounded-lg bg-muted/30 text-sm">
            <CheckCircle className="h-4 w-4 text-green-600" />
            Nenhuma duplicata encontrada no período selecionado.
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 p-3 border rounded-lg border-amber-500/40 bg-amber-500/10 text-sm">
              <AlertCircle className="h-4 w-4 text-amber-600" />
              <span>
                <strong>{groups.length}</strong> grupo(s) com repetição · <strong>{surplus}</strong> registro(s)
                excedente(s)
              </span>
            </div>

            <div className="max-h-[560px] overflow-auto space-y-3">
              {groups.map((g) => (
                <div key={g.key} className="border rounded-lg overflow-hidden">
                  <div className="flex items-center justify-between px-3 py-2 bg-muted text-sm">
                    <span className="font-medium">
                      {new Date(String(g.items[0].date).slice(0, 10) + 'T00:00:00').toLocaleDateString('pt-BR')} ·{' '}
                      {brl(Math.abs(Number(g.items[0].amount) || 0))}
                    </span>
                    <Badge variant="secondary">{g.items.length}x</Badge>
                  </div>
                  <table className="w-full text-sm">
                    <tbody>
                      {g.items.map((item, idx) => (
                        <tr key={item.id} className="border-t">
                          <td className="p-2 w-10 text-center">
                            <Checkbox checked={selected.has(item.id)} onCheckedChange={() => toggle(item.id)} />
                          </td>
                          <td className="p-2 max-w-xs truncate" title={item.description || ''}>
                            {item.description || '—'}
                          </td>
                          <td className="p-2 text-muted-foreground">{item.chart_account_name || '—'}</td>
                          <td className="p-2 font-mono text-xs text-muted-foreground max-w-[220px] truncate">
                            {item.source_ref || item.document_number || '—'}
                          </td>
                          <td className="p-2 text-right">
                            {idx === 0 ? (
                              <Badge variant="outline">Original</Badge>
                            ) : (
                              <Badge variant="outline" className="text-amber-600 border-amber-600">
                                Excedente
                              </Badge>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir {selected.size} lançamento(s)?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação remove definitivamente os lançamentos selecionados do financeiro. Confirme que os registros
              marcados são realmente cópias.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Excluindo...' : 'Excluir'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

export default DuplicateEntriesReview;
