/**
 * Live Chat Module - Sistema de chat ao vivo com WhatsApp
 * Anteriormente: @/modules/whatsapp-live
 * Agora: @/modules/comercial/atendimento/components/live-chat
 * 
 * Módulo responsável por toda a comunicação em tempo real com WhatsApp via Evolution API
 */

// ===== COMPONENTES =====
export * from './components';

// ===== HOOKS =====
export * from './hooks';

// ===== SERVICES =====
export * from './services';

// ===== TYPES =====
export * from './types';

// ===== UTILS =====
export * from './utils';

// ===== FUNÇÕES DE CACHE DE MÍDIA =====
// Expor funções de cache de mídia do IndexedDB
export { 
  getDecryptedMedia, 
  putDecryptedMedia, 
  clearOldDecryptedMedia, 
  getMediaStorageStats 
} from "../../whatsapp-live/services/idb";

