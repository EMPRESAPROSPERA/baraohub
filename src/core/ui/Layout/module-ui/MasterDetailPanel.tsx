import React, { useState } from "react";
import { cn } from "@/core/ui/utils";
import { PanelHeader } from "./PanelHeader";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Filter, LucideIcon, Search } from "lucide-react";
import { Input } from "@/core/ui/library/input";
import { Button } from "@/core/ui/library/button";

interface MasterDetailPanelProps {
  // Master Column (Left)
  masterTitle: string;
  masterIcon?: LucideIcon;
  masterActions?: React.ReactNode;
  masterWidth?: string; // Desktop only
  
  // Search Integration for Master
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  
  // Detail Column (Right)
  detailTitle: string;
  detailIcon?: LucideIcon;
  detailActions?: React.ReactNode;
  detailFooter?: React.ReactNode;
  
  // Content
  masterContent: React.ReactNode;
  children: React.ReactNode; // Detail Content
  
  className?: string;
}

/**
 * Abstracted 2-column Layout (Master-Detail).
 * Used for Catalog Selection + Configuration flows.
 */
export function MasterDetailPanel({
  masterTitle,
  masterIcon,
  masterActions,
  masterWidth = "w-full md:w-[35%] lg:w-[30%]",
  searchPlaceholder = "Buscar...",
  searchValue,
  onSearchChange,
  detailTitle,
  detailIcon,
  detailActions,
  detailFooter,
  masterContent,
  children,
  className
}: MasterDetailPanelProps) {
  return (
    <div className={cn(
      "min-h-[500px] flex-1 border rounded-xl overflow-hidden flex flex-col md:flex-row bg-background dark:bg-stone-950 dark:border-stone-800 shadow-lg",
      className
    )}>
      {/* LEFT COLUMN: MASTER */}
      <div className={cn("border-r dark:border-stone-800 flex flex-col bg-muted/30 dark:bg-stone-900/10", masterWidth)}>
        <PanelHeader 
          title={masterTitle} 
          icon={masterIcon} 
          actions={masterActions}
        />
        
        {onSearchChange && (
          <div className="p-3 border-b bg-background/50 backdrop-blur-sm">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/50 transition-colors group-focus-within:text-primary z-10" />
              <Input
                placeholder={searchPlaceholder}
                className="pl-8 h-8 text-[11px] bg-background border-border/40 focus-visible:ring-1 transition-all"
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
              />
            </div>
          </div>
        )}
        
        <ScrollArea className="flex-1">
          <div className="p-3">
            {masterContent}
          </div>
        </ScrollArea>
      </div>

      {/* RIGHT COLUMN: DETAIL */}
      <div className="flex-1 flex flex-col bg-background min-w-0">
        <PanelHeader 
          title={detailTitle} 
          icon={detailIcon} 
          actions={detailActions}
        />
        
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden relative">
          <ScrollArea className="flex-1">
             <div className="p-6">
                {children}
             </div>
          </ScrollArea>
          
          {detailFooter && (
            <div className="p-4 border-t bg-muted/20 backdrop-blur-md animate-in slide-in-from-bottom-2">
              {detailFooter}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
