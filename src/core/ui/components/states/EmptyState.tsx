/**
 * EmptyState - Consolidated empty state component
 *
 * Reusable empty state that eliminates 8+ duplicate implementations
 * across modules. Supports custom icons, titles, descriptions, and actions.
 *
 * @example
 * <EmptyState
 *   icon="🎯"
 *   title="No results found"
 *   description="Try adjusting your search filters"
 *   action={{
 *     label: "Clear filters",
 *     onClick: () => clearFilters()
 *   }}
 * />
 */

import React from 'react';
import { Button } from '@/core/ui/library/button';
import { cn } from '@/core/ui/utils';

export interface EmptyStateAction {
  label: string;
  onClick: () => void;
  variant?: 'default' | 'outline' | 'secondary';
}

export interface EmptyStateProps {
  /** Icon (emoji or React element) */
  icon?: React.ReactNode;

  /** Title text */
  title: string;

  /** Description text */
  description?: React.ReactNode;

  /** Optional action button */
  action?: EmptyStateAction;

  /** Secondary action */
  secondaryAction?: EmptyStateAction;

  /** Custom className */
  className?: string;

  /** Compact mode */
  compact?: boolean;

  /** Icon size */
  iconSize?: 'sm' | 'md' | 'lg';
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  secondaryAction,
  className,
  compact = false,
  iconSize = 'lg'
}: EmptyStateProps) {
  const iconSizeMap = {
    sm: 'text-3xl',
    md: 'text-5xl',
    lg: 'text-7xl'
  };

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center',
        compact ? 'py-8 px-4' : 'py-16 px-4 sm:px-8',
        className
      )}
    >
      {icon && (
        <div className={cn('mb-4', iconSizeMap[iconSize])}>
          {icon}
        </div>
      )}

      <h3 className={cn(
        'font-semibold text-foreground',
        compact ? 'text-base mb-2' : 'text-lg sm:text-xl mb-3'
      )}>
        {title}
      </h3>

      {description && (
        <p className={cn(
          'text-muted-foreground text-center',
          compact ? 'text-sm mb-4' : 'text-sm sm:text-base mb-6 max-w-md'
        )}>
          {description}
        </p>
      )}

      {(action || secondaryAction) && (
        <div className={cn(
          'flex gap-3',
          compact ? 'flex-col-reverse w-full sm:flex-row sm:justify-center' : 'flex-col-reverse sm:flex-row'
        )}>
          {secondaryAction && (
            <Button
              variant={secondaryAction.variant || 'outline'}
              onClick={secondaryAction.onClick}
              size={compact ? 'sm' : 'default'}
            >
              {secondaryAction.label}
            </Button>
          )}
          {action && (
            <Button
              variant={action.variant || 'default'}
              onClick={action.onClick}
              size={compact ? 'sm' : 'default'}
            >
              {action.label}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

export default EmptyState;
