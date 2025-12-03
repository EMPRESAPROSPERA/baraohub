/**
 * ChatArea - Wrapper para toda área de chat
 * Encapsula: Header + Lista de Mensagens + Controles de Envio
 */

import React from 'react';
import { ChatColumnContent, ChatColumnContentProps } from '../ChatColumnContent';

export interface ChatAreaProps extends ChatColumnContentProps {}

/**
 * Componente que encapsula toda a área de chat
 * Melhora a hierarquia e organização do DOM
 */
export const ChatArea: React.FC<ChatAreaProps> = (props) => {
  return (
    <div className="chat-area flex flex-col h-full w-full overflow-hidden bg-background">
      <ChatColumnContent {...props} />
    </div>
  );
};

