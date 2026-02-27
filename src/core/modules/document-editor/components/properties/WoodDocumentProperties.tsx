import React, { useState } from 'react';
import { Editor } from '@tiptap/react';
import { 
    Eye, EyeOff, FileText, Layers, 
    Link, Link2Off, Minimize, Palette, Settings, 
    StickyNote, Type 
} from 'lucide-react';
import { Separator } from "@/core/ui/library/separator";
import { Label } from "@/core/ui/library/label";
import { Switch } from "@/core/ui/library/switch";
import { Slider } from "@/core/ui/library/slider";
import { 
    ToggleGroup, 
    ToggleGroupItem 
} from "@/core/ui/library/toggle-group";

interface Props {
    editor: Editor;
}

export const WoodDocumentProperties = ({ editor }: Props) => {
  const [isMarginsLinked, setIsMarginsLinked] = useState(true);

  if (!editor) return null;

  const layout = editor.state.doc.attrs.layout || {
      pageSize: 'a4',
      orientation: 'portrait',
      paddingTop: 40,
      paddingBottom: 40,
      paddingLeft: 40,
      paddingRight: 40,
      backgroundColor: '#FFFFFF',
      showPagination: true,
      showHeader: true,
      showFooter: true,
      watermarkText: '',
      watermarkOpacity: 10,
  };

  const updateLayout = (updates: unknown) => {
      try {
          const currentLayout = editor.state.doc.attrs.layout || {};
          const newLayout = { ...currentLayout, ...updates };
          
          editor.chain()
              .updateAttributes('doc', { layout: newLayout })
              .setMeta('layoutUpdate', true)
              .run();
          
      } catch (error) {
          console.error('Update Layout Error:', error);
      }
  };

  const handleMarginChange = (side: string, value: number) => {
      if (isMarginsLinked) {
          updateLayout({
              paddingTop: value,
              paddingBottom: value,
              paddingLeft: value,
              paddingRight: value
          });
      } else {
          updateLayout({ [side]: value });
      }
  };

  const colors = [
      { name: 'White', value: '#FFFFFF' },
      { name: 'Paper', value: '#F9F9F7' },
      { name: 'Slate', value: '#f8fafc' },
      { name: 'Cream', value: '#fffdeb' },
      { name: 'Green', value: '#f0fdf4' },
      { name: 'Blue', value: '#eff6ff' },
  ];

  return (
    <div className="flex flex-col h-full text-foreground bg-background p-4 space-y-6 overflow-y-auto custom-scrollbar">
       <div className="flex items-center gap-2 pb-2 border-b border-border/60">
            <Settings className="w-4 h-4 text-primary" />
            <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Configuração Global</h3>
        </div>

       <div className="space-y-6 animate-in fade-in slide-in-from-left-2 duration-300 pb-10">
             
             {/* Margins */}
             <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Minimize className="w-3.5 h-3.5 text-primary" />
                        <span className="text-[10px] font-bold text-muted-foreground uppercase">Margens do Documento</span>
                    </div>
                    <button 
                        onClick={() => setIsMarginsLinked(!isMarginsLinked)}
                        className={`p-1.5 rounded-md transition-colors ${isMarginsLinked ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}
                        title={isMarginsLinked ? "Desvincular margens" : "Vincular margens"}
                    >
                        {isMarginsLinked ? <Link className="w-3.5 h-3.5" /> : <Link2Off className="w-3.5 h-3.5" />}
                    </button>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <Label className="text-[9px] uppercase font-bold text-muted-foreground px-1">Superior</Label>
                        <div className={`flex items-center border rounded-md px-2 h-9 transition-colors ${isMarginsLinked ? 'bg-primary/5 border-primary/20' : 'bg-muted/20 border-border'}`}>
                            <input 
                                className="w-full bg-transparent text-xs font-medium outline-none" 
                                type="number" 
                                value={layout.paddingTop} 
                                onChange={(e) => handleMarginChange('paddingTop', parseInt(e.target.value) || 0)} 
                            />
                            <span className="text-[9px] font-bold opacity-40">PX</span>
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-[9px] uppercase font-bold text-muted-foreground px-1">Inferior</Label>
                        <div className={`flex items-center border rounded-md px-2 h-9 transition-colors ${isMarginsLinked ? 'bg-primary/5 border-primary/20' : 'bg-muted/20 border-border'}`}>
                            <input 
                                className="w-full bg-transparent text-xs font-medium outline-none" 
                                type="number" 
                                value={layout.paddingBottom} 
                                onChange={(e) => handleMarginChange('paddingBottom', parseInt(e.target.value) || 0)} 
                            />
                            <span className="text-[9px] font-bold opacity-40">PX</span>
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-[9px] uppercase font-bold text-muted-foreground px-1">Esquerda</Label>
                        <div className={`flex items-center border rounded-md px-2 h-9 transition-colors ${isMarginsLinked ? 'bg-primary/5 border-primary/20' : 'bg-muted/20 border-border'}`}>
                            <input 
                                className="w-full bg-transparent text-xs font-medium outline-none" 
                                type="number" 
                                value={layout.paddingLeft} 
                                onChange={(e) => handleMarginChange('paddingLeft', parseInt(e.target.value) || 0)} 
                            />
                            <span className="text-[9px] font-bold opacity-40">PX</span>
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <Label className="text-[9px] uppercase font-bold text-muted-foreground px-1">Direita</Label>
                        <div className={`flex items-center border rounded-md px-2 h-9 transition-colors ${isMarginsLinked ? 'bg-primary/5 border-primary/20' : 'bg-muted/20 border-border'}`}>
                            <input 
                                className="w-full bg-transparent text-xs font-medium outline-none" 
                                type="number" 
                                value={layout.paddingRight} 
                                onChange={(e) => handleMarginChange('paddingRight', parseInt(e.target.value) || 0)} 
                            />
                            <span className="text-[9px] font-bold opacity-40">PX</span>
                        </div>
                    </div>
                </div>
            </div>

            <Separator className="opacity-40" />

            {/* Background Color */}
            <div className="space-y-4">
                <div className="flex items-center gap-2">
                    <Palette className="w-3.5 h-3.5 text-primary" />
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">Fundo do Documento</span>
                </div>
                
                <div className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                        {colors.map(c => (
                            <button 
                                key={c.value}
                                onClick={() => updateLayout({ backgroundColor: c.value })}
                                className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${layout.backgroundColor === c.value ? 'border-primary ring-2 ring-primary/20' : 'border-border'}`}
                                style={{ backgroundColor: c.value }}
                                title={c.name}
                            />
                        ))}
                        <div className="relative group">
                            <input 
                                type="color" 
                                value={layout.backgroundColor} 
                                onChange={(e) => updateLayout({ backgroundColor: e.target.value })}
                                className="w-6 h-6 rounded-full border-2 border-border cursor-pointer overflow-hidden p-0 bg-transparent"
                            />
                        </div>
                    </div>
                </div>
            </div>

            <Separator className="opacity-40" />

            {/* Toggles */}
            <div className="space-y-4">
                <div className="flex items-center gap-2">
                    <Layers className="w-3.5 h-3.5 text-primary" />
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">Recursos do Documento</span>
                </div>
                
                <div className="space-y-3 px-1">
                    <div className="flex items-center justify-between">
                        <Label htmlFor="show-pagination" className="text-xs font-medium">Paginação (Página X de Y)</Label>
                        <Switch 
                            id="show-pagination" 
                            checked={layout.showPagination} 
                            onCheckedChange={(val) => updateLayout({ showPagination: val })} 
                        />
                    </div>
                    <div className="flex items-center justify-between opacity-50 cursor-not-allowed">
                        <Label htmlFor="show-header" className="text-xs font-medium">Cabeçalho Global</Label>
                        <Switch id="show-header" checked={layout.showHeader} disabled />
                    </div>
                    <div className="flex items-center justify-between opacity-50 cursor-not-allowed">
                        <Label htmlFor="show-footer" className="text-xs font-medium">Rodapé Global</Label>
                        <Switch id="show-footer" checked={layout.showFooter} disabled />
                    </div>
                </div>
            </div>

            <Separator className="opacity-40" />

            {/* Watermark */}
            <div className="space-y-4">
                <div className="flex items-center gap-2">
                    <Type className="w-3.5 h-3.5 text-primary" />
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">Marca d'água</span>
                </div>
                
                <div className="space-y-4 px-1">
                    <div className="space-y-2">
                        <Label className="text-[9px] uppercase font-bold text-muted-foreground">Texto da Marca</Label>
                        <input 
                            className="w-full bg-muted/20 border border-border rounded-md px-3 h-9 text-xs outline-none focus:border-primary/40 focus:ring-1 focus:ring-primary/20 transition-all" 
                            placeholder="Ex: CONFIDENCIAL, ORÇAMENTO..."
                            value={layout.watermarkText}
                            onChange={(e) => updateLayout({ watermarkText: e.target.value })}
                        />
                    </div>
                    
                    <div className="space-y-2">
                        <div className="flex justify-between">
                            <Label className="text-[9px] uppercase font-bold text-muted-foreground">Opacidade</Label>
                            <span className="text-[9px] font-bold text-primary">{layout.watermarkOpacity}%</span>
                        </div>
                        <Slider 
                            value={[layout.watermarkOpacity]} 
                            max={50} 
                            step={1} 
                            onValueChange={(val) => updateLayout({ watermarkOpacity: val[0] })}
                        />
                    </div>
                </div>
            </div>

            <Separator className="opacity-40" />

            <div className="space-y-3 bg-primary/5 p-3 rounded-lg border border-primary/10">
                <div className="flex items-center gap-2">
                    <StickyNote className="w-3.5 h-3.5 text-primary" />
                     <span className="text-[10px] font-bold text-primary uppercase tracking-tight">Nota de Impressão</span>
                </div>
                <div className="text-[10px] text-muted-foreground leading-relaxed">
                    As configurações de paginação e marca d'água são otimizadas para a exportação em PDF e podem não ser visíveis no modo de edição direta.
                </div>
            </div>
       </div>
    </div>
  );
};
