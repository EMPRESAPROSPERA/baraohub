/**
 * Module Helpers - Funções auxiliares para cores e ícones de módulos
 * 
 * Fornece cores padrão quando módulo não define suas próprias
 */

import { ModuleColorScheme } from '@/core/systems/module-loader';
import { Box, LucideIcon, Package } from 'lucide-react';

/**
 * Cores padrão quando módulo não define
 */
const DEFAULT_MODULE_COLORS: Record<string, ModuleColorScheme> = {
  // Core - Azul (infraestrutura)
  core: {
    badge: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    icon: 'bg-blue-50 dark:bg-blue-950',
    border: 'border-blue-500'
  },
  
  // Sistema - Cinza
  sistema: {
    badge: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200',
    icon: 'bg-gray-50 dark:bg-gray-950',
    border: 'border-gray-500'
  },
  
  // Atendimento - Verde
  atendimento: {
    badge: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    icon: 'bg-green-50 dark:bg-green-950',
    border: 'border-green-500'
  },
  
  // Integrações - Roxo
  integracoes: {
    badge: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
    icon: 'bg-purple-50 dark:bg-purple-950',
    border: 'border-purple-500'
  },
  
  // Comercial - Verde limão
  comercial: {
    badge: 'bg-lime-100 text-lime-800 dark:bg-lime-900 dark:text-lime-200',
    icon: 'bg-lime-50 dark:bg-lime-950',
    border: 'border-lime-500'
  },
  
  // Marketing - Rosa
  marketing: {
    badge: 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200',
    icon: 'bg-pink-50 dark:bg-pink-950',
    border: 'border-pink-500'
  },
  
  // Financeiro - Amarelo
  financeiro: {
    badge: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    icon: 'bg-yellow-50 dark:bg-yellow-950',
    border: 'border-yellow-500'
  },
  
  // WhatsApp Live - Teal
  'whatsapp-live': {
    badge: 'bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200',
    icon: 'bg-teal-50 dark:bg-teal-950',
    border: 'border-teal-500'
  }
};

/**
 * Obter esquema de cores para um módulo
 * 
 * Prioridade:
 * 1. Cores definidas no source do módulo
 * 2. Cores padrão pelo nome do módulo
 * 3. Cores core (fallback)
 * 
 * @param source - Informações de origem do setting
 * @param moduleName - Nome do módulo (fallback)
 * @returns Esquema de cores
 */
export function getModuleColors(
  source?: { type?: 'core' | 'module'; name?: string; colors?: ModuleColorScheme },
  moduleName?: string
): ModuleColorScheme {
  // 1. Usar cores definidas no source
  if (source?.colors) {
    return source.colors;
  }
  
  // 2. Usar cores padrão pelo nome
  const name = source?.name || moduleName || 'core';
  const key = source?.type === 'core' ? 'core' : name.toLowerCase();
  
  return DEFAULT_MODULE_COLORS[key] || DEFAULT_MODULE_COLORS.core;
}

/**
 * Obter ícone apropriado para origem
 * 
 * Prioridade:
 * 1. Ícone customizado do módulo
 * 2. Ícone padrão (Box para core, Package para módulo)
 * 
 * @param source - Informações de origem
 * @returns Ícone
 */
export function getSourceIcon(source?: { type?: 'core' | 'module'; sourceIcon?: LucideIcon }): LucideIcon {
  // 1. Usar ícone customizado se definido
  if (source?.sourceIcon) {
    return source.sourceIcon;
  }
  
  // 2. Usar ícone padrão
  return source?.type === 'core' ? Box : Package;
}

/**
 * Obter cores padrão disponíveis (para documentação)
 */
export function getAvailableColors() {
  return DEFAULT_MODULE_COLORS;
}



