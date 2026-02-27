import { TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { cn } from "@/core/ui/utils";

// --- ModuleTabList ---

interface ModuleTabListProps extends React.ComponentProps<typeof TabsList> {
  /** Se true, ajusta para mobile (scroll horizontal e largura total) */
  mobile?: boolean;
  /** Se true, renderiza como div simples (sem contexto Radix) */
  manual?: boolean;
}

export function ModuleTabList({ className, mobile, manual, children, ...props }: ModuleTabListProps & { children?: React.ReactNode }) {
  if (manual) {
      if (mobile) {
        return (
          <div className="md:hidden px-4 py-2 border-b border-border/40 bg-background overflow-x-auto">
            <div 
              className={cn("bg-transparent p-0 gap-2 w-full flex justify-start", className)} 
              {...props} 
            >
                {children}
            </div>
          </div>
        );
      }
      return (
        <div 
          className={cn("bg-transparent h-auto p-0 gap-4 hidden md:flex", className)} 
          {...props} 
        >
            {children}
        </div>
      );
  }

  if (mobile) {
    return (
      <div className="md:hidden px-4 py-2 border-b border-border/40 bg-background overflow-x-auto">
        <TabsList 
          className={cn("bg-transparent p-0 gap-2 w-full justify-start", className)} 
          {...props} 
        >
            {children}
        </TabsList>
      </div>
    );
  }

  return (
    <TabsList 
      className={cn("bg-transparent h-auto p-0 gap-4 hidden md:flex", className)} 
      {...props} 
    >
        {children}
    </TabsList>
  );
}

// --- ModuleTabTrigger ---

interface ModuleTabTriggerProps extends React.ComponentProps<typeof TabsTrigger> {
  icon?: React.ElementType;
  /** Se true, renderiza como button (sem contexto Radix) */
  manual?: boolean;
  /** Estado ativo manual (usado quando manual=true) */
  active?: boolean;
}

export function ModuleTabTrigger({ className, icon: Icon, children, manual, active, onClick, value, ...props }: ModuleTabTriggerProps) {
  const commonClasses = cn(
    "rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-3 font-medium text-muted-foreground transition-all hover:bg-muted/50 data-[state=active]:border-primary data-[state=active]:bg-muted/30 data-[state=active]:text-foreground data-[state=active]:shadow-none relative flex items-center gap-2",
    className
  );

  if (manual || onClick) {
      return (
        <button
          type="button"
          onClick={onClick}
          data-state={active ? "active" : "inactive"}
          className={commonClasses}
          {...props as unknown}
        >
          {Icon && <Icon className="h-4 w-4" />}
          {children}
        </button>
      );
  }

  return (
    <TabsTrigger
      value={value!}
      className={commonClasses}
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
  /** Se true, renderiza como button (sem contexto Radix) */
  manual?: boolean;
  /** Estado ativo manual */
  active?: boolean;
}

export function ModuleSecondaryTabTrigger({ className, children, fullWidth, icon: Icon, manual, active, onClick, value, ...props }: ModuleSecondaryTabTriggerProps) {
  const commonClasses = cn(
    "rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-2 text-sm font-medium text-muted-foreground transition-all hover:bg-muted/50 data-[state=active]:border-primary data-[state=active]:bg-muted/20 data-[state=active]:text-foreground data-[state=active]:shadow-none relative flex-shrink-0 flex items-center gap-2",
    fullWidth && "flex-1",
    className
  );

  if (manual || onClick) {
      return (
        <button
            type="button"
            onClick={onClick}
            data-state={active ? "active" : "inactive"}
            className={commonClasses}
            {...props as unknown}
        >
          {Icon && <Icon className="h-3.5 w-3.5" />}
          {children}
        </button>
      );
  }

  return (
    <TabsTrigger 
      value={value!}
      className={commonClasses}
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
  /** Se true, renderiza como div (sem contexto Radix) */
  manual?: boolean;
  /** Visibilidade manual (usado quando manual=true) */
  active?: boolean;
}

/**
 * Componente padrão ouro para conteúdo de abas em módulos.
 * Já inclui tratamento de visibilidade (prevenção de empilhamento) e preenchimento de altura.
 */
export function ModuleTabsContent({ className, flex = true, manual, active, value, ...props }: ModuleTabsContentProps) {
  if (manual) {
      if (active === false) return null;
      return (
        <div
            data-state="active"
            className={cn(
                "mt-0",
                flex && "flex-1 min-h-0 flex flex-col",
                className
            )}
            {...props as unknown}
        />
      );
  }

  return (
    <TabsContent
      value={value!}
      className={cn(
        "mt-0",
        flex && "flex-1 min-h-0 data-[state=active]:flex data-[state=active]:flex-col data-[state=inactive]:hidden",
        className
      )}
      {...props}
    />
  );
}
