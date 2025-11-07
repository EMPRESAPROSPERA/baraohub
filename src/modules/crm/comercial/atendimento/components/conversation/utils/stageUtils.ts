export const getStatusColorClass = (status: string): string => {
  const statusMap: Record<string, string> = {
    'pending': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    'open': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    'assigned': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    'closed': 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200',
    'archived': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
    'aberta': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    'em_atendimento': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    'finalizada': 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200',
    'direcionada_crm': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
  };

  return statusMap[status] || 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
};
