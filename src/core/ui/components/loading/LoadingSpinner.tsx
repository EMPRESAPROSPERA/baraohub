/**
 * LoadingSpinner - Consolidated loading spinner component
 *
 * Reusable loading spinner that eliminates duplicate spinners
 * across modules. Supports multiple sizes and variants.
 *
 * @example
 * <LoadingSpinner size="md" />
 * <LoadingSpinner size="lg" message="Loading data..." />
 */

import React from 'react';
import { cn } from '@/core/ui/utils';

export interface LoadingSpinnerProps {
  /** Size variant */
  size?: 'sm' | 'md' | 'lg' | 'xl';

  /** Loading message */
  message?: string;

  /** Custom className */
  className?: string;

  /** Spinner variant */
  variant?: 'default' | 'minimal';

  /** Full screen overlay */
  fullScreen?: boolean;
}

export function LoadingSpinner({
  size = 'md',
  message,
  className,
  variant = 'default',
  fullScreen = false
}: LoadingSpinnerProps) {
  const sizeMap = {
    sm: 'h-4 w-4',
    md: 'h-8 w-8',
    lg: 'h-12 w-12',
    xl: 'h-16 w-16'
  };

  const spinner = (
    <div className="flex flex-col items-center justify-center gap-3">
      <div className={cn(
        'rounded-full border-2 border-[--color-muted] border-t-[--color-primary] animate-spin',
        sizeMap[size],
        className
      )} />
      {message && (
        <p className="text-sm text-muted-foreground text-center">
          {message}
        </p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50">
        {spinner}
      </div>
    );
  }

  return spinner;
}

export default LoadingSpinner;
