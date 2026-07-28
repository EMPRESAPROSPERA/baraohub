/**
 * FinanceiroContas Component
 * Displays three account views:
 * - Contas a Receber (A/R - Accounts Receivable)
 * - Contas a Pagar (A/P - Accounts Payable)
 * - Contas Pagas (Paid Accounts)
 */

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Button } from '@/core/ui/library/button';
import { TrendingUp, TrendingDown, DollarSign, CheckCircle2 } from 'lucide-react';
import { formatCurrency, formatISODate } from '../utils/finance-formatting';
import type { CashEntry } from '../types/finance';

interface FinanceiroContasProps {
  cashEntries: CashEntry[];
  companyName?: string;
  onSettle: (id: string) => void;
  isSettling: boolean;
}

/** Título principal: prioriza o "account" (ex.: "Venda - Orçamento #ORC-...") */
function entryTitle(entry: CashEntry) {
  const account = (entry.account ?? '').trim();
  const description = (entry.description ?? '').trim();
  return account || description || 'Lançamento sem descrição';
}

/** Linha secundária: mostra a descrição quando ela é diferente do título */
function entrySubtitle(entry: CashEntry) {
  const title = entryTitle(entry);
  const description = (entry.description ?? '').trim();
  return description && description !== title ? description : null;
}

export function FinanceiroContas({
  cashEntries,
  companyName,
  onSettle,
  isSettling
}: FinanceiroContasProps) {
  // Filter entries
  const contasAReceber = cashEntries.filter(
    e => (e.type === 'in' || e.type === 'receita') && e.status === 'pendente'
  );

  const contasAPagar = cashEntries.filter(
    e => (e.type === 'out' || e.type === 'despesa') && e.status === 'pendente'
  );

  const contasPagas = cashEntries.filter(e => e.status === 'pago');

  return (
    <div className="grid md:grid-cols-3 gap-6">
      {/* Contas a Receber */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-green-600" />
            Contas a Receber
          </CardTitle>
          <CardDescription>Valores pendentes de clientes - {companyName}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {contasAReceber.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                Nenhuma conta a receber pendente
              </p>
            ) : (
              contasAReceber.map(entry => (
                <div
                  key={entry.id}
                  className="flex justify-between items-center p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{entryTitle(entry)}</p>
                    {entrySubtitle(entry) && (
                      <p className="text-xs text-muted-foreground truncate">
                        {entrySubtitle(entry)}
                      </p>
                    )}
                    <p className="text-sm text-muted-foreground">
                      {entry.payment_date
                        ? `Venc: ${formatISODate(entry.payment_date)}`
                        : `Lançado em: ${formatISODate(entry.date)}`}
                      {entry.document_number ? ` · Doc: ${entry.document_number}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="font-bold text-green-600">
                      {formatCurrency(parseFloat(entry.amount.toString()))}
                    </p>
                    <Button
                      size="sm"
                      variant="default"
                      className="bg-green-600 hover:bg-green-700"
                      onClick={() => onSettle(entry.id)}
                      disabled={isSettling}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Contas a Pagar */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingDown className="h-5 w-5 text-red-600" />
            Contas a Pagar
          </CardTitle>
          <CardDescription>Valores pendentes para fornecedores - {companyName}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {contasAPagar.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                Nenhuma conta a pagar pendente
              </p>
            ) : (
              contasAPagar.map(entry => (
                <div
                  key={entry.id}
                  className="flex justify-between items-center p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{entryTitle(entry)}</p>
                    {entrySubtitle(entry) && (
                      <p className="text-xs text-muted-foreground truncate">
                        {entrySubtitle(entry)}
                      </p>
                    )}
                    <p className="text-sm text-muted-foreground">
                      {entry.payment_date
                        ? `Venc: ${formatISODate(entry.payment_date)}`
                        : `Lançado em: ${formatISODate(entry.date)}`}
                      {entry.document_number ? ` · Doc: ${entry.document_number}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="font-bold text-red-600">
                      {formatCurrency(parseFloat(entry.amount.toString()))}
                    </p>
                    <Button
                      size="sm"
                      variant="default"
                      className="bg-green-600 hover:bg-green-700"
                      onClick={() => onSettle(entry.id)}
                      disabled={isSettling}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Contas Pagas */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-primary" />
            Contas Pagas
          </CardTitle>
          <CardDescription>Valores já quitados - {companyName}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {contasPagas.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                Nenhuma conta paga registrada
              </p>
            ) : (
              contasPagas
                .slice(0, 5)
                .map(entry => (
                  <div
                    key={entry.id}
                    className="flex justify-between items-center p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-medium truncate">{entryTitle(entry)}</p>
                      {entrySubtitle(entry) && (
                        <p className="text-xs text-muted-foreground truncate">
                          {entrySubtitle(entry)}
                        </p>
                      )}
                      <p className="text-sm text-muted-foreground">
                        Pago em:{' '}
                        {entry.payment_date
                          ? formatISODate(entry.payment_date)
                          : formatISODate(entry.date)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p
                        className={`font-bold ${
                          entry.type === 'in' || entry.type === 'receita'
                            ? 'text-green-600'
                            : 'text-red-600'
                        }`}
                      >
                        {formatCurrency(parseFloat(entry.amount.toString()))}
                      </p>
                    </div>
                  </div>
                ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
