import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
} from "@/core/ui/library/dialog";
import { Plus } from "lucide-react";
import { StockEntryForm } from "./StockEntryForm";

interface CreateStockEntryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyId: string;
}

export function CreateStockEntryDialog({ 
  open, 
  onOpenChange, 
  companyId 
}: CreateStockEntryDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto w-full">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600 dark:text-green-400">
              <Plus className="h-6 w-6" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold">Nova Entrada de Estoque</DialogTitle>
              <DialogDescription>
                Registre a entrada manual de produtos no estoque para atualizar o saldo físico.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <div className="py-4">
          <StockEntryForm companyId={companyId} onSuccess={() => onOpenChange(false)} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
