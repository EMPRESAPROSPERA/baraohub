import { useState, useEffect } from "react";
import { Button } from "@/core/ui/library/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/core/ui/library/dialog";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Switch } from "@/core/ui/library/switch";
import { Settings2, MoveUp, MoveDown, RotateCcw } from "lucide-react";
import { ScrollArea } from "@/core/ui/library/scroll-area";

export interface ColumnConfig {
  id: string;
  label: string;
  alias?: string;
  required?: boolean;
  visible: boolean;
  width: string;
}

export const DEFAULT_COLUMNS: ColumnConfig[] = [
  { id: 'id', label: 'ID', visible: false, width: '80px' },
  { id: 'sku', label: 'SKU', visible: true, width: '' },
  { id: 'name', label: 'Produto', visible: true, width: '350px' },
  { id: 'description', label: 'Descrição', visible: false, width: '250px' },
  { id: 'category', label: 'Categoria', visible: true, width: '' },
  { id: 'tags', label: 'Tags', visible: true, width: '' },
  { id: 'material', label: 'Material', visible: true, width: '' },
  { id: 'dims', label: 'Dimensões', visible: true, width: '' },
  { id: 'length', label: 'Comp.', visible: false, width: '' },
  { id: 'width', label: 'Larg.', visible: false, width: '' },
  { id: 'height', label: 'Alt.', visible: false, width: '' },
  { id: 'processing_type', label: 'Tipo de Processamento', visible: true, width: '' },
  { id: 'supplier_code', label: 'Ref. Fornecedor', visible: true, width: '' },
  { id: 'ncm', label: 'NCM', visible: true, width: '' },
  { id: 'unit_of_measure', label: 'Unidade', visible: false, width: '60px' },
  { id: 'costPrice', label: 'Custo', visible: true, width: '' },
  { id: 'sellPrice', label: 'Venda', visible: true, width: '' },
  { id: 'current_quantity', label: 'Estoque', visible: true, width: '' },
  { id: 'planing_surcharge_percent', label: 'Emparelhado', visible: true, width: '' },
  { id: 'actions', label: '', visible: true, width: '40px' },
];

export interface CatalogSettingsProps {
  columns: ColumnConfig[];
  onSave: (columns: ColumnConfig[]) => void;
  defaultColumns: ColumnConfig[];
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function CatalogSettings({ columns, onSave, defaultColumns, trigger, open: controlledOpen, onOpenChange: setControlledOpen }: CatalogSettingsProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [localColumns, setLocalColumns] = useState<ColumnConfig[]>(columns);

  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? setControlledOpen! : setInternalOpen;

  useEffect(() => {
    setLocalColumns(columns);
  }, [columns, open]);
  const handleMove = (index: number, direction: 'up' | 'down') => {
    const newCols = [...localColumns];
    if (direction === 'up' && index > 0) {
      [newCols[index], newCols[index - 1]] = [newCols[index - 1], newCols[index]];
    } else if (direction === 'down' && index < newCols.length - 1) {
      [newCols[index], newCols[index + 1]] = [newCols[index + 1], newCols[index]];
    }
    setLocalColumns(newCols);
  };

  const handleToggle = (index: number) => {
    const newCols = [...localColumns];
    newCols[index] = { ...newCols[index], visible: !newCols[index].visible };
    setLocalColumns(newCols);
  };

  const handleWidthChange = (index: number, width: string) => {
    const newCols = [...localColumns];
    newCols[index] = { ...newCols[index], width };
    setLocalColumns(newCols);
  };

  const handleReset = () => {
    setLocalColumns(defaultColumns);
  };
  
  const handleSave = () => {
    onSave(localColumns);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      {/* If no trigger is provided (controlled mode without trigger), we don't render DialogTrigger, just the content controlled by 'open' */}
      
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Configurar Colunas</DialogTitle>
          <DialogDescription>
            Organize a ordem, visibilidade e tamanho das colunas.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="h-[400px] pr-4">
          <div className="space-y-4">
            {localColumns.map((col, index) => (
              <div key={col.id} className="flex items-center gap-3 p-2 border rounded-md bg-muted/20">
                <div className="flex flex-col gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    disabled={index === 0}
                    onClick={() => handleMove(index, 'up')}
                  >
                    <MoveUp className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    disabled={index === localColumns.length - 1}
                    onClick={() => handleMove(index, 'down')}
                  >
                    <MoveDown className="h-3 w-3" />
                  </Button>
                </div>

                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={col.visible}
                      onCheckedChange={() => handleToggle(index)}
                      id={`col-${col.id}`}
                    />
                    <Label htmlFor={`col-${col.id}`} className="font-medium cursor-pointer">
                      {col.label}
                    </Label>
                  </div>
                </div>

                <div className="w-24">
                  <Label className="text-[10px] text-muted-foreground mb-1 block">Largura</Label>
                  <Input
                    className="h-7 text-xs"
                    value={col.width}
                    onChange={(e) => handleWidthChange(index, e.target.value)}
                    placeholder="ex: 100px"
                  />
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={handleReset} className="gap-2">
            <RotateCcw className="h-4 w-4" />
            Restaurar Padrão
          </Button>
          <Button onClick={handleSave}>Salvar Alterações</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
