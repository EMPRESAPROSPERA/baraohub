/**
 * AlertBanner - Consolidated alert/toast component
 *
 * Reusable alert banner that consolidates duplicate alert/toast
 * implementations across modules.
 *
 * @example
 * <AlertBanner
 *   variant="success"
 *   title="Success!"
 *   message="Your changes have been saved"
 *   closeable
 * />
 */

import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle, Info, X } from 'lucide-react';
import { cn } from '@/core/ui/utils';

export interface AlertBannerProps {
  /** Alert variant */
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info';

  /** Title text */
  title?: string;

  /** Message text */
  message: string;

  /** Show close button */
  closeable?: boolean;

  /** On close callback */
  onClose?: () => void;

  /** Custom className */
  className?: string;

  /** Actions */
  action?: {
    label: string;
    onClick: () => void;
  };
}

export function AlertBanner({
  variant = 'default',
  title,
  message,
  closeable = false,
  onClose,
  className,
  action
}: AlertBannerProps) {
  const variantClasses = {
    default: 'bg-[--color-muted]/20 border-[--color-muted] text-[--color-foreground]',
    success: 'bg-[--color-success]/10 border-[--color-success] text-[--color-success]',
    warning: 'bg-[--color-warning]/10 border-[--color-warning] text-[--color-warning]',
    error: 'bg-[--color-destructive]/10 border-[--color-destructive] text-[--color-destructive]',
    info: 'bg-[--color-info]/10 border-[--color-info] text-[--color-info]'
  };

  const iconMap = {
    default: null,
    success: <CheckCircle className="h-5 w-5 flex-shrink-0" />,
    warning: <AlertTriangle className="h-5 w-5 flex-shrink-0" />,
    error: <AlertCircle className="h-5 w-5 flex-shrink-0" />,
    info: <Info className="h-5 w-5 flex-shrink-0" />
  };

  return (
    <div
      className={cn(
        'flex items-start gap-3 rounded-lg border p-4',
        variantClasses[variant],
        className
      )}
      role="alert"
    >
      {iconMap[variant]}

      <div className="flex-1 min-w-0">
        {title && (
          <h3 className="font-semibold text-sm mb-1">
            {title}
          </h3>
        )}
        <p className="text-sm opacity-90">
          {message}
        </p>
        {action && (
          <button
            onClick={action.onClick}
            className="text-xs font-medium mt-2 hover:opacity-70 transition-opacity"
          >
            {action.label}
          </button>
        )}
      </div>

      {closeable && (
        <button
          onClick={onClose}
          className="flex-shrink-0 p-1 hover:opacity-70 transition-opacity"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export default AlertBanner;
