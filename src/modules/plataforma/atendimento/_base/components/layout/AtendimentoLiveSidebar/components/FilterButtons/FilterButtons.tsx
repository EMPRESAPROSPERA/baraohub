import React from 'react';
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import type { FilterType } from '../../hooks/useSidebarState';

export interface FilterButtonsProps {
  activeFilter: FilterType;
  counts: Record<FilterType, number>;
  onChange: (filter: FilterType) => void;
}

const FILTER_LABELS: Record<FilterType, string> = {
  todas: 'Todas',
  fila: 'Fila',
  ativas: 'Ativas',
  crm: 'CRM',
  pos: 'Pós',
};

export const FilterButtons: React.FC<FilterButtonsProps> = ({
  activeFilter,
  counts,
  onChange,
}) => {
  const renderFilterButton = (key: FilterType) => (
    <Button
      key={key}
      size="sm"
      variant={activeFilter === key ? 'default' : 'outline'}
      onClick={() => onChange(key)}
      className="h-7 px-3 rounded-full text-xs transition-all flex-1"
    >
      <span className="capitalize font-medium">
        {FILTER_LABELS[key]}
      </span>
      <Badge
        variant={activeFilter === key ? 'secondary' : 'outline'}
        className={`ml-1.5 text-[10px] h-4 px-1.5 rounded-full border-0 ${
          activeFilter === key 
            ? 'bg-white/20 text-white' 
            : 'bg-muted text-muted-foreground'
        }`}
      >
        {counts[key]}
      </Badge>
    </Button>
  );

  return (
    <div className="space-y-2">
      {/* Primeira fileira: Todas, Fila */}
      <div className="flex items-center gap-1">
        {(['todas', 'fila'] as FilterType[]).map(renderFilterButton)}
      </div>
      
      {/* Segunda fileira: Ativas, CRM, Pós */}
      <div className="flex items-center gap-1">
        {(['ativas', 'crm', 'pos'] as FilterType[]).map(renderFilterButton)}
      </div>
    </div>
  );
};

