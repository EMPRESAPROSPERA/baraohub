import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Banknote, CheckCircle2, CircleDollarSign, Clock, ReceiptText } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/core/ui/library/dialog';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { Textarea } from '@/core/ui/library/textarea';
import { useToast } from '@/core/ui/hooks/useToast';
import type { BankAccount, PaymentMethod } from '@/modules/financeiro/contas/types/finance';

type ReceivableStatus = 'pending' | 'partial' | 'paid' | 'overdue' | 'cancelled';

interface MoveisInstallment {
  id: string;
  crm_quote_id: string;
  quote_number: string | null;
  customer_name: string | null;
  installment_number: number;
  due_date: string;
  amount: number;
  received_amount: number | null;
  balance_amount: number | null;
  status: ReceivableStatus;
  payment_method_id: string | null;
}

interface MoveisReceivablesPanelProps {
  companyId: string | null;
  quoteId?: string | null;
  paymentMethods: PaymentMethod[];
  bankAccounts: BankAccount[];
  compact?: boolean;
}

const currency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

const statusLabel: Record<ReceivableStatus, string> = {
  pending: 'Pendente',
  partial: 'Parcial',
  paid: 'Quitado',
  overdue: 'Vencido',
  cancelled: 'Cancelado',
};

const statusVariant = (status: ReceivableStatus) => {
  if (status === 'paid') return 'default';
  if (status === 'partial') return 'secondary';
  if (status === 'overdue' || status === 'cancelled') return 'destructive';
  return 'outline';
};

