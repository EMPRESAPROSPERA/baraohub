/**
 * CompactPageContent Component
 * Container de conteúdo otimizado com padding reduzido
 */

import React from 'react';
import { COMPACT_STYLES } from '@/core/ui/design-tokens';

export interface CompactPageContentProps {
  children: React.ReactNode;
  className?: string;
  padding?: boolean;
  scroll?: boolean;
}

export const CompactPageContent: React.FC<CompactPageContentProps> = ({
  children,
  className = '',
  padding = true,
  scroll = false
}) => {
  const baseClasses = 'flex-1 min-h-0 bg-white/50';
  const paddingClass = padding ? 'p-4' : '';
  const scrollClass = scroll ? 'overflow-auto' : '';
  
  return (
    <div className={`${baseClasses} ${paddingClass} ${scrollClass} ${className}`}>
      {children}
    </div>
  );
};

export default CompactPageContent;

