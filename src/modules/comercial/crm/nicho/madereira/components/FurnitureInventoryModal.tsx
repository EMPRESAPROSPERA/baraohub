/**
 * Furniture Inventory Modal - Placeholder
 */
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";

interface FurnitureInventoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect?: (item: unknown) => void;
}

export const FurnitureInventoryModal = ({ open, onOpenChange, onSelect }: FurnitureInventoryModalProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Inventário de Móveis</DialogTitle>
        </DialogHeader>
        <p className="text-muted-foreground">Em desenvolvimento</p>
      </DialogContent>
    </Dialog>
  );
};

export default FurnitureInventoryModal;
