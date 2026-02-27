// Tipos e interfaces do módulo Kanban

export interface KanbanItem {
  id: string;
  title: string;
  description?: string;
  value?: number;
  stage: string;
  priority?: 'low' | 'medium' | 'high';
  user_id?: string;
  created_by?: string;
  assigned_to?: string;
  created_at: string;
  updated_at: string;
  [key: string]: unknown; // Para campos customizados
}

export interface KanbanColumn {
  id: string;
  name: string;
  color?: string;
  position: number;
  items?: KanbanItem[];
  [key: string]: unknown; // Para campos customizados
}

export interface KanbanConfig {
  // Configurações básicas
  height?: string;
  maxHeight?: string;
  width?: string;
  maxWidth?: string;
  
  // Comportamento
  allowColumnReorder?: boolean;
  allowItemDrag?: boolean;
  allowSelection?: boolean;
  allowColumnEdit?: boolean;
  
  // Aparência
  theme?: KanbanTheme;
  showHeader?: boolean;
  showColumnCount?: boolean;
  showItemCount?: boolean;
  
  // Callbacks
  onItemClick?: (item: KanbanItem) => void;
  onItemEdit?: (item: KanbanItem) => void;
  onItemDelete?: (itemId: string) => void;
  onItemCreate?: (columnId: string, columnName: string) => void;
  onColumnReorder?: (columns: KanbanColumn[]) => void;
  onColumnEdit?: (columnId: string, updates: Partial<KanbanColumn>) => void;
  
  // Plugins
  plugins?: KanbanPlugin[];
}

export interface KanbanTheme {
  // Cores
  primaryColor?: string;
  secondaryColor?: string;
  backgroundColor?: string;
  cardBackground?: string;
  borderColor?: string;
  
  // Tipografia
  fontFamily?: string;
  fontSize?: string;
  
  // Espaçamentos
  padding?: string;
  margin?: string;
  gap?: string;
  
  // Bordas
  borderRadius?: string;
  borderWidth?: string;
  
  // Sombras
  shadow?: string;
  hoverShadow?: string;
}

export interface KanbanPlugin {
  name: string;
  version: string;
  install: (kanban: unknown) => void;
  uninstall?: (kanban: unknown) => void;
}

export interface KanbanActions {
  // Ações de item
  createItem: (columnId: string, item: Partial<KanbanItem>) => Promise<KanbanItem>;
  updateItem: (itemId: string, updates: Partial<KanbanItem>) => Promise<KanbanItem>;
  deleteItem: (itemId: string) => Promise<void>;
  moveItem: (itemId: string, fromColumnId: string, toColumnId: string, newIndex: number) => Promise<void>;
  
  // Ações de coluna
  createColumn: (column: Partial<KanbanColumn>) => Promise<KanbanColumn>;
  updateColumn: (columnId: string, updates: Partial<KanbanColumn>) => Promise<KanbanColumn>;
  deleteColumn: (columnId: string) => Promise<void>;
  reorderColumns: (columns: KanbanColumn[]) => Promise<void>;
  
  // Ações de seleção
  selectItem: (itemId: string) => void;
  deselectItem: (itemId: string) => void;
  selectAll: (columnId: string) => void;
  deselectAll: (columnId: string) => void;
  clearSelection: () => void;
}

export interface KanbanBoardProps {
  // Dados
  columns: KanbanColumn[];
  items: KanbanItem[];
  
  // Configuração
  config?: KanbanConfig;
  
  // Estado
  loading?: boolean;
  error?: string;
  
  // Callbacks
  onConfigChange?: (config: KanbanConfig) => void;
  onDataChange?: (columns: KanbanColumn[], items: KanbanItem[]) => void;
  
  // Ações customizadas
  actions?: Partial<KanbanActions>;
  
  // Renderização customizada
  renderItem?: (item: KanbanItem) => React.ReactNode;
  renderColumn?: (column: KanbanColumn) => React.ReactNode;
  renderHeader?: () => React.ReactNode;
  
  // Classes CSS customizadas
  className?: string;
  columnClassName?: string;
  itemClassName?: string;
}
