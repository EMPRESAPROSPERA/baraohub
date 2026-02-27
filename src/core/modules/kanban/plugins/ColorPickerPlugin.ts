// Plugin de seletor de cores para o Kanban
import { KanbanPlugin } from '../types';

export interface ColorPickerPluginOptions {
  defaultColors?: string[];
  themeColors?: string[];
  customColors?: string[];
  onColorChange?: (columnId: string, color: string) => void;
}

export const ColorPickerPlugin: KanbanPlugin = {
  name: 'color-picker',
  version: '1.0.0',
  install: (kanban: unknown, options: ColorPickerPluginOptions = {}) => {
    const {
      defaultColors = [
        // Grayscale
        '#000000', '#1a1a1a', '#333333', '#4d4d4d', '#666666', '#808080', '#999999', '#b3b3b3', '#cccccc', '#e6e6e6',
        // Row 1 - Dark colors
        '#8b0000', '#ff4500', '#ffa500', '#9acd32', '#00ced1', '#1e90ff', '#8a2be2', '#ff1493', '#ff6347', '#32cd32',
        // Row 2 - Medium colors
        '#dc143c', '#ff8c00', '#ffd700', '#adff2f', '#00ffff', '#4169e1', '#9932cc', '#ff69b4', '#ff7f50', '#00ff00',
        // Row 3 - Light colors
        '#ff6b6b', '#ffa726', '#ffeb3b', '#8bc34a', '#26c6da', '#42a5f5', '#ab47bc', '#ec407a', '#ff7043', '#66bb6a',
        // Row 4 - Pastel colors
        '#ffcdd2', '#ffe0b2', '#fff9c4', '#c8e6c9', '#b2ebf2', '#bbdefb', '#e1bee7', '#f8bbd9', '#ffccbc', '#a5d6a7'
      ],
      themeColors = [
        '#ffffff', '#000000', '#f5f5f5', '#333333', '#2196f3', 
        '#00bcd4', '#e91e63', '#ff9800', '#ffeb3b', '#4caf50'
      ],
      customColors = [
        '#f0f0f0', '#c0c0c0', '#808080'
      ],
      onColorChange
    } = options;

    // Adicionar funcionalidades de seletor de cores
    kanban.colorPicker = {
      colors: {
        default: defaultColors,
        theme: themeColors,
        custom: customColors
      },
      
      changeColumnColor: (columnId: string, color: string) => {
        const column = kanban.columns.find((col: unknown) => col.id === columnId);
        if (column) {
          column.color = color;
          onColorChange?.(columnId, color);
        }
      },
      
      getColumnColor: (columnId: string) => {
        const column = kanban.columns.find((col: unknown) => col.id === columnId);
        return column?.color || '#3B82F6';
      },
      
      getAllColors: () => {
        return {
          default: defaultColors,
          theme: themeColors,
          custom: customColors
        };
      },
      
      addCustomColor: (color: string) => {
        if (!customColors.includes(color)) {
          customColors.push(color);
        }
      },
      
      removeCustomColor: (color: string) => {
        const index = customColors.indexOf(color);
        if (index > -1) {
          customColors.splice(index, 1);
        }
      }
    };

    // Adicionar métodos ao kanban
    kanban.changeColumnColor = kanban.colorPicker.changeColumnColor;
    kanban.getColumnColor = kanban.colorPicker.getColumnColor;
    kanban.getAllColors = kanban.colorPicker.getAllColors;
    kanban.addCustomColor = kanban.colorPicker.addCustomColor;
    kanban.removeCustomColor = kanban.colorPicker.removeCustomColor;
  },
  
  uninstall: (kanban: unknown) => {
    delete kanban.colorPicker;
    delete kanban.changeColumnColor;
    delete kanban.getColumnColor;
    delete kanban.getAllColors;
    delete kanban.addCustomColor;
    delete kanban.removeCustomColor;
  }
};
