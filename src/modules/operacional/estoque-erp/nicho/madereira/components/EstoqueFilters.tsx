import { Input } from "@/core/ui/library/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Button } from "@/core/ui/library/button";
import { List, LayoutGrid, ScanLine, Plus } from "lucide-react";
import { WOOD_ESSENCES } from "@/modules/operacional/estoque-erp/nicho/madereira/constants/wood";

interface EstoqueFiltersProps {
  search: string;
  setSearch: (value: string) => void;
  essence: string;
  setEssence: (value: string) => void;
  caliber: string;
  setCaliber: (value: string) => void;
  categoryFilter: string;
  setCategoryFilter: (value: string) => void;
  unitFilter: string;
  setUnitFilter: (value: string) => void;
  viewMode: 'grid' | 'list';
  setViewMode: (mode: 'grid' | 'list') => void;
  onOpenProductForm: () => void;
  onOpenScanner: () => void;
  categories: Array<{ id: string; name: string }>;
  units: Array<{ id: string; name: string }>;
  isMadereira?: boolean;
}

export function EstoqueFilters({
  search,
  setSearch,
  essence,
  setEssence,
  caliber,
  setCaliber,
  categoryFilter,
  setCategoryFilter,
  unitFilter,
  setUnitFilter,
  viewMode,
  setViewMode,
  onOpenProductForm,
  onOpenScanner,
  categories,
  units,
  isMadereira = false
}: EstoqueFiltersProps) {
  return (
    <div className="mb-6 space-y-4">
      {/* Actions Row */}
      <div className="flex flex-wrap gap-2 items-center justify-between">
        <div className="flex gap-2">
          <Button onClick={onOpenProductForm} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Cadastrar Produto
          </Button>
          <Button onClick={onOpenScanner} variant="outline" size="sm">
            <ScanLine className="h-4 w-4 mr-2" />
            Escanear QR Code
          </Button>
        </div>

        <div className="flex gap-2">
          <Button
            variant={viewMode === 'list' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('list')}
          >
            <List className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === 'grid' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('grid')}
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Filters Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
        <div className="lg:col-span-2">
          <Input
            placeholder="Buscar por nome ou código..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger>
            <SelectValue placeholder="Todas as categorias" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat.id} value={cat.id}>
                {cat.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={unitFilter} onValueChange={setUnitFilter}>
          <SelectTrigger>
            <SelectValue placeholder="Todas unidades" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas</SelectItem>
            {units.map((unit) => (
              <SelectItem key={unit.id} value={unit.id}>
                {unit.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {isMadereira && (
          <>
            <Select value={essence} onValueChange={setEssence}>
              <SelectTrigger>
                <SelectValue placeholder="Todas essências" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                {WOOD_ESSENCES.map((ess) => (
                  <SelectItem key={ess} value={ess}>
                    {ess}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input
              placeholder="Filtrar calibre..."
              value={caliber}
              onChange={(e) => setCaliber(e.target.value)}
            />
          </>
        )}
      </div>
    </div>
  );
}
