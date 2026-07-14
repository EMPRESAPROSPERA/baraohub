/**
 * Configuração de Menu - Módulo Comercial (Super Módulo Guarda-chuva)
 * 
 * Define os itens de menu que este módulo contribui para o sistema.
 * Este é um super módulo que agrupa CRM, Atendimento, Vendas, Disparo e Indicadores.
 */

import { MenuItemConfig } from '@/core/systems/module-loader';
import { ModuleAccessService } from '@/core/modules/users/services/moduleAccessService';
import { PackageCheck, UserPlus, Users } from 'lucide-react';

export const comercialMenuConfig: MenuItemConfig[] = [
  {
    id: 'comercial',
    label: 'Comercial',
    icon: Users,
    description: 'Área comercial completa - CRM, Atendimento, Vendas e mais',
    show: (permissions) => {
      return ModuleAccessService.canAccessSync('comercial', permissions);
    },
    children: [
      {
        id: 'comercial-crm',
        label: 'CRM',
        path: '/comercial/crm',
        description: 'Gestão de funis e negócios',
        show: false
      },
      {
        id: 'comercial-atendimento',
        label: 'Atendimento Live',
        path: '/comercial/atendimento-live',
        description: 'Atendimento em tempo real via WhatsApp',
        show: false
      },
      {
        id: 'comercial-vendas',
        label: 'Vendas',
        path: '/comercial/orcamentos/lista',
        description: 'Gestão de vendas',
        show: false
      },
      {
        id: 'comercial-disparo',
        label: 'Disparo em Massa',
        path: '/comercial/disparo',
        description: 'Envio de mensagens em massa',
        show: true
      },
      {
        id: 'comercial-indicadores',
        label: 'Indicadores',
        path: '/comercial/indicadores',
        description: 'Métricas e performance comercial',
        // Esconder para Móveis — painel é exclusivo de Madeiras.
        show: () => {
          try {
            const code = (localStorage.getItem('activeCompanyCode') || '').toUpperCase();
            return code !== 'MOVEIS';
          } catch {
            return true;
          }
        }
      },
      {
        // Exclusivo Barão dos Móveis — a página guarda por nicho.
        id: 'comercial-clientes',
        label: 'Clientes',
        path: '/comercial/clientes',
        icon: UserPlus,
        description: 'Consulta e cadastro de clientes (Móveis)',
        show: true
      },
      {
        id: 'comercial-encomendas',
        label: 'Encomendas',
        path: '/comercial/encomendas',
        icon: PackageCheck,
        description: 'Acompanhamento de encomendas e entregas de Móveis',
        show: () => {
          try {
            const code = (
              localStorage.getItem('currentCompanyCode') ||
              localStorage.getItem('activeCompanyCode') ||
              ''
            ).toUpperCase();
            return code === 'MOVEIS';
          } catch {
            return false;
          }
        }
      }
    ],
    order: 2
  }
];
