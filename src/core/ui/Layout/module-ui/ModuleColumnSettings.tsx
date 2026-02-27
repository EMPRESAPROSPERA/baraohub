import { useEffect, useState } from "react";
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
import { MoveDown, MoveUp, RotateCcw, Settings2 } from "lucide-react";
import { ScrollArea } from "@/core/ui/library/scroll-area";

export interface ModuleColumnConfig {
  id: string;
  label: string;
  alias?: string;
  required?: boolean;
  visible: boolean;
  width?: string;
}

export interface ModuleTableSettings {
  rowHeightMode: 'fixed' | 'dynamic';
  rowHeight?: string;
  rowMinHeight?: string;
  rowMaxHeight?: string;
  headerHeightMode: 'fixed' | 'dynamic';
  headerHeight?: string;
  headerMinHeight?: string;
  headerMaxHeight?: string;
  pinnedUntilId?: string;
}

export interface ModuleColumnSettingsProps {
  columns: ModuleColumnConfig[];
  onSave: (columns: ModuleColumnConfig[], settings?: ModuleTableSettings) => void;
  defaultColumns: ModuleColumnConfig[];
  settings?: ModuleTableSettings;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function ModuleColumnSettings({ 
  columns, 
  onSave, 
  defaultColumns, 
  settings: initialSettings,
  trigger, 
  open: controlledOpen, 
  onOpenChange: setControlledOpen 
}: ModuleColumnSettingsProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [localColumns, setLocalColumns] = useState<ModuleColumnConfig[]>(columns);
  const [localSettings, setLocalSettings] = useState<ModuleTableSettings>(initialSettings || {
    rowHeightMode: 'dynamic',
    headerHeightMode: 'fixed'
  });

  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? setControlledOpen! : setInternalOpen;

  useEffect(() => {
    if (open) {
      setLocalColumns([...columns]);
      if (initialSettings) setLocalSettings({ ...initialSettings });
    }
  }, [columns, initialSettings, open]);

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
    setLocalSettings({
      rowHeightMode: 'dynamic',
      headerHeightMode: 'fixed'
    });
  };
  
  const handleSave = () => {
    onSave(localColumns, localSettings);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings2 className="h-5 w-5 text-primary" />
            Configurações da Tabela
          </DialogTitle>
          <DialogDescription>
            Organize a ordem, visibilidade e largura das colunas da tabela.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="h-[500px] pr-4 my-2">
          <div className="space-y-6">
            {/* Seção 1: Configurações Gerais da Tabela */}
            <div className="space-y-4">
               <h3 className="text-[10px] uppercase font-bold text-primary tracking-widest bg-primary/5 p-2 rounded-md">Dimensões e Comportamento</h3>
               
               {/* Header Height */}
               <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[11px] font-bold">Altura do Header</Label>
                    <div className="flex gap-2">
                        <Button 
                          variant={localSettings.headerHeightMode === 'fixed' ? 'default' : 'outline'} 
                          size="sm" className="h-7 text-[10px] flex-1"
                          onClick={() => setLocalSettings(s => ({ ...s, headerHeightMode: 'fixed' }))}
                        >Fixo</Button>
                        <Button 
                          variant={localSettings.headerHeightMode === 'dynamic' ? 'default' : 'outline'} 
                          size="sm" className="h-7 text-[10px] flex-1"
                          onClick={() => setLocalSettings(s => ({ ...s, headerHeightMode: 'dynamic' }))}
                        >Auto</Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[11px] font-bold">Valor (ex: 40px)</Label>
                    <Input 
                      className="h-7 text-[11px]" 
                      value={localSettings.headerHeight || ''} 
                      onChange={e => setLocalSettings(s => ({ ...s, headerHeight: e.target.value }))}
                      placeholder={localSettings.headerHeightMode === 'fixed' ? '40px' : 'Auto'}
                    />
                  </div>
               </div>

               {/* Row Height */}
               <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[11px] font-bold">Altura das Linhas</Label>
                    <div className="flex gap-2">
                        <Button 
                          variant={localSettings.rowHeightMode === 'fixed' ? 'default' : 'outline'} 
                          size="sm" className="h-7 text-[10px] flex-1"
                          onClick={() => setLocalSettings(s => ({ ...s, rowHeightMode: 'fixed' }))}
                        >Fixo</Button>
                        <Button 
                          variant={localSettings.rowHeightMode === 'dynamic' ? 'default' : 'outline'} 
                          size="sm" className="h-7 text-[10px] flex-1"
                          onClick={() => setLocalSettings(s => ({ ...s, rowHeightMode: 'dynamic' }))}
                        >Dinâmico</Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[11px] font-bold">Min / Max Height</Label>
                    <div className="flex gap-1.5">
                       <Input 
                        className="h-7 text-[11px] flex-1" 
                        value={localSettings.rowMinHeight || ''} 
                        onChange={e => setLocalSettings(s => ({ ...s, rowMinHeight: e.target.value }))}
                        placeholder="Min"
                       />
                       <Input 
                        className="h-7 text-[11px] flex-1" 
                        value={localSettings.rowMaxHeight || ''} 
                        onChange={e => setLocalSettings(s => ({ ...s, rowMaxHeight: e.target.value }))}
                        placeholder="Max"
                       />
                    </div>
                  </div>
               </div>

               {/* Panning / Pinning */}
               <div className="space-y-2">
                  <Label className="text-[11px] font-bold">Bloqueio de Scroll (Fixar Colunas na Esquerda)</Label>
                  <select 
                    className="w-full h-7 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm"
                    value={localSettings.pinnedUntilId || ''}
                    onChange={e => setLocalSettings(s => ({ ...s, pinnedUntilId: e.target.value }))}
                  >
                     <option value="">Nenhuma (Scroll Livre)</option>
                     {localColumns.filter(c => c.id !== 'actions' && c.id !== 'selection').map(c => (
                        <option key={c.id} value={c.id}>Fixar até: {c.label}</option>
                     ))}
                  </select>
               </div>
            </div>

            {/* Seção 2: Gerenciamento de Colunas */}
            <div className="space-y-3">
               <h3 className="text-[10px] uppercase font-bold text-primary tracking-widest bg-primary/5 p-2 rounded-md">Organização de Colunas</h3>
               <div className="space-y-2">
                {localColumns.filter(c => c.id !== 'actions' && c.id !== 'selection').map((col, index) => {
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
                          className={`text-[11px] font-semibold cursor-pointer ${col.required ? 'text-muted-foreground' : 'text-foreground'}`}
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
                  ); 
                })}
               </div>
            </div>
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
