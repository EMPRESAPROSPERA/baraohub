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

export interface ModuleColumnConfig {
  id: string;
  label: string;
  alias?: string;
  required?: boolean;
  visible: boolean;
  width?: string;
}

export interface ModuleColumnSettingsProps {
  columns: ModuleColumnConfig[];
  onSave: (columns: ModuleColumnConfig[]) => void;
  defaultColumns: ModuleColumnConfig[];
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function ModuleColumnSettings({ 
  columns, 
  onSave, 
  defaultColumns, 
  trigger, 
  open: controlledOpen, 
  onOpenChange: setControlledOpen 
}: ModuleColumnSettingsProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [localColumns, setLocalColumns] = useState<ModuleColumnConfig[]>(columns);

  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? setControlledOpen! : setInternalOpen;

  useEffect(() => {
    if (open) {
      setLocalColumns([...columns]);
    }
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
    const col = localColumns[index];
    if (col.required) return;
    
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
    setLocalColumns([...defaultColumns]);
  };
  
  const handleSave = () => {
    onSave(localColumns);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings2 className="h-5 w-5 text-primary" />
            Configurar Colunas
          </DialogTitle>
          <DialogDescription>
            Organize a ordem, visibilidade e largura das colunas da tabela.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="h-[400px] pr-4 my-4">
          <div className="space-y-2">
            {localColumns.filter(c => c.id !== 'actions' && c.id !== 'selection').map((col, index) => {
               // Re-calculate index for the filtered list for movement if needed
               // but actually, we should probably keep the original index or handle it carefully.
               // However, actions/selection are usually at the ends.
               const realIndex = localColumns.findIndex(lc => lc.id === col.id);
               return (
              <div key={col.id} className="flex items-center gap-3 p-2 border border-border/40 rounded-lg bg-muted/5 hover:bg-muted/10 transition-colors">
                <div className="flex flex-col gap-0.5">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-5 w-5 hover:bg-primary/10 hover:text-primary disabled:opacity-30"
                    disabled={realIndex === 0}
                    onClick={() => handleMove(realIndex, 'up')}
                  >
                    <MoveUp className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-5 w-5 hover:bg-primary/10 hover:text-primary disabled:opacity-30"
                    disabled={realIndex === localColumns.length - 1}
                    onClick={() => handleMove(realIndex, 'down')}
                  >
                    <MoveDown className="h-3 w-3" />
                  </Button>
                </div>

                <div className="flex-1 flex items-center gap-3">
                  <Switch
                    checked={col.visible}
                    onCheckedChange={() => handleToggle(realIndex)}
                    disabled={col.required}
                    id={`col-universal-${col.id}`}
                  />
                  <Label 
                    htmlFor={`col-universal-${col.id}`} 
                    className={`text-xs font-semibold cursor-pointer ${col.required ? 'text-muted-foreground' : 'text-foreground'}`}
                  >
                    {col.label}
                    {col.required && <span className="ml-1 text-[10px] opacity-50">(Obrigatório)</span>}
                  </Label>
                </div>

                <div className="w-20">
                  <Input
                    className="h-7 text-[10px] bg-background border-border/40 text-center"
                    value={col.width || ''}
                    onChange={(e) => handleWidthChange(realIndex, e.target.value)}
                    placeholder="Auto"
                  />
                </div>
              </div>
            ); })}
          </div>
        </ScrollArea>

        <DialogFooter className="flex flex-row justify-between items-center sm:justify-between w-full">
          <Button variant="ghost" onClick={handleReset} className="gap-2 text-xs h-9 hover:bg-destructive/10 hover:text-destructive">
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar
          </Button>
          <Button onClick={handleSave} className="h-9 text-xs px-6 font-bold uppercase tracking-wider">
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
