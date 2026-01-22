import { supabase } from "@/integrations/supabase/client";

// Hardcoded fallback REMOVED for security
// const DEFAULT_N8N_WEBHOOK = '...';

// Helper interface
export interface QuoteSettings {
    webhookUrl?: string;
    n8n_gen_draft_preview: boolean;
    n8n_gen_final_quote: boolean;
    n8n_gen_list_actions: boolean;
    enable_custom_items: boolean;
}

/**
 * Fetches the full N8N settings for the company.
 */
export const getQuoteSettings = async (hubCompanyId?: string): Promise<QuoteSettings> => {
    // Default fallback
    const defaults: QuoteSettings = {
        n8n_gen_draft_preview: true,
        n8n_gen_final_quote: true,
        n8n_gen_list_actions: true,
        enable_custom_items: false
    };

    try {
        let finalHubCompanyId = hubCompanyId;

        if (!finalHubCompanyId) {
            const { data: { user } } = await supabase.auth.getUser();
            finalHubCompanyId = user?.user_metadata?.hub_company_id;
        }

        if (finalHubCompanyId) {
             const { data } = await supabase
                .from('mod_comercial_vendas_quotation_settings')
                .select('*')
                .eq('hub_company_id', finalHubCompanyId)
                .single();
             
             if (data) {
                 console.log('[WoodQuotationN8NService] 🛠️ Settings loaded for:', finalHubCompanyId, data);
                 return {
                     webhookUrl: data.n8n_webhook_url,
                     n8n_gen_draft_preview: data.n8n_gen_draft_preview ?? true,
                     n8n_gen_final_quote: data.n8n_gen_final_quote ?? true, // Default to N8N for consistency if null
                     n8n_gen_list_actions: data.n8n_gen_list_actions ?? true,
                     enable_custom_items: data.enable_custom_items ?? false
                 };
             } else {
                 console.warn('[WoodQuotationN8NService] ⚠️ No settings found for:', finalHubCompanyId);
             }
        }
    } catch (e) {
        console.warn('[WoodQuotationN8NService] Erro ao buscar configurações.', e);
    }
    return defaults;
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
 * Sends a request to n8n to generate the Quote PDF and returns the blob.
 * DIRECT CALL (No Proxy) - Requires n8n to handle CORS (Access-Control-Allow-Origin).
 */
export const generateRemoteQuotePDF = async (payload: any, hubCompanyId?: string): Promise<Blob> => {
    console.log('[WoodQuotationN8NService] 🚀 Iniciando geração de PDF FINAL via N8N (Direct)...', { quoteNumber: payload.quote_number });

    const webhookUrl = await getWebhookUrl(hubCompanyId);

    try {
        const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/pdf, application/json' // Explicitly accept PDF
            },
            body: JSON.stringify({
                ...payload,
                webhookUrl: undefined, // specific cleanup if needed, but safe to send
                method: undefined
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('[WoodQuotationN8NService] ❌ Erro no N8N:', response.status, errorText);
            throw new Error(`Erro no N8N (${response.status}): ${errorText}`);
        }

        // Return blob directly from response
        const blob = await response.blob();
        
        if (blob.size < 100 && blob.type.includes('application/json')) {
             // Suspiciously small, might be a JSON error despite 200 OK?
             // Unlikely for n8n binary response but good sanity check if debugging
             console.warn('[WoodQuotationN8NService] ⚠️ Blob pequeno ou JSON recebido ao invés de PDF.');
        }

        return blob;

    } catch (error) {
        console.error('[WoodQuotationN8NService] ❌ Falha na geração remota (Direct):', error);
        throw error;
    }
};

/**
 * Sends a full data payload to n8n to generate a Preview Quote PDF.
 * DIRECT CALL (No Proxy).
 */
export const generatePreviewQuotePDF = async (quoteData: any, hubCompanyId?: string): Promise<Blob> => {
    console.log('[WoodQuotationN8NService] 🚀 Iniciando geração de PREVIEW PDF via N8N (Direct)...', { customer: quoteData.customer?.name });

    const webhookUrl = await getWebhookUrl(hubCompanyId);
    
    // Ensure is_preview is true
    const payload = {
        ...quoteData,
        is_preview: true
    };

    try {
        const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/pdf, application/json'
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('[WoodQuotationN8NService] ❌ Erro no N8N (Preview):', response.status, errorText);
            throw new Error(`Erro no N8N Preview (${response.status}): ${errorText}`);
        }

        return await response.blob();

    } catch (error) {
        console.error('[WoodQuotationN8NService] ❌ Falha na geração de preview (Direct):', error);
        throw error;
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
