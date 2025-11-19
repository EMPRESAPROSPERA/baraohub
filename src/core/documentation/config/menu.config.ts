/**
 * Configuração de Menu - Módulo de Documentação
 */

import { MenuItemConfig } from '@/core/systems/module-loader';
import { BookOpen } from 'lucide-react';

export const documentationMenuConfig: MenuItemConfig[] = [
  {
    id: 'wiki',
    label: 'Documentação',
    path: '/configuracoes/wiki',
    icon: BookOpen,
    description: 'Wiki técnica com documentação do sistema',
    show: true, // Visível para todos os usuários autenticados
    order: 50
  }
];



























