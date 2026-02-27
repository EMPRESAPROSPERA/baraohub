/**
 * useSemanticColor Hook
 * Hook para acessar cores semânticas do tema atual
 * Criado: 04/12/2025
 */

import { useCallback } from 'react';
import { useTheme } from './useTheme';
import { getSemanticClasses, getSemanticColor } from '../semantic-colors';

export interface UseSemanticColorReturn {
  // Obter cor por contexto
  getColor: (
    context: 'status' | 'assignment' | 'priority' | 'special',
    type: string,
    variant?: 'base' | 'light' | 'dark' | 'text'
  ) => string;
  
  // Obter classes CSS por contexto
  getClasses: (
    context: 'status' | 'assignment',
    type: string,
    element?: 'bg' | 'text' | 'border' | 'badge' | 'hover'
  ) => string;
  
  // Atalhos para cores comuns
  assignedColor: string;
  freeColor: string;
  successColor: string;
  warningColor: string;
  dangerColor: string;
  
  // Atalhos para classes
  assignedClasses: {
    border: string;
    bg: string;
    badge: string;
  };
  freeClasses: {
    border: string;
    bg: string;
    badge: string;
  };
}

/**
 * Hook para acessar cores semânticas de forma fácil
 * 
 * @example
 * ```tsx
 * const { assignedColor, getClasses } = useSemanticColor();
 * 
 * // Usar cor diretamente
 * <div style={{ borderColor: assignedColor }}>...</div>
 * 
 * // Usar classes CSS
 * <div className={getClasses('assignment', 'assigned', 'border')}>...</div>
 * ```
 */
export function useSemanticColor(): UseSemanticColorReturn {
  const { theme } = useTheme();

  /**
   * Obter cor semântica
   */
  const getColor = useCallback((
    context: 'status' | 'assignment' | 'priority' | 'special',
    type: string,
    variant: 'base' | 'light' | 'dark' | 'text' = 'base'
  ): string => {
    // Se tema customizado tiver override, usar
    if (theme?.colors) {
      const colorKey = `${context}-${type}-${variant}`;
      if (colorKey in theme.colors) {
        return theme.colors[colorKey];
      }
    }

    // Fallback para cores semânticas padrão
    return getSemanticColor(context, type, variant);
  }, [theme]);

  /**
   * Obter classes CSS
   */
  const getClasses = useCallback((
    context: 'status' | 'assignment',
    type: string,
    element: 'bg' | 'text' | 'border' | 'badge' | 'hover' = 'bg'
  ): string => {
    return getSemanticClasses(context, type, element);
  }, []);

  // Atalhos para cores comuns
  const assignedColor = getColor('assignment', 'assigned', 'base');
  const freeColor = getColor('assignment', 'free', 'base');
  const successColor = getColor('status', 'success', 'base');
  const warningColor = getColor('status', 'warning', 'base');
  const dangerColor = getColor('status', 'danger', 'base');

  // Atalhos para classes
  const assignedClasses = {
    border: getClasses('assignment', 'assigned', 'border'),
    bg: getClasses('assignment', 'assigned', 'bg'),
    badge: getClasses('assignment', 'assigned', 'badge'),
  };

  const freeClasses = {
    border: getClasses('assignment', 'free', 'border'),
    bg: getClasses('assignment', 'free', 'bg'),
    badge: getClasses('assignment', 'free', 'badge'),
  };

  return {
    getColor,
    getClasses,
    assignedColor,
    freeColor,
    successColor,
    warningColor,
    dangerColor,
    assignedClasses,
    freeClasses,
  };
}

