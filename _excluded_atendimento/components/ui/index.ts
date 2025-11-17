/**
 * UI Components - Component Folder Pattern ✨
 * 
 * Este módulo implementa o Component Folder Pattern para todos os componentes de UI.
 * Cada componente tem sua própria pasta com:
 * - Componente principal (.tsx)
 * - CSS Module (.module.css)
 * - Barrel export (index.ts)
 * 
 * Arquitetura:
 * ✅ Strategy Pattern para configurações
 * ✅ Component Folder Pattern para organização
 * ✅ CSS Modules para estilos encapsulados
 * ✅ TypeScript para tipagem forte
 * ✅ Barrel exports para imports limpos
 */

// Configurações Strategy
export * from './ConversasConfig';

// Componente base
export { ConversasListaBase } from './ConversasListaBase';

// Componentes wrapper (Component Folder Pattern)
export { ConversasAtivas } from './ConversasAtivas';
export { ConversasTodas } from './ConversasTodas';
export { ConversasFilaAtendimento } from './ConversasFilaAtendimento';
export { ConversasCRM } from './ConversasCRM';
export { ConversasPosVenda } from './ConversasPosVenda';

// Tipos exportados
export type { ConversasAtivasProps } from './ConversasAtivas';
export type { ConversasTodasProps } from './ConversasTodas';
export type { ConversasFilaAtendimentoProps } from './ConversasFilaAtendimento';
export type { ConversasCRMProps } from './ConversasCRM';
export type { ConversasPosVendaProps } from './ConversasPosVenda';
