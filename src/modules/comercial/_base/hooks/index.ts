/**
 * Hooks do módulo Comercial Base
 */

export * from './useContacts';
export * from './useContactStatus';
export * from './useContactSearch';
export * from './useCreateContactFromWhatsApp';
export * from '../types/Contact';

// Re-export useContactStats from useContactSearch
export { useContactStats } from './useContactSearch';

