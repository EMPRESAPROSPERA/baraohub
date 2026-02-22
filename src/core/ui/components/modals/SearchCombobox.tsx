import React, { useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/core/ui/library/command";
import { Button } from "@/core/ui/library/button";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/core/ui/utils";

export interface SearchComboboxProps<T> {
  items: T[];
  value: string | string[];
  onSelect: (id: string) => void;
  getLabel: (item: T) => string;
  getId: (item: T) => string;
  placeholder?: string;
  searchPlaceholder?: string;
  multiple?: boolean;
  renderItem?: (item: T, isSelected: boolean) => React.ReactNode;
  disabled?: boolean;
  className?: string;
}

export function SearchCombobox<T,>({
  items,
  value,
  onSelect,
  getLabel,
  getId,
  placeholder = "Selecione...",
  searchPlaceholder = "Pesquisar...",
  multiple = false,
  renderItem,
  disabled = false,
  className
}: SearchComboboxProps<T>) {
  const [open, setOpen] = useState(false);

  const getDisplayValue = () => {
    if (multiple) {
      const selectedArr = Array.isArray(value) ? value : [];
      if (selectedArr.length === 0) return placeholder;
      return `${selectedArr.length} itens selecionados`;
    } else {
      const selectedId = typeof value === 'string' ? value : null;
      if (!selectedId) return placeholder;
      const selectedItem = items.find(i => getId(i) === selectedId);
      return selectedItem ? getLabel(selectedItem) : placeholder;
    }
  };

  const isSelected = (item: T) => {
    const id = getId(item);
    if (multiple) {
      return Array.isArray(value) && value.includes(id);
    }
    return value === id;
  };

  const handleSelect = (id: string) => {
    onSelect(id);
    if (!multiple) {
      setOpen(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn("w-full justify-between h-9 text-xs font-normal", className)}
        >
          <span className="truncate">{getDisplayValue()}</span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0" align="start">
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>Nenhum resultado encontrado.</CommandEmpty>
            <CommandGroup>
              {items.map((item) => {
                const id = getId(item);
                const selected = isSelected(item);
                
                return (
                  <CommandItem
                    key={id}
                    value={`${id} ${getLabel(item)}`}
                    onSelect={() => handleSelect(id)}
                  >
                    {renderItem ? (
                      renderItem(item, selected)
                    ) : (
                      <>
                        {multiple ? (
                          <div className={cn(
                            "mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-primary transition-all",
                            selected ? "bg-primary text-primary-foreground" : "opacity-50 [&_svg]:invisible"
                          )}>
                            <Check className="h-3 w-3" />
                          </div>
                        ) : (
                          <Check
                            className={cn(
                              "mr-2 h-4 w-4 shrink-0 transition-opacity",
                              selected ? "opacity-100 text-primary" : "opacity-0"
                            )}
                          />
                        )}
                        <span className="truncate">{getLabel(item)}</span>
                      </>
                    )}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
