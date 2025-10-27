// Módulo Kanban Reutilizável
// Exporta todos os componentes, hooks e tipos principais

// Componentes principais
export { KanbanBoard } from './components/KanbanBoard';
export { KanbanContainer } from './components/KanbanContainer';
export { KanbanColumn } from './components/KanbanColumn';
export { KanbanCard } from './components/KanbanCard';
export { KanbanHeader } from './components/KanbanHeader';

// Hooks
export { useKanban } from './hooks/useKanban';
export { useKanbanData } from './hooks/useKanbanData';

// Tipos e interfaces
export type {
  KanbanItem,
  KanbanColumn as KanbanColumnType,
  KanbanBoardProps,
  KanbanConfig,
  KanbanPlugin,
  KanbanTheme,
  KanbanActions
} from './types';

// Utilitários
export { createKanbanConfig } from './utils/config';
export { defaultKanbanTheme } from './themes/default';

// Presets
export { 
  KANBAN_COMPACT_CONFIG, 
  KANBAN_DEFAULT_CONFIG,
  COMPACT_KANBAN_CLASSES,
  getKanbanPreset 
} from './config/compact-preset';

// Plugins
export { SelectionPlugin } from './plugins/SelectionPlugin';
export { ColumnEditPlugin } from './plugins/ColumnEditPlugin';
export { ColorPickerPlugin } from './plugins/ColorPickerPlugin';
