import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle,
} from "@/core/ui/library/dialog";
import { Plus } from "lucide-react";
import { StockExitForm } from "./StockExitForm";

interface CreateStockExitDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyId: string;
}

export function CreateStockExitDialog({ 
  open, 
  onOpenChange, 
  companyId 
}: CreateStockExitDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto w-full">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-red-600 dark:text-red-400">
              <Plus className="h-6 w-6" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold">Nova Saída de Estoque</DialogTitle>
              <DialogDescription>
                Registre a saída manual de produtos do estoque para venda, consumo ou ajuste.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <div className="py-4">
          <StockExitForm companyId={companyId} onSuccess={() => onOpenChange(false)} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
