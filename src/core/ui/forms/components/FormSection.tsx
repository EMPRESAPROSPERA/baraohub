import React from 'react';
import { cn } from '@/core/ui/utils';

/**
 * Props para FormSection
 */
interface FormSectionProps {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Componente para agrupar campos de formulário em seções
 * Fornece título, descrição e espaçamento consistente
 */
export function FormSection({
  title,
  description,
  children,
  className
}: FormSectionProps) {
  return (
    <div className={cn('space-y-4', className)}>
      <div className="border-b pb-2">
        <h3 className="text-lg font-semibold">{title}</h3>
        {description && (
          <p className="text-sm text-muted-foreground mt-1">
            {description}
          </p>
        )}
      </div>
      <div className="space-y-4 pt-2">
        {children}
      </div>
    </div>
  );
}
