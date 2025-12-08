
import React from 'react';
import { Card, CardContent } from "@/core/ui/library/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Input } from "@/core/ui/library/input";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Search, Filter, X } from 'lucide-react';
import { ClientFilters } from '@/modules/comercial/pos-venda/nicho/madereira/hooks/usePostSaleClients';

interface ClientPortfolioFiltersProps {
  filters: ClientFilters;
  onFiltersChange: (filters: ClientFilters) => void;
  clientCounts: {
    total: number;
    ativo: number;
    emRisco: number;
    perdido: number;
  };
}

export const ClientPortfolioFilters: React.FC<ClientPortfolioFiltersProps> = ({
  filters,
  onFiltersChange,
  clientCounts,
}) => {
  const handleFilterChange = (key: keyof ClientFilters, value: string) => {
    onFiltersChange({
      ...filters,
      [key]: value === 'all' ? undefined : value,
    });
  };

  const clearFilters = () => {
    onFiltersChange({});
  };

  const hasActiveFilters = Object.values(filters).some(value => value);

  return (
    <Card className="mb-6">
      <CardContent className="p-4">
        {/* Contadores */}
        <div className="flex gap-4 mb-4">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground dark:text-muted-foreground/80">Total:</span>
            <Badge variant="outline">{clientCounts.total}</Badge>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground dark:text-muted-foreground/80">Ativo:</span>
            <Badge className="bg-green-100 text-green-700">{clientCounts.ativo}</Badge>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground dark:text-muted-foreground/80">Em Risco:</span>
            <Badge className="bg-yellow-100 text-yellow-700">{clientCounts.emRisco}</Badge>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground dark:text-muted-foreground/80">Perdido:</span>
            <Badge className="bg-red-100 text-red-700">{clientCounts.perdido}</Badge>
          </div>
        </div>

        {/* Filtros */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Buscar por pessoa..."
              value={filters.pessoa || ''}
              onChange={(e) => handleFilterChange('pessoa', e.target.value)}
              className="pl-10"
            />
          </div>

          <Select
            value={filters.produto || 'all'}
            onValueChange={(value) => handleFilterChange('produto', value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Todos os produtos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os produtos</SelectItem>
              <SelectItem value="AUT">?? AUT</SelectItem>
              <SelectItem value="IMV">?? IMV</SelectItem>
              <SelectItem value="PES">?? PES</SelectItem>
              <SelectItem value="Seguro">??? Seguro</SelectItem>
              <SelectItem value="Plano de Sa�de">?? Plano de Sa�de</SelectItem>
            </SelectContent>
          </Select>

          <div className="relative">
            <Input
              placeholder="Buscar por grupo..."
              value={filters.grupo || ''}
              onChange={(e) => handleFilterChange('grupo', e.target.value)}
            />
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={clearFilters}
              disabled={!hasActiveFilters}
              className="flex-1"
            >
              <X className="h-4 w-4 mr-1" />
              Limpar
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
