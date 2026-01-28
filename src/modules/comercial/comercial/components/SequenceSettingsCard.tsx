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
import { useCompanyScope } from "@/core/hooks/useCompanyScope";


export function SequenceSettingsCard() {
    const { isRealSuperAdmin } = useCompanyScope();
    const [activeTab, setActiveTab] = useState<EntityType>('QUOTATION');
    const { getSettings, updateSettings } = useSequences();

    if (!isRealSuperAdmin) {
        return (
            <Card>
                <CardContent className="py-8 flex flex-col items-center justify-center text-muted-foreground gap-4">
                    <Hash className="h-12 w-12 text-destructive/50" />
                    <p className="text-lg font-medium">Acesso Restrito</p>
                    <p className="text-sm">Apenas Super Administradores podem configurar sequenciamento.</p>
                </CardContent>
            </Card>
        );
    }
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
        <Card className="border-border/60 shadow-lg mp-glass-card mp-hover-lift overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-muted/20 border-b border-border/40 backdrop-blur-sm">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 bg-indigo-500/15 rounded-lg text-indigo-500 shadow-sm">
                        <Hash className="h-4 w-4" />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold mp-text-gradient tracking-tight">Sequenciamento</h3>
                        <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider opacity-70">
                            Numeração Automática
                        </p>
                    </div>
                </div>
                <Button 
                    onClick={handleSave} 
                    disabled={updateSettings.isPending || isLoading}
                    size="sm" 
                    variant="ghost"
                    className="h-8 text-[11px] font-bold uppercase tracking-wide text-muted-foreground hover:text-primary hover:bg-primary/5 transition-all"
                >
                    {updateSettings.isPending ? <Loader2 className="animate-spin h-3.5 w-3.5 mr-2" /> : <Save className="h-3.5 w-3.5 mr-2" />}
                    Salvar
                </Button>
            </div>
            <CardContent className="p-6">
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as EntityType)} className="w-full h-full flex flex-col">
                    <TabsList className="w-full grid grid-cols-2 h-9 mb-4 p-1 bg-muted/50 rounded-lg">
                        <TabsTrigger value="QUOTATION" className="text-xs h-7 data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-md transition-all">Orçamentos</TabsTrigger>
                        <TabsTrigger value="ORDER" className="text-xs h-7 data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-md transition-all">Pedidos</TabsTrigger>
                    </TabsList>
                    
                    {isLoading ? (
                        <div className="flex justify-center p-8"><Loader2 className="animate-spin text-primary" /></div>
                    ) : (
                        <div className="space-y-6 pt-1">
                            {/* Status Banner */}
                            <div className="flex items-center justify-between px-3 py-4 bg-primary/5 rounded-xl border border-primary/20 relative overflow-hidden group/banner">
                                <div className="absolute -right-8 -top-8 w-24 h-24 bg-primary/10 rounded-full blur-3xl group-hover/banner:bg-primary/20 transition-all duration-700" />
                                <div className="flex items-center gap-3 relative z-10">
                                    <div className="p-2 bg-primary/10 rounded-lg text-primary">
                                        <Receipt className="h-4 w-4" />
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Próximo {activeTab === 'QUOTATION' ? 'Orçamento' : 'Pedido'}</span>
                                        <span className="text-xl font-black mp-text-gradient tracking-tighter">{sequencePreview}</span>
                                    </div>
                                </div>
                                <div className="hidden md:block">
                                    <div className="px-3 py-1 bg-background/50 backdrop-blur-sm rounded-full border border-border/40 font-mono text-[10px] text-muted-foreground animate-pulse">
                                        GERAÇÃO AUTOMÁTICA
                                    </div>
                                </div>
                            </div>
                            
                            {/* Inputs Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {/* Último Valor */}
                                <div className="flex flex-col p-4 rounded-xl border border-border/40 bg-background/20 hover:bg-background/40 hover:border-primary/30 transition-all duration-300 group/item relative overflow-hidden shadow-sm">
                                    <div className="flex items-center gap-2.5 mb-3">
                                        <div className="p-1.5 rounded-md bg-muted/50 text-muted-foreground group-hover/item:text-primary group-hover/item:bg-primary/10 transition-colors">
                                            <Hash className="h-3.5 w-3.5" />
                                        </div>
                                        <Label className="text-[11px] font-bold text-foreground">Valor Atual</Label>
                                    </div>
                                    <Input 
                                        type="number" 
                                        value={currentValue} 
                                        onChange={(e) => setCurrentValue(e.target.value)} 
                                        className="h-8 font-mono bg-background/40 border-border/20 focus:border-primary/40 text-xs"
                                    />
                                </div>

                                {/* Prefixo */}
                                <div className="flex flex-col p-4 rounded-xl border border-border/40 bg-background/20 hover:bg-background/40 hover:border-primary/30 transition-all duration-300 group/item relative overflow-hidden shadow-sm">
                                    <div className="flex items-center gap-2.5 mb-3">
                                        <div className="p-1.5 rounded-md bg-muted/50 text-muted-foreground group-hover/item:text-primary group-hover/item:bg-primary/10 transition-colors">
                                            <Settings2 className="h-3.5 w-3.5" />
                                        </div>
                                        <Label className="text-[11px] font-bold text-foreground">Prefixo</Label>
                                    </div>
                                    <Input 
                                        value={prefix} 
                                        onChange={(e) => setPrefix(e.target.value)} 
                                        placeholder="-"
                                        className="h-8 font-mono bg-background/40 border-border/20 focus:border-primary/40 text-xs uppercase"
                                    />
                                </div>

                                {/* Padding */}
                                <div className="flex flex-col p-4 rounded-xl border border-border/40 bg-background/20 hover:bg-background/40 hover:border-primary/30 transition-all duration-300 group/item relative overflow-hidden shadow-sm">
                                    <div className="flex items-center gap-2.5 mb-3">
                                        <div className="p-1.5 rounded-md bg-muted/50 text-muted-foreground group-hover/item:text-primary group-hover/item:bg-primary/10 transition-colors">
                                            <FileText className="h-3.5 w-3.5" />
                                        </div>
                                        <Label className="text-[11px] font-bold text-foreground">Dígitos</Label>
                                    </div>
                                    <Input 
                                        type="number" 
                                        value={padding} 
                                        onChange={(e) => setPadding(parseInt(e.target.value) || 0)} 
                                        className="h-8 font-mono bg-background/40 border-border/20 focus:border-primary/40 text-xs"
                                    />
                                </div>
                            </div>
                        </div>
                    )}
            </Tabs>
            </CardContent>
        </Card>
    );
}
