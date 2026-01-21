
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/core/ui/library/card";
import { SettingsCard } from "@/core/ui/library/settings-card";
import { Separator } from "@/core/ui/library/separator";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Button } from "@/core/ui/library/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { Loader2, Save, Calendar } from "lucide-react";
import { addDays, format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface QuotationSettings {
    id?: string;
    default_validity_days: number;
    default_delivery_days: number;
}

export function DefaultDatesSettingsCard() {
    const [loading, setLoading] = useState(false);
    const [settings, setSettings] = useState<QuotationSettings>({
        default_validity_days: 7,
        default_delivery_days: 15
    });
    
    // Use CompanyScopeContext to get the active company ID safely
    const { data: companyScopeData } = useCompanyScope();
    const companyId = companyScopeData?.companyId;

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
        <SettingsCard
            title="Prazos & Validades"
            description="Definições padrão para novos orçamentos."
            icon={<Calendar className="h-4 w-4 text-amber-600 dark:text-amber-400" />}
            action={
                <Button 
                    onClick={handleSave} 
                    disabled={loading} 
                    size="sm" 
                    variant="outline"
                    className="h-8 text-xs gap-1.5 px-3 bg-background"
                >
                    {loading ? <Loader2 className="animate-spin h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
                    Salvar
                </Button>
            }
        >
            <div className="space-y-6">
                {/* Validade */}
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <Label htmlFor="validity" className="text-sm font-medium flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            Validade da Proposta
                        </Label>
                         <span className="text-xs text-muted-foreground font-medium">Vence em: <span className="text-foreground">{format(validityExample, "dd/MM")}</span></span>
                    </div>
                    <div className="relative">
                        <Input
                            id="validity"
                            type="number"
                            className="h-9 pr-12"
                            value={settings.default_validity_days}
                            onChange={(e) => setSettings({ ...settings, default_validity_days: parseInt(e.target.value) || 0 })}
                        />
                        <div className="absolute right-3 top-2.5 text-xs text-muted-foreground pointer-events-none">
                            dias
                        </div>
                    </div>
                </div>

                <Separator />

                {/* Entrega */}
                <div className="space-y-3">
                     <div className="flex items-center justify-between">
                        <Label htmlFor="delivery" className="text-sm font-medium flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            Prazo de Entrega
                        </Label>
                        <span className="text-xs text-muted-foreground font-medium">Estimativa: <span className="text-foreground">{format(deliveryExample, "dd/MM")}</span></span>
                    </div>
                    <div className="relative">
                         <Input
                            id="delivery"
                            type="number"
                            className="h-9 pr-12"
                            value={settings.default_delivery_days}
                            onChange={(e) => setSettings({ ...settings, default_delivery_days: parseInt(e.target.value) || 0 })}
                        />
                         <div className="absolute right-3 top-2.5 text-xs text-muted-foreground pointer-events-none">
                            dias
                        </div>
                    </div>
                </div>
            </div>
        </SettingsCard>
    );
}
