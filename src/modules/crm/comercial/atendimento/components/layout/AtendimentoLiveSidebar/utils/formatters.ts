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
 * Usa cores semânticas do design system com ajustes de saturação/intensidade
 * 
 * Regras:
 * - Atribuído: Sempre verde (independente de seleção)
 * - Livre: Sempre vermelho (independente de seleção)
 * - Selecionado: Adiciona borda destacada e sombra via CSS Module, mantendo a cor base
 */
export const getCardStyle = (isSelected: boolean, isAssigned: boolean): string => {
  // Base: cor semântica baseada no status de atribuição
  const baseStyle = isAssigned
    ? 'bg-green-500/10 dark:bg-green-500/20 border-green-500/40 hover:bg-green-500/15 dark:hover:bg-green-500/25'
    : 'bg-red-500/10 dark:bg-red-500/20 border-red-500/40 hover:bg-red-500/15 dark:hover:bg-red-500/25';
  
  return baseStyle;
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

