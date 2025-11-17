import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Input } from '@/core/ui/library/input';
import { Button } from '@/core/ui/library/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/core/ui/library/select';
import { Search, Filter, Download, Plus } from 'lucide-react';
import { DofLotesTable } from './DofLotesTable';
import { DofLoteDetailsDialog } from './DofLoteDetailsDialog';
import { useDofLotes } from '../../hooks/useDofLotes';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { COLOR_TAGS, DOF_STATUS_LABELS } from '../../types/dof.types';
import type { DofLote, DofLoteFilters } from '../../types/dof.types';

interface DofLotesPageProps {
  onOpenDofDialog?: () => void;
}

export function DofLotesPage({ onOpenDofDialog }: DofLotesPageProps) {
  const [filters, setFilters] = useState<DofLoteFilters>({});
  const [selectedLote, setSelectedLote] = useState<DofLote | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;
  const { data: lotes, isLoading } = useDofLotes(filters);

  const handleFilterChange = (key: keyof DofLoteFilters, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined,
    }));
  };

  const handleViewDetails = (lote: DofLote) => {
    setSelectedLote(lote);
    setShowDetails(true);
  };

  const handleExport = () => {
    if (!lotes || lotes.length === 0) return;

    const csv = [
      ['Nº DOF', 'Cor', 'Espécie', 'Produto', 'Fornecedor', 'Qtd Inicial', 'Saldo Atual', 'Unidade', 'Data Entrada', 'Status'].join(','),
      ...lotes.map(lote => [
        lote.dof_number,
        lote.color_tag,
        lote.wood_species || '-',
        lote.product?.name || '-',
        lote.supplier?.name || '-',
        lote.initial_quantity,
        lote.current_quantity,
        lote.unit,
        new Date(lote.entry_date).toLocaleDateString('pt-BR'),
        lote.status,
      ].join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `lotes-dof-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Lotes DOF (Documento de Origem Florestal)</CardTitle>
              <CardDescription>
                Controle completo de estoque de madeira com rastreabilidade por lote
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleExport}>
                <Download className="h-4 w-4 mr-2" />
                Exportar
              </Button>
              <Button 
                onClick={onOpenDofDialog}
                className="bg-barao-madeiras hover:bg-barao-madeiras/90 text-white"
              >
                <Plus className="h-4 w-4 mr-2" />
                Cadastrar novo DOF
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Filtros */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nº DOF, espécie..."
                value={filters.search || ''}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                className="pl-9"
              />
            </div>

            <Select
              value={filters.color_tag || 'all'}
              onValueChange={(value) => handleFilterChange('color_tag', value === 'all' ? '' : value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Todas as cores" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as cores</SelectItem>
                {COLOR_TAGS.map((color) => (
                  <SelectItem key={color.value} value={color.value}>
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full border"
                        style={{ backgroundColor: color.color }}
                      />
                      {color.label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filters.status || 'all'}
              onValueChange={(value) => handleFilterChange('status', value === 'all' ? '' : value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Todos os status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os status</SelectItem>
                {Object.entries(DOF_STATUS_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              onClick={() => setFilters({})}
              className="w-full"
            >
              <Filter className="h-4 w-4 mr-2" />
              Limpar Filtros
            </Button>
          </div>

          {/* Tabela */}
          {isLoading ? (
            <div className="text-center py-12 text-muted-foreground">
              Carregando lotes DOF...
            </div>
          ) : (
            <DofLotesTable
              lotes={lotes || []}
              onViewDetails={handleViewDetails}
              onEdit={handleViewDetails}
            />
          )}
        </CardContent>
      </Card>

      {/* Dialog de Detalhes */}
      {selectedLote && (
        <DofLoteDetailsDialog
          lote={selectedLote}
          open={showDetails}
          onOpenChange={setShowDetails}
        />
      )}
    </div>
  );
}
