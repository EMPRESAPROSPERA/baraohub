import { supabase } from "@/integrations/supabase/client";
import { generateWoodQuotationPDF, type WoodQuotationPDFData, type WoodQuoteItem } from "@/modules/comercial/vendas/nicho/madereira/components/WoodQuotationPDFGenerator";

// Hardcoded fallback REMOVED for security
// const DEFAULT_N8N_WEBHOOK = '...';

// Helper interface
export interface QuoteSettings {
    webhookUrl?: string;
    n8n_gen_draft_preview: boolean;
    n8n_gen_final_quote: boolean;
    n8n_gen_list_actions: boolean;
    enable_custom_items: boolean;
    include_items_in_payload: boolean;
    include_customer_in_payload: boolean;
    include_quote_details_in_payload: boolean;
    payload_fields_config: Record<string, boolean | { enabled: boolean; alias?: string }>;
}

/**
 * Fetches the full N8N settings for the company.
 */
export const getQuoteSettings = async (hubCompanyId?: string): Promise<QuoteSettings> => {
    if (!hubCompanyId) {
        console.error('[WoodQuotationN8NService] ❌ Tentativa de buscar configurações sem hubCompanyId!');
        throw new Error("Empresa não identificada para carregar configurações.");
    }

    try {
        const { data, error } = await supabase
            .from('mod_comercial_vendas_quotation_settings')
            .select('*')
            .eq('hub_company_id', hubCompanyId)
            .single();
        
        if (error) {
            console.error('[WoodQuotationN8NService] ❌ Erro ao buscar configurações no banco:', error);
            throw new Error(`Configurações não encontradas para a empresa ID: ${hubCompanyId}`);
        }

        if (data) {
            console.log('[WoodQuotationN8NService] 🛠️ Settings loaded for:', hubCompanyId, data);
            return {
                webhookUrl: data.n8n_webhook_url,
                n8n_gen_draft_preview: data.n8n_gen_draft_preview ?? true,
                n8n_gen_final_quote: data.n8n_gen_final_quote ?? true, 
                n8n_gen_list_actions: data.n8n_gen_list_actions ?? true,
                enable_custom_items: data.enable_custom_items ?? false,
                include_items_in_payload: data.include_items_in_payload ?? true,
                include_customer_in_payload: data.include_customer_in_payload ?? true,
                include_quote_details_in_payload: data.include_quote_details_in_payload ?? true,
                payload_fields_config: data.payload_fields_config || {}
            };
        }
    } catch (e: unknown) {
        console.error('[WoodQuotationN8NService] Erro crítico ao buscar configurações.', e);
        throw e;
    }
    
    // Se chegou aqui sem data e sem erro de query, algo está muito errado
    throw new Error("Falha ao resolver configurações de vendas.");
};

/**
 * Fetches the N8N configured webhook URL from the settings.
 * Throws an error if not found.
 */
const getWebhookUrl = async (hubCompanyId?: string): Promise<string> => {
    const settings = await getQuoteSettings(hubCompanyId);
    if (settings.webhookUrl) return settings.webhookUrl;
    
    // Throw error instead of using fallback
    console.error('[WoodQuotationN8NService] ❌ Webhook N8N não configurado!');
    throw new Error("Webhook N8N não configurado nas configurações da empresa.");
};

/**
 * Filters and renames the payload before sending to N8N based on company settings.
 * Supports granular selection and aliasing via payload_fields_config.
 */
