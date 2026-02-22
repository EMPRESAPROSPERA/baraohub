/**
 * Modal System Design Tokens
 * Padrões de tamanho e layout para modais e formulários
 */

export const MODAL_SIZES = {
  xs: 'sm:max-w-sm',
  sm: 'sm:max-w-md',
  md: 'sm:max-w-xl',
  lg: 'sm:max-w-2xl',
  xl: 'sm:max-w-4xl',
  full: 'max-w-[95vw]'
} as const;

export const FIELD_HEIGHTS = {
  control: 'h-8',
  compact: 'h-9',
  default: 'h-10',
  large: 'h-11'
} as const;

export const LABEL_VARIANTS = {
  base: 'flex items-center gap-1 h-5 text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider',
  required: 'flex items-center gap-1',
  simple: 'text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70'
} as const;
