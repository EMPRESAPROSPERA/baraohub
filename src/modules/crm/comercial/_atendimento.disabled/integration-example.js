/**
 * Exemplo de Integração do Módulo Atendimento
 * Demonstra como usar o módulo em diferentes cenários
 */

// ===== CENÁRIO 1: SISTEMA GLOBAL DISPONÍVEL =====
// Quando o sistema global está disponível, o módulo herda automaticamente

import { initAtendimentoModule } from './index.js';

async function initWithGlobalSystem() {
  console.log('🌍 Inicializando com sistema global...');
  
  const module = await initAtendimentoModule();
  const info = module.getInfo();
  
  console.log('✅ Módulo inicializado:', info);
  console.log('🎨 Sistema global ativo - herança de estilos funcionando');
}

// ===== CENÁRIO 2: SISTEMA GLOBAL NÃO DISPONÍVEL =====
// Quando o sistema global não está disponível, usa fallbacks

async function initWithoutGlobalSystem() {
  console.log('🔧 Inicializando sem sistema global...');
  
  // Remove sistema global temporariamente para teste
  document.documentElement.removeAttribute('data-global-system');
  
  const module = await initAtendimentoModule();
  const info = module.getInfo();
  
  console.log('✅ Módulo inicializado:', info);
  console.log('🛡️ Usando fallbacks - módulo funciona independentemente');
}

// ===== CENÁRIO 3: CARREGAMENTO DINÂMICO DE COMPONENTES =====
async function loadComponentsDynamically() {
  const module = await initAtendimentoModule();
  
  // Carrega componentes sob demanda
  const ChatHeader = await module.loadComponent('ChatHeader');
  const MessageList = await module.loadComponent('MessageList');
  const LeadDetailsPanel = await module.loadComponent('LeadDetailsPanel');
  
  console.log('📦 Componentes carregados dinamicamente');
  
  return { ChatHeader, MessageList, LeadDetailsPanel };
}

// ===== CENÁRIO 4: MONITORAMENTO DE MUDANÇAS DE TEMA =====
function setupThemeMonitoring() {
  // Escuta mudanças de tema
  window.addEventListener('atendimento-theme-change', (event) => {
    const { isDark, globalSystemAvailable } = event.detail;
    
    console.log(`🎨 Tema alterado para ${isDark ? 'escuro' : 'claro'}`);
    console.log(`🔧 Sistema global: ${globalSystemAvailable ? 'ativo' : 'fallback'}`);
    
    // Aqui você pode fazer ajustes específicos baseados no tema
    if (isDark) {
      document.body.classList.add('dark-theme-active');
    } else {
      document.body.classList.remove('dark-theme-active');
    }
  });
}

// ===== CENÁRIO 5: INSTALAÇÃO/DESINSTALAÇÃO =====
async function moduleLifecycle() {
  console.log('🔄 Demonstração do ciclo de vida do módulo...');
  
  // 1. Instalação
  const module = await initAtendimentoModule();
  console.log('✅ Módulo instalado');
  
  // 2. Uso
  const component = await module.loadComponent('ChatHeader');
  console.log('📦 Componente carregado');
  
  // 3. Desinstalação
  await module.uninstall();
  console.log('🗑️ Módulo desinstalado');
}

// ===== CENÁRIO 6: MÚLTIPLOS MÓDULOS =====
// Exemplo de como múltiplos módulos podem coexistir

async function multipleModulesExample() {
  console.log('🔀 Exemplo com múltiplos módulos...');
  
  // Módulo Atendimento
  const atendimentoModule = await initAtendimentoModule();
  
  // Outros módulos poderiam ser inicializados aqui
  // const vendasModule = await initVendasModule();
  // const financeiroModule = await initFinanceiroModule();
  
  // Cada módulo mantém seus próprios estilos e componentes
  console.log('📦 Múltiplos módulos funcionando independentemente');
}

// ===== CENÁRIO 7: CONFIGURAÇÃO PERSONALIZADA =====
import atendimentoConfig from './atendimento.config.js';

function customizeModuleConfig() {
  console.log('⚙️ Personalizando configuração do módulo...');
  
  // Modifica configuração antes da inicialização
  atendimentoConfig.theme.colors.primary = 'var(--custom-primary-color)';
  atendimentoConfig.routes.base = '/custom-atendimento';
  
  console.log('🎨 Configuração personalizada aplicada');
}

// ===== CENÁRIO 8: DEBUGGING E MONITORAMENTO =====
function setupDebugging() {
  console.log('🐛 Configurando debugging...');
  
  // Monitora eventos do módulo
  window.addEventListener('atendimento-module-ready', (event) => {
    console.log('🚀 Módulo pronto:', event.detail);
  });
  
  // Obtém informações do sistema periodicamente
  setInterval(() => {
    const styleInfo = getAtendimentoStyleInfo();
    if (styleInfo) {
      console.log('📊 Status do sistema:', styleInfo);
    }
  }, 30000); // A cada 30 segundos
}

// ===== EXECUÇÃO DOS EXEMPLOS =====
export async function runExamples() {
  console.log('🚀 Executando exemplos de integração...\n');
  
  try {
    // Exemplo básico
    await initWithGlobalSystem();
    
    // Configuração de monitoramento
    setupThemeMonitoring();
    setupDebugging();
    
    // Carregamento dinâmico
    await loadComponentsDynamically();
    
    // Múltiplos módulos
    await multipleModulesExample();
    
    // Configuração personalizada
    customizeModuleConfig();
    
    console.log('\n✅ Todos os exemplos executados com sucesso!');
    
  } catch (error) {
    console.error('❌ Erro ao executar exemplos:', error);
  }
}

// Auto-execução em desenvolvimento
if (process.env.NODE_ENV === 'development') {
  // Descomente para executar automaticamente
  // runExamples();
}

export {
  initWithGlobalSystem,
  initWithoutGlobalSystem,
  loadComponentsDynamically,
  setupThemeMonitoring,
  moduleLifecycle,
  multipleModulesExample,
  customizeModuleConfig,
  setupDebugging
};
