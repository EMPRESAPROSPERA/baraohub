
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/core/ui/library/card";
import { Input } from "@/core/ui/library/input";
import { Button } from "@/core/ui/library/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { Loader2, Save, Webhook } from "lucide-react";

import { Separator } from "@/core/ui/library/separator";

import { SettingsCard } from "@/core/ui/library/settings-card";

export function WebhookSettingsCard() {
    const [loading, setLoading] = useState(false);
    const [webhookUrl, setWebhookUrl] = useState('');
    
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
            .select('n8n_webhook_url')
            .eq('hub_company_id', companyId)
            .single();

        if (data) {
            setWebhookUrl(data.n8n_webhook_url || '');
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
                n8n_webhook_url: webhookUrl,
                updated_at: new Date().toISOString()
            }, { onConflict: 'hub_company_id', ignoreDuplicates: false }); 
            
        if (error) {
            console.error('Error saving webhook:', error);
            toast.error("Erro ao salvar webhook");
        } else {
            toast.success("Webhook salvo com sucesso!");
        }
        setLoading(false);
    };

    return (
        <SettingsCard
            title="Integração N8N"
            description="Webhook para geração externa."
            icon={<Webhook className="h-4 w-4 text-sky-600 dark:text-sky-400" />}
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
            contentClassName="space-y-4"
        >
           <div className="pt-1 space-y-4">
                <div className="space-y-2">
                     <div className="flex gap-2">
                         <Input
                            id="webhook"
                            placeholder="https://n8n.webhook..."
                            className="h-9 font-mono text-xs flex-1"
                            value={webhookUrl}
                            onChange={(e) => setWebhookUrl(e.target.value)}
                        />
                    </div>
                     <p className="text-[10px] text-muted-foreground px-1">
                       URL do workflow que recebe os dados do orçamento para geração de PDF.
                    </p>
                </div>
           </div>
        </SettingsCard>
    );
}
