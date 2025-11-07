import React from 'react';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/hooks/useConversations';
import { ConversasListaBase } from '../ConversasListaBase';
import { ConversasCRMConfig } from '../ConversasConfig/ConversasCRMConfig';
import styles from './ConversasCRM.module.css';

/**
 * COMPONENTE WRAPPER - CONVERSAS CRM
 * 
 * Este componente é um wrapper simplificado que utiliza o padrão Strategy
 * através da classe ConversasCRMConfig para customizar o comportamento
 * do componente base ConversasListaBase.
 * 
 * FUNÇÃO:
 * - Instancia ConversasCRMConfig (Strategy específica)
 * - Delega renderização para ConversasListaBase
 * - Mantém interface limpa e familiar para o usuário
 * 
 * VANTAGENS:
 * - Interface simples e intuitiva
 * - Reutiliza toda lógica do componente base
 * - Apenas ~20 linhas vs ~230 linhas originais (redução de 91%)
 * - Manutenção centralizada na configuração
 * 
 * USO:
 * <ConversasCRM
 *   onSelectConversation={handleSelect}
 *   conversations={conversations}  
 *   isLoading={loading}
 *   selectedConversation={selectedId}
 * />
 */

export interface ConversasCRMProps {
  /** Callback executado quando usuário seleciona uma conversa */
  onSelectConversation: (conversationId: string) => void;
  
  /** Array de conversas para exibir (será filtrado pela configuração) */
  conversations?: ChatConversation[];
  
  /** Estado de carregamento da lista */
  isLoading?: boolean;
  
  /** ID da conversa selecionada */
  selectedConversation?: string | null;
  
  /** Callback para mudança de status */
  handleStatusChange?: (conversationId: string, newStatus: string) => void;
}

/**
 * Wrapper para exibição de conversas do CRM.
 * 
 * Utiliza ConversasCRMConfig que implementa:
 * - Filtro: conversas categorizadas como 'crm' OU com negocio_id
 * - Ordenação: por negócio ativo + prioridade + data
 * - Badges: CRM + Negócio Ativo + Atribuição
 * - Ações: CRM específicas
 * - Visual: borda azul profissional para CRM
 */
const ConversasCRM: React.FC<ConversasCRMProps> = (props) => {
  // Instancia configuração específica para conversas CRM
  const config = new ConversasCRMConfig();
  
  // Delega toda renderização para o componente base
  return (
    <div className={styles.container}>
      <ConversasListaBase
        config={config}
        {...props}
      />
    </div>
  );
};

export { ConversasCRM };
export default ConversasCRM;














