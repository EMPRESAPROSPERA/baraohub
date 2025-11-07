import React from 'react';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/hooks/useConversations';
import { ConversasListaBase } from '../ConversasListaBase';
import { ConversasTodasConfig } from '../ConversasConfig/ConversasTodasConfig';
import styles from './ConversasTodas.module.css';

/**
 * COMPONENTE WRAPPER - TODAS AS CONVERSAS
 * 
 * Este componente é um wrapper simplificado que utiliza o padrão Strategy
 * através da classe ConversasTodasConfig para customizar o comportamento
 * do componente base ConversasListaBase.
 * 
 * FUNÇÃO:
 * - Instancia ConversasTodasConfig (Strategy específica)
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
 * <ConversasTodas
 *   onSelectConversation={handleSelect}
 *   conversations={conversations}  
 *   isLoading={loading}
 *   selectedConversation={selectedId}
 * />
 */

export interface ConversasTodasProps {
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
 * Wrapper para exibição de todas as conversas.
 * 
 * Utiliza ConversasTodasConfig que implementa:
 * - Filtro: nenhum (mostra todas as conversas)
 * - Ordenação: por prioridade + data do último contato
 * - Badges: status completo + atribuição
 * - Ações: WhatsApp Actions avançadas
 * - Visual: borda azul neutra para visão geral
 */
const ConversasTodas: React.FC<ConversasTodasProps> = (props) => {
  // Instancia configuração específica para todas as conversas
  const config = new ConversasTodasConfig();
  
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

export { ConversasTodas };
export default ConversasTodas;














