import { useState } from 'react';
import { useDebounce } from '@/core/hooks/useDebounce';

/**
 * Standard Filter & Search Management for Module Pages
 *
 * Provides unified filter handling with debounced search
 *
 * Usage:
 * const {
 *   search,
 *   setSearch,
 *   filters,
 *   setFilters,
 *   page,
 *   pageSize,
 *   resetFilters,
 * } = useModuleFilters();
 */

export interface ModuleFiltersState {
  search: string;
  setSearch: (search: string) => void;
  debouncedSearch: string;
  filters: Record<string, any>;
  setFilters: (filters: Record<string, any>) => void;
  addFilter: (key: string, value: any) => void;
  removeFilter: (key: string) => void;
  page: number;
  setPage: (page: number) => void;
  pageSize: number;
  setPageSize: (pageSize: number) => void;
  isFiltersOpen: boolean;
  setIsFiltersOpen: (open: boolean) => void;
  resetFilters: () => void;
  activeFilterCount: number;
}

export function useModuleFilters(defaultPageSize: number = 25): ModuleFiltersState {
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  const addFilter = (key: string, value: any) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1); // Reset to first page when filter changes
  };

  const removeFilter = (key: string) => {
    setFilters((prev) => {
      const { [key]: _, ...rest } = prev;
      return rest;
    });
    setPage(1);
  };

  const resetFilters = () => {
    setSearch('');
    setFilters({});
    setPage(1);
  };

  const activeFilterCount = Object.keys(filters).length + (search ? 1 : 0);

  return {
    search,
    setSearch,
    debouncedSearch,
    filters,
    setFilters,
    addFilter,
    removeFilter,
    page,
    setPage,
    pageSize,
    setPageSize,
    isFiltersOpen,
    setIsFiltersOpen,
    resetFilters,
    activeFilterCount,
  };
}
