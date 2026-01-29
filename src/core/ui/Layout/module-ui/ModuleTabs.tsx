import { TabsList, TabsTrigger, TabsContent } from "@/core/ui/library/tabs";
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

interface ModuleSecondaryTabTriggerProps extends React.ComponentProps<typeof TabsTrigger> {
  /** Se true, ocupa o espaço disponível igualmente */
  fullWidth?: boolean;
  icon?: React.ElementType;
}

export function ModuleSecondaryTabTrigger({ className, children, fullWidth, icon: Icon, ...props }: ModuleSecondaryTabTriggerProps) {
  return (
    <TabsTrigger 
      className={cn(
        "rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-2 text-sm font-medium text-muted-foreground transition-all hover:bg-muted/50 data-[state=active]:border-primary data-[state=active]:bg-muted/20 data-[state=active]:text-foreground data-[state=active]:shadow-none relative flex-shrink-0 flex items-center gap-2",
        fullWidth && "flex-1",
        className
      )}
      {...props}
    >
      {Icon && <Icon className="h-3.5 w-3.5" />}
      {children}
    </TabsTrigger>
  );
}

// --- ModuleTabsContent ---

interface ModuleTabsContentProps extends React.ComponentProps<typeof TabsContent> {
  /** 
   * Se true, força o layout flexbox quando ativo (previne empilhamento).
   * @default true
   */
  flex?: boolean;
}

/**
 * Componente padrão ouro para conteúdo de abas em módulos.
 * Já inclui tratamento de visibilidade (prevenção de empilhamento) e preenchimento de altura.
 */
export function ModuleTabsContent({ className, flex = true, ...props }: ModuleTabsContentProps) {
  return (
    <TabsContent
      className={cn(
        "mt-0",
        flex && "flex-1 min-h-0 data-[state=active]:flex data-[state=active]:flex-col data-[state=inactive]:hidden",
        className
      )}
      {...props}
    />
  );
}
