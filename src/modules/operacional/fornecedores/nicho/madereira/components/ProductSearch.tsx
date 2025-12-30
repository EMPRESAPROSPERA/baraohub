import { useState, useEffect } from "react";
import { Check, ChevronsUpDown, Search, Package } from "lucide-react";
import { cn } from "@/core/lib/utils";
import { Button } from "@/core/ui/library/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/core/ui/library/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/core/ui/library/popover";
import { supabase } from "@/integrations/supabase/client";

interface Product {
  id: string;
  name: string;
  sku: string;
  cost: number;
  unit_of_measure: string;
  wood_essence?: string;
  wood_caliber?: string;
}

interface ProductSearchProps {
  hubCompanyId: string;
  onSelect: (product: Product) => void;
  placeholder?: string;
}

export function ProductSearch({ hubCompanyId, onSelect, placeholder = "Buscar produto..." }: ProductSearchProps) {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchProducts = async () => {
      if (!searchTerm || searchTerm.length < 2) {
        setProducts([]);
        return;
      }

      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('mod_estoque_produto')
          .select('id, name, sku, cost, unit_of_measure, wood_essence, wood_caliber')
          .eq('hub_company_id', hubCompanyId)
          .or(`name.ilike.%${searchTerm}%,sku.ilike.%${searchTerm}%`)
          .limit(10);

        if (error) throw error;
        setProducts(data?.map(p => ({
          ...p,
          cost: parseFloat(p.cost as any) || 0
        })) || []);
      } catch (error) {
        console.error("Erro ao buscar produtos:", error);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(fetchProducts, 300);
    return () => clearTimeout(timer);
  }, [searchTerm, hubCompanyId]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
        >
          <div className="flex items-center gap-2 truncate">
            <Search className="h-4 w-4 shrink-0 opacity-50" />
            <span className="truncate">{placeholder}</span>
          </div>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[400px] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput 
            placeholder="Digite o nome ou SKU..." 
            value={searchTerm}
            onValueChange={setSearchTerm}
          />
          <CommandList>
            {loading && <div className="p-4 text-sm text-center">Carregando...</div>}
            {!loading && searchTerm.length >= 2 && products.length === 0 && (
              <CommandEmpty>Nenhum produto encontrado.</CommandEmpty>
            )}
            {!loading && searchTerm.length < 2 && (
              <div className="p-4 text-xs text-muted-foreground text-center">
                Digite pelo menos 2 caracteres para buscar
              </div>
            )}
            <CommandGroup>
              {products.map((product) => (
                <CommandItem
                  key={product.id}
                  value={product.id}
                  onSelect={() => {
                    onSelect(product);
                    setOpen(false);
                    setSearchTerm("");
                  }}
                  className="flex flex-col items-start gap-1 p-3"
                >
                  <div className="flex items-center gap-2 w-full">
                    <Package className="h-4 w-4 text-primary" />
                    <span className="font-medium text-sm">{product.name}</span>
                    <span className="ml-auto text-xs font-mono bg-muted px-1.5 py-0.5 rounded">
                      {product.sku}
                    </span>
                  </div>
                  <div className="flex gap-2 text-xs text-muted-foreground pl-6">
                    {product.wood_essence && <span>{product.wood_essence}</span>}
                    {product.wood_caliber && <span>• {product.wood_caliber}</span>}
                    <span>• {product.unit_of_measure}</span>
                    <span className="text-primary font-semibold ml-auto">
                      Custo: R$ {product.cost.toFixed(2)}
                    </span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
