import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Button } from "@/core/ui/library/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { Calendar, CalendarClock, Loader2, Save, Truck, Webhook } from "lucide-react";
import { addDays, format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface QuotationSettings {
    id?: string;
    default_validity_days: number;
    default_delivery_days: number;
    n8n_webhook_url?: string;
}

export function WoodQuotationDefaultDatesCard() {
    const [loading, setLoading] = useState(false);
    const [settings, setSettings] = useState<QuotationSettings>({
        default_validity_days: 7,
        default_delivery_days: 15,
        n8n_webhook_url: ''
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
            setSettings(data);
        } else if (error && error.code !== 'PGRST116') {
             console.error('Error fetching settings:', error);
             toast.error("Erro ao carregar configurações");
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
                n8n_webhook_url: settings.n8n_webhook_url,
                updated_at: new Date().toISOString()
            }, { onConflict: 'hub_company_id' });

        if (error) {
            console.error('Error saving settings:', error);
            toast.error("Erro ao salvar configurações");
        } else {
            toast.success("Configurações salvas com sucesso!");
        }
        setLoading(false);
    };

    const today = new Date();
    const validityExample = addDays(today, settings.default_validity_days || 0);
    const deliveryExample = addDays(today, settings.default_delivery_days || 0);

    if (loading && !settings.id) return <div className="flex justify-center p-8"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>;

    return (
        <Card className="mb-6 shadow-sm border-muted-foreground/10 overflow-hidden">
            <CardHeader className="bg-muted/30 pb-4 border-b">
                <div className="flex items-center gap-2 mb-1">
                    <div className="p-2 bg-primary/10 rounded-lg">
                        <Calendar className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                        <CardTitle className="text-xl font-semibold">Configurações de Orçamentos</CardTitle>
                        <CardDescription className="mt-1">Prazos padrão e integrações para geração de PDF.</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-6 pt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Validade */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="validity" className="text-base font-medium flex items-center gap-2">
                                <CalendarClock className="h-4 w-4 text-muted-foreground" />
                                Validade da Proposta
                            </Label>
                        </div>
                        <div className="relative">
                            <Input
                                id="validity"
                                type="number"
                                className="pl-3 pr-16 h-11 text-lg"
                                value={settings.default_validity_days}
                                onChange={(e) => setSettings({ ...settings, default_validity_days: parseInt(e.target.value) || 0 })}
                            />
                            <span className="absolute right-3 top-3 text-sm text-muted-foreground pointer-events-none font-medium">dias</span>
                        </div>
                        <div className="bg-blue-50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-300 text-sm p-3 rounded-md border border-blue-100 dark:border-blue-900/30 leading-relaxed">
                            <span className="font-semibold block mb-1 text-xs uppercase tracking-wider opacity-70">Exemplo</span>
                            Se criar hoje: Válido até <strong className="whitespace-nowrap">{format(validityExample, "dd 'de' MMMM", { locale: ptBR })}</strong>
                        </div>
                    </div>

                    {/* Entrega */}
                    <div className="space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                            <Label htmlFor="delivery" className="text-base font-medium flex items-center gap-2">
                                <Truck className="h-4 w-4 text-muted-foreground" />
                                Previsão de Entrega
                            </Label>
                        </div>
                        <div className="relative">
                             <Input
                                id="delivery"
                                type="number"
                                className="pl-3 pr-16 h-11 text-lg"
                                value={settings.default_delivery_days}
                                onChange={(e) => setSettings({ ...settings, default_delivery_days: parseInt(e.target.value) || 0 })}
                            />
                            <span className="absolute right-3 top-3 text-sm text-muted-foreground pointer-events-none font-medium bg-background px-1">dias</span>
                        </div>
                        <div className="bg-green-50 dark:bg-green-950/20 text-green-700 dark:text-green-300 text-sm p-3 rounded-md border border-green-100 dark:border-green-900/30 leading-relaxed">
                             <span className="font-semibold block mb-1 text-xs uppercase tracking-wider opacity-70">Exemplo</span>
                             Se criar hoje: Entrega prevista para <strong className="whitespace-nowrap">{format(deliveryExample, "dd 'de' MMMM", { locale: ptBR })}</strong>
                        </div>
                    </div>
                </div>

                {/* Webhook Configuration */}
                <div className="pt-6 border-t space-y-4">
                    <div className="flex items-center gap-2">
                         <Webhook className="h-4 w-4 text-muted-foreground" />
                         <Label htmlFor="webhook" className="text-base font-medium">Webhook N8N (Geração de PDF)</Label>
                    </div>
                    <div className="relative">
                        <Input
                            id="webhook"
                            placeholder="https://webhookn8n..."
                            className="h-11 font-mono text-sm"
                            value={settings.n8n_webhook_url || ''}
                            onChange={(e) => setSettings({ ...settings, n8n_webhook_url: e.target.value })}
                        />
                    </div>
                     <p className="text-xs text-muted-foreground">URL do fluxo N8N responsável por receber os dados do orçamento e gerar o PDF.</p>
                </div>

                <div className="flex justify-end pt-4 border-t mt-4">
                    <Button onClick={handleSave} disabled={loading} className="w-full md:w-auto min-w-[140px]" size="lg">
                        {loading ? <Loader2 className="animate-spin mr-2 h-5 w-5" /> : <Save className="mr-2 h-4 w-4" />}
                        Salvar Alterações
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}
