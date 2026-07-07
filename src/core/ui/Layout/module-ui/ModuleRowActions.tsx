import { useEffect, useRef, useState } from "react";
import { Button } from "@/core/ui/library/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/core/ui/library/tooltip";
import { Eye, Lock, LucideIcon, MoreVertical, Pencil, Plus, ShieldAlert, Trash2 } from "lucide-react";
import { cn } from "@/core/ui/utils";

export interface ModuleAction {
  id: string;
  label?: string;   // Optional now
  icon?: LucideIcon; // Optional now
  onClick: (e: React.MouseEvent) => void;
  variant?: 'default' | 'destructive' | 'secondary' | 'ghost';
  showInBar?: boolean;
  disabled?: boolean;
}

const STANDARD_ACTIONS: Record<string, { label: string; icon: LucideIcon; variant?: ModuleAction['variant'] }> = {
  view: { label: 'Visualizar', icon: Eye },
  edit: { label: 'Editar', icon: Pencil },
  delete: { label: 'Excluir', icon: Trash2, variant: 'destructive' },
  harddelete: { label: 'Exclusão Total', icon: ShieldAlert, variant: 'destructive' },
  add: { label: 'Adicionar', icon: Plus },
  block: { label: 'Bloquear', icon: Lock, variant: 'destructive' },
};

interface ModuleRowActionsProps {
  actions: ModuleAction[];
  className?: string;
}

export function ModuleRowActions({ actions, className }: ModuleRowActionsProps) {
  const [isLocked, setIsLocked] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Merge with standard actions
  const processedActions = actions.map(action => {
    const standard = STANDARD_ACTIONS[action.id as keyof typeof STANDARD_ACTIONS];
    return {
      ...standard,
      ...action,
      // Ensure icon and label exist
      icon: action.icon || standard?.icon || MoreVertical,
      label: action.label || standard?.label || action.id,
      variant: action.variant || standard?.variant || 'ghost'
    };
  });

  const barActions = processedActions.filter(a => a.showInBar !== false);

  // Handle click outside to unlock the bar
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsLocked(false);
      }
    }
    if (isLocked) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isLocked]);

  const handleToggleLock = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsLocked(!isLocked);
  };

  return (
    <div 
        ref={containerRef}
        className={cn("flex items-center justify-center relative group/actions", className)}
    >
      <TooltipProvider>
        {/* Expanded Actions Bar */}
        <div className={cn(
          "absolute right-full top-1/2 -translate-y-1/2 flex items-center gap-1 pr-2 transition-all duration-300 origin-right",
          "opacity-0 pointer-events-none translate-x-4 scale-75",
          "group-hover/actions:opacity-100 group-hover/actions:pointer-events-auto group-hover/actions:translate-x-0 group-hover/actions:scale-100",
          isLocked && "opacity-100 pointer-events-auto translate-x-0 scale-100"
        )}>
          <div className="flex items-center gap-1 bg-background/95 backdrop-blur-sm border border-border/40 shadow-xl rounded-full p-1 pl-2">
            {barActions.map((action, idx) => (
              <Tooltip key={`${action.id}-${idx}`}>
                <TooltipTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    disabled={action.disabled}
                    className={cn(
                      "h-7 w-7 rounded-full transition-all",
                      action.disabled && "opacity-40 cursor-not-allowed",
                      !action.disabled && action.variant === 'destructive' 
                        ? "text-destructive hover:bg-red-600 dark:hover:bg-red-500 hover:text-white transition-colors" 
                        : !action.disabled && "text-muted-foreground hover:text-foreground hover:bg-muted"
                    )}
                    onClick={(e) => {
                        e.stopPropagation();
                        if (action.disabled) return;
                        action.onClick(e);
                        setIsLocked(false);
                    }}
                  >
                    <action.icon className="h-3.5 w-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top" className="text-[10px] py-1 px-2">
                  {action.label}
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
        </div>
      </TooltipProvider>

      {/* Trigger Button - Just toggles the bar visibility */}
      <Button 
        variant="ghost" 
        size="icon" 
        className={cn(
          "h-8 w-8 rounded-full p-0 text-muted-foreground transition-all duration-300",
          "group-hover/actions:text-primary hover:bg-primary/10",
          isLocked && "text-primary bg-primary/10"
        )}
        onClick={handleToggleLock}
      >
        <MoreVertical className="h-4 w-4" />
      </Button>
    </div>
  );
}


