/**
 * DataTable - Consolidated table component
 *
 * A reusable, configurable data table component that eliminates duplicated
 * table header/footer/pagination logic across 30+ modules.
 *
 * Replaces:
 * - ReferralTable, ClientsTable, StockMovementsTable, etc.
 *
 * @example
 * const columns = [
 *   { key: 'name', label: 'Name', width: '200px' },
 *   { key: 'email', label: 'Email', render: (val) => <a href={`mailto:${val}`}>{val}</a> }
 * ];
 *
 * <DataTable
 *   data={data}
 *   columns={columns}
 *   onRowClick={(row) => setSelected(row)}
 *   pagination
 *   sortable
 * />
 */

import React, { useMemo, useState } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/core/ui/library/table';
import { Button } from '@/core/ui/library/button';
import { ChevronDown, ChevronUp, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/core/ui/utils';

export interface DataTableColumn<T> {
  key: keyof T;
  label: React.ReactNode;
  width?: string;
  sortable?: boolean;
  render?: (value: T[keyof T], row: T, index: number) => React.ReactNode;
  className?: string;
  headerClassName?: string;
  align?: 'left' | 'center' | 'right';
}

export interface DataTableProps<T> {
  /** Array of data rows */
  data: T[];

  /** Column definitions */
  columns: DataTableColumn<T>[];

  /** Enable sorting */
  sortable?: boolean;

  /** Current sort column key */
  sortBy?: keyof T;

  /** Sort direction */
  sortOrder?: 'asc' | 'desc';

  /** Sort handler */
  onSort?: (key: keyof T, order: 'asc' | 'desc') => void;

  /** Enable pagination */
  pagination?: boolean;

  /** Items per page */
  pageSize?: number;

  /** Row click handler */
  onRowClick?: (row: T, index: number) => void;

  /** Row className */
  rowClassName?: string | ((row: T, index: number) => string);

  /** Selected row key */
  selectedRowKey?: string | number;

  /** Loading state */
  isLoading?: boolean;

  /** Empty state message */
  emptyMessage?: string;

  /** Custom footer */
  footer?: React.ReactNode;

  /** Table className */
  className?: string;
}

export function DataTable<T extends Record<string, unknown>>({
  data,
  columns,
  sortable = false,
  sortBy,
  sortOrder = 'asc',
  onSort,
  pagination = false,
  pageSize = 10,
  onRowClick,
  rowClassName,
  selectedRowKey,
  isLoading = false,
  emptyMessage = 'No data available',
  footer,
  className
}: DataTableProps<T>) {
  const [currentPage, setCurrentPage] = useState(1);
  const [localSortBy, setLocalSortBy] = useState<keyof T | null>(sortBy || null);
  const [localSortOrder, setLocalSortOrder] = useState<'asc' | 'desc'>(sortOrder);

  // Handle sorting
  const sortedData = useMemo(() => {
    if (!localSortBy) return data;

    return [...data].sort((a, b) => {
      const aVal = a[localSortBy];
      const bVal = b[localSortBy];

      if (aVal < bVal) return localSortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return localSortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [data, localSortBy, localSortOrder]);

  // Handle pagination
  const paginatedData = useMemo(() => {
    if (!pagination) return sortedData;

    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage, pagination, pageSize]);

  const totalPages = Math.ceil(sortedData.length / pageSize);

  const handleSort = (key: keyof T) => {
    if (!sortable) return;

    const newOrder = localSortBy === key && localSortOrder === 'asc' ? 'desc' : 'asc';
    setLocalSortBy(key);
    setLocalSortOrder(newOrder);

    if (onSort) {
      onSort(key, newOrder);
    }
  };

  const SortIcon = ({ column }: { column: DataTableColumn<T> }) => {
    if (!sortable || !column.sortable) return null;

    if (localSortBy !== column.key) {
      return <ChevronsUpDown className="h-4 w-4 ml-2 text-muted-foreground" />;
    }

    return localSortOrder === 'asc'
      ? <ChevronUp className="h-4 w-4 ml-2" />
      : <ChevronDown className="h-4 w-4 ml-2" />;
  };

  if (isLoading) {
    return <div className="text-center py-8 text-muted-foreground">Loading...</div>;
  }

  if (!data.length) {
    return <div className="text-center py-8 text-muted-foreground">{emptyMessage}</div>;
  }

  return (
    <div className={cn('space-y-4', className)}>
      <Table>
        <TableHeader>
          <TableRow className="bg-muted">
            {columns.map((column) => (
              <TableHead
                key={String(column.key)}
                style={{ width: column.width }}
                className={cn(
                  'font-semibold',
                  column.align === 'center' && 'text-center',
                  column.align === 'right' && 'text-right',
                  column.headerClassName,
                  sortable && column.sortable && 'cursor-pointer hover:bg-muted-foreground/10'
                )}
                onClick={() => handleSort(column.key)}
              >
                <div className="flex items-center">
                  {column.label}
                  <SortIcon column={column} />
                </div>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {paginatedData.map((row, index) => (
            <TableRow
              key={index}
              className={cn(
                'hover:bg-muted/50 transition-colors',
                onRowClick && 'cursor-pointer',
                typeof rowClassName === 'function' ? rowClassName(row, index) : rowClassName,
                selectedRowKey && row[Object.keys(row)[0]] === selectedRowKey && 'bg-muted'
              )}
              onClick={() => onRowClick?.(row, index)}
            >
              {columns.map((column) => (
                <TableCell
                  key={String(column.key)}
                  className={cn(
                    column.align === 'center' && 'text-center',
                    column.align === 'right' && 'text-right',
                    column.className
                  )}
                >
                  {column.render
                    ? column.render(row[column.key], row, index)
                    : String(row[column.key] ?? '—')}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {pagination && totalPages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            Page {currentPage} of {totalPages} ({sortedData.length} total)
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {footer}
    </div>
  );
}

export default DataTable;
