/**
 * Badge visual para exibir informação do lote DOF em itens de orçamento
 */

import { Badge } from '@/core/ui/library/badge';
import { Package } from 'lucide-react';
import type { DofLote } from '../../types/dof.types';
import { COLOR_TAGS } from '../../types/dof.types';

interface DofIntegrationBadgeProps {
  lote: Pick<DofLote, 'dof_number' | 'color_tag'> | null;
  className?: string;
}

export function DofIntegrationBadge({ lote, className }: DofIntegrationBadgeProps) {
  if (!lote) return null;

  const colorHex = COLOR_TAGS.find(c => c.value === lote.color_tag)?.color || '#6b7280';

  return (
    <Badge variant="outline" className={className}>
      <div
        className="w-2 h-2 rounded-full mr-2"
        style={{ backgroundColor: colorHex }}
      />
      <Package className="h-3 w-3 mr-1" />
      DOF: {lote.dof_number}
    </Badge>
  );
}
