/**
 * FinanceiroCashFlow Component
 * Displays cash flow transactions list and detailed view
 * Two-column layout: list (left) + details (right)
 */

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Button } from '@/core/ui/library/button';
import { Badge } from '@/core/ui/library/badge';
import { Input } from '@/core/ui/library/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/core/ui/library/select';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/core/ui/library/tooltip';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  DollarSign,
  Edit,
  Filter,
  MousePointerClick,
  Search,
  Trash2,
  X,
  ArrowLeftRight,
  CreditCard,
  FileText,
  Building2
} from 'lucide-react';
import {
  formatCurrency,
  formatISODate,
  getStatusBadgeVariant,
  getStatusLabel,
  getTransactionColor,
  getTransactionTypeEmoji
} from '../utils/finance-formatting';
import type { CashEntry, ChartOfAccount, CostCenter, PaymentMethod, BankAccount } from '../types/finance';

interface FinanceiroCashFlowProps {
  cashEntries: CashEntry[];
  isLoading: boolean;
  error: any;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  statusFilter: string;
  onStatusChange: (status: string) => void;
  typeFilter: string;
  onTypeChange: (type: string) => void;
  reconciliationFilter?: 'all' | 'reconciled' | 'unreconciled';
  onReconciliationChange?: (value: 'all' | 'reconciled' | 'unreconciled') => void;
  filteredEntries: CashEntry[];
  selectedTransaction: CashEntry | null;
  onSelectTransaction: (entry: CashEntry | null) => void;
  dynamicStatuses: any[];
  isLoadingStatuses: boolean;
  chartOfAccounts: ChartOfAccount[];
  costCenters: CostCenter[];
  paymentMethods: PaymentMethod[];
  bankAccounts: BankAccount[];
  onEdit: (entry: CashEntry) => void;
  onDelete: (id: string) => void;
  onSettle: (id: string) => void;
  onClearFilters: () => void;
  isSettling: boolean;
  /** Resumo de parcelas por orçamento (Móveis): quote_id -> parcelas/recebido */
  installmentSummary?: Record<string, { count: number; total: number; received: number }>;
  /** Abre a aba Recebimentos a partir de um título de venda */
  onOpenReceivables?: () => void;
}

