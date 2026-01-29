import React from 'react';
import { cn } from '@/core/ui/utils';
// import './styles/button.css'; // Global styles used instead

export interface DiviButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'primary' | 'secondary' | 'success' | 'danger';
  size?: 'small' | 'default' | 'large';
  fullwidth?: boolean;
  round?: boolean;
  elevate?: boolean;
  dark?: boolean;
  children: React.ReactNode;
}

/**
 * DiviButton - Pixel-perfect replica of Divi 5 button component
 * 
 * @example
 * ```tsx
 * <DiviButton variant="primary">Save</DiviButton>
 * <DiviButton variant="secondary" size="small">Cancel</DiviButton>
 * <DiviButton variant="success" elevate>Publish</DiviButton>
 * ```
 */
export const DiviButton = React.forwardRef<HTMLButtonElement, DiviButtonProps>(
  (
    {
      variant = 'default',
      size = 'default',
      fullwidth = false,
      round = false,
      elevate = false,
      dark = false,
      className,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        className={cn(
          'et-vb-button',
          variant && variant !== 'default' && `et-vb-button--${variant}`,
          variant === 'default' && 'et-vb-button--default',
          size !== 'default' && `et-vb-button--${size}`,
          fullwidth && 'et-vb-button--fullwidth',
          round && 'et-vb-button--round',
          elevate && 'et-vb-button--elevate',
          dark && `et-vb-button--${variant}--dark`,
          disabled && 'et-vb-button--disabled',
          className
        )}
        disabled={disabled}
        {...props}
      >
        {children}
      </button>
    );
  }
);

DiviButton.displayName = 'DiviButton';
