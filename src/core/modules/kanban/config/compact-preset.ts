/**
 * Kanban Compact Preset
 * Configuração otimizada para máximo aproveitamento de espaço
 */

import { KanbanConfig } from '../types';
import { COMPACT_STYLES } from '@/core/ui/design-tokens';

/**
 * Preset compacto para Kanban
 * Aplica fontes menores, espaçamentos reduzidos e design moderno
 */
export const KANBAN_COMPACT_CONFIG: Partial<KanbanConfig> = {
  // Layout
  height: '100%',
  width: '100%',
  maxWidth: '100%',
  
  // Features
  showHeader: true,
  showItemCount: true,
  showColumnCount: true,
  showTotalValue: true,
  allowColumnReorder: true,
  allowItemDrag: true,
  allowItemCreate: true,
  allowColumnEdit: true,
  
  // Classes CSS compactas
  className: 'kanban-compact',
};

/**
 * Classes CSS para aplicar ao Kanban em modo compacto
 */
export const COMPACT_KANBAN_CLASSES = {
  // Header
  header: COMPACT_STYLES.kanban.header,
  headerInner: COMPACT_STYLES.kanban.headerInner,
  headerGap: COMPACT_STYLES.kanban.headerGap,
  headerMargin: COMPACT_STYLES.kanban.headerMargin,
  
  // Label
  label: COMPACT_STYLES.kanban.label,
  labelText: COMPACT_STYLES.kanban.labelText,
  labelDot: COMPACT_STYLES.kanban.labelDot,
  
  // Select
  select: COMPACT_STYLES.kanban.select,
  
  // Buttons
  button: COMPACT_STYLES.kanban.button,
  buttonIcon: COMPACT_STYLES.kanban.buttonIcon,
  
  // Column
  columnCard: COMPACT_STYLES.kanban.columnCard,
  columnHeader: COMPACT_STYLES.kanban.columnHeader,
  columnTitle: COMPACT_STYLES.kanban.columnTitle,
  columnBadge: COMPACT_STYLES.kanban.columnBadge,
  columnContent: COMPACT_STYLES.kanban.columnContent,
  columnScrollArea: COMPACT_STYLES.kanban.columnScrollArea,
  columnMaxHeight: COMPACT_STYLES.kanban.columnMaxHeight,
  
  // Add Button
  addButton: COMPACT_STYLES.kanban.addButton,
  addButtonIcon: COMPACT_STYLES.kanban.addButtonIcon,
  
  // Container
  container: COMPACT_STYLES.kanban.container,
  
  // Drag Hover
  dragHover: COMPACT_STYLES.kanban.dragHover,
  
  // Decorative
  circleSmall: COMPACT_STYLES.decorative.circleSmall,
  circleMedium: COMPACT_STYLES.decorative.circleMedium,
} as const;

/**
 * Preset padrão para Kanban (tamanhos originais)
 */
export const KANBAN_DEFAULT_CONFIG: Partial<KanbanConfig> = {
  height: '600px',
  width: '100%',
  maxWidth: '100%',
  
  showHeader: true,
  showItemCount: true,
  showColumnCount: true,
  showTotalValue: true,
  allowColumnReorder: true,
  allowItemDrag: true,
  allowItemCreate: true,
  allowColumnEdit: true,
  
  className: 'kanban-default',
};

/**
 * Helper para obter configuração baseada no preset
 */
export const getKanbanPreset = (preset: 'compact' | 'default' = 'default'): Partial<KanbanConfig> => {
  return preset === 'compact' ? KANBAN_COMPACT_CONFIG : KANBAN_DEFAULT_CONFIG;
};

export default KANBAN_COMPACT_CONFIG;

