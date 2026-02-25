/**
 * Skeleton - Loading placeholder component
 *
 * Reusable skeleton/shimmer component that eliminates 10+ duplicate
 * skeleton implementations across modules.
 *
 * @example
 * <div className="space-y-4">
 *   <Skeleton className="h-12 w-12 rounded-full" />
 *   <Skeleton className="h-4 w-3/4" />
 *   <Skeleton className="h-4 w-1/2" />
 * </div>
 */

import React from 'react';
import { cn } from '@/core/ui/utils';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Variant type */
  variant?: 'default' | 'text' | 'circle' | 'rect';

  /** Animation speed */
  animate?: boolean;
}

export function Skeleton({
  className,
  variant = 'default',
  animate = true,
  ...props
}: SkeletonProps) {
  return (
    <div
      className={cn(
        'bg-[--color-muted] rounded',
        animate && 'animate-pulse',
        variant === 'circle' && 'rounded-full',
        variant === 'text' && 'h-4',
        className
      )}
      {...props}
    />
  );
}

export default Skeleton;
