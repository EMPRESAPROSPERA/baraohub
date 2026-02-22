import React, { useState } from 'react';
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle 
} from "@/core/ui/library/alert-dialog";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { AlertTriangle, Loader2 } from "lucide-react";
import { cn } from "@/core/ui/utils";

export interface DeleteConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entityName: string;
  entityType: string;
  warningMessage?: React.ReactNode;
  onConfirm: (migrationTargetId?: string) => void;
  isLoading?: boolean;
  migrationOptions?: Array<{
    id: string;
    name: string;
  }>;
}

export function DeleteConfirmationDialog({
  open,
  onOpenChange,
  entityName,
  entityType,
  warningMessage,
  onConfirm,
  isLoading,
  migrationOptions
}: DeleteConfirmationDialogProps) {
  const [deleteAction, setDeleteAction] = useState<'delete' | 'migrate'>('delete');
  const [migrationTarget, setMigrationTarget] = useState<string>('');

  const hasMigration = migrationOptions && migrationOptions.length > 0;
  
  // Confirmação bloqueada se escolheu migrar mas não selecionou o destino
  const isConfirmDisabled = isLoading || (deleteAction === 'migrate' && !migrationTarget);

  const handleConfirm = (e: React.MouseEvent) => {
    e.preventDefault();
    if (deleteAction === 'migrate' && migrationTarget) {
      onConfirm(migrationTarget);
    } else {
      onConfirm();
    }
  };

  // Reset state when opened/closed
  React.useEffect(() => {
    if (open) {
      setDeleteAction('delete');
      setMigrationTarget('');
    }
  }, [open]);

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="sm:max-w-[500px]">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <div className="bg-destructive/10 p-2 rounded-full">
              <AlertTriangle className="h-5 w-5 text-destructive" />
            </div>
            Excluir {entityType}?
          </AlertDialogTitle>
          <AlertDialogDescription className="pt-2">
            Você está prestes a excluir <strong>{entityName}</strong>. Esta ação não pode ser desfeita.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="py-2 space-y-4">
          {warningMessage && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 p-3 rounded-md text-sm flex gap-2 items-start">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              <div>{warningMessage}</div>
            </div>
          )}

          {hasMigration && (
            <div className="space-y-3 bg-muted/30 p-4 rounded-lg border">
              <Label className="text-sm font-semibold">Como deseja prosseguir com os itens dependentes?</Label>
              <div className="space-y-2 pt-1">
                <Label className="flex items-center space-x-2 cursor-pointer">
                  <input 
                    type="radio" 
                    name="delete-action"
                    className="accent-primary"
                    checked={deleteAction === 'delete'}
                    onChange={() => setDeleteAction('delete')}
                  />
                  <span className="text-sm font-medium">Apenas excluir (Dependentes ficarão sem referência temporal)</span>
                </Label>
                
                <Label className="flex items-center space-x-2 cursor-pointer">
                  <input 
                    type="radio" 
                    name="delete-action"
                    className="accent-primary"
                    checked={deleteAction === 'migrate'}
                    onChange={() => setDeleteAction('migrate')}
                  />
                  <span className="text-sm font-medium">Migrar dependentes para outro registro</span>
                </Label>
              </div>

              {deleteAction === 'migrate' && (
                <div className="pt-2 pl-6 animate-in fade-in slide-in-from-top-2">
                  <Label className="text-xs text-muted-foreground mb-1.5 block">Selecione o destino substituto:</Label>
                  <Select value={migrationTarget} onValueChange={setMigrationTarget}>
                    <SelectTrigger className="w-full h-9">
                      <SelectValue placeholder={`Selecione um ${entityType}...`} />
                    </SelectTrigger>
                    <SelectContent>
                      {migrationOptions.map(opt => (
                        <SelectItem key={opt.id} value={opt.id}>{opt.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          )}
        </div>

        <AlertDialogFooter className="border-t pt-4">
          <AlertDialogCancel onClick={() => onOpenChange(false)}>Cancelar</AlertDialogCancel>
          <AlertDialogAction 
            onClick={handleConfirm}
            disabled={isConfirmDisabled}
            className={cn(
              "bg-destructive text-destructive-foreground hover:bg-destructive/90",
              isConfirmDisabled && "opacity-50 cursor-not-allowed"
            )}
          >
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Confirmar Exclusão
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
