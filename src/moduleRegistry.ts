/**
 * Registro e Inicialização de Módulos
 * 
 * Este arquivo importa e registra todos os módulos do sistema
 */

import { initializeModuleSystem, registerModule } from '@/core/systems/module-loader';

// Importar configurações dos módulos
import homeConfig from '@/modules/plataforma/home/_base/config';
import comercialConfig from '@/modules/comercial/crm/nicho/madereira/comercial/config'; // Supermódulo mantido temporariamente
// import atendimentoConfig from '@/modules/plataforma/atendimento/_base/config'; // Módulo isolado
import posVendaConfig from '@/modules/comercial/pos-venda/nicho/madereira/config';
import financeiroConfig from '@/modules/financeiro/financeiro/config';
import marketingConfig from '@/modules/comercial/marketing/nicho/madereira/config';
import integracoesConfig from '@/modules/plataforma/integracoes/nicho/madereira/config';
// whatsappLiveConfig removido - agora é submódulo de atendimento
import sistemaConfig from '@/modules/plataforma/sistema/_base/config';
import parceirosConfig from '@/modules/gestao/parceiros/nicho/madereira/config';
import indicacoesConfig from '@/modules/comercial/indicacoes/_base/config';
import planejamentoConfig from '@/modules/gestao/gestao/nicho/madereira/planejamento/config';
import gestaoConfig from '@/modules/gestao/gestao/nicho/madereira/config';
import configuracoesConfig from '@/modules/plataforma/configuracoes/_base/config';
import coreAutomationsModuleConfig from '@/core/modules/automation/config';
import automationsConfig from '@/modules/automations/builder/config';
import precificacaoMadeirasConfig from '@/modules/financeiro/precificacao/nicho/madereira/config';
import precificacaoMoveisConfig from '@/modules/financeiro/precificacao/nicho/moveis/config';

/**
 * Inicializa e registra todos os módulos do sistema
 */
export function initializeModules(): void {
  console.log('[ModuleRegistry] Inicializando módulos...');
  
  // Inicializar o sistema
  initializeModuleSystem();
  
  // Registrar módulos na ordem definida
  console.log('[ModuleRegistry] Registrando módulo: Dashboard');
  registerModule(homeConfig);
  
  console.log('[ModuleRegistry] Registrando módulo: Comercial');
  registerModule(comercialConfig);
  
  // console.log('[ModuleRegistry] Registrando módulo: Atendimento'); // Módulo isolado
  // registerModule(atendimentoConfig);
  
  console.log('[ModuleRegistry] Registrando módulo: Pós-venda');
  registerModule(posVendaConfig);
  
  console.log('[ModuleRegistry] Registrando módulo: Financeiro');
  registerModule(financeiroConfig);
  
  console.log('[ModuleRegistry] Registrando módulo: Marketing');
  registerModule(marketingConfig);
  
  console.log('[ModuleRegistry] Registrando módulo: Integrações');
  registerModule(integracoesConfig);

  console.log('[ModuleRegistry] Registrando módulo: Automações (Core)');
  registerModule(coreAutomationsModuleConfig);
  
  // WhatsApp Live agora é submódulo de atendimento
  console.log('[ModuleRegistry] WhatsApp Live agora é submódulo de Atendimento');
  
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

  console.log('[ModuleRegistry] Registrando módulo: Automações internas');
  registerModule(automationsConfig);
  
  console.log('[ModuleRegistry] Registrando módulo: Precificação Madeiras');
  registerModule(precificacaoMadeirasConfig);
  
  console.log('[ModuleRegistry] Registrando módulo: Precificação Móveis');
  registerModule(precificacaoMoveisConfig);
  
  console.log('[ModuleRegistry] Todos os módulos registrados com sucesso!');
}


