
import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { SettingsCard } from "@/core/ui/library/settings-card";
import { Separator } from "@/core/ui/library/separator";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Button } from "@/core/ui/library/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { Calendar, Loader2, Save } from "lucide-react";
import { addDays, format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface QuotationSettings {
    id?: string;
    default_validity_days: number;
    default_delivery_days: number;
}

export function DefaultDatesSettingsCard() {
    const { data: companyScopeData, isRealSuperAdmin } = useCompanyScope();
    const [loading, setLoading] = useState(false);
    const [settings, setSettings] = useState<QuotationSettings>({
        default_validity_days: 7,
        default_delivery_days: 15
    });
    
    // Use CompanyScopeContext to get the active company ID safely
    const companyId = companyScopeData?.companyId;

    if (!isRealSuperAdmin) {
        return (
            <Card>
                <CardContent className="py-8 flex flex-col items-center justify-center text-muted-foreground gap-4">
                    <Calendar className="h-12 w-12 text-destructive/50" />
                    <p className="text-lg font-medium">Acesso Restrito</p>
                    <p className="text-sm">Apenas Super Administradores podem configurar prazos padrão.</p>
                </CardContent>
            </Card>
        );
    }

    useEffect(() => {
        if (companyId) {
            fetchSettings();
        }
    }, [companyId]);

    const fetchSettings = async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('mod_comercial_vendas_quotation_settings')
            .select('*')
            .eq('hub_company_id', companyId)
            .single();

        if (data) {
            setSettings({
                default_validity_days: data.default_validity_days || 7,
                default_delivery_days: data.default_delivery_days || 15,
                id: data.id
            });
        } else if (error && error.code !== 'PGRST116') {
             console.error('Error fetching settings:', error);
        }
        setLoading(false);
    };

    const handleSave = async () => {
        if (!companyId) {
            toast.error("Empresa não identificada");
            return;
        }

        setLoading(true);
        const { error } = await supabase
            .from('mod_comercial_vendas_quotation_settings')
            .upsert({
                hub_company_id: companyId,
                default_validity_days: settings.default_validity_days,
                default_delivery_days: settings.default_delivery_days,
                updated_at: new Date().toISOString()
            }, { onConflict: 'hub_company_id' });

        if (error) {
            console.error('Error saving settings:', error);
            toast.error("Erro ao salvar configurações");
        } else {
            toast.success("Regras de negócio salvas!");
        }
        setLoading(false);
    };

    const today = new Date();
    const validityExample = addDays(today, settings.default_validity_days || 0);
    const deliveryExample = addDays(today, settings.default_delivery_days || 0);

    return (
        <Card className="border-border/60 shadow-lg mp-glass-card mp-hover-lift overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-muted/20 border-b border-border/40 backdrop-blur-sm">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 bg-amber-500/15 rounded-lg text-amber-500 shadow-sm">
                        <Calendar className="h-4 w-4" />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold mp-text-gradient tracking-tight">Prazos & Validades</h3>
                        <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider opacity-70">
                            Regras de Negócio
                        </p>
                    </div>
                </div>
                <Button 
                    onClick={handleSave} 
                    disabled={loading} 
                    size="sm" 
                    variant="ghost"
                    className="h-8 text-[11px] font-bold uppercase tracking-wide text-muted-foreground hover:text-primary hover:bg-primary/5 transition-all"
                >
                    {loading ? <Loader2 className="animate-spin h-3.5 w-3.5 mr-2" /> : <Save className="h-3.5 w-3.5 mr-2" />}
                    Salvar
                </Button>
            </div>
            <CardContent className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Validade */}
                    <div className="flex flex-col rounded-xl border border-border/40 bg-background/20 hover:bg-background/40 hover:border-primary/30 transition-all duration-300 group/item relative overflow-hidden p-5 shadow-sm">
                        <div className="absolute -right-4 -top-4 w-12 h-12 bg-amber-500/5 rounded-full blur-2xl group-hover/item:bg-amber-500/10 transition-all" />
                        
                        <div className="flex items-start justify-between mb-4 relative z-10">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-lg bg-amber-500/10 text-amber-500 transition-all duration-300">
                                    <Calendar className="h-4 w-4" />
                                </div>
                                <div className="flex flex-col min-w-0">
                                    <Label htmlFor="validity" className="text-xs font-bold text-foreground group-hover/item:text-primary transition-colors block">
                                        Validade da Proposta
                                    </Label>
                                    <span className="text-[10px] text-muted-foreground/60 font-medium">
                                        Expira em: <span className="text-amber-600 dark:text-amber-400 font-bold">{format(validityExample, "dd/MM")}</span>
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="relative z-10 mt-auto">
                            <div className="relative">
                                <Input
                                    id="validity"
                                    type="number"
                                    className="h-8 pr-12 text-[12px] bg-background/40 border-border/20 focus:border-amber-500/40 focus:bg-background/60 transition-all rounded-md"
                                    value={settings.default_validity_days}
                                    onChange={(e) => setSettings({ ...settings, default_validity_days: parseInt(e.target.value) || 0 })}
                                />
                                <div className="absolute right-3 top-2 text-[10px] text-muted-foreground font-bold uppercase tracking-wider pointer-events-none opacity-50">
                                    dias
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Entrega */}
                    <div className="flex flex-col rounded-xl border border-border/40 bg-background/20 hover:bg-background/40 hover:border-primary/30 transition-all duration-300 group/item relative overflow-hidden p-5 shadow-sm">
                        <div className="absolute -right-4 -top-4 w-12 h-12 bg-primary/5 rounded-full blur-2xl group-hover/item:bg-primary/10 transition-all" />
                        
                        <div className="flex items-start justify-between mb-4 relative z-10">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-lg bg-primary/10 text-primary transition-all duration-300">
                                    <Loader2 className="h-4 w-4" />
                                </div>
                                <div className="flex flex-col min-w-0">
                                    <Label htmlFor="delivery" className="text-xs font-bold text-foreground group-hover/item:text-primary transition-colors block">
                                        Prazo de Entrega
                                    </Label>
                                    <span className="text-[10px] text-muted-foreground/60 font-medium">
                                        Estimativa: <span className="text-primary/70 font-bold">{format(deliveryExample, "dd/MM")}</span>
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="relative z-10 mt-auto">
                            <div className="relative">
                                <Input
                                    id="delivery"
                                    type="number"
                                    className="h-8 pr-12 text-[12px] bg-background/40 border-border/20 focus:border-primary/40 focus:bg-background/60 transition-all rounded-md"
                                    value={settings.default_delivery_days}
                                    onChange={(e) => setSettings({ ...settings, default_delivery_days: parseInt(e.target.value) || 0 })}
                                />
                                <div className="absolute right-3 top-2 text-[10px] text-muted-foreground font-bold uppercase tracking-wider pointer-events-none opacity-50">
                                    dias
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