const filterPayload = (payload: unknown, settings: QuoteSettings): unknown => {
    const hasGranularConfig = Object.keys(settings.payload_fields_config).length > 0;
    
    // Fallback simple if no granular config
    if (!hasGranularConfig) {
        const filtered = { ...payload };
        if (!settings.include_items_in_payload) { delete filtered.items; delete filtered.quote_items; }
        if (!settings.include_customer_in_payload) { delete filtered.customer; delete filtered.customer_name; delete filtered.customer_phone; delete filtered.customer_email; delete filtered.customer_document; delete filtered.customer_address; }
        if (!settings.include_quote_details_in_payload) { delete filtered.total_amount; delete filtered.total; delete filtered.notes; delete filtered.observations; delete filtered.payment_conditions; delete filtered.payment_terms; delete filtered.payment_method; delete filtered.valid_until; delete filtered.created_at; delete filtered.delivery_forecast; delete filtered.order_number; delete filtered.quote_number; }
        return filtered;
    }

    const config = settings.payload_fields_config;
    const result = JSON.parse(JSON.stringify(payload)); 

    const applyFieldLogic = (obj: unknown, sourceKey: string, configKey: string) => {
        if (!obj || !(sourceKey in obj)) return;

        const fieldConfig = config[configKey];
        const isEnabled = typeof fieldConfig === 'object' ? fieldConfig.enabled !== false : fieldConfig !== false;
        const alias = typeof fieldConfig === 'object' ? fieldConfig.alias : undefined;

        if (!isEnabled) {
            delete obj[sourceKey];
        } else if (alias && alias !== sourceKey) {
            obj[alias] = obj[sourceKey];
            delete obj[sourceKey];
        }
    };

    // 1. Root Level Fields
    const rootFields = ['quote_number', 'order_number', 'created_at', 'valid_until', 'delivery_forecast', 'total_amount', 'total', 'notes', 'observations', 'seller_name', 'payment_conditions', 'payment_terms', 'payment_method', 'logo_url', 'template_id'];
    rootFields.forEach(field => applyFieldLogic(result, field, field));

    // 2. Customer Nested Object
    if (result.customer) {
        const custConfig = config['customer'];
        const isCustEnabled = typeof custConfig === 'object' ? custConfig.enabled !== false : custConfig !== false;
        const custAlias = typeof custConfig === 'object' ? custConfig.alias : undefined;

        if (!isCustEnabled) {
            delete result.customer;
        } else {
            const custFields = ['name', 'document', 'phone', 'email', 'address', 'city', 'neighborhood', 'zip_code'];
            custFields.forEach(cf => applyFieldLogic(result.customer, cf, `customer.${cf}`));
            
            if (custAlias && custAlias !== 'customer') {
                 result[custAlias] = result.customer;
                 delete result.customer;
            }
        }
    }

    // 3. Items Nested Array
    const itemsKey = result.items ? 'items' : (result.quote_items ? 'quote_items' : null);
    if (itemsKey && result[itemsKey]) {
        const itemsConfig = config['items'];
        const areItemsEnabled = typeof itemsConfig === 'object' ? itemsConfig.enabled !== false : itemsConfig !== false;
        const itemsAlias = typeof itemsConfig === 'object' ? itemsConfig.alias : undefined;

        if (!areItemsEnabled) {
            delete result[itemsKey];
        } else {
            const itemFields = ['product_name', 'quantity', 'unit_price', 'price', 'total_price', 'unit', 'description', 'dof', 'dof_number', 
                'essence', 'caliber', 'category_name', 'sku', 'product_code', 'product_id', 'requested_length', 'selected_length', 'furniture_dimensions', 'furniture_finish',
                'width', 'height', 'length'];
            result[itemsKey] = result[itemsKey].map((item: unknown) => {
                const newItem = { ...item };
                itemFields.forEach(ifield => applyFieldLogic(newItem, ifield, `items.${ifield}`));
                return newItem;
            });

            if (itemsAlias && itemsAlias !== itemsKey) {
                result[itemsAlias] = result[itemsKey];
                delete result[itemsKey];
            }
        }
    }

    // 4. Company Nested Object
    if (result.company) {
        const compConfig = config['company'];
        const isCompEnabled = typeof compConfig === 'object' ? compConfig.enabled !== false : compConfig !== false;
        const compAlias = typeof compConfig === 'object' ? compConfig.alias : undefined;

        if (!isCompEnabled) {
            delete result.company;
        } else {
            const compFields = ['name', 'cnpj', 'phone', 'email', 'website'];
            compFields.forEach(cf => applyFieldLogic(result.company, cf, `company.${cf}`));

            if (compAlias && compAlias !== 'company') {
                result[compAlias] = result.company;
                delete result.company;
            }
        }
    }

    return result;
};

/**
 * Sends a request to n8n to generate the Quote PDF and returns the blob.
 * DIRECT CALL (No Proxy) - Requires n8n to handle CORS (Access-Control-Allow-Origin).
 */
