/**
 * Configuração de Settings - Módulo de Documentação
 */

import { SettingsPageConfig } from '@/core/systems/module-loader';
import { BookOpen } from 'lucide-react';
import { WikiSettingsPage } from '../settings/components/WikiSettingsPage';

export const documentationSettingsConfig: SettingsPageConfig[] = [
  {
    id: 'wiki-settings',
    label: 'Documentação',
    icon: BookOpen,
    component: WikiSettingsPage,
    description: 'Configurações da Wiki e indexação de documentos',
    category: 'Sistema',  // Agrupar junto com outros módulos core/sistema
    order: 100
  }
];


