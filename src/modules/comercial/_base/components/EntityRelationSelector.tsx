import React, { useState } from 'react';
import { type Contact } from '../types/Contact';
import { useContacts } from '../hooks/useContacts';
import { Search, Building2, User, X, Check } from 'lucide-react';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/core/ui/library/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { Button } from "@/core/ui/library/button";
import { cn } from "@/core/ui/utils";

interface EntityRelationSelectorProps {
  selectedPjId: string | null;
  onSelect: (pjId: string | null) => void;
  disabled?: boolean;
}

export const EntityRelationSelector: React.FC<EntityRelationSelectorProps> = ({
  selectedPjId,
  onSelect,
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  
  // Buscar apenas empresas (PJ)
  const { data: pjContacts, isLoading } = useContacts({
    entity_type: 'PJ',
    search: search.length > 2 ? search : undefined,
  });

  const selectedPj = pjContacts?.find(c => c.id === selectedPjId);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
          Empresa Relacionada (Vínculo PJ)
        </label>
        {selectedPj && (
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-6 px-2 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
            onClick={() => onSelect(null)}
            disabled={disabled}
          >
            Remover Vínculo
          </Button>
        )}
      </div>

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between h-10 font-normal hover:bg-accent/50 transition-colors"
            disabled={disabled}
          >
            {selectedPj ? (
              <div className="flex items-center gap-2 truncate">
                <Building2 className="h-4 w-4 text-purple-500 shrink-0" />
                <span className="truncate font-medium">{selectedPj.name}</span>
                {selectedPj.document && (
                  <span className="text-[10px] text-muted-foreground bg-muted px-1 rounded uppercase">CNPJ: {selectedPj.document}</span>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Search className="h-4 w-4 shrink-0" />
                <span>Pesquisar empresa para vincular...</span>
              </div>
            )}
            <X className={cn("ml-2 h-4 w-4 shrink-0 opacity-50", !selectedPj && "hidden")} onClick={(e) => { e.stopPropagation(); onSelect(null); }} />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0" align="start">
          <Command shouldFilter={false}>
            <CommandInput 
              placeholder="Digite o nome ou CNPJ da empresa..." 
              value={search}
              onValueChange={setSearch}
            />
            <CommandList>
              {isLoading && <div className="p-4 text-center text-sm text-muted-foreground">Buscando empresas...</div>}
              {!isLoading && (!pjContacts || pjContacts.length === 0) && (
                <CommandEmpty>Nenhuma empresa encontrada.</CommandEmpty>
              )}
              <CommandGroup>
                {pjContacts?.map((pj) => (
                  <CommandItem
                    key={pj.id}
                    value={pj.id}
                    onSelect={() => {
                      onSelect(pj.id);
                      setOpen(false);
                    }}
                    className="flex items-center justify-between py-3 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className="h-8 w-8 rounded bg-purple-100 flex items-center justify-center shrink-0">
                        <Building2 className="h-4 w-4 text-purple-600" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-sm font-semibold truncate">{pj.name}</span>
                        {pj.document && <span className="text-xs text-muted-foreground truncate">{pj.document}</span>}
                      </div>
                    </div>
                    {selectedPjId === pj.id && <Check className="h-4 w-4 text-primary shrink-0" />}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      
      {!selectedPj && (
        <p className="text-[11px] text-muted-foreground leading-tight italic px-1">
          Vincule este contato a uma Pessoa Jurídica para gerenciar relações corporativas.
        </p>
      )}
    </div>
  );
};
