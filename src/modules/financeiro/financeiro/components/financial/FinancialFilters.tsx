
import { useState } from 'react';
import { Button } from "@/core/ui/library/button";
import { Card, CardContent } from "@/core/ui/library/card";
import { Calendar } from "@/core/ui/library/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { CalendarIcon, FilterIcon, X } from 'lucide-react';
import { format, startOfMonth, endOfMonth, subMonths, startOfYear, endOfYear } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface FinancialFiltersProps {
  onFilterChange: (filters: FilterState) => void;
  categories?: Array<{ id: string; name: string; type: string }>;
  costCenters?: Array<{ id: string; name: string }>;
}

export interface FilterState {
  startDate?: string;
  endDate?: string;
  categoryId?: string;
  costCenterId?: string;
  transactionType?: 'entrada' | 'saida' | 'all';
  period?: string;
}

export const FinancialFilters = ({ onFilterChange, categories, costCenters }: FinancialFiltersProps) => {
  const [filters, setFilters] = useState<FilterState>({
    transactionType: 'all',
    period: 'month',
  });
  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();

  const handlePeriodChange = (period: string) => {
    const now = new Date();
    let start: Date, end: Date;

    switch (period) {
      case 'week':
        start = new Date(now.setDate(now.getDate() - 7));
        end = new Date();
        break;
      case 'month':
        start = startOfMonth(now);
        end = endOfMonth(now);
        break;
      case 'quarter':
        start = startOfMonth(subMonths(now, 2));
        end = endOfMonth(now);
        break;
      case 'year':
        start = startOfYear(now);
        end = endOfYear(now);
        break;
      case 'custom':
        return; // Não atualiza datas automáticas
      default:
        start = startOfMonth(now);
        end = endOfMonth(now);
    }

    setStartDate(start);
    setEndDate(end);
    
    const newFilters = {
      ...filters,
      period,
      startDate: start.toISOString().split('T')[0],
      endDate: end.toISOString().split('T')[0],
    };
    
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  const handleFilterUpdate = (key: keyof FilterState, value: string | undefined) => {
    // Convert "all" to undefined for filtering logic
    const filterValue = value === "all" ? undefined : value;
    const newFilters = { ...filters, [key]: filterValue };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  const handleDateChange = (type: 'start' | 'end', date: Date | undefined) => {
    if (type === 'start') {
      setStartDate(date);
      const newFilters = {
        ...filters,
        startDate: date?.toISOString().split('T')[0],
        period: 'custom',
      };
      setFilters(newFilters);
      onFilterChange(newFilters);
    } else {
      setEndDate(date);
      const newFilters = {
        ...filters,
        endDate: date?.toISOString().split('T')[0],
        period: 'custom',
      };
      setFilters(newFilters);
      onFilterChange(newFilters);
    }
  };

  const clearFilters = () => {
    const newFilters: FilterState = {
      transactionType: 'all',
      period: 'month',
    };
    setFilters(newFilters);
    setStartDate(undefined);
    setEndDate(undefined);
    onFilterChange(newFilters);
  };

  const hasActiveFilters = Object.values(filters).some(value => 
    value !== undefined && value !== 'all' && value !== 'month'
  );

  return (
    <Card className="mb-6">
      <CardContent className="pt-6">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex items-center gap-2">
            <FilterIcon className="h-4 w-4 text-muted-foreground dark:text-muted-foreground/70" />
            <span className="text-sm font-medium">Filtros:</span>
          </div>

          {/* Período */}
          <Select
            value={filters.period}
            onValueChange={handlePeriodChange}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Período" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">Última semana</SelectItem>
              <SelectItem value="month">Mês atual</SelectItem>
              <SelectItem value="quarter">Último trimestre</SelectItem>
              <SelectItem value="year">Ano atual</SelectItem>
              <SelectItem value="custom">Personalizado</SelectItem>
            </SelectContent>
          </Select>

          {/* Data Início */}
          {filters.period === 'custom' && (
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-[140px] justify-start text-left font-normal">
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {startDate ? format(startDate, 'dd/MM/yyyy', { locale: ptBR }) : 'Data início'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={startDate}
                  onSelect={(date) => handleDateChange('start', date)}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          )}

          {/* Data Fim */}
          {filters.period === 'custom' && (
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-[140px] justify-start text-left font-normal">
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {endDate ? format(endDate, 'dd/MM/yyyy', { locale: ptBR }) : 'Data fim'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={endDate}
                  onSelect={(date) => handleDateChange('end', date)}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          )}

          {/* Tipo de Transação */}
          <Select
            value={filters.transactionType}
            onValueChange={(value) => handleFilterUpdate('transactionType', value as any)}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="entrada">Receitas</SelectItem>
              <SelectItem value="saida">Despesas</SelectItem>
            </SelectContent>
          </Select>

          {/* Categoria */}
          {categories && categories.length > 0 && (
            <Select
              value={filters.categoryId || "all"}
              onValueChange={(value) => handleFilterUpdate('categoryId', value)}
            >
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {/* Centro de Custo */}
          {costCenters && costCenters.length > 0 && (
            <Select
              value={filters.costCenterId || "all"}
              onValueChange={(value) => handleFilterUpdate('costCenterId', value)}
            >
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Centro de Custo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {costCenters.map((center) => (
                  <SelectItem key={center.id} value={center.id}>
                    {center.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {/* Limpar Filtros */}
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-muted-foreground dark:text-muted-foreground/70 hover:text-foreground dark:text-foreground"
            >
              <X className="h-4 w-4 mr-1" />
              Limpar
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
