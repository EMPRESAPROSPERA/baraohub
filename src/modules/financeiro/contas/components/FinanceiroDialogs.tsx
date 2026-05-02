/**
 * FinanceiroDialogs Component
 * Contains all dialog forms:
 * - New Cash Entry Dialog
 * - New Bank Account Dialog
 * - Reset Financial Data Dialog
 */

import { useState } from 'react';
import { UseFormReturn } from 'react-hook-form';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/core/ui/library/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/core/ui/library/alert-dialog';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import { Textarea } from '@/core/ui/library/textarea';
import { Checkbox } from '@/core/ui/library/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/core/ui/library/select';
import { Controller } from 'react-hook-form';
import { Plus, CreditCard, Trash2, Users } from 'lucide-react';
import { PaymentTermsSelect } from '@/modules/financeiro/_base/components';
import type {
  CashEntryForm,
  BankAccountForm,
  ChartOfAccount,
  CostCenter,
  PaymentMethod,
  BankAccount,
  Supplier
} from '../types/finance';

interface FinanceiroDialogsProps {
  // Forms
  cashEntryForm: UseFormReturn<CashEntryForm>;
  bankAccountForm: UseFormReturn<BankAccountForm>;

  // State
  editDialogOpen: boolean;
  onEditDialogOpenChange: (open: boolean) => void;
  editingEntry: any | null;
  keepValues: boolean;
  onKeepValuesChange: (keep: boolean) => void;

  // Mutations
  isCreatingCashEntry: boolean;
  isUpdatingCashEntry: boolean;
  isCreatingBankAccount: boolean;
  isResettingData: boolean;

  // Data
  chartOfAccounts: ChartOfAccount[];
  costCenters: CostCenter[];
  paymentMethods: PaymentMethod[];
  bankAccounts: BankAccount[];
  suppliers: Supplier[];
  paymentRules: any[];
  dynamicStatuses: any[];
  isLoadingStatuses: boolean;
  bankAccountTypeOptionsResolved: any[];

  // Callbacks
  onCashEntrySubmit: (data: CashEntryForm) => void;
  onBankAccountSubmit: (data: BankAccountForm) => void;
  onResetFinancialData: () => void;

  // Company info
  companyName?: string;
  companyId?: string | null;
  isSuperAdmin: boolean;
  resetDialogOpen: boolean;
  onResetDialogOpenChange: (open: boolean) => void;
}

