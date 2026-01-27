import React from "react";
import { TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { cn } from "@/core/ui/utils";

// --- ModuleTabList ---

interface ModuleTabListProps extends React.ComponentProps<typeof TabsList> {
  /** Se true, ajusta para mobile (scroll horizontal e largura total) */
  mobile?: boolean;
}

export function ModuleTabList({ className, mobile, ...props }: ModuleTabListProps) {
  if (mobile) {
    return (
      <div className="md:hidden px-4 py-2 border-b border-border/40 bg-background overflow-x-auto">
        <TabsList 
          className={cn("bg-transparent p-0 gap-2 w-full justify-start", className)} 
          {...props} 
        />
      </div>
    );
  }

  return (
    <TabsList 
      className={cn("bg-transparent h-auto p-0 gap-4 hidden md:flex", className)} 
      {...props} 
    />
  );
}

// --- ModuleTabTrigger ---

interface ModuleTabTriggerProps extends React.ComponentProps<typeof TabsTrigger> {
  icon?: React.ElementType;
}

export function ModuleTabTrigger({ className, icon: Icon, children, ...props }: ModuleTabTriggerProps) {
  return (
    <TabsTrigger
      className={cn(
        "rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-3 font-medium text-muted-foreground transition-all hover:bg-muted/50 data-[state=active]:border-primary data-[state=active]:bg-muted/30 data-[state=active]:text-foreground data-[state=active]:shadow-none relative flex items-center gap-2",
        className
      )}
      {...props}
    >
      {Icon && <Icon className="h-4 w-4" />}
      {children}
    </TabsTrigger>
  );
}

// --- ModuleSecondaryTabTrigger ---
// Para uso no ModuleSecondaryHeader (abas de segundo nível)

export function ModuleSecondaryTabTrigger({ className, children, ...props }: React.ComponentProps<typeof TabsTrigger>) {
  return (
    <TabsTrigger 
      className={cn(
        "rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-2 text-sm font-medium text-muted-foreground transition-all hover:bg-muted/50 data-[state=active]:border-primary data-[state=active]:bg-muted/20 data-[state=active]:text-foreground data-[state=active]:shadow-none relative",
        className
      )}
      {...props}
    >
      {children}
    </TabsTrigger>
  );
}
