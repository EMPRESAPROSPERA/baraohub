import * as React from "react";
import { cn } from "@/core/ui/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";

interface SettingsCardProps extends React.HTMLAttributes<HTMLDivElement> {
    icon?: React.ReactNode;
    title: string;
    description?: string;
    action?: React.ReactNode;
    children: React.ReactNode;
    contentClassName?: string;
}

export function SettingsCard({ 
    icon, 
    title, 
    description, 
    action, 
    children, 
    className, 
    contentClassName,
    ...props 
}: SettingsCardProps) {
    return (
        <Card className={cn("shadow-sm border-muted-foreground/10 h-full flex flex-col overflow-hidden", className)} {...props}>
            <CardHeader className="bg-muted/20 border-b border-border/40 px-4 py-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        {icon && (
                            <div className="p-2 bg-background rounded-md border shadow-sm">
                                {icon}
                            </div>
                        )}
                        <div className="space-y-0.5">
                            <CardTitle className="text-base font-semibold text-foreground">{title}</CardTitle>
                            {description && (
                                <CardDescription className="text-[10px] hidden sm:block text-muted-foreground/80">
                                    {description}
                                </CardDescription>
                            )}
                        </div>
                    </div>
                    {action && <div>{action}</div>}
                </div>
            </CardHeader>
            <CardContent className={cn("space-y-6 flex-1 p-4 pt-4", contentClassName)}>
                {children}
            </CardContent>
        </Card>
    );
}