export function FinanceiroDialogs({
  cashEntryForm,
  bankAccountForm,
  editDialogOpen,
  onEditDialogOpenChange,
  editingEntry,
  keepValues,
  onKeepValuesChange,
  isCreatingCashEntry,
  isUpdatingCashEntry,
  isCreatingBankAccount,
  isResettingData,
  chartOfAccounts,
  costCenters,
  paymentMethods,
  bankAccounts,
  suppliers,
  paymentRules,
  dynamicStatuses,
  isLoadingStatuses,
  bankAccountTypeOptionsResolved,
  onCashEntrySubmit,
  onBankAccountSubmit,
  onResetFinancialData,
  companyName,
  companyId,
  isSuperAdmin,
  resetDialogOpen,
  onResetDialogOpenChange
}: FinanceiroDialogsProps) {
  const { register, handleSubmit, reset, watch, setValue, control } = cashEntryForm;
  const { register: registerBank, handleSubmit: handleSubmitBank, reset: resetBank, control: controlBank } =
    bankAccountForm;

  return (
    <>
      {/* ========== NEW CASH ENTRY DIALOG ========== */}
      <Dialog open={editDialogOpen} onOpenChange={onEditDialogOpenChange}>
        <DialogTrigger asChild>
          <Button onClick={() => setValue('chart_account_id', '')}>
            <Plus className="h-4 w-4 mr-2" />
            Novo Lançamento
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0 gap-0">
          <DialogHeader className="px-6 pt-6 pb-4 border-b shrink-0">
            <DialogTitle>
              {editingEntry ? 'Editar Lançamento Financeiro' : 'Novo Lançamento Financeiro'}
            </DialogTitle>
            <DialogDescription>
              {editingEntry
                ? 'Atualize as informações da movimentação financeira.'
                : 'Registre uma nova movimentação financeira completa com todas as informações necessárias.'}
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={handleSubmit(onCashEntrySubmit)}
            className="flex-1 overflow-y-auto px-6 py-4 space-y-6 overscroll-contain"
          >
            {/* Row 1: Type, Date, Payment Date */}
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="type">Tipo *</Label>
                <Select
                  onValueChange={value => {
                    setValue('type', value as 'in' | 'out');
                    setValue('chart_account_id', '');
                  }}
                  value={watch('type')}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="in">💰 Entrada</SelectItem>
                    <SelectItem value="out">💸 Saída</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="date">Data Lançamento *</Label>
                <Input {...register('date', { required: true })} type="date" />
              </div>
              <div>
                <Label htmlFor="payment_date">Data Vencimento/Pagamento *</Label>
                <Input {...register('payment_date', { required: true })} type="date" />
              </div>
            </div>

            {/* Row 2: Chart Account, Cost Center */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="chart_account_id">Plano de Contas *</Label>
                <Select
                  onValueChange={value => setValue('chart_account_id', value)}
                  value={watch('chart_account_id')}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a conta" />
                  </SelectTrigger>
                  <SelectContent>
                    {chartOfAccounts.map(account => (
                      <SelectItem key={account.id} value={account.id}>
                        {account.code} - {account.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="cost_center_id">Centro de Custo *</Label>
                <Select
                  onValueChange={value => setValue('cost_center_id', value)}
                  value={watch('cost_center_id')}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {costCenters.map(center => (
                      <SelectItem key={center.id} value={center.id}>
                        {center.code} - {center.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Payment Terms & Card Brand */}
            <div className="space-y-4">
              <Controller
                name="payment_rule_id"
                control={control}
                render={({ field }) => (
                  <PaymentTermsSelect
                    value={field.value}
                    onValueChange={field.onChange}
                    methodId={watch('payment_method_id')}
                    onMethodChange={id => {
                      setValue('payment_method_id', id);
                      const method = paymentMethods.find(m => m.id === id);
                      if (!method?.name.toLowerCase().includes('cartão')) {
                        setValue('card_brand_id', undefined);
                      }
                    }}
                    companyId={companyId ?? undefined}
                  />
                )}
              />

              {/* Card Brand Selection (Conditional) */}
              {paymentMethods.find(m => m.id === watch('payment_method_id'))?.name
                .toLowerCase()
                .includes('cartão') && (
                <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                  <Label htmlFor="card_brand_id">Bandeira do Cartão *</Label>
                  <Select
                    onValueChange={value => setValue('card_brand_id', value)}
                    value={watch('card_brand_id')}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a bandeira" />
                    </SelectTrigger>
                    <SelectContent>
                      {/* Card brands from financial data */}
                      <SelectItem value="visa">Visa</SelectItem>
                      <SelectItem value="mastercard">Mastercard</SelectItem>
                      <SelectItem value="elo">Elo</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-[10px] text-muted-foreground mt-1">
                    As taxas e juros serão aplicados com base na bandeira selecionada.
                  </p>
                </div>
              )}
            </div>

            {/* Row 3: Bank Account, Supplier, Amount, Status */}
            <div className="grid grid-cols-4 gap-4">
              <div>
                <Label htmlFor="bank_account_id">Conta Bancária</Label>
                <Select
                  onValueChange={value => setValue('bank_account_id', value)}
                  value={watch('bank_account_id')}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {bankAccounts.map(account => (
                      <SelectItem key={account.id} value={account.id}>
                        {account.bank_name} - {account.account_number}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="customer_supplier_id" className="flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  Fornecedor (Opcional)
                </Label>
                <Select
                  onValueChange={value => setValue('customer_supplier_id', value)}
                  value={watch('customer_supplier_id') || undefined}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione (opcional)" />
                  </SelectTrigger>
                  <SelectContent>
                    {suppliers
                      .filter(supplier => supplier.id)
                      .map(supplier => (
                        <SelectItem key={supplier.id} value={supplier.id}>
                          {supplier.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="amount">Valor *</Label>
                <Input
                  {...register('amount', { required: true, valueAsNumber: true })}
                  type="number"
                  step="0.01"
                  placeholder="0,00"
                />
              </div>
              <div>
                <Label htmlFor="status">Status *</Label>
                <Select
                  onValueChange={value => setValue('status', value as unknown)}
                  value={watch('status')}
                >
                  <SelectTrigger>
                    <SelectValue
                      placeholder={isLoadingStatuses ? 'Carregando...' : 'Selecione'}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {dynamicStatuses?.map(s => (
                      <SelectItem key={s.id} value={s.code}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Document Number */}
            <div className="grid grid-cols-4 gap-4">
              <div className="col-span-4">
                <Label htmlFor="document_number">Nº Documento</Label>
                <Input {...register('document_number')} placeholder="NF, boleto, etc." />
              </div>
            </div>

            {/* Description */}
            <div>
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                {...register('description')}
                placeholder="Detalhes adicionais do lançamento..."
              />
            </div>

            {/* Keep Values Checkbox */}
            <div className="flex items-center space-x-2 border p-3 rounded-lg bg-muted/20">
              <Checkbox
                id="keepValues"
                checked={keepValues}
                onCheckedChange={checked => onKeepValuesChange(!!checked)}
              />
              <div className="grid gap-1.5 leading-none">
                <label
                  htmlFor="keepValues"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Manter dados após salvar
                </label>
                <p className="text-xs text-muted-foreground">
                  Útil para realizar vários lançamentos seguidos com informações similares.
                </p>
              </div>
            </div>

            {/* Action Buttons (sticky no rodapé do form rolável) */}
            <div className="sticky bottom-0 -mx-6 px-6 pt-4 pb-2 bg-background border-t flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => reset()}>
                Limpar
              </Button>
              <Button
                type="submit"
                disabled={isCreatingCashEntry || isUpdatingCashEntry}
              >
                {isCreatingCashEntry || isUpdatingCashEntry ? 'Salvando...' : editingEntry
                  ? '✓ Atualizar Lançamento'
                  : '✓ Salvar Lançamento'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ========== NEW BANK ACCOUNT DIALOG ========== */}
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline">
            <CreditCard className="h-4 w-4 mr-2" />
            Nova Conta Bancária
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova Conta Bancária</DialogTitle>
            <DialogDescription>
              Adicione uma nova conta bancária para controle de fluxo de caixa.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitBank(onBankAccountSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="bank_name">Nome do Banco *</Label>
                <Input
                  {...registerBank('bank_name', { required: true })}
                  placeholder="Ex: Banco do Brasil"
                />
              </div>
              <div>
                <Label htmlFor="account_type">Tipo de Conta *</Label>
                <Controller
                  name="account_type"
                  control={controlBank}
                  rules={{ required: true }}
                  render={({ field }) => (
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        {bankAccountTypeOptionsResolved.map((t: any) => (
                          <SelectItem key={t.id} value={t.code}>
                            {t.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="agency">Agência</Label>
                <Input {...registerBank('agency')} placeholder="0000" />
              </div>
              <div>
                <Label htmlFor="account_number">Conta *</Label>
                <Input
                  {...registerBank('account_number', { required: true })}
                  placeholder="00000-0"
                />
              </div>
              <div>
                <Label htmlFor="initial_balance">Saldo Inicial *</Label>
                <Input
                  {...registerBank('initial_balance', {
                    required: true,
                    valueAsNumber: true
                  })}
                  type="number"
                  step="0.01"
                  placeholder="0,00"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="submit" disabled={isCreatingBankAccount}>
                {isCreatingBankAccount ? 'Salvando...' : 'Salvar Conta'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ========== RESET FINANCIAL DATA DIALOG ========== */}
      {isSuperAdmin && (
        <AlertDialog open={resetDialogOpen} onOpenChange={onResetDialogOpenChange}>
          <AlertDialogTrigger asChild>
            <Button
              variant="destructive"
              className="h-12 px-6 py-3 rounded-2xl shadow-md hover:shadow-lg transition-all duration-300"
              disabled={isResettingData}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              {isResettingData ? 'Limpando...' : 'Zerar Financeiro'}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="text-destructive flex items-center gap-2">
                <Trash2 className="h-5 w-5" />
                Zerar Todos os Dados Financeiros?
              </AlertDialogTitle>
              <AlertDialogDescription className="space-y-3">
                <p>
                  Esta ação é <strong>irreversível</strong>. Todos os lançamentos de caixa desta
                  empresa serão permanentemente removidos.
                </p>
                <div className="p-3 bg-destructive/10 text-destructive text-sm rounded-lg font-medium border border-destructive/20">
                  Você está prestes a limpar os dados da empresa: <br />
                  <span className="text-lg font-bold underline">{companyName}</span>
                </div>
                <p>Tem certeza absoluta que deseja continuar?</p>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Não, manter dados</AlertDialogCancel>
              <AlertDialogAction
                onClick={onResetFinancialData}
                className="bg-destructive hover:bg-destructive/90 text-white"
              >
                Sim, zerar agora
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  );
}
