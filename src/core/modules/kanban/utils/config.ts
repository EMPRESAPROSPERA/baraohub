// Utilitários de configuração do Kanban
import { KanbanConfig, KanbanTheme } from '../types';
import { defaultKanbanTheme } from '../themes/default';

export const createKanbanConfig = (overrides: Partial<KanbanConfig> = {}): KanbanConfig => {
  return {
    // Configurações padrão
    height: '600px',
    maxHeight: '600px',
    width: '100%',
    maxWidth: '100%',
    
    // Comportamento padrão
    allowColumnReorder: true,
    allowItemDrag: true,
    allowSelection: true,
    allowColumnEdit: true,
    
    // Aparência padrão
    theme: defaultKanbanTheme,
    showHeader: true,
    showColumnCount: true,
    showItemCount: true,
    
    // Aplicar overrides
    ...overrides,
  };
};

export const mergeKanbanConfig = (
  base: KanbanConfig,
  overrides: Partial<KanbanConfig>
): KanbanConfig => {
  return {
    ...base,
    ...overrides,
    theme: {
      ...base.theme,
      ...overrides.theme,
    },
  };
};

export const validateKanbanConfig = (config: KanbanConfig): string[] => {
  const errors: string[] = [];
  
  if (config.height && !config.height.match(/^\d+(px|%|vh|vw)$/)) {
    errors.push('Height deve ser um valor válido (ex: 600px, 100%, 80vh)');
  }
  
  if (config.maxHeight && !config.maxHeight.match(/^\d+(px|%|vh|vw)$/)) {
    errors.push('MaxHeight deve ser um valor válido (ex: 600px, 100%, 80vh)');
  }
  
  if (config.width && !config.width.match(/^\d+(px|%|vw)$/)) {
    errors.push('Width deve ser um valor válido (ex: 100%, 800px, 90vw)');
  }
  
  if (config.maxWidth && !config.maxWidth.match(/^\d+(px|%|vw)$/)) {
    errors.push('MaxWidth deve ser um valor válido (ex: 100%, 1200px, 90vw)');
  }
  
  return errors;
};

export const getKanbanConfigDefaults = (): KanbanConfig => {
  return createKanbanConfig();
};

export const createKanbanTheme = (overrides: Partial<KanbanTheme> = {}): KanbanTheme => {
  return {
    ...defaultKanbanTheme,
    ...overrides,
  };
};