export function FinanceiroCashFlow({
  cashEntries,
  isLoading,
  error,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusChange,
  typeFilter,
  onTypeChange,
  reconciliationFilter = 'all',
  onReconciliationChange,
  filteredEntries,
  selectedTransaction,
  onSelectTransaction,
  dynamicStatuses,
  isLoadingStatuses,
  chartOfAccounts,
  costCenters,
  paymentMethods,
  bankAccounts,
  onEdit,
  onDelete,
  onSettle,
  onClearFilters,
  isSettling,
  installmentSummary,
  onOpenReceivables
}: FinanceiroCashFlowProps) {
  const hasFilters =
    searchQuery ||
    typeFilter !== 'all' ||
    statusFilter !== 'all' ||
    reconciliationFilter !== 'all';

  return (
    <TooltipProvider delayDuration={150}>
    <div className="space-y-4">
      {/* Filters Header */}
      <Card className="border-none shadow-sm bg-muted/20">
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por descrição ou documento..."
                className="pl-9 bg-background border-muted-foreground/20"
                value={searchQuery}
                onChange={e => onSearchChange(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Select value={typeFilter} onValueChange={onTypeChange}>
                <SelectTrigger className="w-[140px] bg-background">
                  <div className="flex items-center gap-2">
                    <Filter className="h-3.5 w-3.5 text-muted-foreground" />
                    <SelectValue placeholder="Tipo" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Tipos</SelectItem>
                  <SelectItem value="in">💰 Receitas</SelectItem>
                  <SelectItem value="out">💸 Despesas</SelectItem>
                </SelectContent>
              </Select>

              <Select value={statusFilter} onValueChange={onStatusChange}>
                <SelectTrigger className="w-[140px] bg-background">
                  <div className="flex items-center gap-2">
                    <Filter className="h-3.5 w-3.5 text-muted-foreground" />
                    <SelectValue
                      placeholder={isLoadingStatuses ? 'Carregando...' : 'Status'}
                    />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos Status</SelectItem>
                  {dynamicStatuses?.map(s => (
                    <SelectItem key={s.id} value={s.code}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={reconciliationFilter}
                onValueChange={(v) => onReconciliationChange?.(v as 'all' | 'reconciled' | 'unreconciled')}
              >
                <SelectTrigger className="w-[180px] bg-background">
                  <div className="flex items-center gap-2">
                    <Filter className="h-3.5 w-3.5 text-muted-foreground" />
                    <SelectValue placeholder="Conciliação" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas conciliações</SelectItem>
                  <SelectItem value="reconciled">🟢 Com plano de contas</SelectItem>
                  <SelectItem value="unreconciled">🔴 Sem plano de contas</SelectItem>
                </SelectContent>
              </Select>

              {hasFilters && (
                <Button variant="ghost" size="sm" onClick={onClearFilters} className="text-xs h-9">
                  <X className="h-3 w-3 mr-2" />
                  Limpar
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Two-column layout: List + Details */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 min-h-[600px]">
        {/* Left Column: List */}
        <div className="md:col-span-4 lg:col-span-4 space-y-3 overflow-y-auto max-h-[700px] pr-2 scrollbar-thin scrollbar-thumb-muted">
          {/* Legenda de conciliação */}
          {!isLoading && !error && filteredEntries.length > 0 && (
            <div className="flex items-center gap-3 text-[11px] text-muted-foreground px-1 pb-1">
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="flex items-center gap-1.5 cursor-help">
                    <span className="inline-block h-2 w-2 rounded-full bg-green-500" />
                    Conciliado
                  </span>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  Lançamento conciliado — possui plano de contas atribuído.
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="flex items-center gap-1.5 cursor-help">
                    <span className="inline-block h-2 w-2 rounded-full bg-red-500" />
                    Sem plano de contas
                  </span>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  Sem plano de contas — atribua um plano para conciliar este lançamento.
                </TooltipContent>
              </Tooltip>
            </div>
          )}
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-64 border rounded-xl bg-muted/5">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-3"></div>
              <p className="text-sm text-muted-foreground font-medium">Carregando...</p>
            </div>
          ) : error ? (
            <div className="p-6 border rounded-xl bg-destructive/5 text-center">
              <AlertCircle className="h-8 w-8 mx-auto text-destructive mb-2" />
              <p className="text-sm font-semibold">Erro ao carregar</p>
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 border border-dashed rounded-xl bg-muted/5 text-center p-6">
              <DollarSign className="h-10 w-10 text-muted-foreground/30 mb-3" />
              <p className="text-sm text-muted-foreground font-medium">
                Nenhum lançamento encontrado
              </p>
              <p className="text-xs text-muted-foreground mt-1">Tente ajustar seus filtros</p>
            </div>
          ) : (
            filteredEntries.map(entry => {
              const isReconciled = Boolean(entry.chart_account_id);
              const reconciliationClass = isReconciled
                ? 'border-l-green-500 bg-green-50/40 dark:bg-green-950/10'
                : 'border-l-red-500 bg-red-50/40 dark:bg-red-950/10';
              const quoteId = entry.source_ref?.startsWith('quote_id:')
                ? entry.source_ref.slice('quote_id:'.length)
                : null;
              const installments = quoteId ? installmentSummary?.[quoteId] : undefined;
              return (
                <Card
                  key={entry.id}
                  className={`cursor-pointer transition-all border-l-4 group hover:shadow-md ${
                    selectedTransaction?.id === entry.id
                      ? 'border-primary shadow-sm bg-primary/5'
                      : reconciliationClass
                  }`}
                  onClick={() => onSelectTransaction(entry)}
                >
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-1">
                      <h4 className="font-semibold text-sm truncate flex-1 pr-2 group-hover:text-primary transition-colors">
                        {entry.description || 'Sem descrição'}
                      </h4>
                      <Badge
                        variant={getStatusBadgeVariant(entry.status)}
                        className="text-[10px] h-4 px-1"
                      >
                        {entry.status === 'pago'
                          ? 'PAGO'
                          : entry.status === 'pendente'
                            ? 'PEND'
                            : 'CANC'}
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        {formatISODate(entry.date)}
                      </div>
                      <div className={`font-bold ${getTransactionColor(entry.type, true)}`}>
                        {getTransactionTypeEmoji(entry.type)}{formatCurrency(entry.amount)}
                      </div>
                    </div>
                    {installments && (
                      <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => onOpenReceivables?.()}
                          className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50/60 px-2 py-1 text-[11px] text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-300"
                        >
                          <CreditCard className="h-3 w-3" />
                          {formatCurrency(installments.received)} de {formatCurrency(installments.total)} recebido
                          {' · '}
                          {installments.count} parcela{installments.count > 1 ? 's' : ''}
                          {onOpenReceivables ? ' — ver Recebimentos' : ''}
                        </button>
                      </div>
                    )}
                    <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Badge
                            variant="outline"
                            className={`text-[9px] h-4 px-1.5 cursor-help ${
                              isReconciled
                                ? 'border-green-500/40 text-green-700 dark:text-green-400 bg-green-500/5'
                                : 'border-red-500/40 text-red-700 dark:text-red-400 bg-red-500/5'
                            }`}
                          >
                            {isReconciled ? '● Conciliado' : '● Sem plano'}
                          </Badge>
                        </TooltipTrigger>
                        <TooltipContent side="top">
                          {isReconciled
                            ? 'Conciliado: este lançamento já tem plano de contas atribuído.'
                            : 'Sem plano de contas: edite o lançamento e atribua um plano para conciliar.'}
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        {/* Right Column: Details */}
        <div className="md:col-span-8 lg:col-span-8">
          {selectedTransaction ? (
            <Card className="h-full border-primary/10 shadow-lg border-2 overflow-hidden flex flex-col">
              {/* Color Bar */}
              <div
                className={`h-1.5 w-full ${
                  selectedTransaction.type === 'in' || selectedTransaction.type === 'receita'
                    ? 'bg-green-500'
                    : 'bg-red-500'
                }`}
              />

              {/* Header */}
              <CardHeader className="bg-muted/30 border-b pb-4">
                <div className="flex justify-between items-start gap-4">
                  <div className="min-w-0">
                    <Badge variant="outline" className="mb-2 bg-background/50">
                      {selectedTransaction.id.slice(0, 8)}...
                    </Badge>
                    <CardTitle className="text-xl sm:text-2xl font-bold truncate leading-tight">
                      {selectedTransaction.description || 'Sem descrição'}
                    </CardTitle>
                    <CardDescription className="flex items-center gap-2 mt-2 font-medium">
                      <Calendar className="h-3.5 w-3.5 text-primary" />
                      Movimentação em {formatISODate(selectedTransaction.date)}
                    </CardDescription>
                  </div>
                  <div className="flex shrink-0 gap-1.5 pt-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onEdit(selectedTransaction)}
                      className="h-8 w-8 p-0"
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 w-8 p-0 text-destructive border-destructive/20 hover:bg-destructive/5"
                      onClick={() => onDelete(selectedTransaction.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onSelectTransaction(null)}
                      className="h-8 w-8 p-0"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>

              {/* Content */}
              <CardContent className="flex-1 overflow-y-auto pt-6 space-y-6">
                {/* Values Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="p-4 rounded-xl bg-muted/20 border border-muted-foreground/10 flex flex-col gap-1">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      Valor Total
                    </span>
                    <p
                      className={`text-xl font-black ${
                        selectedTransaction.type === 'in' ||
                        selectedTransaction.type === 'receita'
                          ? 'text-green-600'
                          : 'text-red-600'
                      }`}
                    >
                      {formatCurrency(selectedTransaction.amount)}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-muted/20 border border-muted-foreground/10 flex flex-col gap-1">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      Vencimento
                    </span>
                    <p className="text-base font-bold flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-primary/70" />
                      {selectedTransaction.payment_date
                        ? formatISODate(selectedTransaction.payment_date)
                        : 'N/A'}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-muted/20 border border-muted-foreground/10 flex flex-col gap-1">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      Situação
                    </span>
                    <div>
                      <Badge
                        variant={getStatusBadgeVariant(selectedTransaction.status)}
                        className="w-full justify-center py-1 mt-1"
                      >
                        {getStatusLabel(selectedTransaction.status)}
                      </Badge>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-muted/20 border border-muted-foreground/10 flex flex-col gap-1">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      Documento
                    </span>
                    <p className="text-sm font-bold truncate mt-1">
                      {selectedTransaction.document_number || 'S/ INFO'}
                    </p>
                  </div>
                </div>

                {/* Classification Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                  {/* Left Side: Classification */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 pb-2 border-b">
                      <ArrowLeftRight className="h-4 w-4 text-primary" />
                      <h5 className="text-xs font-bold uppercase tracking-widest">
                        Classificação
                      </h5>
                    </div>
                    <div className="space-y-4">
                      <div className="flex flex-col gap-1">
                        <span className="text-xs text-muted-foreground">Plano de Contas</span>
                        <div className="p-3 rounded-lg bg-background border flex justify-between items-center group">
                          <span className="text-sm font-semibold">
                            {chartOfAccounts.find(
                              c => c.id === selectedTransaction.chart_account_id
                            )?.name || 'N/A'}
                          </span>
                          <Badge variant="outline" className="text-[10px] font-mono">
                            {chartOfAccounts.find(
                              c => c.id === selectedTransaction.chart_account_id
                            )?.code}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="text-xs text-muted-foreground">Centro de Custo</span>
                        <div className="p-3 rounded-lg bg-background border">
                          <span className="text-sm font-semibold">
                            {costCenters.find(
                              c => c.id === selectedTransaction.cost_center_id
                            )?.name || 'N/A'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Side: Payment */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 pb-2 border-b">
                      <CreditCard className="h-4 w-4 text-primary" />
                      <h5 className="text-xs font-bold uppercase tracking-widest">
                        Liquidamento
                      </h5>
                    </div>
                    <div className="space-y-4">
                      <div className="flex flex-col gap-1">
                        <span className="text-xs text-muted-foreground">
                          Forma de Pagamento
                        </span>
                        <div className="p-3 rounded-lg bg-background border">
                          <span className="text-sm font-semibold">
                            {paymentMethods.find(
                              p => p.id === selectedTransaction.payment_method_id
                            )?.name || 'N/A'}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="text-xs text-muted-foreground">
                          Conta de Origem/Destino
                        </span>
                        <div className="p-3 rounded-lg bg-background border flex items-center gap-2">
                          <Building2 className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm font-semibold">
                            {bankAccounts.find(
                              b => b.id === selectedTransaction.bank_account_id
                            )?.bank_name || 'N/A'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Settle Button */}
                {selectedTransaction.status === 'pendente' && (
                  <div className="pt-4">
                    <Button
                      className="w-full h-12 bg-green-600 hover:bg-green-700 text-base font-bold shadow-lg shadow-green-900/10"
                      onClick={() => onSettle(selectedTransaction.id)}
                      disabled={isSettling}
                    >
                      <CheckCircle2 className="h-5 w-5 mr-2" />
                      MARCAR COMO PAGO / RECEBIDO
                    </Button>
                  </div>
                )}

                {/* Notes */}
                {selectedTransaction.description && (
                  <div className="pt-4 pb-4">
                    <div className="flex items-center gap-2 pb-2 border-b mb-3">
                      <FileText className="h-4 w-4 text-primary" />
                      <h5 className="text-xs font-bold uppercase tracking-widest">
                        Observações
                      </h5>
                    </div>
                    <div className="p-4 rounded-xl bg-muted/10 border border-dashed border-muted-foreground/20 italic text-muted-foreground text-sm">
                      "{selectedTransaction.description}"
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="h-full min-h-[500px] flex flex-col items-center justify-center text-center p-12 border-2 border-dashed rounded-3xl bg-muted/5 group">
              <div className="w-20 h-20 bg-muted/30 rounded-full flex items-center justify-center mb-6 shadow-inner group-hover:scale-110 transition-transform">
                <MousePointerClick className="w-10 h-10 text-muted-foreground/40" />
              </div>
              <h3 className="text-xl font-bold text-muted-foreground/80">
                Selecione um lançamento
              </h3>
              <p className="text-sm text-muted-foreground max-w-[320px] mt-2 leading-relaxed">
                Escolha um item da lista à esquerda para expandir todos os detalhes financeiros,
                histórico e ações rápidas.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
    </TooltipProvider>
  );
}
