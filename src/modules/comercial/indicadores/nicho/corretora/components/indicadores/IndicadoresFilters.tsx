/**
 * IndicadoresFilters - Componente para filtrar indicadores por período e usuários
 * Adaptado para o design system do Baron Hub
 */

import React from 'react';
import { Button } from '@/core/ui/library/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/core/ui/library/popover';
import { Calendar } from '@/core/ui/library/calendar';
import { Badge } from '@/core/ui/library/badge';
import { CalendarIcon, X, Users, RotateCcw } from 'lucide-react';
import { format, startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, subDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

interface IndicadoresFiltersProps {
  filters: {
    dateFrom: Date;
    dateTo: Date;
    period: 'hoje' | 'ontem' | 'semana' | 'mes' | 'periodo' | 'todos';
    owners: string[];
  };
  onFiltersChange: (filters: any) => void;
}

export function IndicadoresFilters({ filters, onFiltersChange }: IndicadoresFiltersProps) {
  const { data: companyScopeData } = useCompanyScope();
  const currentCompanyId = companyScopeData?.companyId;

  // Buscar usuários disponíveis
  const { data: users = [] } = useQuery({
    queryKey: ['users-for-indicators', currentCompanyId],
    queryFn: async () => {
      if (!currentCompanyId) return [];

      const { data, error } = await supabase
        .from('vw_core_profiles')
        .select('id, first_name, last_name, role')
        .in('role', ['vendedor', 'admin', 'supervisor'])
        .eq('is_active', true)
        .order('first_name');
        
      if (error) throw error;
      return data.map(user => ({
        id: user.id,
        name: `${user.first_name} ${user.last_name || ''}`.trim(),
        role: user.role
      }));
    },
    enabled: !!currentCompanyId,
  });

  const handlePeriodChange = (period: string) => {
    const now = new Date();
    let dateFrom: Date;
    let dateTo: Date;

    switch (period) {
      case 'hoje':
        dateFrom = startOfDay(now);
        dateTo = endOfDay(now);
        break;
      case 'ontem':
        const yesterday = subDays(now, 1);
        dateFrom = startOfDay(yesterday);
        dateTo = endOfDay(yesterday);
        break;
      case 'semana':
        dateFrom = startOfWeek(now, { locale: ptBR });
        dateTo = endOfWeek(now, { locale: ptBR });
        break;
      case 'mes':
        dateFrom = startOfMonth(now);
        dateTo = endOfMonth(now);
        break;
      case 'todos':
        dateFrom = new Date(2020, 0, 1); // Data bem antiga
        dateTo = endOfDay(now);
        break;
      default:
        return; // Para 'periodo', não alterar as datas
    }

    onFiltersChange({
      ...filters,
      period: period as any,
      dateFrom,
      dateTo
    });
  };

  const handleDateRangeChange = (dateFrom: Date, dateTo: Date) => {
    onFiltersChange({
      ...filters,
      period: 'periodo',
      dateFrom,
      dateTo
    });
  };

  const handleOwnerToggle = (ownerId: string) => {
    const newOwners = filters.owners.includes(ownerId)
      ? filters.owners.filter(id => id !== ownerId)
      : [...filters.owners, ownerId];
    
    onFiltersChange({
      ...filters,
      owners: newOwners
    });
  };

  const handleReset = () => {
    onFiltersChange({
      dateFrom: startOfDay(new Date()),
      dateTo: endOfDay(new Date()),
      period: 'hoje',
      owners: []
    });
  };

  const formatDateRange = () => {
    if (filters.period === 'periodo') {
      return `${format(filters.dateFrom, 'dd/MM', { locale: ptBR })} - ${format(filters.dateTo, 'dd/MM', { locale: ptBR })}`;
    }
    return '';
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Períodos Rápidos */}
      <div className="flex items-center gap-2">
        {[
          { key: 'hoje', label: 'Hoje' },
          { key: 'ontem', label: 'Ontem' },
          { key: 'semana', label: 'Semana' },
          { key: 'mes', label: 'Mês' },
          { key: 'todos', label: 'Todos' },
        ].map(({ key, label }) => (
          <Button
            key={key}
            variant={filters.period === key ? "default" : "outline"}
            size="sm"
            className={`h-8 ${
              filters.period === key 
                ? 'bg-blue-600 text-white border-blue-600' 
                : 'text-slate-300 border-slate-600 hover:bg-slate-700'
            }`}
            onClick={() => handlePeriodChange(key)}
          >
            {label}
          </Button>
        ))}
      </div>

      {/* Seletor de Período Customizado */}
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant={filters.period === 'periodo' ? "default" : "outline"}
            size="sm"
            className={`h-8 ${
              filters.period === 'periodo'
                ? 'bg-blue-600 text-white border-blue-600'
                : 'text-slate-300 border-slate-600 hover:bg-slate-700'
            }`}
          >
            <CalendarIcon className="w-4 h-4 mr-2" />
            {filters.period === 'periodo' ? formatDateRange() : 'Período'}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0 bg-slate-800 border-slate-700" align="start">
          <div className="p-3">
            <div className="text-sm font-medium text-slate-300 mb-2">
              Selecionar Período
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Data Inicial</label>
                <Calendar
                  mode="single"
                  selected={filters.dateFrom}
                  onSelect={(date) => date && handleDateRangeChange(date, filters.dateTo)}
                  locale={ptBR}
                  className="rounded-md border border-slate-600"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Data Final</label>
                <Calendar
                  mode="single"
                  selected={filters.dateTo}
                  onSelect={(date) => date && handleDateRangeChange(filters.dateFrom, date)}
                  locale={ptBR}
                  className="rounded-md border border-slate-600"
                />
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>

      {/* Seletor de Usuários */}
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-slate-300 border-slate-600 hover:bg-slate-700"
          >
            <Users className="w-4 h-4 mr-2" />
            Usuários
            {filters.owners.length > 0 && (
              <Badge variant="secondary" className="ml-2 h-5 px-1.5 text-xs">
                {filters.owners.length}
              </Badge>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80 bg-slate-800 border-slate-700" align="start">
          <div className="space-y-2">
            <div className="text-sm font-medium text-slate-300">
              Selecionar Vendedores/Atendentes
            </div>
            
            {/* Usuários Selecionados */}
            {filters.owners.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-3">
                {filters.owners.map(ownerId => {
                  const user = users.find(u => u.id === ownerId);
                  return user ? (
                    <Badge
                      key={ownerId}
                      variant="secondary"
                      className="text-xs h-6 px-2"
                    >
                      {user.name}
                      <X
                        className="w-3 h-3 ml-1 cursor-pointer"
                        onClick={() => handleOwnerToggle(ownerId)}
                      />
                    </Badge>
                  ) : null;
                })}
              </div>
            )}

            {/* Lista de Usuários */}
            <div className="max-h-60 overflow-y-auto space-y-1">
              {users.map(user => (
                <div
                  key={user.id}
                  className={`flex items-center justify-between p-2 rounded cursor-pointer transition-colors ${
                    filters.owners.includes(user.id)
                      ? 'bg-blue-600/20 text-blue-300'
                      : 'hover:bg-slate-700 text-slate-300'
                  }`}
                  onClick={() => handleOwnerToggle(user.id)}
                >
                  <div>
                    <div className="text-sm font-medium">{user.name}</div>
                    <div className="text-xs text-slate-400 capitalize">{user.role}</div>
                  </div>
                  {filters.owners.includes(user.id) && (
                    <div className="w-4 h-4 bg-blue-600 rounded-full flex items-center justify-center">
                      <div className="w-2 h-2 bg-white rounded-full" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </PopoverContent>
      </Popover>

      {/* Reset */}
      <Button
        variant="ghost"
        size="sm"
        className="h-8 text-slate-400 hover:text-slate-300"
        onClick={handleReset}
      >
        <RotateCcw className="w-4 h-4 mr-2" />
        Limpar
      </Button>

      {/* Status dos Filtros */}
      {(filters.period !== 'hoje' || filters.owners.length > 0) && (
        <div className="text-xs text-slate-400 ml-2">
          {filters.period !== 'hoje' && (
            <span>
              {filters.period === 'periodo' 
                ? formatDateRange()
                : filters.period.charAt(0).toUpperCase() + filters.period.slice(1)
              }
            </span>
          )}
          {filters.owners.length > 0 && (
            <span className="ml-2">
              • {filters.owners.length} usuário{filters.owners.length > 1 ? 's' : ''}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

