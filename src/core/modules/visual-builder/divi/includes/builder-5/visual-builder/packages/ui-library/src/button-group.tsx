import React from 'react';
import { cn } from '@/core/ui/utils';
// import './styles/button-group.css'; // Global styles used instead

export interface DiviButtonGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'primary' | 'success' | 'danger' | 'warning' | 'info';
  vertical?: boolean;
  elevate?: boolean;
  block?: boolean;
  children: React.ReactNode;
}

/**
 * DiviButtonGroup - Pixel-perfect replica of Divi 5 button group component
 * 
 * @example
 * ```tsx
 * <DiviButtonGroup>
 *   <DiviButton>Desktop</DiviButton>
 *   <DiviButton>Tablet</DiviButton>
 *   <DiviButton>Mobile</DiviButton>
 * </DiviButtonGroup>
 * 
 * <DiviButtonGroup variant="primary" elevate>
 *   <DiviButton>Save</DiviButton>
 *   <DiviButton>Publish</DiviButton>
 * </DiviButtonGroup>
 * ```
 */
export const DiviButtonGroup = React.forwardRef<HTMLDivElement, DiviButtonGroupProps>(
  (
    {
      variant = 'default',
      vertical = false,
      elevate = false,
      block = false,
      className,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <div
        ref={ref}
        className={cn(
          'et-vb-button-group',
          variant !== 'default' && `et-vb-button-group--${variant}`,
          vertical && 'et-vb-button-group--vertical',
          elevate && 'et-vb-button-group--elevate',
          block && 'et-vb-button-group--block',
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

DiviButtonGroup.displayName = 'DiviButtonGroup';
