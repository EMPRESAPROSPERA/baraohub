import { LucideIcon } from "lucide-react";
import { cn } from "@/core/ui/utils";
import { Button } from "@/core/ui/library/button";

interface SidebarItem {
  id: string;
  title: string;
  icon: LucideIcon;
  description?: string;
}

interface SettingsSidebarProps {
  items: SidebarItem[];
  activeItem: string;
  onItemSelect: (id: string) => void;
  className?: string;
}

export function SettingsSidebar({ 
  items, 
  activeItem, 
  onItemSelect,
  className 
}: SettingsSidebarProps) {
  return (
    <nav className={cn("flex flex-col space-y-1", className)}>
      {items.map((item) => (
        <Button
          key={item.id}
          variant={activeItem === item.id ? "secondary" : "ghost"}
          className={cn(
            "w-full justify-start h-auto py-3 px-4",
            activeItem === item.id 
              ? "bg-secondary/50 hover:bg-secondary/70 font-medium" 
              : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
          )}
          onClick={() => onItemSelect(item.id)}
        >
          <item.icon className={cn(
            "mr-3 h-5 w-5",
            activeItem === item.id ? "text-primary" : "text-muted-foreground"
          )} />
          <div className="flex flex-col items-start text-left">
            <span className="text-sm">{item.title}</span>
            {item.description && (
              <span className="text-xs text-muted-foreground font-normal line-clamp-1">
                {item.description}
              </span>
            )}
          </div>
        </Button>
      ))}
    </nav>
  );
}
