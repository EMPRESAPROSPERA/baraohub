import React from 'react';
import { cn } from "@/core/ui/utils";

export interface ModuleSidebarHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
    isCollapsed?: boolean;
    children: React.ReactNode;
}

export const ModuleSidebarHeader = ({ 
    children, 
    className, 
    isCollapsed = false,
    ...props 
}: ModuleSidebarHeaderProps) => {
    return (
        <div 
            className={cn(
                "h-16 border-b border-border/40 transition-all duration-300 flex items-center shrink-0",
                isCollapsed ? "justify-center px-0" : "px-4",
                className
            )}
            {...props}
        >
            {children}
        </div>
    );
};
