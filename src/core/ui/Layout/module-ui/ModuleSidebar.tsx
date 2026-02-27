import React from 'react';
import { cn } from "@/core/ui/utils";
import { Button } from "@/core/ui/library/button";
import { ChevronLeft, ChevronRight, Lock } from "lucide-react";
import { ModuleSidebarHeader } from './ModuleSidebarHeader';

export interface SidebarItem {
    id: string;
    label: string;
    icon: React.ElementType;
    path?: string;
    onClick?: () => void;
    restricted?: boolean;
}

export interface SidebarGroup {
    title: string;
    items: SidebarItem[];
}

export interface ModuleSidebarProps {
    groups: SidebarGroup[];
    isCollapsed: boolean;
    onCollapseChange: (collapsed: boolean) => void;
    activeId?: string;
    headerContent?: React.ReactNode;
    className?: string;
}

export const ModuleSidebar = ({
    groups,
    isCollapsed,
    onCollapseChange,
    activeId,
    headerContent,
    className
}: ModuleSidebarProps) => {
    return (
        <aside 
            className={cn(
                "border-r border-border/40 bg-muted/10 flex flex-col transition-all duration-300 ease-in-out relative group/sidebar",
                isCollapsed ? "w-[70px]" : "w-64",
                className
            )}
        >
            {/* Header Area */}
            {headerContent && (
                <ModuleSidebarHeader isCollapsed={isCollapsed}>
                    {headerContent}
                </ModuleSidebarHeader>
            )}

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto py-6 pb-14 px-3 flex flex-col gap-6 scrollbar-thin scrollbar-thumb-primary/10 hover:scrollbar-thumb-primary/30">
                {groups.map((group) => (
                    group.items.length > 0 && (
                        <div key={group.title} className="flex flex-col gap-2">
                            <h4 className={cn(
                                "text-[10px] font-bold text-muted-foreground/70 uppercase tracking-wider flex items-center h-6 transition-all duration-300",
                                isCollapsed ? "justify-center px-0" : "justify-between px-3"
                            )}>
                                {isCollapsed ? (
                                    <span className="w-4 h-0.5 bg-muted-foreground/20 rounded-full" />
                                ) : (
                                    <>
                                        {group.title}
                                        {group.items.some(i => i.restricted) && <Lock className="h-2.5 w-2.5 text-amber-500/50" />}
                                    </>
                                )}
                            </h4>
                            <div className="flex flex-col gap-1">
                                {group.items.map((item) => {
                                    const isActive = activeId === item.id;
                                    const Icon = item.icon;

                                    return (
                                        <button
                                            key={item.id}
                                            onClick={() => item.onClick ? item.onClick() : undefined}
                                            title={isCollapsed ? item.label : undefined}
                                            className={cn(
                                                "flex items-center gap-3 py-2 text-sm font-medium rounded-xl transition-all duration-200 group relative outline-none focus-visible:ring-2 focus-visible:ring-primary/20",
                                                isCollapsed ? "justify-center px-2" : "px-3",
                                                isActive 
                                                    ? "bg-primary/10 text-primary shadow-sm" 
                                                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                                                item.restricted && !isCollapsed && "pr-8"
                                            )}
                                        >
                                            <Icon className={cn(
                                                "shrink-0 transition-all duration-200", 
                                                isActive ? "text-primary fill-primary/20" : "text-muted-foreground/70",
                                                isCollapsed ? "h-5 w-5" : "h-4 w-4"
                                            )} />
                                            
                                            {!isCollapsed && (
                                                <span className="truncate">{item.label}</span>
                                            )}

                                            {item.restricted && (
                                                <Lock className={cn(
                                                    "absolute transition-all duration-200",
                                                    isCollapsed ? "h-2 w-2 top-1 right-1 text-amber-500" : "h-3 w-3 right-3 opacity-50 text-muted-foreground",
                                                    isActive && !isCollapsed && "text-primary"
                                                )} />
                                            )}
                                            
                                            {isActive && (
                                                <div className={cn(
                                                    "absolute left-0 bg-primary rounded-r-full transition-all duration-300",
                                                    isCollapsed ? "h-8 w-1 -left-3" : "h-6 w-1 -left-[1px]"
                                                )} />
                                            )}
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                    )
                ))}
            </div>

            {/* Collapse Toggle Footer */}
            <div className="absolute bottom-0 left-0 right-0 z-30 flex items-center gap-4 h-14 px-6 border-t border-border/40 bg-background/80 backdrop-blur-md shadow-[0_-4px_12px_-4px_rgba(0,0,0,0.1)] transition-colors">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onCollapseChange(!isCollapsed)}
                    className={cn(
                        "w-full flex items-center gap-2 text-muted-foreground hover:text-foreground transition-all duration-300",
                        isCollapsed ? "justify-center px-0 h-9 rounded-xl" : "justify-start px-3 h-7"
                    )}
                >
                    {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                    {!isCollapsed && <span className="text-xs font-medium uppercase tracking-wider">Recolher</span>}
                </Button>
            </div>
        </aside>
    );
};
