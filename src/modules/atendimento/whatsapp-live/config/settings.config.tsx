/**
 * Configuração de Settings - Módulo WhatsApp Live
 */

import { SettingsPageConfig } from '@/core/systems/module-loader';
import { Eye, Mic } from 'lucide-react';

// Import direto (sem lazy para evitar erro React 18 dev mode)
import LiveViewSettings from '../pages/LiveViewSettings';
import AudioTestSettings from '../pages/AudioTestSettings';

export const whatsappLiveSettingsConfig: SettingsPageConfig[] = [
  {
    id: 'live-view',
    label: 'Live View',
    icon: Eye,
    component: LiveViewSettings,
    category: 'WhatsApp Live',
    description: 'Visualização em tempo real de conversas WhatsApp',
    group: 'modulo', // ✅ Configuração de MÓDULO
    show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin',
    order: 120 // Módulos aparecem depois do core
  },
  {
    id: 'audio-test',
    label: 'Teste de Áudio',
    icon: Mic,
    component: AudioTestSettings,
    category: 'WhatsApp Live',
    description: 'Teste funcionalidades de áudio WhatsApp',
    group: 'modulo', // ✅ Configuração de MÓDULO
    show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin',
    order: 130 // Módulos aparecem depois do core
  }
];



