import React from "react";
import { cn } from "@/core/ui/utils";

interface SalesSplitLayoutProps {
  leftPanel: React.ReactNode;
  rightPanel: React.ReactNode;
  className?: string;
  leftPanelClassName?: string;
  rightPanelClassName?: string;
}

/**
 * A generic 12-column split layout for Sales Screens.
 * - Left Panel (5 cols): Typically for Catalog/Input
 * - Right Panel (7 cols): Typically for Staging/Items List
 * 
 * Main container fills the available height.
 */
export function SalesSplitLayout({
  leftPanel,
  rightPanel,
  className,
  leftPanelClassName,
  rightPanelClassName,
}: SalesSplitLayoutProps) {
  return (
    <div className={cn("grid grid-cols-1 md:grid-cols-12 gap-3 flex-1 overflow-hidden min-h-0 h-full animate-in fade-in duration-500", className)}>
      {/* LEFT PANEL: CATALOG & MANUAL */}
      <div className={cn("md:col-span-5 flex flex-col h-full border rounded-lg bg-background shadow-sm overflow-hidden", leftPanelClassName)}>
        {leftPanel}
      </div>

      {/* RIGHT PANEL: SELECTED ITEMS */}
      <div className={cn("md:col-span-7 flex flex-col h-full bg-muted/10 rounded-lg border ml-1 overflow-hidden", rightPanelClassName)}>
        {rightPanel}
      </div>
    </div>
  );
}
