// 🎛️ Debug Control Module - Barrel Export
// Módulo centralizado para controle granular de logs de debug

export { useLogControl } from './hooks/useLogControl';
export { DebugLogControl } from './components/DebugLogControl';
export { SearchLogControls } from './components/SearchLogControls';
export { ContextFilters } from './components/ContextFilters';
export { debug } from './utils/debug';
export type { LogControlState, LogContextFilter } from './types/logControl';
export { LOG_CONTEXTS, LOG_CONTROL_METADATA, searchLogControls } from './config/logContexts';

// Re-exports para compatibilidade
export { useDebugSync } from './hooks/useDebugSync';
