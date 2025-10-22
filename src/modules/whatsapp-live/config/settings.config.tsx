/**
 * Configuração de Settings - Módulo WhatsApp Live
 */

import { lazy } from 'react';
import { SettingsPageConfig } from '@/core/module-loader';
import { Eye, Mic } from 'lucide-react';

const LiveViewSettings = lazy(() => import('../pages/LiveViewSettings'));
const AudioTestSettings = lazy(() => import('../pages/AudioTestSettings'));

export const whatsappLiveSettingsConfig: SettingsPageConfig[] = [
  {
    id: 'live-view',
    label: 'Live View',
    icon: Eye,
    component: LiveViewSettings,
    category: 'WhatsApp Live',
    description: 'Visualização em tempo real de conversas WhatsApp',
    show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin',
    order: 10
  },
  {
    id: 'audio-test',
    label: 'Teste de Áudio',
    icon: Mic,
    component: AudioTestSettings,
    category: 'WhatsApp Live',
    description: 'Teste funcionalidades de áudio WhatsApp',
    show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin',
    order: 20
  }
];



