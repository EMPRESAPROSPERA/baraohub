import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/core/ui/library/card";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Button } from "@/core/ui/library/button";
import { Loader2, Save, FileText, Hash, Receipt, Settings2 } from "lucide-react";
import { useSequences, EntityType } from '@/modules/comercial/_base/hooks/useSequences';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";

interface SequenceFormProps {
  entityType: EntityType;
}

const SequenceForm = ({ entityType }: SequenceFormProps) => {
    const { getSettings, updateSettings } = useSequences();
    const { data: settings, isLoading } = getSettings(entityType);
    
    const [currentValue, setCurrentValue] = useState<string>('');
    const [prefix, setPrefix] = useState<string>('');
    const [padding, setPadding] = useState<number>(0);
  
    useEffect(() => {
      if (settings) {
        setCurrentValue(settings.current_value.toString());
        setPrefix(settings.prefix || '');
        setPadding(settings.padding || 0);
      }
    }, [settings]);
  
    const handleSave = () => {
      updateSettings.mutate({
        entityType,
        settings: {
          current_value: parseInt(currentValue) || 0,
          prefix: prefix,
          padding: padding
        }
      });
    };
  
    const preview = () => {
      const val = (parseInt(currentValue) || 0) + 1;
      let formatted = val.toString();
      if (padding > 0) formatted = formatted.padStart(padding, '0');
      if (prefix) formatted = prefix + formatted;
      return formatted;
    };
  
    if (isLoading) return <div className="flex justify-center p-8"><Loader2 className="animate-spin text-primary" /></div>;

    return (
        <div className="space-y-6 pt-2">
            <div className="bg-secondary/20 p-4 rounded-lg border border-secondary/20 flex flex-col items-center justify-center text-center">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-2">
                    Próximo {entityType === 'QUOTATION' ? 'Orçamento' : 'Pedido'}
                </span>
                <span className="text-3xl font-mono font-bold text-primary tracking-tight">{preview()}</span>
            </div>

            <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-2 col-span-2">
                    <Label className="flex items-center gap-2">
                        <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                        Último Número Gerado
                    </Label>
                    <Input 
                      type="number" 
                      value={currentValue} 
                      onChange={(e) => setCurrentValue(e.target.value)} 
                      className="font-mono bg-background"
                    />
                    <p className="text-xs text-muted-foreground">O sistema incrementará a partir deste valor.</p>
                  </div>
            
                  <div className="space-y-2">
                    <Label>Prefixo</Label>
                    <Input 
                      value={prefix} 
                      onChange={(e) => setPrefix(e.target.value)} 
                      placeholder="Ex: ORC-"
                      className="font-mono bg-muted/20"
                    />
                  </div>
        
                  <div className="space-y-2">
                    <Label>Dígitos (Zero)</Label>
                    <Input 
                      type="number" 
                      value={padding} 
                      onChange={(e) => setPadding(parseInt(e.target.value) || 0)} 
                      className="font-mono bg-muted/20"
                    />
                  </div>
            </div>

            <div className="pt-2">
                <Button 
                    onClick={handleSave} 
                    disabled={updateSettings.isPending}
                    className="w-full"
                    variant="outline"
                >
                    {updateSettings.isPending ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : <Save className="mr-2 h-4 w-4" />}
                    Salvar Configuração
                </Button>
            </div>
        </div>
    );
};

export function SequenceSettingsCard() {
    return (
        <Card className="mb-6 shadow-sm border-muted-foreground/10 overflow-hidden h-full flex flex-col">
            <CardHeader className="bg-muted/30 pb-4 border-b">
                <div className="flex items-center gap-2 mb-1">
                    <div className="p-2 bg-primary/10 rounded-lg">
                        <Settings2 className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                        <CardTitle className="text-xl font-semibold">Numeração Automática</CardTitle>
                        <CardDescription className="mt-1">Defina como os números de documentos são gerados.</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-6 pt-6 flex-1">
                <Tabs defaultValue="quotations" className="w-full">
                    <TabsList className="w-full grid grid-cols-2 mb-4">
                        <TabsTrigger value="quotations" className="flex items-center gap-2">
                            <FileText className="h-4 w-4" />
                            Orçamentos
                        </TabsTrigger>
                        <TabsTrigger value="orders" className="flex items-center gap-2">
                            <Receipt className="h-4 w-4" />
                            Pedidos
                        </TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="quotations" className="mt-0">
                        <SequenceForm entityType="QUOTATION" />
                    </TabsContent>
                    
                    <TabsContent value="orders" className="mt-0">
                        <SequenceForm entityType="ORDER" />
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    );
}
