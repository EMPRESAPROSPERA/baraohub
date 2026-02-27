/**
 * FilterPanel - Consolidated filter component
 *
 * Reusable filter panel that eliminates duplicate filter/search logic
 * across 20+ modules.
 *
 * Supports:
 * - Text search
 * - Select dropdowns
 * - Date ranges
 * - Checkboxes
 * - Custom filters
 *
 * @example
 * const filters = [
 *   { key: 'search', type: 'text', label: 'Search', placeholder: 'Name...' },
 *   { key: 'status', type: 'select', label: 'Status', options: [...] }
 * ];
 *
 * <FilterPanel
 *   filters={filters}
 *   values={filterValues}
 *   onChange={setFilterValues}
 *   onReset={() => setFilterValues({})}
 * />
 */

import React from 'react';
import { Input } from '@/core/ui/library/input';
import { Button } from '@/core/ui/library/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { Checkbox } from '@/core/ui/library/checkbox';
import { Label } from '@/core/ui/library/label';
import { ChevronDown, X } from 'lucide-react';
import { cn } from '@/core/ui/utils';

export interface FilterOption {
  value: string | number;
  label: string;
}

export interface FilterDefinition {
  key: string;
  type: 'text' | 'select' | 'multiselect' | 'checkbox' | 'date' | 'daterange' | 'custom';
  label: string;
  placeholder?: string;
  options?: FilterOption[];
  defaultValue?: string | string[];
  render?: (value: unknown, onChange: (val: unknown) => void) => React.ReactNode;
}

export interface FilterPanelProps {
  /** Filter definitions */
  filters: FilterDefinition[];

  /** Current filter values */
  values: Record<string, unknown>;

  /** Filter change handler */
  onChange: (values: Record<string, unknown>) => void;

  /** Reset handler */
  onReset?: () => void;

  /** Compact mode */
  compact?: boolean;

  /** Show inline */
  inline?: boolean;

  /** Panel className */
  className?: string;
}

export function FilterPanel({
  filters,
  values,
  onChange,
  onReset,
  compact = false,
  inline = false,
  className
}: FilterPanelProps) {
  const handleChange = (key: string, value: unknown) => {
    onChange({
      ...values,
      [key]: value
    });
  };

  const handleClear = (key: string) => {
    const newValues = { ...values };
    delete newValues[key];
    onChange(newValues);
  };

  const hasActiveFilters = Object.values(values).some(v => v !== '' && v !== undefined);

  const renderFilter = (filter: FilterDefinition) => {
    const value = values[filter.key] ?? '';

    if (filter.render) {
      return filter.render(value, (val) => handleChange(filter.key, val));
    }

    switch (filter.type) {
      case 'text':
        return (
          <Input
            type="text"
            placeholder={filter.placeholder || filter.label}
            value={value}
            onChange={(e) => handleChange(filter.key, e.target.value)}
            className="w-full"
          />
        );

      case 'select':
        return (
          <Select value={value} onValueChange={(val) => handleChange(filter.key, val)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder={filter.placeholder || filter.label} />
            </SelectTrigger>
            <SelectContent>
              {filter.options?.map((opt) => (
                <SelectItem key={opt.value} value={String(opt.value)}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case 'checkbox':
        return (
          <div className="flex items-center space-x-2">
            <Checkbox
              id={`filter-${filter.key}`}
              checked={value === true}
              onCheckedChange={(checked) => handleChange(filter.key, checked)}
            />
            <Label htmlFor={`filter-${filter.key}`} className="text-sm font-normal cursor-pointer">
              {filter.label}
            </Label>
          </div>
        );

      case 'date':
        return (
          <Input
            type="date"
            value={value}
            onChange={(e) => handleChange(filter.key, e.target.value)}
            className="w-full"
          />
        );

      default:
        return null;
    }
  };

  const filterComponents = filters.map((filter) => (
    <div
      key={filter.key}
      className={cn(
        'flex flex-col gap-2',
        inline && 'flex-row items-center',
        compact && 'gap-1'
      )}
    >
      {filter.type !== 'checkbox' && !inline && (
        <label className="text-sm font-medium">{filter.label}</label>
      )}

      <div className="flex items-center gap-2">
        {renderFilter(filter)}
        {values[filter.key] && (
          <button
            onClick={() => handleClear(filter.key)}
            className="text-muted-foreground hover:text-foreground transition-colors"
            title="Clear filter"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  ));

  return (
    <div
      className={cn(
        'space-y-4 p-4 bg-muted/30 rounded-lg border border-border',
        inline && 'space-y-0 flex flex-wrap items-end gap-4 p-3',
        compact && 'space-y-2 p-2',
        className
      )}
    >
      {inline ? (
        <div className="flex flex-wrap items-end gap-3 w-full">
          {filterComponents}
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onReset}
              className="text-xs"
            >
              Clear All
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filterComponents}
          </div>

          {hasActiveFilters && (
            <div className="flex gap-2 pt-2 border-t border-border">
              <Button variant="outline" size="sm" onClick={onReset}>
                Clear Filters
              </Button>
              <div className="text-xs text-muted-foreground self-center">
                {Object.entries(values).filter(([_, v]) => v).length} filter(s) applied
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default FilterPanel;
