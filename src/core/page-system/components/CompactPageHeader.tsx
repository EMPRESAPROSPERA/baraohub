/**
 * CompactPageHeader Component
 * Header de página otimizado com fontes menores e padding reduzido
 */

import React from 'react';
import { COMPACT_STYLES } from '@/core/ui/design-tokens';

export interface CompactPageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  className?: string;
}

export const CompactPageHeader: React.FC<CompactPageHeaderProps> = ({
  title,
  subtitle,
  actions,
  icon,
  badge,
  className = ''
}) => {
  return (
    <div className={`${COMPACT_STYLES.page.header} ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {icon && (
            <div className="flex-shrink-0">
              {icon}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              <h1 className={COMPACT_STYLES.page.title}>
                {title}
              </h1>
              {badge && badge}
            </div>
            {subtitle && (
              <p className={COMPACT_STYLES.page.subtitle}>
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {actions && (
          <div className="flex items-center gap-2">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
};

export default CompactPageHeader;

