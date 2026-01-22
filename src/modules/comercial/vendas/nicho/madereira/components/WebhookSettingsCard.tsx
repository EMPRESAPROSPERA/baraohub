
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

import { Switch } from "@/core/ui/library/switch";
import { Label } from "@/core/ui/library/label";

export function WebhookSettingsCard() {
    const [loading, setLoading] = useState(false);
    const [webhookUrl, setWebhookUrl] = useState('');
    const [settings, setSettings] = useState({
        n8n_gen_draft_preview: true,
        n8n_gen_final_quote: true,
        n8n_gen_list_actions: true,
        enable_custom_items: false
    });
    
    // Use CompanyScopeContext to get the active company ID safely
    const { data: companyScopeData, isAdmin } = useCompanyScope();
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
            setWebhookUrl(data.n8n_webhook_url || '');
            setSettings({
                n8n_gen_draft_preview: data.n8n_gen_draft_preview ?? true,
                n8n_gen_final_quote: data.n8n_gen_final_quote ?? true,
                n8n_gen_list_actions: data.n8n_gen_list_actions ?? true,
                enable_custom_items: data.enable_custom_items ?? false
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
                n8n_webhook_url: webhookUrl,
                n8n_gen_draft_preview: settings.n8n_gen_draft_preview,
                n8n_gen_final_quote: settings.n8n_gen_final_quote,
                n8n_gen_list_actions: settings.n8n_gen_list_actions,
                enable_custom_items: settings.enable_custom_items,
                updated_at: new Date().toISOString()
            }, { onConflict: 'hub_company_id', ignoreDuplicates: false }); 
            
        if (error) {
            console.error('Error saving webhook:', error);
            toast.error("Erro ao salvar webhook");
        } else {
            toast.success("Configurações salvas com sucesso!");
        }
        setLoading(false);
    };

    // Only allow superadmin to see this configuration
    if (!isAdmin) {
        return null;
    }

    return (
        <SettingsCard
            title="Geração de PDF (N8N vs Local)"
            description="Configure quando usar o gerador externo (N8N) ou local."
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
            contentClassName="space-y-6"
        >
           <div className="pt-1 space-y-6">
                <div className="space-y-2">
                     <Label className="text-xs font-semibold">Webhook URL (N8N)</Label>
                     <div className="flex gap-2">
                         <Input
                            id="webhook"
                            placeholder="https://n8n.webhook..."
                            className="h-9 font-mono text-xs flex-1"
                            value={webhookUrl}
                            onChange={(e) => setWebhookUrl(e.target.value)}
                        />
                    </div>
                     <p className="text-[10px] text-muted-foreground">
                       URL do workflow responsável pela geração do PDF quando ativado abaixo.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-4">
                    <div className="flex items-center justify-between space-x-2 border p-3 rounded-lg bg-muted/20">
                        <div className="space-y-0.5">
                            <Label className="text-sm font-medium">Preview de Rascunho</Label>
                            <p className="text-[10px] text-muted-foreground">
                                Usar N8N ao clicar em "Pré-visualizar" durante a criação/edição.
                            </p>
                        </div>
                        <Switch 
                            checked={settings.n8n_gen_draft_preview}
                            onCheckedChange={(c) => setSettings(s => ({ ...s, n8n_gen_draft_preview: c }))}
                        />
                    </div>
                    
                    <div className="flex items-center justify-between space-x-2 border p-3 rounded-lg bg-muted/20">
                        <div className="space-y-0.5">
                            <Label className="text-sm font-medium">Criação Final</Label>
                            <p className="text-[10px] text-muted-foreground">
                                Usar N8N ao clicar em "Concluir Orçamento" (Gera o arquivo final persistido).
                            </p>
                        </div>
                        <Switch 
                            checked={settings.n8n_gen_final_quote}
                            onCheckedChange={(c) => setSettings(s => ({ ...s, n8n_gen_final_quote: c }))}
                        />
                    </div>

                    <div className="flex items-center justify-between space-x-2 border p-3 rounded-lg bg-muted/20">
                        <div className="space-y-0.5">
                            <Label className="text-sm font-medium">Ações da Lista</Label>
                            <p className="text-[10px] text-muted-foreground">
                                Usar N8N ao clicar em Visualizar/Download na lista (se não houver arquivo salvo).
                            </p>
                        </div>
                        <Switch 
                            checked={settings.n8n_gen_list_actions}
                            onCheckedChange={(c) => setSettings(s => ({ ...s, n8n_gen_list_actions: c }))}
                        />
                    </div>

                    <div className="flex items-center justify-between space-x-2 border p-3 rounded-lg bg-muted/20 border-l-4 border-l-amber-500">
                        <div className="space-y-0.5">
                            <Label className="text-sm font-medium">Permitir Item Personalizado</Label>
                            <p className="text-[10px] text-muted-foreground">
                                Habilita a aba "Manual" no modal de vendas para criar itens fora do catálogo.
                            </p>
                        </div>
                        <Switch 
                            checked={settings.enable_custom_items}
                            onCheckedChange={(c) => setSettings(s => ({ ...s, enable_custom_items: c }))}
                        />
                    </div>
                </div>
           </div>
        </SettingsCard>
    );
}
