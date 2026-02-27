/**
 * Search Dialog
 * 
 * Dialog de busca global do sistema
 */

import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/library/dialog";
import { Input } from "@/core/ui/library/input";

interface SearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SearchDialog({ open, onOpenChange }: SearchDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Buscar</DialogTitle>
          <DialogDescription>
            Busque por módulos, páginas, clientes, produtos...
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <Input 
            placeholder="Digite para buscar..." 
            className="w-full"
            autoFocus
          />
          <div className="text-sm text-muted-foreground">
            💡 Dica: Use atalhos como "@cliente", "#produto", "mod:comercial"
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}




















