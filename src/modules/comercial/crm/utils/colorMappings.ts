/**
 * Color Mapping Utility
 * Maps hardcoded hex colors to CSS design tokens for semantic styling
 *
 * This ensures consistency with design system and simplifies dark mode support
 */

/**
 * Maps hardcoded color codes to CSS variable references
 * @param hexColor - Hex color code (e.g., '#3b82f6')
 * @returns CSS variable reference (e.g., 'var(--color-primary)')
 */
export const mapColorToToken = (hexColor: string): string => {
  const colorMap: Record<string, string> = {
    // Primary & Secondary
    '#3b82f6': 'var(--color-primary)',       // Blue-500 → primary
    '#06b6d4': 'var(--color-secondary)',     // Cyan-500 → secondary

    // Status/Semantic
    '#10b981': 'var(--color-success)',       // Green-500 → success
    '#f59e0b': 'var(--color-warning)',       // Amber-500 → warning
    '#f97316': 'var(--color-warning)',       // Orange-500 → warning (alt)
    '#ef4444': 'var(--color-destructive)',   // Red-500 → destructive/error
    '#8b5cf6': 'var(--color-info)',          // Violet-500 → info

    // Neutral/Muted
    '#94a3b8': 'var(--color-muted)',         // Slate-400 → muted
    '#6B7280': 'var(--color-muted-foreground)', // Gray-500 → muted-foreground
    '#e5e7eb': 'var(--color-border)',        // Gray-200 → border
    '#ffffff': 'var(--color-background)',    // White → background
    '#f9fafb': 'var(--color-card)',          // Gray-50 → card
    '#1f2937': 'var(--color-foreground)',    // Gray-900 → foreground

    // Purple/Info variants
    '#A48CF0': 'var(--color-info)',          // Purple-400 → info (Kanban default)
  };

  return colorMap[hexColor.toLowerCase()] || hexColor; // Fallback to original if not mapped
};

/**
 * Get stage color CSS variable by stage ID
 * Useful for Kanban stages that map to semantic meanings
 */
export const getStageColorToken = (stageId: string): string => {
  const stageColorMap: Record<string, string> = {
    prospect: 'var(--color-muted)',           // Prospect → muted (gray)
    lead: 'var(--color-primary)',             // Lead → primary (blue)
    qualified: 'var(--color-warning)',        // Qualified → warning (amber)
    opportunity: 'var(--color-info)',         // Opportunity → info (violet)
    proposal: 'var(--color-secondary)',       // Proposal → secondary (cyan)
    negotiation: 'var(--color-warning)',      // Negotiation → warning (amber)
    customer: 'var(--color-success)',         // Customer → success (green)
    lost: 'var(--color-destructive)',         // Lost → destructive (red)
  };

  return stageColorMap[stageId.toLowerCase()] || 'var(--color-muted)'; // Default to muted
};

/**
 * Resolves CSS variable at runtime (useful for recharts and dynamic contexts)
 * Gets computed style from document root element
 * @param cssVariable - CSS variable name (e.g., '--color-primary')
 * @returns Resolved hex color or fallback
 */
export const getColorValue = (cssVariable: string): string => {
  if (typeof document === 'undefined') {
    // SSR fallback - return hex directly
    return getColorFallback(cssVariable);
  }

  try {
    const resolved = getComputedStyle(document.documentElement)
      .getPropertyValue(cssVariable)
      .trim();
    return resolved || getColorFallback(cssVariable);
  } catch {
    return getColorFallback(cssVariable);
  }
};

/**
 * Fallback color values when CSS variable cannot be resolved
 */
const getColorFallback = (cssVariable: string): string => {
  const fallbacks: Record<string, string> = {
    '--color-primary': '#3b82f6',
    '--color-secondary': '#06b6d4',
    '--color-success': '#10b981',
    '--color-warning': '#f59e0b',
    '--color-destructive': '#ef4444',
    '--color-info': '#8b5cf6',
    '--color-muted': '#94a3b8',
    '--color-muted-foreground': '#6B7280',
  };
  return fallbacks[cssVariable] || '#6B7280';
};
