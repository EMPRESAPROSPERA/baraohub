import React, { useState } from "react";
import { cn } from "@/core/ui/utils";
import { ChevronDown, Box, Package, Check } from "lucide-react";
import { Button } from "@/core/ui/library/button";
import { ScrollArea } from "@/core/ui/library/scroll-area";

export type SidebarSize = "sm" | "md" | "lg";

export interface StagingAreaConfig {
  title: React.ReactNode;
  content: React.ReactNode;
  action?: React.ReactNode;
  badge?: React.ReactNode;
  isExpanded?: boolean;
  onToggleExpand?: (val: boolean) => void;
  emptyMessage?: string;
  showEmptyState?: boolean;
}

export interface MasterDetailLayoutProps {
  leftPanel: React.ReactNode;
  rightPanel: React.ReactNode;
  className?: string;
  leftPanelClassName?: string;
  rightPanelClassName?: string;
  variant?: "detached" | "fused";
  sidebarSize?: SidebarSize;
  stagingArea?: StagingAreaConfig;
  rightPanelTitle?: string;
  rightPanelFooter?: React.ReactNode;
}

/**
 * Standardized Selection Item for Master-Detail Sidebar.
 * CONSUME THIS: <MasterDetailLayout.Item />
 */
function MasterDetailItem({ 
    title, 
    subtitle, 
    selected, 
    onClick, 
    indicatorColor, 
    showCheck = true,
    className
}: { 
    title: string; 
    subtitle?: string; 
    selected?: boolean; 
    onClick?: () => void; 
    indicatorColor?: string; // e.g. "bg-green-500"
    showCheck?: boolean;
    className?: string;
}) {
    return (
        <div 
            className={cn(
                "p-2.5 flex items-center justify-between border rounded-lg cursor-pointer transition-all hover:shadow-sm bg-background border-border/60 hover:border-primary/40 hover:bg-muted/30 relative overflow-hidden group",
                selected ? "bg-primary/5 border-primary/50 ring-1 ring-primary/20" : "",
                className
            )}
            onClick={onClick}
        >
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
                {indicatorColor && (
                    <div className={cn("w-1.5 h-1.5 rounded-full shrink-0 animate-pulse", indicatorColor)} />
                )}
                <div className="flex flex-col min-w-0">
                    <span className={cn("text-xs font-bold truncate", selected ? "text-primary" : "text-foreground")}>
                        {title}
                    </span>
                    {subtitle && (
                        <span className="text-[10px] text-muted-foreground truncate italic">
                            {subtitle}
                        </span>
                    )}
                </div>
            </div>
            {(selected && showCheck) && (
                <Check className="h-3.5 w-3.5 text-primary shrink-0 animate-in zoom-in duration-300" />
            )}
        </div>
    );
}

/**
 * A generic Master-Detail layout component with configurable styles and sizes.
 */
