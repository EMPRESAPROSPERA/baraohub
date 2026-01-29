import React from "react";
import { 
  X, 
  Search, 
  Filter, 
  RotateCcw,
  Check,
  ChevronDown
} from "lucide-react";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Badge } from "@/core/ui/library/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/library/select";
import { 
  Collapsible, 
  CollapsibleContent 
} from "@/core/ui/library/collapsible";
import { cn } from "@/core/ui/utils";

export interface CatalogFiltersData {
  essence?: string;
  caliber?: string;
  categoryId?: string;
  unit?: string;
  onlyDof?: boolean;
  tags?: string;
}

interface CatalogFiltersProps {
  isOpen: boolean;
  onClose: () => void;
  filters: CatalogFiltersData;
  onFiltersChange: (filters: CatalogFiltersData) => void;
  categories: { id: string; name: string }[];
  activeFiltersCount: number;
}

export function CatalogFilters({
  isOpen,
  onClose,
  filters,
  onFiltersChange,
  categories,
  activeFiltersCount
}: CatalogFiltersProps) {
  
  const handleClear = () => {
    onFiltersChange({
      essence: "",
      caliber: "",
      categoryId: "",
      unit: "",
      onlyDof: false,
      tags: ""
    });
  };

  const updateFilter = (key: keyof CatalogFiltersData, value: any) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  return (
    <Collapsible open={isOpen} className="w-full">
      <CollapsibleContent>
        <div className="p-4 bg-muted/30 border-b border-border/40 space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-primary" />
              <h4 className="text-sm font-bold uppercase tracking-tight">Filtros Avançados</h4>
              {activeFiltersCount > 0 && (
                <Badge variant="default" className="h-5 px-1.5 text-[10px] bg-primary">
                  {activeFiltersCount}
                </Badge>
              )}
            </div>
            
            <div className="flex items-center gap-2">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleClear}
                disabled={activeFiltersCount === 0}
                className="h-8 text-xs gap-2"
              >
                <RotateCcw className="h-3 w-3" />
                Limpar
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={onClose}
                className="h-8 w-8 rounded-full"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Espécie / Material */}
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground ml-1">Espécie / Material</Label>
              <Input 
                placeholder="Ex: Cedro, Pinus..."
                className="h-9 text-sm"
                value={filters.essence || ""}
                onChange={(e) => updateFilter("essence", e.target.value)}
              />
            </div>

            {/* Categoria */}
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground ml-1">Categoria</Label>
              <Select 
                value={filters.categoryId || "all"} 
                onValueChange={(val) => updateFilter("categoryId", val === "all" ? "" : val)}
              >
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue placeholder="Todas as categorias" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as categorias</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Tags / Atributos */}
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground ml-1">Tags / Atributos</Label>
              <Input 
                placeholder="Ex: Seco, Brutal..."
                className="h-9 text-sm"
                value={filters.tags || ""}
                onChange={(e) => updateFilter("tags", e.target.value)}
              />
            </div>

            {/* Unidade */}
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground ml-1">Unidade</Label>
              <Select 
                value={filters.unit || "all"} 
                onValueChange={(val) => updateFilter("unit", val === "all" ? "" : val)}
              >
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue placeholder="Todas unidades" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  <SelectItem value="m3">m³</SelectItem>
                  <SelectItem value="un">Unidade</SelectItem>
                  <SelectItem value="m2">m²</SelectItem>
                  <SelectItem value="kg">kg</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
