/**
 * Design Tokens Hooks
 * React hooks for consuming design tokens in components
 *
 * Provides programmatic access to design token values for dynamic styling,
 * theme switching, and color management at the component level.
 */

import { useCallback, useMemo } from 'react';

/**
 * Type definitions for semantic colors
 */
type SemanticColorKey =
  | 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info'
  | 'text-primary' | 'text-secondary' | 'text-tertiary' | 'text-inverse' | 'text-disabled'
  | 'bg-primary' | 'bg-secondary' | 'bg-tertiary' | 'bg-dark'
  | 'border-light' | 'border-default' | 'border-dark';

type NeutralShade = 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950;

type SpacingKey = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl';

type DurationKey = 'fast' | 'base' | 'slow' | 'slower';

type EasingKey = 'linear' | 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out';

/**
 * Hook: useSemanticColor
 *
 * Access semantic colors programmatically.
 *
 * @param colorKey - Semantic color identifier (primary, success, text-primary, etc.)
 * @param isDarkMode - Optional override for dark mode detection
 * @returns HSL color value
 *
 * @example
 * const primaryColor = useSemanticColor('primary');
 * const textColor = useSemanticColor('text-primary');
 * const successColor = useSemanticColor('success');
 */
export const useSemanticColor = (
  colorKey: SemanticColorKey,
  isDarkMode?: boolean
): string => {
  const getColorFromCSS = useCallback((key: string): string => {
    // Get from CSS variable
    const cssVar = `--color-${key}`;
    const value = typeof window !== 'undefined'
      ? getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim()
      : '';

    return value || 'hsl(217 91% 60%)'; // Fallback to primary blue
  }, []);

  return useMemo(() => {
    const detectedDarkMode = isDarkMode ?? (
      typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
    );

    // Map color key to CSS variable name
    const cssKey = colorKey.replace('_', '-');
    return getColorFromCSS(cssKey);
  }, [colorKey, isDarkMode, getColorFromCSS]);
};

/**
 * Hook: useTheme
 *
 * Get current theme configuration including all design tokens.
 *
 * @returns Theme configuration object with all token layers
 *
 * @example
 * const theme = useTheme();
 * console.log(theme.colors.primary);
 * console.log(theme.spacing.md);
 * console.log(theme.typography.fontSize.base);
 */
export const useTheme = () => {
  return useMemo(() => {
    const getTokens = () => {
      if (typeof window === 'undefined') {
        return getDefaultTheme();
      }

      const root = document.documentElement;
      const computed = getComputedStyle(root);

      return {
        colors: {
          primary: computed.getPropertyValue('--color-primary'),
          secondary: computed.getPropertyValue('--color-secondary'),
          success: computed.getPropertyValue('--color-success'),
          warning: computed.getPropertyValue('--color-warning'),
          error: computed.getPropertyValue('--color-error'),
          info: computed.getPropertyValue('--color-info'),
          text: {
            primary: computed.getPropertyValue('--color-text-primary'),
            secondary: computed.getPropertyValue('--color-text-secondary'),
            tertiary: computed.getPropertyValue('--color-text-tertiary'),
            inverse: computed.getPropertyValue('--color-text-inverse'),
            disabled: computed.getPropertyValue('--color-text-disabled'),
          },
          background: {
            primary: computed.getPropertyValue('--color-bg-primary'),
            secondary: computed.getPropertyValue('--color-bg-secondary'),
            tertiary: computed.getPropertyValue('--color-bg-tertiary'),
            dark: computed.getPropertyValue('--color-bg-dark'),
          },
          border: {
            light: computed.getPropertyValue('--color-border-light'),
            default: computed.getPropertyValue('--color-border-default'),
            dark: computed.getPropertyValue('--color-border-dark'),
          },
          neutral: {
            50: computed.getPropertyValue('--color-neutral-50'),
            100: computed.getPropertyValue('--color-neutral-100'),
            200: computed.getPropertyValue('--color-neutral-200'),
            300: computed.getPropertyValue('--color-neutral-300'),
            400: computed.getPropertyValue('--color-neutral-400'),
            500: computed.getPropertyValue('--color-neutral-500'),
            600: computed.getPropertyValue('--color-neutral-600'),
            700: computed.getPropertyValue('--color-neutral-700'),
            800: computed.getPropertyValue('--color-neutral-800'),
            900: computed.getPropertyValue('--color-neutral-900'),
            950: computed.getPropertyValue('--color-neutral-950'),
          },
        },
        spacing: {
          xs: computed.getPropertyValue('--spacing-xs'),
          sm: computed.getPropertyValue('--spacing-sm'),
          md: computed.getPropertyValue('--spacing-md'),
          lg: computed.getPropertyValue('--spacing-lg'),
          xl: computed.getPropertyValue('--spacing-xl'),
          '2xl': computed.getPropertyValue('--spacing-2xl'),
          '3xl': computed.getPropertyValue('--spacing-3xl'),
          '4xl': computed.getPropertyValue('--spacing-4xl'),
          '5xl': computed.getPropertyValue('--spacing-5xl'),
        },
        typography: {
          fontSize: {
            xs: computed.getPropertyValue('--font-size-xs'),
            sm: computed.getPropertyValue('--font-size-sm'),
            base: computed.getPropertyValue('--font-size-base'),
            lg: computed.getPropertyValue('--font-size-lg'),
            xl: computed.getPropertyValue('--font-size-xl'),
            '2xl': computed.getPropertyValue('--font-size-2xl'),
            '3xl': computed.getPropertyValue('--font-size-3xl'),
            '4xl': computed.getPropertyValue('--font-size-4xl'),
            '5xl': computed.getPropertyValue('--font-size-5xl'),
          },
          fontWeight: {
            light: computed.getPropertyValue('--font-weight-light'),
            normal: computed.getPropertyValue('--font-weight-normal'),
            medium: computed.getPropertyValue('--font-weight-medium'),
            semibold: computed.getPropertyValue('--font-weight-semibold'),
            bold: computed.getPropertyValue('--font-weight-bold'),
            extrabold: computed.getPropertyValue('--font-weight-extrabold'),
          },
          lineHeight: {
            tight: computed.getPropertyValue('--line-height-tight'),
            normal: computed.getPropertyValue('--line-height-normal'),
            relaxed: computed.getPropertyValue('--line-height-relaxed'),
            loose: computed.getPropertyValue('--line-height-loose'),
          },
        },
        shadows: {
          none: computed.getPropertyValue('--shadow-none'),
          xs: computed.getPropertyValue('--shadow-xs'),
          sm: computed.getPropertyValue('--shadow-sm'),
          base: computed.getPropertyValue('--shadow-base'),
          md: computed.getPropertyValue('--shadow-md'),
          lg: computed.getPropertyValue('--shadow-lg'),
          xl: computed.getPropertyValue('--shadow-xl'),
          '2xl': computed.getPropertyValue('--shadow-2xl'),
        },
        transitions: {
          duration: {
            fast: computed.getPropertyValue('--duration-fast'),
            base: computed.getPropertyValue('--duration-base'),
            slow: computed.getPropertyValue('--duration-slow'),
            slower: computed.getPropertyValue('--duration-slower'),
          },
          easing: {
            linear: computed.getPropertyValue('--easing-linear'),
            ease: computed.getPropertyValue('--easing-ease'),
            easeIn: computed.getPropertyValue('--easing-ease-in'),
            easeOut: computed.getPropertyValue('--easing-ease-out'),
            easeInOut: computed.getPropertyValue('--easing-ease-in-out'),
          },
        },
      };
    };

    return getTokens();
  }, []);
};

