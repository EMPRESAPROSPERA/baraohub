
import React, { useCallback, useMemo, useRef, useState } from "react";
import { Box, Check, ChevronRight, Plus, Tag } from "lucide-react";
import { cn } from "@/core/ui/utils";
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
import { Badge } from "@/core/ui/library/badge";
import { X } from "lucide-react";

export interface CategoryData {
    id: string;
    name: string;
    parent_id: string | null;
    [key: string]: unknown;
}

interface CategorySelectorProps {
    categories: CategoryData[];
    selectedIds: string[];
    onSelect: (ids: string[]) => void;
    isLoading?: boolean;
    isCategoryAllowed?: (id: string) => boolean;
}

interface FlatCategory extends CategoryData {
    level: number;
    hasChildren: boolean;
    isLastChild: boolean;
    parentChain: boolean[];
}

export function CategorySelector({
    categories,
    selectedIds,
    onSelect,
    isLoading,
    isCategoryAllowed
}: CategorySelectorProps) {
    const [open, setOpen] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    // Build the flat tree with hierarchy metadata
    const flatCategoriesWithLevel = useMemo(() => {
        if (!categories || categories.length === 0) return [];

        // DEBUG: Log raw data to see parent_id values
        console.log('[CategorySelector] Raw categories:', categories.map(c => ({
            id: c.id,
            name: c.name,
            parent_id: c.parent_id,
            parent_id_type: typeof c.parent_id,
        })));

        const childrenMap = new Map<string | null, CategoryData[]>();
        
        for (const cat of categories) {
            const pid = cat.parent_id;
            const parentKey: string | null = (pid === null || pid === undefined || pid === "" || pid === "null") 
                ? null 
                : String(pid);
            if (!childrenMap.has(parentKey)) {
                childrenMap.set(parentKey, []);
            }
            childrenMap.get(parentKey)!.push(cat);
        }

        // Sort children alphabetically within each parent group
        for (const [, children] of childrenMap) {
            children.sort((a, b) => a.name.localeCompare(b.name));
        }

        // DEBUG: Log the children map keys
        console.log('[CategorySelector] childrenMap keys:', [...childrenMap.keys()]);
        console.log('[CategorySelector] root items:', childrenMap.get(null)?.map(c => c.name));

        const flat: FlatCategory[] = [];

        const traverse = (parentId: string | null, level: number, parentChain: boolean[]) => {
            const children = childrenMap.get(parentId) || [];
            children.forEach((cat, index) => {
                const isLast = index === children.length - 1;
                const catId = String(cat.id);
                const hasChildren = (childrenMap.get(catId) || []).length > 0;
                
                flat.push({
                    ...cat,
                    level,
                    hasChildren,
                    isLastChild: isLast,
                    parentChain: [...parentChain],
                });

                traverse(catId, level + 1, [...parentChain, !isLast]);
            });
        };

        traverse(null, 0, []);

        // DEBUG: Log the final flat list with levels
        console.log('[CategorySelector] Flat tree result:', flat.map(c => ({
            name: c.name,
            level: c.level,
            parent_id: c.parent_id,
            hasChildren: c.hasChildren,
        })));

        return flat;
    }, [categories]);

    // Handle Selection Logic
    const handleSelect = (catId: string) => {
        let newIds = [...selectedIds];
        if (newIds.includes(catId)) {
            newIds = newIds.filter(id => id !== catId);
        } else {
            newIds.push(catId);
        }
        onSelect(newIds);
    };

    // Fix: Handle wheel events explicitly
    const handleWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
        const el = scrollRef.current;
        if (!el) return;
        el.scrollTop += e.deltaY;
        e.stopPropagation();
    }, []);

    return (
        <div className="flex flex-wrap gap-2 p-1.5 border rounded-md bg-background min-h-[36px] focus-within:ring-1 focus-within:ring-ring items-center">
            {selectedIds.map((catId) => {
                const category = categories.find((c) => c.id === catId);
                return (
                    <Badge key={catId} variant="outline" className="gap-1 pl-1 pr-1 py-0 text-[10px] bg-blue-500/10 text-blue-600 border-blue-200 h-5">
                        {category?.name || '...'}
                        <X
                            className="h-3 w-3 cursor-pointer hover:text-destructive hover:bg-destructive/10 rounded-full p-0.5"
                            onClick={() => handleSelect(catId)}
                        />
                    </Badge>
                );
            })}

            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        variant="ghost"
                        className="h-5 text-[10px] px-1.5 text-muted-foreground hover:text-foreground"
                    >
                        <Plus className="mr-1 h-2.5 w-2.5" />
                        Selecionar...
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[320px] p-0" align="start">
                    <Command
                        filter={(value, search) => {
                            // Custom filter: match by the name part of the value (before :::)
                            const name = value.split(':::')[0] || '';
                            if (name.toLowerCase().includes(search.toLowerCase())) return 1;
                            return 0;
                        }}
                    >
                        <CommandInput placeholder="Buscar categoria..." />
                        
                        <div 
                            ref={scrollRef}
                            className="max-h-[300px] overflow-y-auto overflow-x-hidden overscroll-contain"
                            onWheel={handleWheel}
                        >
                            <CommandList className="max-h-none overflow-visible">
                                {isLoading ? (
                                    <div className="py-6 text-center text-sm text-muted-foreground">Carregando categorias...</div>
                                ) : (
                                    <CommandEmpty>Nenhuma categoria encontrada.</CommandEmpty>
                                )}

                                {!isLoading && (
                                    <CommandGroup heading="Categorias">
                                        {flatCategoriesWithLevel.map((cat) => {
                                            const isSelected = selectedIds.includes(cat.id);
                                            const allowed = isCategoryAllowed ? isCategoryAllowed(cat.id) : true;
                                            
                                            const uniqueValue = `${cat.name}:::${cat.id}`;

                                            if (!allowed && !isSelected) return null;

                                            const indentPx = (cat.level * 20) + 8;

                                            return (
                                                <CommandItem
                                                    key={cat.id}
                                                    value={uniqueValue}
                                                    disabled={!allowed}
                                                    onSelect={() => {
                                                        if (!allowed) return;
                                                        handleSelect(cat.id);
                                                    }}
                                                    className={cn(
                                                        "flex items-center justify-between cursor-pointer py-1.5",
                                                        cat.level === 0 
                                                            ? "font-semibold text-foreground" 
                                                            : "font-normal text-muted-foreground",
                                                        isSelected && "bg-accent/50"
                                                    )}
                                                    style={{ paddingLeft: `${indentPx}px` }}
                                                >
                                                    <div className="flex items-center gap-1.5 overflow-hidden min-h-[24px]">
                                                        {/* Tree connector character */}
                                                        {cat.level > 0 && (
                                                            <span className="text-border text-xs shrink-0 -ml-1">
                                                                {cat.isLastChild ? '└' : '├'}
                                                            </span>
                                                        )}
                                                        
                                                        {/* Icon */}
                                                        <span className="shrink-0">
                                                            {cat.level === 0 ? (
                                                                <Box className="h-4 w-4 text-primary" />
                                                            ) : cat.hasChildren ? (
                                                                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60" />
                                                            ) : (
                                                                <Tag className="h-3 w-3 text-muted-foreground/40" />
                                                            )}
                                                        </span>
                                                        
                                                        {/* Label */}
                                                        <span className={cn(
                                                            "truncate",
                                                            cat.level === 0 ? "text-sm" : "text-xs"
                                                        )}>
                                                            {cat.name}
                                                        </span>
                                                        
                                                        {/* DEBUG: Show level */}
                                                        <span className="text-[8px] text-red-400 ml-1">L{cat.level}</span>
                                                    </div>
                                                    {isSelected && <Check className="h-4 w-4 shrink-0 text-primary" />}
                                                </CommandItem>
                                            );
                                        })}
                                    </CommandGroup>
                                )}
                            </CommandList>
                        </div>
                    </Command>
                </PopoverContent>
            </Popover>
        </div>
    );
}
