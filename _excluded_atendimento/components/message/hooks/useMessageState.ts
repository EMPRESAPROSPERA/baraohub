import { useState, useCallback } from 'react';
import { MessageType } from '../utils/types';

/**
 * Hook para gerenciar estado das mensagens
 * Centraliza lógica de estado para componentes de mensagem
 */
export const useMessageState = (initialMessages: MessageType[] = []) => {
  const [messages, setMessages] = useState<MessageType[]>(initialMessages);
  const [currentMessage, setCurrentMessage] = useState('');
  const [attachments, setAttachments] = useState<File[]>([]);

  const addMessage = useCallback((message: MessageType) => {
    setMessages(prev => [...prev, message]);
  }, []);

  const updateMessage = useCallback((messageId: string, updates: Partial<MessageType>) => {
    setMessages(prev => prev.map(msg => 
      msg.id === messageId ? { ...msg, ...updates } : msg
    ));
  }, []);

  const removeMessage = useCallback((messageId: string) => {
    setMessages(prev => prev.filter(msg => msg.id !== messageId));
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  const addAttachment = useCallback((files: File[]) => {
    setAttachments(prev => [...prev, ...files]);
  }, []);

  const removeAttachment = useCallback((index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  }, []);

  const clearAttachments = useCallback(() => {
    setAttachments([]);
  }, []);

  const clearCurrentMessage = useCallback(() => {
    setCurrentMessage('');
  }, []);

  return {
    // Estado
    messages,
    currentMessage,
    attachments,
    
    // Setters
    setMessages,
    setCurrentMessage,
    setAttachments,
    
    // Actions
    addMessage,
    updateMessage,
    removeMessage,
    clearMessages,
    addAttachment,
    removeAttachment,
    clearAttachments,
    clearCurrentMessage,
  };
};
