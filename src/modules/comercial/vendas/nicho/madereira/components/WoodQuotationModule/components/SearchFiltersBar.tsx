/**
 * SearchFiltersBar
 * Search input and filter controls for quotation listing
 */

import React from 'react';
import { Input } from '@/core/ui/library/input';
import { Button } from '@/core/ui/library/button';
import { Badge } from '@/core/ui/library/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/core/ui/library/select';
import { Search, X } from 'lucide-react';
import type { QuotationStatus } from '../types/quotation.types';

interface SearchFiltersBarProps {
  searchTerm: string;
  onSearchChange: (term: string) => void;
  statusFilter?: QuotationStatus[];
  onStatusFilterChange?: (statuses: QuotationStatus[]) => void;
  onClearFilters?: () => void;
  activeFilterCount?: number;
}

const STATUS_OPTIONS: { value: QuotationStatus; label: string }[] = [
  { value: 'draft', label: 'Rascunho' },
  { value: 'pending', label: 'Pendente' },
  { value: 'approved', label: 'Ganho' },
  { value: 'rejected', label: 'Perdido' },
];

export const SearchFiltersBar: React.FC<SearchFiltersBarProps> = ({
  searchTerm,
  onSearchChange,
  statusFilter = [],
  onStatusFilterChange,
  onClearFilters,
  activeFilterCount = 0
}) => {
  const handleStatusChange = (status: QuotationStatus) => {
    if (!onStatusFilterChange) return;

    const newStatuses = statusFilter.includes(status)
      ? statusFilter.filter(s => s !== status)
      : [...statusFilter, status];

    onStatusFilterChange(newStatuses);
  };

  return (
    <div className="space-y-4">
      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar por cliente, número ou telefone..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Filter Controls */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Status Filter */}
        <Select value={statusFilter[0] || ''}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filtrar por status" />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map(({ value, label }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Active Filters Display */}
        {activeFilterCount > 0 && (
          <Badge variant="secondary">
            {activeFilterCount} filtro{activeFilterCount > 1 ? 's' : ''}
          </Badge>
        )}

        {/* Clear Filters Button */}
        {activeFilterCount > 0 && onClearFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearFilters}
            className="h-9"
          >
            <X className="h-4 w-4 mr-1" />
            Limpar
          </Button>
        )}
      </div>
    </div>
  );
};
