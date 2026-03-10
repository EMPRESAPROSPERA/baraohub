/**
 * FinanceiroDashboard Component
 * Displays financial KPI cards (Saldo Atual, Receitas, Despesas, Contas Vencidas)
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { AlertCircle, DollarSign, TrendingDown, TrendingUp } from 'lucide-react';
import { formatCurrency, calculateFinancialTotals, calculateOverdueAccounts } from '../utils/finance-formatting';
import type { CashEntry } from '../types/finance';

interface FinanceiroDashboardProps {
  cashEntries: CashEntry[];
  companyName?: string;
}

export function FinanceiroDashboard({ cashEntries, companyName }: FinanceiroDashboardProps) {
  const totals = calculateFinancialTotals(cashEntries);
  const contasVencidas = calculateOverdueAccounts(cashEntries);

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      {/* Saldo Atual Card */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Saldo Atual</CardTitle>
          <DollarSign className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div
            className={`text-2xl font-bold ${totals.saldo >= 0 ? 'text-green-600' : 'text-red-600'}`}
          >
            {formatCurrency(totals.saldo)}
          </div>
          <p className="text-xs text-muted-foreground">
            {cashEntries.length > 0
              ? `${cashEntries.length} movimentações`
              : 'Nenhum movimento registrado'}
          </p>
        </CardContent>
      </Card>

      {/* Receitas Card */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Receitas</CardTitle>
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-600">{formatCurrency(totals.receitas)}</div>
          <p className="text-xs text-muted-foreground">
            {totals.receitas > 0 ? 'Entradas registradas' : 'Nenhuma receita registrada'}
          </p>
        </CardContent>
      </Card>

      {/* Despesas Card */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Despesas</CardTitle>
          <TrendingDown className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-red-600">{formatCurrency(totals.despesas)}</div>
          <p className="text-xs text-muted-foreground">
            {totals.despesas > 0 ? 'Saídas registradas' : 'Nenhuma despesa registrada'}
          </p>
        </CardContent>
      </Card>

      {/* Contas Vencidas Card */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Contas Vencidas</CardTitle>
          <AlertCircle className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-red-600">{formatCurrency(contasVencidas)}</div>
          <p className="text-xs text-muted-foreground">
            {contasVencidas > 0 ? 'Valores em atraso' : 'Nenhuma conta vencida'}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
