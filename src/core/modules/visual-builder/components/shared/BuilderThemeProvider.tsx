import React, { useEffect } from 'react';
import { useBuilderStore } from '../../store/useBuilderStore';

/**
 * ThemeProvider
 * Injects global CSS variables into the Visual Builder root.
 * This allows "Global Colors" and "Global Fonts" to work.
 */
export const BuilderThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const theme = useBuilderStore((state) => state.theme);

  useEffect(() => {
    if (!theme) return;

    const root = document.documentElement;
    
    // Apply Colors
    if (theme.colors) {
        Object.entries(theme.colors).forEach(([key, value]) => {
            root.style.setProperty(`--theme-${key}`, value as string);
        });
    }

    // Apply Typography
    if (theme.fonts) {
        if (theme.fonts.heading) root.style.setProperty('--theme-font-heading', theme.fonts.heading);
        if (theme.fonts.body) root.style.setProperty('--theme-font-body', theme.fonts.body);
    }

    // Apply Spacing
    if (theme.spacing) {
        root.style.setProperty('--theme-spacing-unit', theme.spacing.unit);
    }

  }, [theme]);

  // Also wrap in a div that exposes these variables for local scope if needed
  return (
    <div className="builder-theme-scope">
      {children}
    </div>
  );
};
