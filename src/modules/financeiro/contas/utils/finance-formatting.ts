/**
 * Financial Formatting Utilities
 * Helpers for formatting numbers, dates, and calculating financial values
 */

/**
 * Format number as Brazilian Real currency
 * @param value - Number to format
 * @returns Formatted currency string (R$ 1.234,56)
 */
export const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
};

/**
 * Format ISO date string to DD/MM/YYYY format
 * @param dateString - ISO date string (YYYY-MM-DD)
 * @returns Formatted date string (DD/MM/YYYY)
 */
export const formatISODate = (dateString: string): string => {
  if (!dateString) return 'N/A';
  const [year, month, day] = dateString.split('T')[0].split('-');
  return `${day}/${month}/${year}`;
};

/**
 * Get today's date in ISO format (YYYY-MM-DD)
 * @returns Today's date in ISO format
 */
export const getTodayDate = (): string => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Calculate progress percentage
 * @param current - Current value
 * @param target - Target value
 * @returns Progress percentage (0-100)
 */
export const calculateProgress = (current: number, target: number): number => {
  return Math.min((current / target) * 100, 100);
};

/**
 * Calculate financial totals from cash entries
 * @param entries - Array of cash entries
 * @returns Object with receitas, despesas, saldo
 */
export const calculateFinancialTotals = (entries: any[]) => {
  return entries.reduce((acc, entry) => {
    const amount = parseFloat(entry.amount.toString()) || 0;

    if (entry.type === 'in' || entry.type === 'receita') {
      acc.receitas += amount;
    } else if (entry.type === 'out' || entry.type === 'despesa') {
      acc.despesas += amount;
    }

    acc.saldo = acc.receitas - acc.despesas;
    return acc;
  }, { receitas: 0, despesas: 0, saldo: 0 });
};

/**
 * Calculate overdue accounts
 * @param entries - Array of cash entries
 * @returns Total amount of overdue accounts
 */
export const calculateOverdueAccounts = (entries: any[]): number => {
  return entries
    .filter(entry =>
      entry.status === 'pendente' &&
      entry.payment_date &&
      new Date(entry.payment_date) < new Date()
    )
    .reduce((sum, entry) => sum + (parseFloat(entry.amount.toString()) || 0), 0);
};

/**
 * Normalize transaction type (convert receita/despesa to in/out)
 * @param type - Transaction type (receita, despesa, in, out)
 * @returns Normalized type (in or out)
 */
export const normalizeTransactionType = (type: string): 'in' | 'out' => {
  if (type === 'receita' || type === 'in') return 'in';
  return 'out';
};

/**
 * Get badge variant based on status
 * @param status - Transaction status
 * @returns Badge variant (default, secondary, destructive)
 */
export const getStatusBadgeVariant = (status: string): 'default' | 'secondary' | 'destructive' => {
  switch (status) {
    case 'pago':
      return 'default';
    case 'pendente':
      return 'secondary';
    case 'cancelado':
      return 'destructive';
    default:
      return 'secondary';
  }
};

/**
 * Get status label in Portuguese
 * @param status - Transaction status
 * @returns Portuguese label
 */
export const getStatusLabel = (status: string): string => {
  switch (status) {
    case 'pago':
      return 'CONCLUÍDO';
    case 'pendente':
      return 'AGUARDANDO';
    case 'cancelado':
      return 'CANCELADO';
    default:
      return status.toUpperCase();
  }
};

/**
 * Get color class based on transaction type and amount
 * @param type - Transaction type
 * @param isAmount - If true, returns amount color; if false, returns type color
 * @returns CSS color class
 */
export const getTransactionColor = (type: string, isAmount = false): string => {
  const isIncome = type === 'in' || type === 'receita';

  if (isAmount) {
    return isIncome ? 'text-green-600' : 'text-red-600';
  }

  return isIncome ? 'border-l-green-500' : 'border-l-red-500';
};

/**
 * Get transaction type icon emoji
 * @param type - Transaction type
 * @returns Emoji string
 */
export const getTransactionTypeEmoji = (type: string): string => {
  const isIncome = type === 'in' || type === 'receita';
  return isIncome ? '💰' : '💸';
};
