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

    const applyTheme = (settings: any) => {
      if (settings?.colors) {
        const root = document.documentElement;
        if (settings.colors.primary) {
          root.style.setProperty('--primary', settings.colors.primary);
        }
        if (settings.colors.primaryForeground) {
          root.style.setProperty('--primary-foreground', settings.colors.primaryForeground);
        }
        if (settings.colors.radius) {
          root.style.setProperty('--radius', settings.colors.radius);
        }
      }
    };

    const loadDynamicTheme = async () => {
      try {
        // 1. Tentar carregar do Cache primeiro (Instantâneo)
        const cacheKey = `theme_settings_${companyId}`;
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          try {
            const settings = JSON.parse(cached);
            applyTheme(settings);
          } catch (e) {
            console.warn("[ThemeEngine] Erro ao parsear cache de tema");
          }
        }

        // 2. Buscar no banco em background
        const settings = await themeRepository.getThemeSettings(companyId);
        
        if (settings) {
          applyTheme(settings);
          localStorage.setItem(cacheKey, JSON.stringify(settings));
          console.log(`[ThemeEngine] Tema dinâmico sincronizado para empresa ${companyId}`);
        }
      } catch (error) {
        console.error("[ThemeEngine] Erro ao carregar tema dinâmico:", error);
      }
    };

    loadDynamicTheme();
  }, [companyId]);

  return null; // Componente "Invisible System"
};
