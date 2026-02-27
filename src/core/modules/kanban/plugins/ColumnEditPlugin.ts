// Plugin de edição de colunas para o Kanban
import { KanbanPlugin } from '../types';

export interface ColumnEditPluginOptions {
  allowReorder?: boolean;
  allowColorChange?: boolean;
  allowRename?: boolean;
  onColumnUpdate?: (columnId: string, updates: unknown) => void;
}

export const ColumnEditPlugin: KanbanPlugin = {
  name: 'column-edit',
  version: '1.0.0',
  install: (kanban: unknown, options: ColumnEditPluginOptions = {}) => {
    const {
      allowReorder = true,
      allowColorChange = true,
      allowRename = true,
      onColumnUpdate
    } = options;

    // Adicionar funcionalidades de edição de colunas
    kanban.columnEdit = {
      isEditMode: false,
      allowReorder,
      allowColorChange,
      allowRename,
      
      toggleEditMode: () => {
        kanban.columnEdit.isEditMode = !kanban.columnEdit.isEditMode;
      },
      
      updateColumn: (columnId: string, updates: unknown) => {
        const column = kanban.columns.find((col: unknown) => col.id === columnId);
        if (column) {
          Object.assign(column, updates);
          onColumnUpdate?.(columnId, updates);
        }
      },
      
      reorderColumns: (newOrder: unknown[]) => {
        if (!allowReorder) return;
        
        const reorderedColumns = newOrder.map((col, index) => ({
          ...col,
          position: index
        }));
        
        kanban.columns = reorderedColumns;
        onColumnUpdate?.('reorder', { columns: reorderedColumns });
      },
      
      changeColumnColor: (columnId: string, color: string) => {
        if (!allowColorChange) return;
        kanban.columnEdit.updateColumn(columnId, { color });
      },
      
      renameColumn: (columnId: string, name: string) => {
        if (!allowRename) return;
        kanban.columnEdit.updateColumn(columnId, { name });
      }
    };

    // Adicionar métodos ao kanban
    kanban.toggleColumnEditMode = kanban.columnEdit.toggleEditMode;
    kanban.updateColumn = kanban.columnEdit.updateColumn;
    kanban.reorderColumns = kanban.columnEdit.reorderColumns;
    kanban.changeColumnColor = kanban.columnEdit.changeColumnColor;
    kanban.renameColumn = kanban.columnEdit.renameColumn;
  },
  
  uninstall: (kanban: unknown) => {
    delete kanban.columnEdit;
    delete kanban.toggleColumnEditMode;
    delete kanban.updateColumn;
    delete kanban.reorderColumns;
    delete kanban.changeColumnColor;
    delete kanban.renameColumn;
  }
};
