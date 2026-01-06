import React from 'react';
import { Editor } from '@tiptap/react';
import { ArrowUpDown, MoveVertical } from 'lucide-react';
import { Label } from "@/core/ui/library/label";
import { Input } from "@/core/ui/library/input";
import { Separator } from "@/core/ui/library/separator";

interface WoodLayoutPropertiesProps {
    editor: Editor;
    nodeType: string;
}

export const WoodLayoutProperties = ({ editor, nodeType }: WoodLayoutPropertiesProps) => {
    if (!editor) return null;

    const attrs = editor.getAttributes(nodeType);
    const layout = attrs.layout || { marginTop: 0, marginBottom: 0, paddingTop: 10, paddingBottom: 10 };

    const updateLayout = (field: string, value: string) => {
        const numValue = parseInt(value) || 0;
        const newLayout = { ...layout, [field]: numValue };
        editor.chain().focus().updateAttributes(nodeType, { layout: newLayout }).run();
    };

    return (
        <div className="space-y-6">
            <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-border/40">
                    <MoveVertical className="w-4 h-4 text-primary" />
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">Espaçamento Externo (Margem)</h3>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label className="text-[10px] text-muted-foreground uppercase">Topo (MT)</Label>
                        <div className="flex items-center gap-2">
                            <Input 
                                type="number" 
                                className="h-8 text-xs bg-background"
                                value={layout.marginTop}
                                onChange={(e) => updateLayout('marginTop', e.target.value)}
                            />
                            <span className="text-xs text-muted-foreground">px</span>
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label className="text-[10px] text-muted-foreground uppercase">Base (MB)</Label>
                        <div className="flex items-center gap-2">
                            <Input 
                                type="number" 
                                className="h-8 text-xs bg-background"
                                value={layout.marginBottom}
                                onChange={(e) => updateLayout('marginBottom', e.target.value)}
                            />
                            <span className="text-xs text-muted-foreground">px</span>
                        </div>
                    </div>
                </div>
            </div>

            <Separator />

            <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-border/40">
                    <ArrowUpDown className="w-4 h-4 text-primary" />
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">Espaçamento Interno (Padding)</h3>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label className="text-[10px] text-muted-foreground uppercase">Topo (PT)</Label>
                        <div className="flex items-center gap-2">
                            <Input 
                                type="number" 
                                className="h-8 text-xs bg-background"
                                value={layout.paddingTop}
                                onChange={(e) => updateLayout('paddingTop', e.target.value)}
                            />
                            <span className="text-xs text-muted-foreground">px</span>
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label className="text-[10px] text-muted-foreground uppercase">Base (PB)</Label>
                        <div className="flex items-center gap-2">
                            <Input 
                                type="number" 
                                className="h-8 text-xs bg-background"
                                value={layout.paddingBottom}
                                onChange={(e) => updateLayout('paddingBottom', e.target.value)}
                            />
                            <span className="text-xs text-muted-foreground">px</span>
                        </div>
                    </div>
                </div>
            </div>
            
            <div className="p-2 bg-muted/40 rounded border border-border/40 text-[10px] text-muted-foreground">
                <p>Use margens para afastar componentes uns dos outros. Use padding para dar respiro interno.</p>
            </div>
        </div>
    );
};
