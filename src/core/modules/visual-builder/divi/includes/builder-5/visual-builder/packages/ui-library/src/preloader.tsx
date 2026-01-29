import React from 'react';
import { cn } from '@/core/ui/utils';
// import './styles/preloader.css'; // Global styles used instead

export interface DiviPreloaderProps {
  fullscreen?: boolean;
  className?: string;
}

/**
 * DiviPreloader - Animated loading indicator matching Divi 5
 * 
 * @example
 * ```tsx
 * <DiviPreloader fullscreen />
 * <DiviPreloader />
 * ```
 */
export const DiviPreloader: React.FC<DiviPreloaderProps> = ({ 
  fullscreen = false,
  className 
}) => {
  if (fullscreen) {
    return (
      <div className={cn('et-vb-preloader__top-level et-vb-preloader__page-loading', className)}>
        <div className="et-vb-loader-wrapper">
          <div className="et-vb-loader" />
        </div>
      </div>
    );
  }

  return (
    <div className={cn('et-vb-loader-inline', className)}>
      <div className="et-vb-loader-wrapper">
        <div className="et-vb-loader" />
      </div>
    </div>
  );
};

DiviPreloader.displayName = 'DiviPreloader';
