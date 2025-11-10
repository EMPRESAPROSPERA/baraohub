/**
 * Utilitários de formatação para AtendimentoLiveSidebar
 */

/**
 * Formata nome para exibição (apenas primeiro nome, capitalizado)
 */
export const formatName = (fullName: string): string => {
  if (!fullName || fullName.trim() === '') return 'Sem nome';
  
  const firstName = fullName.trim().split(' ')[0];
  
  return firstName
    .toLowerCase()
    .charAt(0).toUpperCase() + firstName.slice(1).toLowerCase();
};

/**
 * Determina estilo do card baseado no status de seleção e atribuição
 */
export const getCardStyle = (isSelected: boolean, isAssigned: boolean): string => {
  if (isSelected) {
    return 'bg-blue-50 dark:bg-blue-950/20 border-mp-pastel-blue';
  } else if (isAssigned) {
    return 'bg-green-50 dark:bg-green-950/20 border-mp-success-green hover:bg-green-100 dark:hover:bg-green-950/30';
  } else {
    return 'bg-red-50 dark:bg-red-950/20 border-destructive hover:bg-red-100 dark:hover:bg-red-950/30';
  }
};

/**
 * Gera identificador único para conversa (prioriza ID, depois LID+instância, depois JID)
 */
export const getConversationIdentifier = (conv: Record<string, unknown>): string => {
  if (conv.id) return String(conv.id);
  
  const lid = (conv as Record<string, unknown>).wa_remote_lid;
  if (lid && conv.wa_instance_name) {
    return `${conv.wa_instance_name}:${lid}`;
  }
  
  if (conv.wa_remote_jid && conv.wa_instance_name) {
    return `${conv.wa_instance_name}:${conv.wa_remote_jid}`;
  }
  
  return String(conv.wa_remote_jid || '');
};

