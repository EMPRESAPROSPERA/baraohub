import React from 'react';
import { DialogHeader, DialogTitle, DialogDescription } from "@/core/ui/library/dialog";
import { Plus, Pencil, Eye, LucideIcon } from "lucide-react";

export interface ModalHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: LucideIcon;
  mode?: 'create' | 'edit' | 'view';
  editingName?: React.ReactNode;
}

export function ModalHeader({
  title,
  description,
  icon: IconProp,
  mode = 'create',
  editingName
}: ModalHeaderProps) {
  let DefaultIcon = Plus;
  if (mode === 'edit') DefaultIcon = Pencil;
  else if (mode === 'view') DefaultIcon = Eye;

  const Icon = IconProp || DefaultIcon;

  return (
    <DialogHeader className="px-6 py-4 border-b bg-muted/5">
      <div className="flex items-start gap-4">
        <div className="bg-primary/10 p-1.5 rounded-md text-primary mt-0.5">
          <Icon className="h-5 w-5" />
        </div>
        <div className="flex-1 space-y-1">
          <DialogTitle className="text-lg font-bold flex items-center">
            {title}
            {mode === 'edit' && editingName && (
              <span className="ml-2 text-sm text-muted-foreground font-normal">
                {editingName}
              </span>
            )}
          </DialogTitle>
          {description && (
            <DialogDescription className="text-sm">
              {description}
            </DialogDescription>
          )}
        </div>
      </div>
    </DialogHeader>
  );
}
