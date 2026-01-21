import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/core/ui/library/card";
import { SettingsCard } from "@/core/ui/library/settings-card";
import { Separator } from "@/core/ui/library/separator";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Button } from "@/core/ui/library/button";
import { Loader2, Save, FileText, Hash, Receipt, Settings2 } from "lucide-react";
import { useSequences, EntityType } from '@/modules/comercial/_base/hooks/useSequences';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";


export function SequenceSettingsCard() {
    const [activeTab, setActiveTab] = useState<EntityType>('QUOTATION');
    const { getSettings, updateSettings } = useSequences();
    const { data: settings, isLoading } = getSettings(activeTab);
    
    const [currentValue, setCurrentValue] = useState<string>('');
    const [prefix, setPrefix] = useState<string>('');
    const [padding, setPadding] = useState<number>(6);

    // Sync state when settings are loaded
    useEffect(() => {
        if (settings) {
            setCurrentValue(settings.current_value.toString());
            setPrefix(settings.prefix || (activeTab === 'QUOTATION' ? 'ORC' : 'PED'));
            setPadding(settings.padding || 6);
        }
    }, [settings, activeTab]);

    // Preview based on current local state
    const preview = () => {
        const p = prefix || (activeTab === 'QUOTATION' ? 'ORC' : 'PED');
        const nextVal = (parseInt(currentValue) || 0) + 1;
        const pad = padding || 6;
        return `${p}-${nextVal.toString().padStart(pad, '0')}`;
    };

    const handleSave = () => {
        updateSettings.mutate({
             entityType: activeTab,
             settings: {
                 current_value: parseInt(currentValue) || 0,
                 prefix: prefix,
                 padding: padding
             }
        });
    };

    const sequencePreview = preview();

    return (
        <SettingsCard
            title="Sequenciamento"
            description="Numeração automática."
            icon={<Hash className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />}
            action={
                <Button 
                    onClick={handleSave} 
                    disabled={updateSettings.isPending || isLoading}
                    size="sm" 
                    variant="outline"
                    className="h-8 text-xs gap-1.5 px-3 bg-background"
                >
                    {updateSettings.isPending ? <Loader2 className="animate-spin h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
                    Salvar
                </Button>
            }
        >
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as EntityType)} className="w-full h-full flex flex-col">
                    <TabsList className="w-full grid grid-cols-2 h-9 mb-4 p-1 bg-muted/50 rounded-lg">
                        <TabsTrigger value="QUOTATION" className="text-xs h-7 data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-md transition-all">Orçamentos</TabsTrigger>
                        <TabsTrigger value="ORDER" className="text-xs h-7 data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-md transition-all">Pedidos</TabsTrigger>
                    </TabsList>
                    
                    {isLoading ? (
                        <div className="flex justify-center p-8"><Loader2 className="animate-spin text-primary" /></div>
                    ) : (
                        <div className="space-y-4 pt-1">
                            {/* Status Banner */}
                            <div className="flex items-center justify-between px-1">
                                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                                    <Receipt className="h-3.5 w-3.5" />
                                    Próximo {activeTab === 'QUOTATION' ? 'Orçamento' : 'Pedido'}
                                </span>
                                <span className="font-mono font-bold text-lg text-primary tracking-tight">{sequencePreview}</span>
                            </div>

                            <Separator />
                            
                            {/* Inputs */}
                            <div className="grid grid-cols-12 gap-4">
                                    <div className="col-span-6 space-y-1.5">
                                    <Label className="text-xs text-muted-foreground font-medium">Último Gerado</Label>
                                    <Input 
                                        type="number" 
                                        value={currentValue} 
                                        onChange={(e) => setCurrentValue(e.target.value)} 
                                        className="h-9 font-mono bg-background"
                                    />
                                    </div>
                                    <div className="col-span-3 space-y-1.5">
                                    <Label className="text-xs text-muted-foreground font-medium">Prefixo</Label>
                                    <Input 
                                        value={prefix} 
                                        onChange={(e) => setPrefix(e.target.value)} 
                                        placeholder="-"
                                        className="h-9 font-mono bg-background"
                                    />
                                    </div>
                                    <div className="col-span-3 space-y-1.5">
                                    <Label className="text-xs text-muted-foreground font-medium">Dígitos</Label>
                                    <Input 
                                        type="number" 
                                        value={padding} 
                                        onChange={(e) => setPadding(parseInt(e.target.value) || 0)} 
                                        className="h-9 font-mono bg-background"
                                    />
                                    </div>
                            </div>
                        </div>
                    )}
            </Tabs>
        </SettingsCard>
    );
}
