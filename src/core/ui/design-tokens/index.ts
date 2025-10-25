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

// Re-export all for convenience
export * from './typography-system';
export * from './spacing-system';
export * from './modern-gradients';
export * from './compact-styles';

