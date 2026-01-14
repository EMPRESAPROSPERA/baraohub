import React from 'react';
import { cn } from "@/core/ui/utils";

interface SettingsPageProps {
  title: string;
  description: string;
  children: React.ReactNode;
  className?: string;
}

export function SettingsPage({ title, description, children, className }: SettingsPageProps) {
  return (
    <div className={cn("h-full bg-background p-6 space-y-6", className)}>
      <div>
        <h2 className="text-2xl font-bold tracking-tight mb-2">{title}</h2>
        <p className="text-muted-foreground">
          {description}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        {children}
      </div>
    </div>
  );
}
