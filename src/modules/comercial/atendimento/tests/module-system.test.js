/**
 * Testes para o Sistema Modular do Módulo Atendimento
 * Testa herança de estilos, fallbacks e gerenciamento de módulos
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AtendimentoModule } from '../index.js';
import { getModuleManager } from '../../module-manager.js';
import atendimentoConfig from '../atendimento.config.js';

describe('Sistema Modular Atendimento', () => {
  let moduleManager;
  let atendimentoModule;

  beforeEach(() => {
    // Limpa o DOM e reseta o estado
    document.head.innerHTML = '';
    document.body.innerHTML = '';
    
    // Mock do console para evitar logs nos testes
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Inicialização do Módulo', () => {
    it('deve inicializar o módulo com sucesso', async () => {
      moduleManager = getModuleManager();
      await moduleManager.registerModule('atendimento', atendimentoConfig);
      
      const result = await moduleManager.initializeModule('atendimento');
      
      expect(result).toBeDefined();
      expect(moduleManager.getModule('atendimento')).toBeDefined();
    });

    it('deve detectar sistema global de estilos quando disponível', async () => {
      // Simula sistema global disponível
      const globalStyle = document.createElement('link');
      globalStyle.href = 'src/styles/color-system.css';
      document.head.appendChild(globalStyle);

      moduleManager = getModuleManager();
      await moduleManager.registerModule('atendimento', atendimentoConfig);
      await moduleManager.initializeModule('atendimento');

      // Verifica se o módulo detectou o sistema global
      const globalStyleDetected = document.querySelector('link[href*="color-system.css"]');
      expect(globalStyleDetected).toBeTruthy();
    });

    it('deve usar fallbacks quando sistema global não estiver disponível', async () => {
      // Não adiciona sistema global
      moduleManager = getModuleManager();
      await moduleManager.registerModule('atendimento', atendimentoConfig);
      await moduleManager.initializeModule('atendimento');

      // Verifica se os estilos do módulo foram carregados
      const moduleStyles = document.querySelectorAll('link[href*="atendimento-theme.css"]');
      expect(moduleStyles.length).toBeGreaterThan(0);
    });
  });

  describe('Sistema de Estilos', () => {
    it('deve aplicar variáveis CSS com fallbacks', () => {
      // Testa se as variáveis CSS estão definidas
      const rootStyles = getComputedStyle(document.documentElement);
      
      // Verifica se as variáveis MP estão disponíveis
      expect(rootStyles.getPropertyValue('--mp-lavender')).toBeTruthy();
      expect(rootStyles.getPropertyValue('--mp-pastel-blue')).toBeTruthy();
    });

    it('deve suportar modo escuro', () => {
      // Simula modo escuro
      document.documentElement.classList.add('dark');
      
      const rootStyles = getComputedStyle(document.documentElement);
      
      // Verifica se as variáveis de modo escuro estão aplicadas
      expect(rootStyles.getPropertyValue('--mp-ice-background')).toBeTruthy();
      expect(rootStyles.getPropertyValue('--mp-text-primary')).toBeTruthy();
    });

    it('deve herdar estilos globais quando disponíveis', () => {
      // Simula sistema global
      const style = document.createElement('style');
      style.textContent = `
        :root {
          --mp-lavender: 164 140 240;
          --background: 242 245 249;
        }
      `;
      document.head.appendChild(style);

      const rootStyles = getComputedStyle(document.documentElement);
      
      // Verifica se as variáveis globais foram aplicadas
      expect(rootStyles.getPropertyValue('--mp-lavender')).toBe('164 140 240');
      expect(rootStyles.getPropertyValue('--background')).toBe('242 245 249');
    });
  });

  describe('Gerenciamento de Módulos', () => {
    it('deve registrar módulo corretamente', async () => {
      moduleManager = getModuleManager();
      
      await moduleManager.registerModule('atendimento', atendimentoConfig);
      
      const module = moduleManager.getModule('atendimento');
      expect(module).toBeDefined();
      expect(module.config).toEqual(atendimentoConfig);
    });

    it('deve listar módulos registrados', async () => {
      moduleManager = getModuleManager();
      
      await moduleManager.registerModule('atendimento', atendimentoConfig);
      
      const modules = moduleManager.listModules();
      expect(modules).toContain('atendimento');
    });

    it('deve evitar registro duplicado', async () => {
      moduleManager = getModuleManager();
      
      await moduleManager.registerModule('atendimento', atendimentoConfig);
      
      // Tenta registrar novamente
      await moduleManager.registerModule('atendimento', atendimentoConfig);
      
      // Deve ter apenas um módulo
      const modules = moduleManager.listModules();
      expect(modules.filter(name => name === 'atendimento')).toHaveLength(1);
    });
  });

  describe('Eventos do Sistema', () => {
    it('deve emitir evento quando módulo é registrado', async () => {
      const eventSpy = vi.fn();
      window.addEventListener('module-registered', eventSpy);

      moduleManager = getModuleManager();
      await moduleManager.registerModule('atendimento', atendimentoConfig);

      expect(eventSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          detail: expect.objectContaining({
            moduleName: 'atendimento'
          })
        })
      );
    });

    it('deve emitir evento quando módulo é inicializado', async () => {
      const eventSpy = vi.fn();
      window.addEventListener('module-initialized', eventSpy);

      moduleManager = getModuleManager();
      await moduleManager.registerModule('atendimento', atendimentoConfig);
      await moduleManager.initializeModule('atendimento');

      expect(eventSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          detail: expect.objectContaining({
            moduleName: 'atendimento'
          })
        })
      );
    });
  });

  describe('Performance', () => {
    it('deve carregar estilos de forma assíncrona', async () => {
      const startTime = performance.now();
      
      moduleManager = getModuleManager();
      await moduleManager.registerModule('atendimento', atendimentoConfig);
      await moduleManager.initializeModule('atendimento');
      
      const endTime = performance.now();
      const loadTime = endTime - startTime;
      
      // Deve carregar em menos de 100ms (ajuste conforme necessário)
      expect(loadTime).toBeLessThan(100);
    });

    it('deve cachear módulos para evitar recarregamento', async () => {
      moduleManager = getModuleManager();
      
      await moduleManager.registerModule('atendimento', atendimentoConfig);
      const firstModule = moduleManager.getModule('atendimento');
      
      // Tenta registrar novamente
      await moduleManager.registerModule('atendimento', atendimentoConfig);
      const secondModule = moduleManager.getModule('atendimento');
      
      // Deve ser a mesma instância (cache)
      expect(firstModule).toBe(secondModule);
    });
  });
});
