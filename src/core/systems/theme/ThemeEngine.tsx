// @ts-nocheck

import { useEffect } from 'react';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { themeRepository } from '@/core/repositories/ThemeRepository';

/**
 * ThemeEngine
 * 
 * Responsável por buscar as configurações de tema da empresa ativa no banco de dados
 * e injetar as variáveis CSS no navegador em tempo de execução.
 * 
 * Isso permite que alterações no design (cores, bordas) sejam aplicadas instantaneamente
 * sem necessidade de deploy ou alteração de código CSS hardcoded.
 */
export const ThemeEngine = () => {
  console.log('[BOOT 26] ThemeEngine start');
  const { data } = useCompanyScope();
  const companyId = data?.companyId;
  console.log('[BOOT 27] ThemeEngine after useCompanyScope', {
    companyId,
  });

  useEffect(() => {
    if (!companyId) return;

    const loadDynamicTheme = async () => {
      try {
        const settings = await themeRepository.getThemeSettings(companyId);
        
        if (settings?.colors) {
          const root = document.documentElement;
          
          // Injeta Variáveis Principais
          if (settings.colors.primary) {
            root.style.setProperty('--primary', settings.colors.primary);
          }
          if (settings.colors.primaryForeground) {
            root.style.setProperty('--primary-foreground', settings.colors.primaryForeground);
          }
          if (settings.colors.radius) {
            root.style.setProperty('--radius', settings.colors.radius);
          }

          // Se tiver gradiente configurado no banco, atualiza a classe
          // Nota: Como classes CSS não são editáveis via JS facilmente, usamos Variaveis.
          // O .bg-gradient-brand já usa from-primary to-primary/80, então mudar --primary já resolve 90%.
          // Se quisermos customizar o gradiente inteiro, precisaríamos de uma variavel --brand-gradient.
          
          console.log(`[ThemeEngine] Tema dinâmico aplicado para empresa ${companyId}`);
        }
      } catch (error) {
        console.error("[ThemeEngine] Erro ao carregar tema dinâmico:", error);
      }
    };

    loadDynamicTheme();
  }, [companyId]);

  return null; // Componente "Invisible System"
};