export function MoveisReceivablesPanel({
  companyId,
  quoteId,
  paymentMethods,
  bankAccounts,
  compact = false,
}: MoveisReceivablesPanelProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedInstallment, setSelectedInstallment] = useState<MoveisInstallment | null>(null);
  const [amount, setAmount] = useState('');
  const [paymentMethodId, setPaymentMethodId] = useState('');
  const [bankAccountId, setBankAccountId] = useState('none');
  const [paidAt, setPaidAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');

  const queryKey = ['moveis-receivables', companyId, quoteId || 'all'];

  const { data: installments = [], isLoading } = useQuery({
    queryKey,
    enabled: !!companyId,
    queryFn: async () => {
      let query = supabase
        .from('vw_mod_finance_installments')
        .select('*')
        .eq('hub_company_id', companyId)
        .not('crm_quote_id', 'is', null)
        .order('due_date', { ascending: true });

      if (quoteId) {
        query = query.eq('crm_quote_id', quoteId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as MoveisInstallment[];
    },
    staleTime: 15_000,
    refetchOnWindowFocus: true,
  });

  const totals = useMemo(() => {
    return installments.reduce(
      (acc, item) => {
        const total = Number(item.amount || 0);
        const paid = Number(item.received_amount || 0);
        acc.total += total;
        acc.paid += paid;
        acc.balance += Math.max(total - paid, 0);
        return acc;
      },
      { total: 0, paid: 0, balance: 0 },
    );
  }, [installments]);

  const generateMutation = useMutation({
    mutationFn: async () => {
      if (!quoteId) throw new Error('Orçamento não informado');
      const { data, error } = await supabase.rpc('create_moveis_installments_from_quote', {
        p_quote_id: quoteId,
      });
      if (error) throw error;
      const result = data as { success?: boolean; error?: string; created?: number };
      if (result && result.success === false) {
        throw new Error(result.error || 'Falha ao gerar parcelas');
      }
      return result;
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey });
      toast({
        title: 'Parcelas geradas',
        description: `${result?.created || 0} parcela(s) preparada(s) para recebimento.`,
      });
    },
    onError: (error: Error) => {
      toast({ title: 'Erro ao gerar parcelas', description: error.message, variant: 'destructive' });
    },
  });

  const paymentMutation = useMutation({
    mutationFn: async () => {
      if (!selectedInstallment) throw new Error('Parcela não selecionada');
      const numericAmount = Number(amount.replace(/\./g, '').replace(',', '.'));
      const { data, error } = await supabase.rpc('register_moveis_installment_payment', {
        p_installment_id: selectedInstallment.id,
        p_amount: numericAmount,
        p_payment_method_id: paymentMethodId || null,
        p_bank_account_id: bankAccountId === 'none' ? null : bankAccountId,
        p_paid_at: paidAt,
        p_notes: notes || null,
      });
      if (error) throw error;
      const result = data as { success?: boolean; error?: string; balance?: number };
      if (result && result.success === false) {
        throw new Error(result.error || 'Falha ao registrar pagamento');
      }
      return result;
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ['cash-entries', companyId] });
      queryClient.invalidateQueries({ queryKey: ['finance-transactions'] });
      setSelectedInstallment(null);
      setAmount('');
      setPaymentMethodId('');
      setBankAccountId('none');
      setNotes('');
      toast({
        title: 'Pagamento registrado',
        description: `Saldo atualizado: ${currency.format(Number(result?.balance || 0))}`,
      });
    },
    onError: (error: Error) => {
      toast({ title: 'Erro ao registrar pagamento', description: error.message, variant: 'destructive' });
    },
  });

  const openPaymentDialog = (installment: MoveisInstallment) => {
    const balance = Math.max(Number(installment.amount || 0) - Number(installment.received_amount || 0), 0);
    setSelectedInstallment(installment);
    setAmount(balance.toFixed(2).replace('.', ','));
    setPaymentMethodId(installment.payment_method_id || '');
    setBankAccountId('none');
    setPaidAt(new Date().toISOString().slice(0, 10));
    setNotes('');
  };

  const headerTitle = quoteId ? 'Financeiro do Pedido' : 'Contas a Receber';

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        <Card className="rounded-lg">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <ReceiptText className="h-4 w-4" />
              Total
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">{currency.format(totals.total)}</CardContent>
        </Card>
        <Card className="rounded-lg">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Recebido
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-emerald-600">{currency.format(totals.paid)}</CardContent>
        </Card>
        <Card className="rounded-lg">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Saldo
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-amber-600">{currency.format(totals.balance)}</CardContent>
        </Card>
      </div>

      <Card className="rounded-lg">
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle className="text-base flex items-center gap-2">
            <CircleDollarSign className="h-5 w-5" />
            {headerTitle}
          </CardTitle>
          {quoteId && installments.length === 0 && (
            <Button size="sm" onClick={() => generateMutation.mutate()} disabled={generateMutation.isPending}>
              Gerar parcelas
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-8 text-center text-sm text-muted-foreground">Carregando recebimentos...</div>
          ) : installments.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Nenhuma parcela encontrada.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    {!compact && <th className="py-2 pr-3 font-medium">Cliente</th>}
                    {!compact && <th className="py-2 pr-3 font-medium">Orçamento</th>}
                    <th className="py-2 pr-3 font-medium">Parcela</th>
                    <th className="py-2 pr-3 font-medium">Vencimento</th>
                    <th className="py-2 pr-3 font-medium text-right">Valor</th>
                    <th className="py-2 pr-3 font-medium text-right">Recebido</th>
                    <th className="py-2 pr-3 font-medium text-right">Saldo</th>
                    <th className="py-2 pr-3 font-medium">Status</th>
                    <th className="py-2 text-right font-medium">Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {installments.map((item) => {
                    const balance = Math.max(Number(item.amount || 0) - Number(item.received_amount || 0), 0);
                    return (
                      <tr key={item.id} className="border-b last:border-0">
                        {!compact && <td className="py-3 pr-3 font-medium">{item.customer_name || '-'}</td>}
                        {!compact && <td className="py-3 pr-3">{item.quote_number || '-'}</td>}
                        <td className="py-3 pr-3">{item.installment_number}</td>
                        <td className="py-3 pr-3">
                          {item.due_date ? format(new Date(`${item.due_date}T00:00:00`), 'dd/MM/yyyy', { locale: ptBR }) : '-'}
                        </td>
                        <td className="py-3 pr-3 text-right">{currency.format(Number(item.amount || 0))}</td>
                        <td className="py-3 pr-3 text-right">{currency.format(Number(item.received_amount || 0))}</td>
                        <td className="py-3 pr-3 text-right font-semibold">{currency.format(balance)}</td>
                        <td className="py-3 pr-3">
                          <Badge variant={statusVariant(item.status)}>{statusLabel[item.status] || item.status}</Badge>
                        </td>
                        <td className="py-3 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openPaymentDialog(item)}
                            disabled={balance <= 0 || item.status === 'cancelled'}
                          >
                            Receber
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!selectedInstallment} onOpenChange={(open) => !open && setSelectedInstallment(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Registrar pagamento</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label>Valor recebido</Label>
              <Input value={amount} onChange={(event) => setAmount(event.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label>Forma de pagamento</Label>
              <Select value={paymentMethodId} onValueChange={setPaymentMethodId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {paymentMethods.map((method) => (
                    <SelectItem key={method.id} value={method.id}>
                      {method.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Conta bancária</Label>
              <Select value={bankAccountId} onValueChange={setBankAccountId}>
                <SelectTrigger>
                  <SelectValue placeholder="Opcional" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem conta vinculada</SelectItem>
                  {bankAccounts.map((account) => (
                    <SelectItem key={account.id} value={account.id}>
                      {account.bank_name} {account.account_number ? `- ${account.account_number}` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Data do pagamento</Label>
              <Input type="date" value={paidAt} onChange={(event) => setPaidAt(event.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label>Observação</Label>
              <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} />
            </div>
            <Button
              onClick={() => paymentMutation.mutate()}
              disabled={paymentMutation.isPending || !amount || !paymentMethodId}
              className="gap-2"
            >
              <Banknote className="h-4 w-4" />
              Confirmar recebimento
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