export const generateRemoteQuotePDF = async (payload: unknown, hubCompanyId?: string): Promise<Blob> => {
    console.log('[WoodQuotationN8NService] 🚀 Iniciando geração de PDF FINAL via N8N (Direct)...', { quoteNumber: payload.quote_number });

    const settings = await getQuoteSettings(hubCompanyId);
    const webhookUrl = settings.webhookUrl;
    
    if (!webhookUrl) {
        throw new Error("Webhook N8N não configurado nas configurações da empresa.");
    }

    // Apply Filters
    const filteredPayload = filterPayload(payload, settings);

    try {
        const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/pdf, application/json' // Explicitly accept PDF
            },
            body: JSON.stringify({
                ...filteredPayload,
                webhookUrl: undefined, 
                method: undefined
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('[WoodQuotationN8NService] ❌ Erro no N8N:', response.status, errorText);
            throw new Error(`Erro no N8N (${response.status}): ${errorText}`);
        }

        return await response.blob();

    } catch (error) {
        console.error('[WoodQuotationN8NService] ❌ Falha na geração remota (Direct):', error);
        throw error;
    }
};

/**
 * Generates a Preview Quote PDF LOCALLY (no network, no webhook).
 * Uses the internal Madeireira template (pdf-lib) — same visual style as the
 * approved-quote PDF. This eliminates the "Failed to fetch" error for
 * non-admin users and removes the dependency on the N8N webhook for previews.
 */