export function MasterDetailLayout({
  leftPanel,
  rightPanel,
  className,
  leftPanelClassName,
  rightPanelClassName,
  variant = "detached",
  sidebarSize = "md",
  stagingArea,
  rightPanelTitle,
  rightPanelFooter
}: MasterDetailLayoutProps) {
  
  const [internalExpanded, setInternalExpanded] = useState(true);
  const isExpanded = stagingArea?.isExpanded ?? internalExpanded;
  const toggleExpand = stagingArea?.onToggleExpand ?? setInternalExpanded;

  // --- CONFIGURATION MODEL ---
  const config = {
      detached: {
          sm: { left: "md:col-span-3", right: "md:col-span-9" },
          md: { left: "md:col-span-5", right: "md:col-span-7" },
          lg: { left: "md:col-span-6", right: "md:col-span-6" }
      },
      fused: {
          sm: "w-[280px]",
          md: "w-[350px]",
          lg: "w-[450px]"
      }
  };

  const renderRightPanelContent = () => {
    if (!stagingArea) return rightPanel;

    return (
      <div className="flex flex-col h-full bg-background relative overflow-hidden">
        {/* 1. STAGING AREA (TOP) */}
        <div className={cn(
            "flex flex-col shrink-0 border-b bg-background/50 transition-all duration-300 ease-in-out overflow-hidden",
            stagingArea.showEmptyState ? "h-[100px]" : isExpanded ? "h-auto max-h-[75%]" : "h-[90px] min-h-[90px]"
        )}>
            {/* STATIC HEADER 1: Master Title & Main Actions */}
            <div className="py-2 px-4 border-b bg-muted/40 flex justify-between items-center h-10 shadow-sm shrink-0 z-10">
                <h3 className="font-bold flex items-center gap-2 text-sm text-muted-foreground">
                    <Box className="h-4 w-4" /> {stagingArea.title}
                </h3>
                <div className="flex items-center gap-2">
                    {stagingArea.badge}
                    {stagingArea.action}
                </div>
            </div>

            {stagingArea.showEmptyState ? (
                <div className="flex flex-col items-center justify-center flex-1 gap-1.5 text-muted-foreground/40 py-2 animate-in fade-in duration-300">
                    <Package className="h-6 w-6 stroke-[1.5]" />
                    <p className="font-bold text-[10px] uppercase tracking-widest">{stagingArea.emptyMessage || "Aguardando Seleção"}</p>
                </div>
            ) : (
                <div className="flex-1 flex flex-col min-h-0 animate-in fade-in duration-300">
                    {/* STATIC HEADER 2: Expansion Control */}
                    <div className="flex items-center gap-2 py-2 px-4 min-h-[40px] border-b border-dashed border-border/40 shrink-0 bg-background z-10 transition-all">
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            className={cn(
                                "h-7 w-7 rounded-full shrink-0 text-muted-foreground transition-transform duration-300",
                                !isExpanded && "-rotate-90"
                            )}
                            onClick={() => toggleExpand(!isExpanded)}
                        >
                            <ChevronDown className="h-4 w-4" />
                        </Button>
                        <div className="flex-1 min-w-0 cursor-pointer select-none flex items-center" onClick={() => toggleExpand(!isExpanded)}>
                            <div className="font-bold text-xs text-foreground uppercase tracking-wider truncate flex-1">
                                {stagingArea.title}
                            </div>
                        </div>
                    </div>

                    {/* INTERNAL SCROLLABLE CONTENT AREA */}
                    {isExpanded && (
                        <ScrollArea className="flex-1">
                            <div className="p-4 space-y-4 bg-muted/5 min-h-0 overflow-y-auto scrollbar-thin">
                                {stagingArea.content}
                            </div>
                        </ScrollArea>
                    )}
                </div>
            )}
        </div>

        {/* 2. ITEMS LIST SECTION (BOTTOM) */}
        <div className="flex-1 overflow-hidden flex flex-col min-h-0 bg-background relative transition-all duration-300">
            {rightPanelTitle && (
                <div className="py-2 px-3 border-b bg-muted/20 flex justify-between items-center h-8 flex-shrink-0">
                    <h3 className="font-semibold text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                         <Box className="h-3 w-3" /> {rightPanelTitle}
                    </h3>
                </div>
            )}
            
            <div className="flex-1 overflow-y-auto p-0 scrollbar-thin">
                {rightPanel}
            </div>

            {rightPanelFooter && (
                <div className="p-2 border-t bg-muted/10 flex-shrink-0">
                    {rightPanelFooter}
                </div>
            )}
        </div>
      </div>
    );
  };

  // --- VARIANT: DETACHED (Sales Style) ---
  if (variant === "detached") {
    const size = config.detached[sidebarSize];
    return (
      <div className={cn("grid grid-cols-1 md:grid-cols-12 gap-3 p-4 flex-1 overflow-hidden min-h-0 h-full animate-in fade-in duration-500", className)}>
        <div className={cn(size.left, "flex flex-col h-full border rounded-lg bg-background shadow-sm overflow-hidden", leftPanelClassName)}>
          {leftPanel}
        </div>
        <div className={cn(size.right, "flex flex-col h-full bg-muted/10 rounded-lg border ml-1 overflow-hidden", rightPanelClassName)}>
          {renderRightPanelContent()}
        </div>
      </div>
    );
  }

  // --- VARIANT: FUSED (Classic/Dense Style) ---
  const widthClass = config.fused[sidebarSize];
  return (
    <div className={cn("flex flex-1 h-full overflow-hidden bg-background animate-in fade-in duration-300", className)}>
      <div className={cn(widthClass, "flex flex-col border-r bg-muted/10 h-full", leftPanelClassName)}>
        {leftPanel}
      </div>
      <div className={cn("flex-1 flex flex-col h-full bg-background relative overflow-hidden", rightPanelClassName)}>
        {renderRightPanelContent()}
      </div>
    </div>
  );
}

// Attach the sub-component
MasterDetailLayout.Item = MasterDetailItem;
