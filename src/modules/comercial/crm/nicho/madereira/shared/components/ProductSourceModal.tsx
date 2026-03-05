import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Package, Wrench } from "lucide-react";

interface ProductSourceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectSource: (source: 'stock' | 'custom') => void;
}

export const ProductSourceModal = ({ open, onOpenChange, onSelectSource }: ProductSourceModalProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-center">Como deseja adicionar o móvel?</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-3 py-4">
          <Button
            onClick={() => onSelectSource('stock')}
            variant="outline"
            className="w-full h-auto py-6 flex-col gap-2 border-blue-200 hover:border-blue-400 hover:bg-blue-50 dark:border-blue-900 dark:hover:border-blue-700 dark:hover:bg-blue-950"
          >
            <Package className="h-8 w-8 text-blue-600 dark:text-blue-400" />
            <div className="text-center">
              <div className="font-semibold text-base">Produto de Estoque</div>
              <div className="text-sm text-muted-foreground">
                Buscar móvel já cadastrado no sistema
              </div>
            </div>
          </Button>

          <Button
            onClick={() => onSelectSource('custom')}
            variant="outline"
            className="w-full h-auto py-6 flex-col gap-2 border-blue-200 hover:border-blue-400 hover:bg-blue-50 dark:border-blue-900 dark:hover:border-blue-700 dark:hover:bg-blue-950"
          >
            <Wrench className="h-8 w-8 text-blue-600 dark:text-blue-400" />
            <div className="text-center">
              <div className="font-semibold text-base">Produto a Fabricar</div>
              <div className="text-sm text-muted-foreground">
                Cadastrar móvel sob medida personalizado
              </div>
            </div>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
