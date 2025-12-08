/**
 * Configuração de Settings - Módulo Financeiro
 */

import { SettingsPageConfig } from '@/core/systems/module-loader';
import { DollarSign, CreditCard, FileText } from 'lucide-react';

// Import dos componentes separados
import { AsaasSettings } from '../settings/components/AsaasSettings';
import { NotaFiscalSettings } from '../settings/components/NotaFiscalSettings';

export const financeiroSettingsConfig: SettingsPageConfig[] = [
  {
    id: 'financeiro-integrations',
    label: 'Integrações Financeiras',
    icon: DollarSign,
    component: AsaasSettings, // Componente padrão (primeira opção)
    category: 'Financeiro',
    description: 'Configure Asaas para pagamentos e emissão de NF',
    group: 'modulo',
    order: 120,
    show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin',
    children: [
      {
        id: 'financeiro-asaas',
        label: 'Asaas',
        icon: CreditCard,
        component: AsaasSettings,
        category: 'Financeiro',
        description: 'Gateway de pagamentos Asaas',
        group: 'modulo',
        show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin',
        order: 1
      },
      {
        id: 'financeiro-nf',
        label: 'Nota Fiscal',
        icon: FileText,
        component: NotaFiscalSettings,
        category: 'Financeiro',
        description: 'Emissão automática de notas fiscais',
        group: 'modulo',
        show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin',
        order: 2
      }
    ]
  }
];

