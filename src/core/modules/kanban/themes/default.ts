// Tema padrão do Kanban
import { KanbanTheme } from '../types';

export const defaultKanbanTheme: KanbanTheme = {
  // Cores
  primaryColor: '#3B82F6',
  secondaryColor: '#6B7280',
  backgroundColor: '#FFFFFF',
  cardBackground: '#FFFFFF',
  borderColor: '#E5E7EB',
  
  // Tipografia
  fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  fontSize: '14px',
  
  // Espaçamentos
  padding: '16px',
  margin: '8px',
  gap: '16px',
  
  // Bordas
  borderRadius: '8px',
  borderWidth: '1px',
  
  // Sombras
  shadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
  hoverShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
};

// Tema escuro
export const darkKanbanTheme: KanbanTheme = {
  ...defaultKanbanTheme,
  backgroundColor: '#1F2937',
  cardBackground: '#374151',
  borderColor: '#4B5563',
  primaryColor: '#60A5FA',
  secondaryColor: '#9CA3AF',
};

// Tema compacto
export const compactKanbanTheme: KanbanTheme = {
  ...defaultKanbanTheme,
  padding: '8px',
  margin: '4px',
  gap: '8px',
  fontSize: '12px',
  borderRadius: '4px',
};

// Tema espaçoso
export const spaciousKanbanTheme: KanbanTheme = {
  ...defaultKanbanTheme,
  padding: '24px',
  margin: '16px',
  gap: '24px',
  fontSize: '16px',
  borderRadius: '12px',
};
