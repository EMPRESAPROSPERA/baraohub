/**
 * Design Tokens - Central Export
 * Sistema centralizado de tokens de design para UI consistente
 */

// Typography System
export { 
  TYPOGRAPHY, 
  ICON_SIZES, 
  getTextSize, 
  getIconSize 
} from './typography-system';

// Spacing System
export { 
  SPACING, 
  getSpacing 
} from './spacing-system';

// Modern Gradients
export { 
  GRADIENTS, 
  GRADIENT_CLASSES, 
  getGradient 
} from './modern-gradients';

// Compact Styles (combinação de todos)
export { 
  COMPACT_STYLES, 
  getCompactStyles,
  default as CompactStyles
} from './compact-styles';

// Semantic Colors (NOVO - Cores semânticas unificadas)
export { 
  SEMANTIC_COLORS,
  SEMANTIC_COLOR_CLASSES,
  SEMANTIC_CSS_VARIABLES,
  getSemanticColor,
  getSemanticClasses,
  generateSemanticCSSVariables
} from './semantic-colors';

// Modal System (Camada base para modais e formulários)
export {
  MODAL_SIZES,
  FIELD_HEIGHTS,
  LABEL_VARIANTS
} from './modal-system';

// Design Tokens (NOVO - 7-layer unified system)
export {
  DESIGN_TOKENS,
  COLORS,
  SPACING_TOKENS,
  TYPOGRAPHY_TOKENS,
  SHADOWS,
  TRANSITIONS,
  TAILWIND_TOKENS
} from './design-tokens';

// Design Token Hooks (NOVO - React integration)
export {
  useSemanticColor,
  useTheme,
  useAvailableThemes
} from './hooks';

// CSS Variables (NOVO - design-tokens.css)
// Note: CSS variables are globally available as --color-primary, --spacing-md, etc.
// Import design-tokens.css in your app root for full functionality

// Types
export * from './types';

// Re-export all for convenience
export * from './typography-system';
export * from './spacing-system';
export * from './modern-gradients';
export * from './compact-styles';
export * from './semantic-colors';
export * from './modal-system';

