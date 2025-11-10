/**
 * Sistema de Carregamento de Estilos - Módulo Atendimento
 * Detecta e carrega estilos automaticamente com fallbacks
 */

class AtendimentoStyleLoader {
  constructor() {
    this.globalSystemAvailable = false;
    this.moduleStylesLoaded = false;
    this.init();
  }

  /**
   * Inicializa o sistema de estilos
   */
  init() {
    this.detectGlobalSystem();
    this.loadModuleStyles();
    this.setupSystemIndicator();
    this.setupThemeDetection();
  }

  /**
   * Detecta se o sistema global de estilos está disponível
   */
  detectGlobalSystem() {
    // Verifica se as variáveis globais existem
    const testElement = document.createElement('div');
    testElement.style.setProperty('--test-global', '1');
    
    // Verifica se as variáveis MP existem
    const mpLavender = getComputedStyle(document.documentElement)
      .getPropertyValue('--mp-lavender');
    
    const glassBgLight = getComputedStyle(document.documentElement)
      .getPropertyValue('--glass-bg-light');
    
    this.globalSystemAvailable = mpLavender && mpLavender.trim() !== '' && 
                                glassBgLight && glassBgLight.trim() !== '';
    
    // Marca o documento com o status do sistema
    if (this.globalSystemAvailable) {
      document.documentElement.setAttribute('data-global-system', 'true');
      console.log('✅ Módulo Atendimento: Sistema global de estilos detectado');
    } else {
      document.documentElement.setAttribute('data-global-system', 'false');
      console.warn('⚠️ Módulo Atendimento: Sistema global não encontrado, usando fallbacks');
    }
  }

  /**
   * Carrega os estilos específicos do módulo
   */
  loadModuleStyles() {
    if (this.moduleStylesLoaded) return;

    const styles = [
      'src/styles/modules/atendimento/atendimento-theme.css',
      'src/styles/modules/atendimento/style-inheritance.css'
    ];

    styles.forEach(stylePath => {
      this.loadStyleSheet(stylePath);
    });

    this.moduleStylesLoaded = true;
    console.log('📦 Módulo Atendimento: Estilos carregados');
  }

  /**
   * Carrega uma folha de estilo
   */
  loadStyleSheet(href) {
    // Verifica se já foi carregada
    if (document.querySelector(`link[href*="${href}"]`)) {
      return;
    }

    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.setAttribute('data-module', 'atendimento');
    link.setAttribute('data-priority', this.globalSystemAvailable ? 'inherit' : 'fallback');
    
    // Adiciona ao head
    document.head.appendChild(link);
    
    // Callback quando carregado
    link.onload = () => {
      console.log(`✅ Módulo Atendimento: Estilo carregado - ${href}`);
    };
    
    link.onerror = () => {
      console.error(`❌ Módulo Atendimento: Erro ao carregar estilo - ${href}`);
    };
  }

  /**
   * Configura o indicador visual do sistema
   */
  setupSystemIndicator() {
    if (process.env.NODE_ENV !== 'development') return;

    const indicator = document.createElement('div');
    indicator.className = `atendimento-system-indicator ${this.globalSystemAvailable ? 'global' : 'fallback'}`;
    indicator.textContent = this.globalSystemAvailable ? 'GLOBAL' : 'FALLBACK';
    indicator.title = this.globalSystemAvailable 
      ? 'Sistema global de estilos ativo' 
      : 'Usando estilos de fallback';
    
    document.body.appendChild(indicator);
  }

  /**
   * Configura detecção automática de mudanças de tema
   */
  setupThemeDetection() {
    // Detecta mudanças no atributo de tema
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'attributes' && 
            mutation.attributeName === 'class') {
          this.handleThemeChange();
        }
      });
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class']
    });
  }

  /**
   * Manipula mudanças de tema
   */
  handleThemeChange() {
    const isDark = document.documentElement.classList.contains('dark');
    console.log(`🎨 Módulo Atendimento: Tema alterado para ${isDark ? 'escuro' : 'claro'}`);
    
    // Dispara evento customizado
    window.dispatchEvent(new CustomEvent('atendimento-theme-change', {
      detail: { isDark, globalSystemAvailable: this.globalSystemAvailable }
    }));
  }

  /**
   * Retorna informações sobre o sistema de estilos
   */
  getSystemInfo() {
    return {
      globalSystemAvailable: this.globalSystemAvailable,
      moduleStylesLoaded: this.moduleStylesLoaded,
      theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Força recarregamento dos estilos
   */
  reloadStyles() {
    this.moduleStylesLoaded = false;
    this.loadModuleStyles();
  }

  /**
   * Verifica se um estilo específico está disponível
   */
  isStyleAvailable(styleName) {
    const computedStyle = getComputedStyle(document.documentElement);
    const value = computedStyle.getPropertyValue(`--${styleName}`);
    return value && value.trim() !== '';
  }
}

// Instância global do loader
let atendimentoStyleLoader;

/**
 * Inicializa o sistema de estilos do módulo atendimento
 */
export function initAtendimentoStyles() {
  if (!atendimentoStyleLoader) {
    atendimentoStyleLoader = new AtendimentoStyleLoader();
  }
  return atendimentoStyleLoader;
}

/**
 * Obtém informações sobre o sistema de estilos
 */
export function getAtendimentoStyleInfo() {
  return atendimentoStyleLoader ? atendimentoStyleLoader.getSystemInfo() : null;
}

/**
 * Força recarregamento dos estilos
 */
export function reloadAtendimentoStyles() {
  if (atendimentoStyleLoader) {
    atendimentoStyleLoader.reloadStyles();
  }
}

// Auto-inicialização quando o módulo é carregado
if (typeof window !== 'undefined') {
  // Aguarda o DOM estar pronto
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAtendimentoStyles);
  } else {
    initAtendimentoStyles();
  }
}

export default AtendimentoStyleLoader;
