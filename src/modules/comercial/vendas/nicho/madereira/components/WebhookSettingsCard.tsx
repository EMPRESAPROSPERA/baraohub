
import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Input } from "@/core/ui/library/input";
import { Button } from "@/core/ui/library/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { AlertCircle, Boxes, Calendar, ChevronDown, ChevronRight, DollarSign, Eye, EyeOff, Hash, Layers, LayoutTemplate, Loader2, Ruler, Save, Tags, Type, Webhook } from "lucide-react";
import { cn } from "@/core/ui/utils";

import { Separator } from "@/core/ui/library/separator";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/core/ui/library/tooltip";
import { SettingsCard } from "@/core/ui/library/settings-card";

import { Switch } from "@/core/ui/library/switch";
import { Label } from "@/core/ui/library/label";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/core/ui/library/accordion";

export function WebhookSettingsCard() {
    const { isRealSuperAdmin } = useCompanyScope();
    const [loading, setLoading] = useState(false);
    const [webhookUrl, setWebhookUrl] = useState('');

    if (!isRealSuperAdmin) {
        return (
            <Card>
                <CardContent className="py-8 flex flex-col items-center justify-center text-muted-foreground gap-4">
                    <Layers className="h-12 w-12 text-destructive/50" />
                    <p className="text-lg font-medium">Acesso Restrito</p>
                    <p className="text-sm">Apenas Super Administradores podem configurar webhooks.</p>
                </CardContent>
            </Card>
        );
    }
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
        // Identificação Principal
        { id: 'quote_number', label: 'Nº do Orçamento', category: 'IDENTIFICATION' },
        { id: 'order_number', label: 'Nº do Pedido', category: 'IDENTIFICATION' },
        { id: 'created_at', label: 'Data de Emissão', category: 'IDENTIFICATION' },
        { id: 'items', label: 'Lista de Itens (Raiz)', category: 'IDENTIFICATION' },
        { id: 'items.sku', label: 'SKU / Código do Item', category: 'IDENTIFICATION' },
        { id: 'items.product_name', label: 'Nome do Produto', category: 'IDENTIFICATION' },
        { id: 'items.product_code', label: 'Código Original', category: 'IDENTIFICATION' },
        { id: 'items.product_id', label: 'ID do Produto', category: 'IDENTIFICATION' },
        { id: 'items.category_name', label: 'Nome da Categoria', category: 'IDENTIFICATION' },
        { id: 'customer.name', label: 'Nome do Cliente', category: 'IDENTIFICATION' },
        { id: 'customer.document', label: 'CPF/CNPJ do Cliente', category: 'IDENTIFICATION' },
        { id: 'seller_name', label: 'Nome do Vendedor', category: 'IDENTIFICATION' },
        
        // Dimensões e Física
        { id: 'items.length', label: 'Comprimento (m)', category: 'DIMENSIONS' },
        { id: 'items.width', label: 'Largura (cm)', category: 'DIMENSIONS' },
        { id: 'items.height', label: 'Espessura/Altura (cm)', category: 'DIMENSIONS' },
        { id: 'items.volume_m3', label: 'Volume (m³)', category: 'DIMENSIONS' },
        { id: 'items.caliber', label: 'Bitola (Madeira)', category: 'DIMENSIONS' },
        { id: 'items.essence', label: 'Essência (Madeira)', category: 'DIMENSIONS' },
        { id: 'items.dof', label: 'Nº DOF/Lote', category: 'DIMENSIONS' },
        { id: 'items.furniture_dimensions', label: 'Dimensões (Móveis)', category: 'DIMENSIONS' },
        { id: 'items.furniture_finish', label: 'Acabamento (Móveis)', category: 'DIMENSIONS' },
        
        // Financeiro e Precificação
        { id: 'total_amount', label: 'Valor Total Bruto', category: 'PRICING' },
        { id: 'discount_amount', label: 'Valor do Desconto', category: 'PRICING' },
        { id: 'total', label: 'Valor Líquido Final', category: 'PRICING' },
        { id: 'payment_conditions', label: 'Condição de Pagto', category: 'PRICING' },
        { id: 'payment_method', label: 'Método de Pagto', category: 'PRICING' },
        { id: 'items.unit_price', label: 'Preço Unitário (Item)', category: 'PRICING' },
        { id: 'items.total_price', label: 'Subtotal (Item)', category: 'PRICING' },
        
        // Mapeamento e Extras
        { id: 'items.tags', label: 'Tags do Item', category: 'EXTRAS' },
        { id: 'items.notes', label: 'Observações do Item', category: 'EXTRAS' },
        { id: 'valid_until', label: 'Validade da Proposta', category: 'EXTRAS' },
        { id: 'delivery_forecast', label: 'Previsão de Entrega', category: 'EXTRAS' },
        { id: 'notes', label: 'Observações Internas', category: 'EXTRAS' },
        { id: 'customer.phone', label: 'Telefone do Cliente', category: 'EXTRAS' },
        { id: 'customer.email', label: 'E-mail do Cliente', category: 'EXTRAS' },
        { id: 'customer.street_name', label: 'Rua do Cliente', category: 'EXTRAS' },
        { id: 'customer.number', label: 'Número Residencial', category: 'EXTRAS' },
        { id: 'customer.neighborhood', label: 'Bairro do Cliente', category: 'EXTRAS' },
        { id: 'customer.city', label: 'Cidade do Cliente', category: 'EXTRAS' },
        { id: 'customer.zip_code', label: 'CEP do Cliente', category: 'EXTRAS' },
        { id: 'customer.address', label: 'Endereço Completo', category: 'EXTRAS' },
        { id: 'company.name', label: 'Nome da Sua Empresa', category: 'EXTRAS' },
        { id: 'company.cnpj', label: 'CNPJ da Sua Empresa', category: 'EXTRAS' },
        { id: 'company.phone', label: 'Telefone da Empresa', category: 'EXTRAS' },
        { id: 'company.website', label: 'Website da Empresa', category: 'EXTRAS' },
        { id: 'template_id', label: 'ID do Template PDF', category: 'EXTRAS' },
        { id: 'logo_url', label: 'URL da Logomarca', category: 'EXTRAS' },
    ];

    const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
    
    const toggleField = (fieldId: string) => {
        setSettings(prev => {
            const current = (prev.payload_fields_config as unknown)[fieldId];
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
                const current = (newConfig as unknown)[field.id];
                (newConfig as unknown)[field.id] = typeof current === 'object'
                    ? { ...current, enabled: enable }
                    : { enabled: enable, alias: '' };
            });
            return { ...prev, payload_fields_config: newConfig };
        });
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
            const current = (prev.payload_fields_config as unknown)[fieldId];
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
        const val = (settings.payload_fields_config as unknown)[fieldId];
        if (typeof val === 'boolean') return val;
        if (typeof val === 'object') return val.enabled !== false;
        return true;
    };

    const getFieldAlias = (fieldId: string) => {
        const val = (settings.payload_fields_config as unknown)[fieldId];
        return (typeof val === 'object' ? val.alias : '') || '';
    };

    const getFieldIcon = (fieldId: string) => {
        if (fieldId === 'customer.name' || fieldId === 'customer.document') return <LayoutTemplate className="h-4 w-4" />;
        if (fieldId.startsWith('customer')) return <Type className="h-4 w-4" />;
        if (fieldId === 'items' || fieldId.includes('items.product_name') || fieldId.includes('items.product_code')) return <Boxes className="h-4 w-4" />;
        if (fieldId.includes('amount') || fieldId.includes('total') || fieldId.includes('price')) return <DollarSign className="h-4 w-4" />;
        if (fieldId.includes('date') || fieldId.includes('until') || fieldId.includes('forecast')) return <Calendar className="h-4 w-4" />;
        if (fieldId.includes('number') || fieldId.includes('sku') || fieldId.includes('product_id')) return <Hash className="h-4 w-4" />;
        if (fieldId.includes('length') || fieldId.includes('width') || fieldId.includes('height') || fieldId.includes('volume') || fieldId.includes('caliber') || fieldId.includes('dims')) return <Ruler className="h-4 w-4" />;
        if (fieldId.includes('company') || fieldId.includes('seller') || fieldId.includes('template')) return <Tags className="h-4 w-4" />;
        return <Layers className="h-4 w-4" />;
    };

    const IdentificacaoFields = AVAILABLE_FIELDS.filter(f => f.category === 'IDENTIFICATION');
    const DimensoesFields = AVAILABLE_FIELDS.filter(f => f.category === 'DIMENSIONS');
    const FinanceiroFields = AVAILABLE_FIELDS.filter(f => f.category === 'PRICING');
    const ExtraFields = AVAILABLE_FIELDS.filter(f => f.category === 'EXTRAS');

    const renderFieldCard = (field: { id: string, label: string, category: string }) => {
        return (
            <div 
                key={field.id} 
                className={cn(
                    "flex flex-col rounded-xl border border-border/40 bg-background/20 hover:bg-background/40 hover:border-primary/30 transition-all duration-300 group/item relative overflow-hidden",
                    isFieldEnabled(field.id) ? "opacity-100 shadow-sm" : "opacity-60 grayscale-[0.5]"
                )}
            >
                {/* Item Glow Background */}
                <div className="absolute -right-4 -top-4 w-12 h-12 bg-primary/5 rounded-full blur-2xl group-hover/item:bg-primary/10 transition-all" />

                <div className="p-4 flex flex-col flex-1">
                    <div className="flex items-start justify-between mb-4 relative z-10">
                        <div className="flex items-center gap-3">
                            <div className={cn(
                                "p-2 rounded-lg transition-all duration-300",
                                isFieldEnabled(field.id) ? "bg-primary/10 text-primary" : "bg-muted/50 text-muted-foreground"
                            )}>
                                {getFieldIcon(field.id)}
                            </div>
                            <div className="flex flex-col min-w-0">
                                <Label className="text-xs font-bold text-foreground group-hover/item:text-primary transition-colors block truncate" title={field.label}>
                                    {field.label}
                                </Label>
                                <span className="text-[9px] text-muted-foreground/60 font-mono tracking-tighter truncate">
                                    #{field.id.toUpperCase()}
                                </span>
                            </div>
                        </div>

                        <Switch 
                            checked={isFieldEnabled(field.id)}
                            onCheckedChange={() => toggleField(field.id)}
                            className="scale-[0.7] data-[state=checked]:bg-primary"
                        />
                    </div>

                    <div className="space-y-3 relative z-10 mt-auto">
                        <div className="relative">
                            <Type className="absolute left-2.5 top-2 h-3 w-3 text-muted-foreground/40" />
                            <Input 
                                placeholder="Apelido visual..." 
                                value={getFieldAlias(field.id)}
                                onChange={(e) => setFieldAlias(field.id, e.target.value)}
                                className="h-7 pl-8 text-[11px] bg-background/40 border-border/20 focus:border-primary/40 focus:bg-background/60 transition-all rounded-md"
                            />
                        </div>
                    </div>
                </div>

                {/* Bottom Bar for consistency with Stock module */}
                <div className="flex justify-between items-center px-4 py-2 bg-muted/20 border-t border-border/20 mt-auto">
                    <div className="flex items-center gap-2">
                        <div className={cn(
                            "w-1.5 h-1.5 rounded-full",
                            isFieldEnabled(field.id) ? "bg-primary animate-pulse" : "bg-muted-foreground/30"
                        )} />
                        <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider">
                            Status do Campo
                        </span>
                    </div>
                    <span className={cn(
                        "text-[9px] font-bold uppercase tracking-wider",
                        isFieldEnabled(field.id) ? "text-primary/70" : "text-muted-foreground/50"
                    )}>
                        {isFieldEnabled(field.id) ? "Ativado" : "Inativo"}
                    </span>
                </div>
            </div>
        );
    };
    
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
        <Card className="border-border/60 shadow-lg mp-glass-card mp-hover-lift flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 bg-muted/20 border-b border-border/40 backdrop-blur-sm shrink-0 rounded-t-xl">
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 bg-sky-500/15 rounded-lg text-sky-500 shadow-sm">
                        <Webhook className="h-4 w-4" />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold mp-text-gradient tracking-tight">Geração de PDF & Integrações</h3>
                        <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider opacity-70">
                            N8N vs Local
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
            
            <CardContent className="p-0 flex flex-col">
                <div className="p-6 space-y-6 shrink-0 border-b border-border/40 bg-background/20">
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

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="flex items-center justify-between space-x-2 border p-3 rounded-lg bg-muted/20">
                            <div className="space-y-0.5">
                                <Label className="text-sm font-medium">Preview de Rascunho</Label>
                                <p className="text-[10px] text-muted-foreground">
                                    Usar N8N ao clicar em "Pré-visualizar".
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
                                    Usar N8N ao clicar em "Concluir Orçamento".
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
                                    Usar N8N no Visualizar/Download da lista.
                                </p>
                            </div>
                            <Switch 
                                checked={settings.n8n_gen_list_actions}
                                onCheckedChange={(c) => setSettings(s => ({ ...s, n8n_gen_list_actions: c }))}
                            />
                        </div>

                        <div className="flex items-center justify-between space-x-2 border p-3 rounded-lg bg-amber-500/10 border-amber-500/30">
                            <div className="space-y-0.5">
                                <Label className="text-sm font-medium text-amber-700 dark:text-amber-500">Item Personalizado</Label>
                                <p className="text-[10px] text-muted-foreground">
                                    Habilitar aba "Manual" no modal de vendas.
                                </p>
                            </div>
                            <Switch 
                                checked={settings.enable_custom_items}
                                onCheckedChange={(c) => setSettings(s => ({ ...s, enable_custom_items: c }))}
                                className="data-[state=checked]:bg-amber-600"
                            />
                        </div>
                    </div>
                </div>

                <div className="w-full bg-background/10">
                    <div className="px-6 py-6 space-y-6">
                        <div className="flex flex-col gap-1">
                            <h2 className="text-lg font-bold mp-text-gradient tracking-tight">Carga Útil do Webhook (Payload)</h2>
                            <div className="flex items-center gap-2">
                                <p className="text-xs text-muted-foreground">Selecione quais dados serão enviados para o n8n/Webhook.</p>
                                <span className="text-[9px] bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">Dinâmico</span>
                            </div>
                        </div>

                        {/* Accordion System */}
                        <Accordion type="multiple" defaultValue={['order', 'items']} className="space-y-4">
                            
                            {/* Grupo: Identificação do Pedido */}
                            <AccordionItem value="order" className="border border-border/60 shadow-lg mp-glass-card mp-hover-lift rounded-xl overflow-hidden px-0">
                                <AccordionTrigger className="px-6 py-4 hover:bg-muted/10 shrink-0">
                                    <div className="flex items-center gap-2.5">
                                        <div className="p-1.5 bg-primary/10 rounded-lg text-primary shadow-sm">
                                            <Layers className="h-4 w-4" />
                                        </div>
                                        <div className="text-left">
                                            <h3 className="text-sm font-bold mp-text-gradient tracking-tight">Dados do Pedido (Raiz)</h3>
                                            <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider opacity-70">
                                                Identificadores principais
                                            </p>
                                        </div>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="px-6 py-6 bg-background/20 border-t border-border/40">
                                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {AVAILABLE_FIELDS.filter(f => f.category === 'IDENTIFICATION' && !f.id.startsWith('items') && !f.id.startsWith('customer') && !f.id.startsWith('company')).map(field => renderFieldCard(field))}
                                     </div>
                                </AccordionContent>
                            </AccordionItem>

                            {/* Grupo: Cliente */}
                            <AccordionItem value="customer" className="border border-border/60 shadow-lg mp-glass-card mp-hover-lift rounded-xl overflow-hidden px-0">
                                <AccordionTrigger className="px-6 py-4 hover:bg-muted/10 shrink-0">
                                    <div className="flex items-center gap-2.5">
                                        <div className="p-1.5 bg-primary/15 rounded-lg text-primary shadow-sm">
                                            <LayoutTemplate className="h-4 w-4" />
                                        </div>
                                        <div className="text-left">
                                            <h3 className="text-sm font-bold mp-text-gradient tracking-tight">Dados do Cliente</h3>
                                            <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider opacity-70">
                                                Informações pessoais e endereço
                                            </p>
                                        </div>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="px-6 py-6 bg-background/20 border-t border-border/40">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {AVAILABLE_FIELDS.filter(f => (f.category === 'IDENTIFICATION' || f.category === 'EXTRAS') && f.id.startsWith('customer')).map(field => renderFieldCard(field))}
                                    </div>
                                </AccordionContent>
                            </AccordionItem>

                            {/* Grupo Principal: ITENS (Com Sub-grupos Visuais) */}
                            <AccordionItem value="items" className="border-2 border-primary/20 shadow-xl bg-background/40 rounded-xl overflow-hidden px-0">
                                <AccordionTrigger className="px-6 py-5 bg-primary/5 hover:bg-primary/10 shrink-0">
                                    <div className="flex items-center gap-2.5">
                                        <div className="p-1.5 bg-primary rounded-lg text-primary-foreground shadow-sm">
                                            <Boxes className="h-4 w-4" />
                                        </div>
                                        <div className="text-left">
                                            <h3 className="text-sm font-bold text-primary tracking-tight">Lista de Itens (Produtos)</h3>
                                            <p className="text-[10px] text-primary/80 font-semibold uppercase tracking-wider opacity-90">
                                                Configuração detalhada dos itens
                                            </p>
                                        </div>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="px-0 py-0 border-t border-primary/10">
                                    <Accordion type="multiple" defaultValue={['item_ident', 'item_dims', 'item_pricing']} className="w-full">
                                        
                                        {/* Sub-grupo: Identificação */}
                                        <AccordionItem value="item_ident" className="border-b border-border/40 px-0">
                                            <AccordionTrigger className="px-6 py-4 bg-blue-500/5 hover:bg-blue-500/10 shrink-0">
                                                <div className="flex items-center gap-2">
                                                    <div className="p-1 rounded bg-blue-500/10 text-blue-500"><LayoutTemplate className="h-3.5 w-3.5" /></div>
                                                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors">Identificação do Item</h4>
                                                </div>
                                            </AccordionTrigger>
                                            <AccordionContent className="px-6 pb-6 pt-0 bg-blue-500/5 relative">
                                                <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-blue-500/50 to-transparent"></div>
                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
                                                    {AVAILABLE_FIELDS.filter(f => f.category === 'IDENTIFICATION' && f.id.startsWith('items')).map(field => renderFieldCard(field))}
                                                </div>
                                            </AccordionContent>
                                        </AccordionItem>

                                        {/* Sub-grupo: Dimensões */}
                                        <AccordionItem value="item_dims" className="border-b border-border/40 px-0">
                                            <AccordionTrigger className="px-6 py-4 bg-purple-500/5 hover:bg-purple-500/10 shrink-0">
                                                <div className="flex items-center gap-2">
                                                    <div className="p-1 rounded bg-purple-500/10 text-purple-500"><Ruler className="h-3.5 w-3.5" /></div>
                                                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors">Dimensões & Física</h4>
                                                </div>
                                            </AccordionTrigger>
                                            <AccordionContent className="px-6 pb-6 pt-0 bg-purple-500/5 relative">
                                                <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-purple-500/50 to-transparent"></div>
                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
                                                    {AVAILABLE_FIELDS.filter(f => f.category === 'DIMENSIONS' && f.id.startsWith('items')).map(field => renderFieldCard(field))}
                                                </div>
                                            </AccordionContent>
                                        </AccordionItem>

                                        {/* Sub-grupo: Financeiro */}
                                        <AccordionItem value="item_pricing" className="border-none px-0">
                                            <AccordionTrigger className="px-6 py-4 bg-emerald-500/5 hover:bg-emerald-500/10 shrink-0">
                                                 <div className="flex items-center gap-2">
                                                    <div className="p-1 rounded bg-emerald-500/10 text-emerald-500"><DollarSign className="h-3.5 w-3.5" /></div>
                                                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors">Financeiro & Precificação</h4>
                                                </div>
                                            </AccordionTrigger>
                                            <AccordionContent className="px-6 pb-6 pt-0 bg-emerald-500/5 relative">
                                                <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-emerald-500/50 to-transparent"></div>
                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
                                                    {AVAILABLE_FIELDS.filter(f => f.category === 'PRICING' && f.id.startsWith('items')).map(field => renderFieldCard(field))}
                                                </div>
                                            </AccordionContent>
                                        </AccordionItem>
                                        {/* Sub-grupo: Mapeamento & Extras */}
                                        <AccordionItem value="item_extras" className="border-b border-border/40 px-0 border-none">
                                            <AccordionTrigger className="px-6 py-4 bg-amber-500/5 hover:bg-amber-500/10 shrink-0">
                                                <div className="flex items-center gap-2">
                                                    <div className="p-1 rounded bg-amber-500/10 text-amber-500"><Tags className="h-3.5 w-3.5" /></div>
                                                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors">Mapeamento & Extras</h4>
                                                </div>
                                            </AccordionTrigger>
                                            <AccordionContent className="px-6 pb-6 pt-0 bg-background/20 relative">
                                                <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-amber-500/50 to-transparent"></div>
                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
                                                    {AVAILABLE_FIELDS.filter(f => f.category === 'EXTRAS' && f.id.startsWith('items')).length > 0 ? (
                                                        AVAILABLE_FIELDS.filter(f => f.category === 'EXTRAS' && f.id.startsWith('items')).map(field => renderFieldCard(field))
                                                    ) : (
                                                        <div className="col-span-full py-8 text-center text-muted-foreground text-xs italic">
                                                            Nenhum campo extra disponível para itens no momento.
                                                        </div>
                                                    )}
                                                </div>
                                            </AccordionContent>
                                        </AccordionItem>
                                    </Accordion>
                                </AccordionContent>
                            </AccordionItem>

                            {/* Grupo: Financeiro do Pedido */}
                            <AccordionItem value="pricing" className="border border-border/60 shadow-lg mp-glass-card mp-hover-lift rounded-xl overflow-hidden px-0">
                                <AccordionTrigger className="px-6 py-4 hover:bg-muted/10 shrink-0">
                                    <div className="flex items-center gap-2.5">
                                        <div className="p-1.5 bg-emerald-500/15 rounded-lg text-emerald-600 shadow-sm">
                                            <DollarSign className="h-4 w-4" />
                                        </div>
                                        <div className="text-left">
                                            <h3 className="text-sm font-bold mp-text-gradient tracking-tight">Financeiro do Pedido (Totais)</h3>
                                            <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider opacity-70">
                                                Totais e pagamentos
                                            </p>
                                        </div>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="px-6 py-6 bg-background/20 border-t border-border/40">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {AVAILABLE_FIELDS.filter(f => f.category === 'PRICING' && !f.id.startsWith('items')).map(field => renderFieldCard(field))}
                                    </div>
                                </AccordionContent>
                            </AccordionItem>

                             {/* Grupo: Extras / Empresa */}
                             <AccordionItem value="extras" className="border border-border/60 shadow-lg mp-glass-card mp-hover-lift rounded-xl overflow-hidden px-0">
                                <AccordionTrigger className="px-6 py-4 hover:bg-muted/10 shrink-0">
                                    <div className="flex items-center gap-2.5">
                                        <div className="p-1.5 bg-amber-500/15 rounded-lg text-amber-600 shadow-sm">
                                            <Tags className="h-4 w-4" />
                                        </div>
                                        <div className="text-left">
                                            <h3 className="text-sm font-bold mp-text-gradient tracking-tight">Informações Extras & Empresa</h3>
                                            <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider opacity-70">
                                                Dados da empresa e outros
                                            </p>
                                        </div>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="px-6 py-6 bg-background/20 border-t border-border/40">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {AVAILABLE_FIELDS.filter(f => (f.category === 'EXTRAS' && !f.id.startsWith('customer')) || f.id.startsWith('company')).map(field => renderFieldCard(field))}
                                    </div>
                                </AccordionContent>
                            </AccordionItem>

                        </Accordion>
                        
                        <div className="p-4 bg-amber-50 dark:bg-amber-950/20 rounded-xl border border-amber-200 dark:border-amber-900/30">
                            <div className="flex gap-3">
                                <div className="p-2 bg-amber-100 dark:bg-amber-900/40 rounded-lg text-amber-600">
                                    <Loader2 className="h-4 w-4 shrink-0" />
                                </div>
                                <div className="space-y-1">
                                    <p className="text-[11px] font-bold text-amber-800 dark:text-amber-400 uppercase tracking-wider">Dica de Performance</p>
                                    <p className="text-xs text-amber-700/80 dark:text-amber-500/80 leading-relaxed">
                                        Desativar campos que seu template N8N não utiliza reduz o tamanho da requisição e melhora a velocidade da integração. 
                                        Campos não listados aqui são enviados apenas se habilitados nas configurações globais do sistema.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
