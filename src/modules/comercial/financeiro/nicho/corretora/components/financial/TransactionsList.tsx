/**
 * Lista de Transações Financeiras - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/core/ui/library/table';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { Edit, Trash2 } from 'lucide-react';
import { FinancialTransaction, useDeleteFinancialTransaction } from '../../hooks/useFinancialTransactions';
import { formatCurrency, formatDate } from '../../utils/formatters';

interface TransactionsListProps {
  transactions: FinancialTransaction[];
  isLoading?: boolean;
  onEdit?: (transaction: FinancialTransaction) => void;
}

export const TransactionsList: React.FC<TransactionsListProps> = ({
  transactions,
  isLoading,
  onEdit,
}) => {
  const deleteTransaction = useDeleteFinancialTransaction();

  const handleDelete = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir esta transação?')) {
      await deleteTransaction.mutateAsync(id);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="animate-pulse">
          <div className="h-10 bg-[--color-muted] rounded mb-4"></div>
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 bg-[--color-muted] rounded mb-2"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-md border border-[--color-border]">
      <Table>
        <TableHeader>
          <TableRow className="bg-[--color-muted]/50">
            <TableHead className="text-[--color-foreground]">Data</TableHead>
            <TableHead className="text-[--color-foreground]">Descrição</TableHead>
            <TableHead className="text-[--color-foreground]">Categoria</TableHead>
            <TableHead className="text-[--color-foreground]">Tipo</TableHead>
            <TableHead className="text-[--color-foreground] text-right">Valor</TableHead>
            <TableHead className="text-[--color-foreground] text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {transactions.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-8 text-[--color-muted-foreground]">
                Nenhuma transação encontrada
              </TableCell>
            </TableRow>
          ) : (
            transactions.map((transaction) => (
              <TableRow key={transaction.id} className="hover:bg-[--color-muted]/30">
                <TableCell className="text-[--color-foreground]">
                  {formatDate(transaction.date)}
                </TableCell>
                <TableCell className="text-[--color-foreground]">
                  {transaction.description || '-'}
                </TableCell>
                <TableCell className="text-[--color-muted-foreground]">
                  {transaction.financial_categories?.name || '-'}
                </TableCell>
                <TableCell>
                  <Badge 
                    variant={transaction.type === 'entrada' ? 'default' : 'destructive'}
                    className={transaction.type === 'entrada' ? 'bg-[--color-success] text-white' : ''}
                  >
                    {transaction.type === 'entrada' ? 'Entrada' : 'Saída'}
                  </Badge>
                </TableCell>
                <TableCell className={`text-right font-semibold ${
                  transaction.type === 'entrada' ? 'text-[--color-success]' : 'text-[--color-destructive]'
                }`}>
                  {transaction.type === 'entrada' ? '+' : '-'}{formatCurrency(transaction.value)}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    {onEdit && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onEdit(transaction)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(transaction.id)}
                      className="text-[--color-destructive] hover:text-[--color-destructive]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
};

