/**
 * Design Tokens - Unified System (7 Layers)
 * Central source of truth for all design values
 *
 * Layers:
 * 1. Colors (semantic, status, assignment)
 * 2. Spacing (margins, paddings, gaps)
 * 3. Typography (fonts, sizes, weights)
 * 4. Shadows (elevation levels)
 * 5. Transitions (animations, durations)
 * 6. Hooks (React integration)
 * 7. Tailwind (Tailwind CSS integration)
 */

import { SEMANTIC_COLORS } from './semantic-colors';
import { SPACING } from './spacing-system';
import { TYPOGRAPHY, ICON_SIZES } from './typography-system';
import { GRADIENTS } from './modern-gradients';

// =====================================================
// LAYER 1: COLORS
// =====================================================

export const COLORS = {
  // Semantic colors (primary, secondary, success, warning, error, info, neutral)
  semantic: SEMANTIC_COLORS,

  // Common color palette
  palette: {
    primary: 'hsl(217 91% 60%)',        // Blue
    primaryLight: 'hsl(217 91% 75%)',
    primaryDark: 'hsl(217 91% 45%)',
    primaryContrast: 'hsl(0 0% 100%)',

    secondary: 'hsl(271 91% 60%)',       // Purple
    secondaryLight: 'hsl(271 91% 75%)',
    secondaryDark: 'hsl(271 91% 45%)',
    secondaryContrast: 'hsl(0 0% 100%)',

    success: 'hsl(142 76% 36%)',         // Green
    successLight: 'hsl(142 76% 51%)',
    successDark: 'hsl(142 76% 26%)',
    successContrast: 'hsl(0 0% 100%)',

    warning: 'hsl(45 93% 47%)',          // Amber
    warningLight: 'hsl(45 93% 62%)',
    warningDark: 'hsl(45 93% 32%)',
    warningContrast: 'hsl(0 0% 0%)',

    error: 'hsl(0 84% 60%)',             // Red
    errorLight: 'hsl(0 84% 75%)',
    errorDark: 'hsl(0 84% 45%)',
    errorContrast: 'hsl(0 0% 100%)',

    info: 'hsl(217 91% 60%)',            // Cyan
    infoLight: 'hsl(217 91% 75%)',
    infoDark: 'hsl(217 91% 45%)',
    infoContrast: 'hsl(0 0% 100%)',

    neutral: {
      50: 'hsl(0 0% 98%)',
      100: 'hsl(0 0% 96%)',
      200: 'hsl(0 0% 89%)',
      300: 'hsl(0 0% 83%)',
      400: 'hsl(0 0% 64%)',
      500: 'hsl(0 0% 45%)',
      600: 'hsl(0 0% 32%)',
      700: 'hsl(0 0% 25%)',
      800: 'hsl(0 0% 15%)',
      900: 'hsl(0 0% 8%)',
      950: 'hsl(0 0% 4%)',
    },
  },
};

// =====================================================
// LAYER 2: SPACING
// =====================================================

export const SPACING_TOKENS = SPACING;

// =====================================================
// LAYER 3: TYPOGRAPHY
// =====================================================

export const TYPOGRAPHY_TOKENS = {
  ...TYPOGRAPHY,
  iconSizes: ICON_SIZES,
};

// =====================================================
// LAYER 4: SHADOWS
// =====================================================

export const SHADOWS = {
  // Elevation shadows (depth)
  none: 'none',
  xs: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  base: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
  md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
  lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
  xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
  '2xl': '0 25px 50px -12px rgb(0 0 0 / 0.25)',

  // Color-tinted shadows
  colored: {
    primary: '0 10px 15px -3px hsl(217 91% 60% / 0.2)',
    secondary: '0 10px 15px -3px hsl(271 91% 60% / 0.2)',
    success: '0 10px 15px -3px hsl(142 76% 36% / 0.2)',
    warning: '0 10px 15px -3px hsl(45 93% 47% / 0.2)',
    error: '0 10px 15px -3px hsl(0 84% 60% / 0.2)',
  },
};

// =====================================================
// LAYER 5: TRANSITIONS
// =====================================================

export const TRANSITIONS = {
  // Duration
  durations: {
    fast: '150ms',
    base: '200ms',
    slow: '300ms',
    slower: '500ms',
  },

  // Easing functions
  easing: {
    linear: 'linear',
    ease: 'ease',
    easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
    easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
    easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
  },

  // Common transitions
  standard: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
  fast: 'all 150ms cubic-bezier(0.4, 0, 1, 1)',
  smooth: 'all 300ms cubic-bezier(0.4, 0, 0.2, 1)',
};

// =====================================================
// LAYER 6: HOOKS (React Integration)
// =====================================================

export {
  useSemanticColor,
  useTheme,
  useAvailableThemes,
} from './hooks';

// =====================================================
// LAYER 7: TAILWIND INTEGRATION
// =====================================================

/**
 * Tailwind config values derived from design tokens
 * These extend tailwind.config.ts
 */
export const TAILWIND_TOKENS = {
  colors: {
    primary: {
      DEFAULT: COLORS.palette.primary,
      light: COLORS.palette.primaryLight,
      dark: COLORS.palette.primaryDark,
      foreground: COLORS.palette.primaryContrast,
    },
    secondary: {
      DEFAULT: COLORS.palette.secondary,
      light: COLORS.palette.secondaryLight,
      dark: COLORS.palette.secondaryDark,
      foreground: COLORS.palette.secondaryContrast,
    },
    success: {
      DEFAULT: COLORS.palette.success,
      light: COLORS.palette.successLight,
      dark: COLORS.palette.successDark,
      foreground: COLORS.palette.successContrast,
    },
    warning: {
      DEFAULT: COLORS.palette.warning,
      light: COLORS.palette.warningLight,
      dark: COLORS.palette.warningDark,
      foreground: COLORS.palette.warningContrast,
    },
    error: {
      DEFAULT: COLORS.palette.error,
      light: COLORS.palette.errorLight,
      dark: COLORS.palette.errorDark,
      foreground: COLORS.palette.errorContrast,
    },
    info: {
      DEFAULT: COLORS.palette.info,
      light: COLORS.palette.infoLight,
      dark: COLORS.palette.infoDark,
      foreground: COLORS.palette.infoContrast,
    },
    neutral: COLORS.palette.neutral,
  },
  spacing: SPACING,
  fontSize: TYPOGRAPHY.fontSizes,
  fontWeight: TYPOGRAPHY.fontWeights,
  boxShadow: SHADOWS,
  transitionDuration: TRANSITIONS.durations,
  transitionTimingFunction: TRANSITIONS.easing,
};

// =====================================================
// CONSOLIDATED EXPORT
// =====================================================

/**
 * Complete design token system
 * Contains all 7 layers in a single, organized structure
 */
export const DESIGN_TOKENS = {
  colors: COLORS,
  spacing: SPACING_TOKENS,
  typography: TYPOGRAPHY_TOKENS,
  shadows: SHADOWS,
  transitions: TRANSITIONS,
  tailwind: TAILWIND_TOKENS,
} as const;

export default DESIGN_TOKENS;
