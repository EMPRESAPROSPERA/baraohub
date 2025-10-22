// Componente Principal
export { Message } from './Message';

// Tipos Principais
export type {
  MessageProps,
  MessageAttachment,
  MessageItemProps,
  MessageInputProps,
  MediaRendererProps,
  AttachmentRendererProps,
  EncryptedMediaRendererProps
} from './utils/types';

// Re-exportar MessageType interface
export type { MessageType } from './utils/types';

// Subcomponentes (para uso interno - não recomendado para uso externo)
export { MessageInput } from './components/MessageInput';
export { MessageItem } from './components/MessageItem';
export * from './components/MessageItens';