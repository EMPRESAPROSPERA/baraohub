/**
 * Registro e Inicialização de Módulos
 * 
 * Este arquivo importa e registra todos os módulos do sistema
 */

import { registerModule, initializeModuleSystem } from './moduleLoader';

// Importar configurações dos módulos
import dashboardConfig from '@/modules/dashboard/config';
import comercialConfig from '@/modules/comercial/config';
import atendimentoConfig from '@/modules/comercial/atendimento/config';
import posVendaConfig from '@/modules/pos-venda/config';
import financeiroConfig from '@/modules/financeiro/config';
import marketingConfig from '@/modules/marketing/config';
import integracoesConfig from '@/modules/integracoes/config';
import whatsappLiveConfig from '@/modules/whatsapp-live/config';
import sistemaConfig from '@/modules/sistema/config';
import parceirosConfig from '@/modules/parceiros/config';
import indicacoesConfig from '@/modules/indicacoes/config';
import planejamentoConfig from '@/modules/planejamento/config';
import gestaoConfig from '@/modules/gestao/config';
import configuracoesConfig from '@/modules/configuracoes/config';

/**
 * Inicializa e registra todos os módulos do sistema
 */
export function initializeModules(): void {
  console.log('[ModuleRegistry] Inicializando módulos...');
  
  // Inicializar o sistema
  initializeModuleSystem();
  
  // Registrar módulos na ordem definida
  console.log('[ModuleRegistry] Registrando módulo: Dashboard');
  registerModule(dashboardConfig);
  
  console.log('[ModuleRegistry] Registrando módulo: Comercial');
  registerModule(comercialConfig);
  
  console.log('[ModuleRegistry] Registrando módulo: Atendimento');
  registerModule(atendimentoConfig);
  
  console.log('[ModuleRegistry] Registrando módulo: Pós-venda');
  registerModule(posVendaConfig);
  
  console.log('[ModuleRegistry] Registrando módulo: Financeiro');
  registerModule(financeiroConfig);
  
  console.log('[ModuleRegistry] Registrando módulo: Marketing');
  registerModule(marketingConfig);
  
  console.log('[ModuleRegistry] Registrando módulo: Integrações');
  registerModule(integracoesConfig);
  
  console.log('[ModuleRegistry] Registrando módulo: WhatsApp Live');
  registerModule(whatsappLiveConfig);
  
  console.log('[ModuleRegistry] Registrando módulo: Sistema');
  registerModule(sistemaConfig);
  
  console.log('[ModuleRegistry] Registrando módulo: Parceiros');
  registerModule(parceirosConfig);
  
  console.log('[ModuleRegistry] Registrando módulo: Indicações');
  registerModule(indicacoesConfig);
  
  console.log('[ModuleRegistry] Registrando módulo: Planejamento');
  registerModule(planejamentoConfig);
  
  console.log('[ModuleRegistry] Registrando módulo: Gestão');
  registerModule(gestaoConfig);
  
  console.log('[ModuleRegistry] Registrando módulo: Configurações');
  registerModule(configuracoesConfig);
  
  console.log('[ModuleRegistry] Todos os módulos registrados com sucesso!');
}