/**
 * Hook: useAvailableThemes
 *
 * Get list of available themes and current theme.
 *
 * @returns Object with available themes and current theme name
 *
 * @example
 * const { themes, current, switchTheme } = useAvailableThemes();
 * switchTheme('dark');
 */
export const useAvailableThemes = () => {
  const [currentTheme, setCurrentTheme] = React.useState<'light' | 'dark'>('light');

  const themes = useMemo(() => [
    {
      name: 'light',
      label: 'Light Mode',
      description: 'Default light theme with neutral colors',
    },
    {
      name: 'dark',
      label: 'Dark Mode',
      description: 'Dark theme with adjusted colors for night use',
    },
  ], []);

  const switchTheme = useCallback((theme: 'light' | 'dark') => {
    if (typeof window !== 'undefined') {
      const htmlElement = document.documentElement;

      if (theme === 'dark') {
        htmlElement.classList.add('dark');
      } else {
        htmlElement.classList.remove('dark');
      }

      setCurrentTheme(theme);

      // Persist to localStorage
      localStorage.setItem('preferred-theme', theme);
    }
  }, []);

  React.useEffect(() => {
    // Load preferred theme on mount
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('preferred-theme') as 'light' | 'dark' | null;
      const preferred = saved || (
        window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
      );

      setCurrentTheme(preferred);
      if (preferred === 'dark') {
        document.documentElement.classList.add('dark');
      }
    }
  }, []);

  return {
    themes,
    current: currentTheme,
    switchTheme,
  };
};

/**
 * Default theme fallback (for SSR)
 */
function getDefaultTheme() {
  return {
    colors: {
      primary: 'hsl(217 91% 60%)',
      secondary: 'hsl(271 91% 60%)',
      success: 'hsl(142 76% 36%)',
      warning: 'hsl(45 93% 47%)',
      error: 'hsl(0 84% 60%)',
      info: 'hsl(217 91% 60%)',
    },
    spacing: {
      xs: '0.25rem',
      sm: '0.5rem',
      md: '1rem',
      lg: '1.5rem',
      xl: '2rem',
      '2xl': '2.5rem',
      '3xl': '3rem',
      '4xl': '3.5rem',
      '5xl': '4rem',
    },
    typography: {
      fontSize: {
        xs: '0.75rem',
        sm: '0.875rem',
        base: '1rem',
        lg: '1.125rem',
        xl: '1.25rem',
        '2xl': '1.5rem',
        '3xl': '1.875rem',
        '4xl': '2.25rem',
        '5xl': '3rem',
      },
      fontWeight: {
        light: 300,
        normal: 400,
        medium: 500,
        semibold: 600,
        bold: 700,
        extrabold: 800,
      },
    },
  };
}

// Add React import for useEffect
import React from 'react';
