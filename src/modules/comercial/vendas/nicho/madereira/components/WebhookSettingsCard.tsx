
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/core/ui/library/card";
import { Input } from "@/core/ui/library/input";
import { Button } from "@/core/ui/library/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { Loader2, Save, Webhook, ChevronDown, ChevronRight, Layers } from "lucide-react";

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
        enable_custom_items: false,
        include_items_in_payload: true,
        include_customer_in_payload: true,
        include_quote_details_in_payload: true,
        payload_fields_config: {} as Record<string, boolean>
    });

    const AVAILABLE_FIELDS = [
        { id: 'quote_number', label: 'Nº do Orçamento', category: 'Identificação' },
        { id: 'order_number', label: 'Nº do Pedido', category: 'Identificação' },
        { id: 'created_at', label: 'Data de Emissão', category: 'Identificação' },
        { id: 'valid_until', label: 'Validade', category: 'Datas' },
        { id: 'delivery_forecast', label: 'Previsão de Entrega', category: 'Datas' },
        { id: 'total_amount', label: 'Valor Total Bruto', category: 'Financeiro' },
        { id: 'discount_amount', label: 'Valor do Desconto', category: 'Financeiro' },
        { id: 'total', label: 'Valor Líquido', category: 'Financeiro' },
        { id: 'payment_conditions', label: 'Condição de Pagto (Texto)', category: 'Financeiro' },
        { id: 'payment_method', label: 'Método de Pagto', category: 'Financeiro' },
        { id: 'notes', label: 'Observações do Orçamento', category: 'Financeiro' },
        { id: 'customer', label: 'Objeto Cliente (Completo)', category: 'Cliente' },
        { id: 'customer.name', label: 'Nome do Cliente', category: 'Cliente' },
        { id: 'customer.document', label: 'CPF/CNPJ do Cliente', category: 'Cliente' },
        { id: 'customer.phone', label: 'Telefone Principal', category: 'Cliente' },
        { id: 'customer.email', label: 'E-mail do Cliente', category: 'Cliente' },
        { id: 'customer.street_name', label: 'Nome da Rua', category: 'Endereço Cliente' },
        { id: 'customer.number', label: 'Número Residencial', category: 'Endereço Cliente' },
        { id: 'customer.neighborhood', label: 'Bairro', category: 'Endereço Cliente' },
        { id: 'customer.city', label: 'Cidade', category: 'Endereço Cliente' },
        { id: 'customer.zip_code', label: 'CEP', category: 'Endereço Cliente' },
        { id: 'customer.address', label: 'Endereço Formatado', category: 'Endereço Cliente' },
        { id: 'items', label: 'Lista de Itens (Raiz)', category: 'Itens' },
        { id: 'items.product_code', label: 'Código/SKU do Produto', category: 'Itens' },
        { id: 'items.product_name', label: 'Nome do Produto', category: 'Itens' },
        { id: 'items.quantity', label: 'Quantidade', category: 'Itens' },
        { id: 'items.unit_price', label: 'Preço Unitário', category: 'Itens' },
        { id: 'items.total_price', label: 'Subtotal do Item', category: 'Itens' },
        { id: 'items.unit', label: 'Unidade de Medida', category: 'Itens' },
        { id: 'items.description', label: 'Descrição/Obs do Item', category: 'Itens' },
        { id: 'items.dof', label: 'Nº DOF/Lote', category: 'Itens' },
        { id: 'items.volume_m3', label: 'Volume (m³)', category: 'Itens' },
        { id: 'company.name', label: 'Nome da Sua Empresa', category: 'Empresa' },
        { id: 'company.cnpj', label: 'CNPJ da Sua Empresa', category: 'Empresa' },
        { id: 'company.phone', label: 'Telefone da Empresa', category: 'Empresa' },
        { id: 'company.website', label: 'Website da Empresa', category: 'Empresa' },
        { id: 'seller_name', label: 'Nome do Vendedor', category: 'Metadados' },
        { id: 'template_id', label: 'ID do Template', category: 'Metadados' },
        { id: 'logo_url', label: 'URL da Logomarca', category: 'Metadados' },
    ];

    const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
    
    const toggleField = (fieldId: string) => {
        setSettings(prev => {
            const current = (prev.payload_fields_config as any)[fieldId];
            const newConfig = typeof current === 'object' 
                ? { ...current, enabled: !current.enabled }
                : { enabled: current === false, alias: '' };
            
            return {
                ...prev,
                payload_fields_config: {
                    ...prev.payload_fields_config,
                    [fieldId]: newConfig
                }
            };
        });
    };

    const toggleCategoryAll = (category: string, enable: boolean) => {
        const fieldsInCategory = AVAILABLE_FIELDS.filter(f => f.category === category);
        setSettings(prev => {
            const newConfig = { ...prev.payload_fields_config };
            fieldsInCategory.forEach(field => {
                const current = (newConfig as any)[field.id];
                (newConfig as any)[field.id] = typeof current === 'object'
                    ? { ...current, enabled: enable }
                    : { enabled: enable, alias: '' };
            });
            return { ...prev, payload_fields_config: newConfig };
        });
    };

    const toggleCategoryExpand = (category: string) => {
        setExpandedCategories(prev => 
            prev.includes(category) 
                ? prev.filter(c => c !== category) 
                : [...prev, category]
        );
    };

    const isCategoryPartiallyEnabled = (category: string) => {
        const fields = AVAILABLE_FIELDS.filter(f => f.category === category);
        return fields.some(f => isFieldEnabled(f.id));
    };

    const isCategoryFullyEnabled = (category: string) => {
        const fields = AVAILABLE_FIELDS.filter(f => f.category === category);
        return fields.every(f => isFieldEnabled(f.id));
    };

    const setFieldAlias = (fieldId: string, alias: string) => {
        setSettings(prev => {
            const current = (prev.payload_fields_config as any)[fieldId];
            const newConfig = typeof current === 'object' 
                ? { ...current, alias }
                : { enabled: current !== false, alias };
            
            return {
                ...prev,
                payload_fields_config: {
                    ...prev.payload_fields_config,
                    [fieldId]: newConfig
                }
            };
        });
    };

    const isFieldEnabled = (fieldId: string) => {
        const val = (settings.payload_fields_config as any)[fieldId];
        if (typeof val === 'boolean') return val;
        if (typeof val === 'object') return val.enabled !== false;
        return true;
    };

    const getFieldAlias = (fieldId: string) => {
        const val = (settings.payload_fields_config as any)[fieldId];
        return (typeof val === 'object' ? val.alias : '') || '';
    };

    const categories = Array.from(new Set(AVAILABLE_FIELDS.map(f => f.category)));
    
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
                enable_custom_items: data.enable_custom_items ?? false,
                include_items_in_payload: data.include_items_in_payload ?? true,
                include_customer_in_payload: data.include_customer_in_payload ?? true,
                include_quote_details_in_payload: data.include_quote_details_in_payload ?? true,
                payload_fields_config: data.payload_fields_config || {}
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
                include_items_in_payload: settings.include_items_in_payload,
                include_customer_in_payload: settings.include_customer_in_payload,
                include_quote_details_in_payload: settings.include_quote_details_in_payload,
                payload_fields_config: settings.payload_fields_config,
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

                <div className="pt-4 pb-2 border-t mt-4">
                    <div className="flex items-center justify-between mb-4">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Configuração Detalhada do Payload (JSON N8N)</h4>
                        <span className="text-[10px] bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300 px-2 py-0.5 rounded-full font-medium">Dinâmico</span>
                    </div>

                    <div className="space-y-4">
                        {categories.map(category => (
                            <div key={category} className="border rounded-xl overflow-hidden bg-muted/5">
                                <div 
                                    className="flex items-center justify-between p-3 bg-muted/30 cursor-pointer hover:bg-muted/50 transition-colors"
                                    onClick={() => toggleCategoryExpand(category)}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="text-muted-foreground">
                                            {expandedCategories.includes(category) ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                                        </div>
                                        <div className="flex flex-col">
                                            <Label className="text-[11px] font-bold uppercase tracking-wider cursor-pointer">
                                                {category}
                                            </Label>
                                            <span className="text-[9px] text-muted-foreground">
                                                {AVAILABLE_FIELDS.filter(f => f.category === category).length} campos disponíveis
                                            </span>
                                        </div>
                                    </div>
                                    
                                    <div className="flex items-center gap-4" onClick={(e) => e.stopPropagation()}>
                                        <div className="flex items-center gap-2 pr-2 border-r border-muted-foreground/20">
                                            <span className="text-[10px] text-muted-foreground font-medium">Ativar Todos</span>
                                            <Switch 
                                                checked={isCategoryFullyEnabled(category)}
                                                onCheckedChange={(c) => toggleCategoryAll(category, c)}
                                                className="scale-75"
                                            />
                                        </div>
                                    </div>
                                </div>

                                {expandedCategories.includes(category) && (
                                    <div className="p-4 bg-background/50 border-t animate-in slide-in-from-top-2 duration-200">
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                            {AVAILABLE_FIELDS.filter(f => f.category === category).map(field => (
                                                <div 
                                                    key={field.id} 
                                                    className={`flex flex-col gap-2 p-3 rounded-md border transition-all ${
                                                        isFieldEnabled(field.id) ? 'bg-background border-sky-300 dark:border-sky-800 shadow-sm' : 'bg-muted/10 border-dashed opacity-50'
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <div className="space-y-0.5">
                                                            <Label className="text-[11px] font-semibold block truncate" title={field.id}>
                                                                {field.label}
                                                            </Label>
                                                            <code className="text-[8px] text-muted-foreground/80 block">{field.id}</code>
                                                        </div>
                                                        <Switch 
                                                            checked={isFieldEnabled(field.id)}
                                                            onCheckedChange={() => toggleField(field.id)}
                                                            className="scale-75 origin-right"
                                                        />
                                                    </div>

                                                    {isFieldEnabled(field.id) && (
                                                        <div className="space-y-1 mt-1">
                                                            <Label className="text-[8px] text-muted-foreground uppercase font-bold tracking-tighter">Enviar como (Alias):</Label>
                                                            <Input 
                                                                value={getFieldAlias(field.id)}
                                                                onChange={(e) => setFieldAlias(field.id, e.target.value)}
                                                                placeholder={field.id.split('.').pop()}
                                                                className="h-6 text-[10px] px-2 bg-muted/40 border-none focus-visible:ring-1 focus-visible:ring-sky-500"
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                    
                     <div className="mt-4 p-3 bg-amber-50 dark:bg-amber-950/20 rounded-lg border border-amber-200 dark:border-amber-900/30">
                         <div className="flex gap-2">
                             <Loader2 className="h-4 w-4 text-amber-600 shrink-0" />
                             <div className="space-y-1">
                                 <p className="text-[10px] font-semibold text-amber-800 dark:text-amber-400 uppercase">Dica de Performance</p>
                                 <p className="text-[10px] text-amber-700/80 dark:text-amber-500/80 leading-relaxed">
                                     Desativar campos que seu template N8N não utiliza reduz o tamanho da requisição e melhora a velocidade da integração. Campos não listados aqui são enviados por padrão se existirem no objeto original.
                                 </p>
                             </div>
                         </div>
                    </div>
                </div>
           </div>
        </SettingsCard>
    );
}
