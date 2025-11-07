import React from 'react';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/hooks/useConversations';
import { ConversasListaBase } from '../ConversasListaBase';
import { ConversasFilaConfig } from '../ConversasConfig/ConversasFilaConfig';
import styles from './ConversasFilaAtendimento.module.css';

/**
 * COMPONENTE WRAPPER - FILA DE ATENDIMENTO
 * 
 * Este componente é um wrapper simplificado que utiliza o padrão Strategy
 * através da classe ConversasFilaConfig para customizar o comportamento
 * do componente base ConversasListaBase.
 * 
 * FUNÇÃO:
 * - Instancia ConversasFilaConfig (Strategy específica)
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
 * <ConversasFilaAtendimento
 *   onSelectConversation={handleSelect}
 *   conversations={conversations}  
 *   isLoading={loading}
 *   onRefresh={handleRefresh}
 * />
 */

export interface ConversasFilaAtendimentoProps {
  /** Callback executado quando usuário seleciona uma conversa */
  onSelectConversation: (conversationId: string) => void;
  
  /** Array de conversas para exibir (será filtrado pela configuração) */
  conversations?: ChatConversation[];
  
  /** Estado de carregamento da lista */
  isLoading?: boolean;
  
  /** Callback para mudança de status */
  handleStatusChange?: (conversationId: string, newStatus: string) => void;
  
  /** Callback para refresh manual da fila */
  onRefresh?: () => void;
}

/**
 * Wrapper para exibição de conversas aguardando atendimento.
 * 
 * Utiliza ConversasFilaConfig que implementa:
 * - Filtro: conversas com status 'open'/'pending' sem responsável
 * - Ordenação: por prioridade (urgente → normal)
 * - Badges: posição na fila + tempo de espera
 * - Ações: permite assumir conversas
 * - Visual: borda amarela indicando espera
 */
const ConversasFilaAtendimento: React.FC<ConversasFilaAtendimentoProps> = (props) => {
  // Instancia configuração específica para fila de atendimento
  const config = new ConversasFilaConfig();
  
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

export { ConversasFilaAtendimento };
export default ConversasFilaAtendimento;