export const generatePreviewQuotePDF = async (quoteData: unknown, _hubCompanyId?: string): Promise<Blob> => {
    const q = (quoteData ?? {}) as Record<string, unknown>;
    const customer = (q.customer ?? {}) as Record<string, unknown>;
    const company = (q.company ?? {}) as Record<string, unknown>;
    const payment = (q.payment ?? {}) as Record<string, unknown>;
    const rawItems = (Array.isArray(q.items) ? q.items : Array.isArray(q.quote_items) ? q.quote_items : []) as Array<Record<string, unknown>>;

    console.log('[WoodQuotationN8NService] 🧾 Gerando PREVIEW PDF localmente (sem webhook)...', {
        customer: customer.name,
        items: rawItems.length,
    });

    // Resilient number parser: numbers, "1234.56", pt-BR "1.234,56", "R$ 1.234,56".
    const toNum = (v: unknown): number => {
        if (v == null || v === '') return 0;
        if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
        let s = String(v).trim().replace(/[R$\s]/g, '');
        if (s.includes(',') && s.includes('.')) s = s.replace(/\./g, '').replace(',', '.');
        else if (s.includes(',')) s = s.replace(',', '.');
        const n = Number(s);
        return Number.isFinite(n) ? n : 0;
    };

    // First non-null/non-empty value among possible aliases.
    const pick = <T = unknown>(obj: Record<string, unknown>, keys: string[]): T | undefined => {
        for (const k of keys) {
            const v = obj[k];
            if (v !== undefined && v !== null && v !== '') return v as T;
        }
        return undefined;
    };

    // pt-BR "dd/MM/yyyy" → ISO "yyyy-MM-dd" so the template's Date parser works.
    const normalizeDate = (v: unknown): string | undefined => {
        if (v == null || v === '') return undefined;
        const s = String(v);
        const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
        return m ? `${m[3]}-${m[2]}-${m[1]}` : s;
    };

    const quote_items: WoodQuoteItem[] = rawItems.map((it) => {
        const product = (it.product ?? {}) as Record<string, unknown>;

        const quantity = toNum(pick(it, ['quantity', 'qty', 'qtd', 'quantidade']));
        const unit_price = toNum(pick(it, ['unit_price', 'price', 'preco_unitario', 'valor_unitario']));
        const total_price = toNum(pick(it, ['total_price', 'total', 'valor_total', 'subtotal'])) || quantity * unit_price;

        const length = toNum(pick(it, ['length', 'comprimento', 'C']));
        const width = toNum(pick(it, ['width', 'largura', 'L']));
        const height = toNum(pick(it, ['height', 'altura', 'espessura', 'A']));
        const volume_m3 = toNum(pick(it, ['volume_m3', 'volume', 'm3']));

        return {
            product_name: String(
                pick(it, ['product_name', 'name', 'nome', 'description', 'descricao']) ??
                pick(product, ['name', 'product_name']) ??
                '-'
            ),
            code: (pick(it, ['code', 'product_code', 'product_sku', 'sku', 'codigo']) ??
                pick(product, ['code', 'sku'])) as string | undefined,
            material: (pick(it, ['material', 'essence', 'wood_essence', 'essencia']) ??
                pick(product, ['name', 'essence', 'wood_essence'])) as string | undefined,
            length: length || undefined,
            width: width || undefined,
            height: height || undefined,
            volume_m3: volume_m3 || undefined,
            dof_number: (pick(it, ['dof_number', 'dof', 'numero_dof']) ?? null) as string | null | undefined,
            quantity,
            unit_price,
            total_price,
            unit: String(pick(it, ['unit', 'unidade', 'un']) ?? 'm³'),
            description: pick(it, ['description', 'descricao', 'observation']) as string | undefined,
        };
    });

    const total = toNum(pick(q, ['total', 'total_amount', 'valor_total', 'grand_total'])) ||
        quote_items.reduce((s, i) => s + i.total_price, 0);
    const discount = toNum(pick(q, ['discount', 'discount_amount', 'desconto'])) ||
        toNum(pick(payment, ['discount', 'desconto']));

    const data: WoodQuotationPDFData = {
        number: String(pick(q, ['quote_number', 'order_number', 'number', 'budget_number', 'numero']) ?? 'RASCUNHO'),
        created_at: normalizeDate(q.created_at) ?? new Date().toISOString(),
        valid_until: normalizeDate(pick(q, ['valid_until', 'valid_date', 'validade'])),
        delivery_forecast: normalizeDate(pick(q, ['delivery_forecast', 'delivery_date', 'previsao_entrega'])),
        seller_name: (pick(q, ['seller_name', 'vendedor']) as string | undefined) ?? 'Barão das Madeiras',
        customer_name: String(pick(customer, ['name', 'nome', 'razao_social']) ?? ''),
        customer_phone: pick(customer, ['phone', 'telefone', 'celular', 'whatsapp']) as string | undefined,
        customer_email: pick(customer, ['email', 'e_mail']) as string | undefined,
        customer_address: pick(customer, ['full_address', 'address', 'endereco', 'logradouro']) as string | undefined,
        customer_bairro: pick(customer, ['neighborhood', 'bairro']) as string | undefined,
        customer_cep: pick(customer, ['zip_code', 'cep', 'postal_code', 'cep_postal']) as string | undefined,
        customer_cidade: pick(customer, ['city', 'cidade', 'municipio', 'municipio_nome']) as string | undefined,
        customer_document: pick(customer, ['document', 'cpf_cnpj', 'cnpj', 'cpf']) as string | undefined,
        customer_reference: (pick(customer, ['reference', 'referencia']) ??
            pick(q, ['reference', 'referencia'])) as string | undefined,
        company_cnpj: pick(company, ['cnpj', 'document']) as string | undefined,
        company_name: pick(company, ['name', 'nome', 'razao_social']) as string | undefined,
        company_address: pick(company, ['address', 'endereco']) as string | undefined,
        company_phone: pick(company, ['phone', 'telefone']) as string | undefined,
        quote_items,
        total,
        discount,
        payment_terms: (pick(q, ['payment_terms', 'payment_conditions', 'payment_method', 'condicao_pagamento']) ??
            pick(payment, ['terms', 'method', 'condicao'])) as string | undefined,
        observations: (pick(q, ['observations', 'notes', 'observacoes', 'obs']) ??
            pick(payment, ['notes', 'observacoes'])) as string | undefined,
    };

    try {
        const result = await generateWoodQuotationPDF(data, 'download');
        const bytes = result instanceof Blob ? await result.arrayBuffer() : result;
        return new Blob([bytes], { type: 'application/pdf' });
    } catch (error) {
        console.error('[WoodQuotationN8NService] ❌ Falha na geração local do preview:', error);
        throw new Error('Não foi possível gerar o preview do orçamento. Tente novamente.');
    }
};

export const downloadBlob = (blob: Blob, filename: string) => {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.parentNode?.removeChild(link);
    window.URL.revokeObjectURL(url);
};
