import React from 'react';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/hooks/useConversations';
import { ConversasListaBase } from '../ConversasListaBase';
import { ConversasPosVendaConfig } from '../ConversasConfig/ConversasPosVendaConfig';
import styles from './ConversasPosVenda.module.css';

/**
 * COMPONENTE WRAPPER - CONVERSAS PÓS-VENDA
 * 
 * Este componente é um wrapper simplificado que utiliza o padrão Strategy
 * através da classe ConversasPosVendaConfig para customizar o comportamento
 * do componente base ConversasListaBase.
 * 
 * FUNÇÃO:
 * - Instancia ConversasPosVendaConfig (Strategy específica)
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
 * <ConversasPosVenda
 *   onSelectConversation={handleSelect}
 *   conversations={conversations}  
 *   isLoading={loading}
 *   selectedConversation={selectedId}
 * />
 */

export interface ConversasPosVendaProps {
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
 * Wrapper para exibição de conversas pós-venda.
 * 
 * Utiliza ConversasPosVendaConfig que implementa:
 * - Filtro: conversas categorizadas como 'pos_venda'
 * - Ordenação: por urgência + data do último contato
 * - Badges: Pós-Venda + Atribuição
 * - Ações: Pós-venda específicas
 * - Visual: borda roxa para diferenciação
 */
const ConversasPosVenda: React.FC<ConversasPosVendaProps> = (props) => {
  // Instancia configuração específica para conversas pós-venda
  const config = new ConversasPosVendaConfig();
  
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

export { ConversasPosVenda };
export default ConversasPosVenda;














