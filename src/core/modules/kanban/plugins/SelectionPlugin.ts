// Plugin de seleção para o Kanban
import { KanbanPlugin } from '../types';

export interface SelectionPluginOptions {
  allowMultiSelect?: boolean;
  allowSelectAll?: boolean;
  onSelectionChange?: (selectedItems: string[]) => void;
}

export const SelectionPlugin: KanbanPlugin = {
  name: 'selection',
  version: '1.0.0',
  install: (kanban: unknown, options: SelectionPluginOptions = {}) => {
    const {
      allowMultiSelect = true,
      allowSelectAll = true,
      onSelectionChange
    } = options;

    // Adicionar funcionalidades de seleção
    kanban.selection = {
      selectedItems: new Set<string>(),
      allowMultiSelect,
      allowSelectAll,
      
      select: (itemId: string) => {
        if (!allowMultiSelect) {
          kanban.selection.selectedItems.clear();
        }
        kanban.selection.selectedItems.add(itemId);
        onSelectionChange?.(Array.from(kanban.selection.selectedItems));
      },
      
      deselect: (itemId: string) => {
        kanban.selection.selectedItems.delete(itemId);
        onSelectionChange?.(Array.from(kanban.selection.selectedItems));
      },
      
      selectAll: (columnId: string) => {
        if (!allowSelectAll) return;
        const columnItems = kanban.items.filter((item: unknown) => item.stage === columnId);
        columnItems.forEach((item: unknown) => {
          kanban.selection.selectedItems.add(item.id);
        });
        onSelectionChange?.(Array.from(kanban.selection.selectedItems));
      },
      
      deselectAll: (columnId: string) => {
        const columnItems = kanban.items.filter((item: unknown) => item.stage === columnId);
        columnItems.forEach((item: unknown) => {
          kanban.selection.selectedItems.delete(item.id);
        });
        onSelectionChange?.(Array.from(kanban.selection.selectedItems));
      },
      
      clear: () => {
        kanban.selection.selectedItems.clear();
        onSelectionChange?.([]);
      },
      
      isSelected: (itemId: string) => {
        return kanban.selection.selectedItems.has(itemId);
      },
      
      getSelectedCount: (columnId?: string) => {
        if (columnId) {
          const columnItems = kanban.items.filter((item: unknown) => item.stage === columnId);
          return columnItems.filter((item: unknown) => kanban.selection.selectedItems.has(item.id)).length;
        }
        return kanban.selection.selectedItems.size;
      }
    };

    // Adicionar métodos ao kanban
    kanban.selectItem = kanban.selection.select;
    kanban.deselectItem = kanban.selection.deselect;
    kanban.selectAll = kanban.selection.selectAll;
    kanban.deselectAll = kanban.selection.deselectAll;
    kanban.clearSelection = kanban.selection.clear;
    kanban.isItemSelected = kanban.selection.isSelected;
    kanban.getColumnSelectionCount = kanban.selection.getSelectedCount;
  },
  
  uninstall: (kanban: unknown) => {
    delete kanban.selection;
    delete kanban.selectItem;
    delete kanban.deselectItem;
    delete kanban.selectAll;
    delete kanban.deselectAll;
    delete kanban.clearSelection;
    delete kanban.isItemSelected;
    delete kanban.getColumnSelectionCount;
  }
};
