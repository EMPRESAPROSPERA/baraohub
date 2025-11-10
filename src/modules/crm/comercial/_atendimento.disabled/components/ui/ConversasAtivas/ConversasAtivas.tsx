import React from 'react';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/hooks/useConversations';
import { ConversasListaBase } from '../ConversasListaBase';
import { ConversasAtivasConfig } from '../ConversasConfig/ConversasAtivasConfig';
import styles from './ConversasAtivas.module.css';

/**
 * COMPONENTE WRAPPER - CONVERSAS ATIVAS
 * 
 * Este componente é um wrapper simplificado que utiliza o padrão Strategy
 * através da classe ConversasAtivasConfig para customizar o comportamento
 * do componente base ConversasListaBase.
 * 
 * FUNÇÃO:
 * - Instancia ConversasAtivasConfig (Strategy específica)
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
 * <ConversasAtivas
 *   onSelectConversation={handleSelect}
 *   conversations={conversations}  
 *   isLoading={loading}
 * />
 */

export interface ConversasAtivasProps {
  /** Callback executado quando usuário seleciona uma conversa */
  onSelectConversation: (conversationId: string) => void;
  
  /** Array de conversas para exibir (será filtrado pela configuração) */
  conversations?: ChatConversation[];
  
  /** Estado de carregamento da lista */
  isLoading?: boolean;
}

/**
 * Wrapper para exibição de conversas em atendimento ativo.
 * 
 * Utiliza ConversasAtivasConfig que implementa:
 * - Filtro: conversas com status 'assigned'/'atribuida'/'ativa' e com responsável
 * - Ordenação: por prioridade (alta → baixa)
 * - Badges: indicador de atribuição e tags
 * - Ações: ConversationActions básicas
 * - Visual: borda verde indicando atividade
 */
const ConversasAtivas: React.FC<ConversasAtivasProps> = (props) => {
  // Instancia configuração específica para conversas ativas
  const config = new ConversasAtivasConfig();
  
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

export { ConversasAtivas };
export default ConversasAtivas;














