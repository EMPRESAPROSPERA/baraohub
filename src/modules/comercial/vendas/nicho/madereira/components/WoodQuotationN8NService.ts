import { supabase } from "@/integrations/supabase/client";

const DEFAULT_N8N_WEBHOOK = 'https://webhookn8n.chatprospero.com.br/webhook/barao-orcamento';

/**
 * Fetches the N8N configured webhook URL from the settings.
 * Falls back to DEFAULT_N8N_WEBHOOK if not found.
 */
const getWebhookUrl = async (): Promise<string> => {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        const hubCompanyId = user?.user_metadata?.hub_company_id;

        if (hubCompanyId) {
             const { data } = await supabase
                .from('mod_comercial_vendas_quotation_settings')
                .select('n8n_webhook_url')
                .eq('hub_company_id', hubCompanyId)
                .single();
             
             if (data?.n8n_webhook_url) {
                 console.log('[WoodQuotationN8NService] ⚙️ Usando URL do Webhook configurada no DB:', data.n8n_webhook_url);
                 return data.n8n_webhook_url;
             }
        }
    } catch (e) {
        console.warn('[WoodQuotationN8NService] Erro ao buscar configuração de webhook, usando padrão.', e);
    }
    
    console.log('[WoodQuotationN8NService] ⚠️ Usando URL do Webhook PADRÃO (hardcoded).');
    return DEFAULT_N8N_WEBHOOK;
};

/**
 * Sends a request to n8n to generate the Quote PDF and returns the blob.
 */
export const generateRemoteQuotePDF = async (payload: any): Promise<Blob> => {
    console.log('[WoodQuotationN8NService] 🚀 Iniciando geração de PDF FINAL via N8N...', { quoteNumber: payload.quote_number });

    const webhookUrl = await getWebhookUrl();

    try {
        const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Erro n8n (${response.status}): ${errorText}`);
        }

        console.log('[WoodQuotationN8NService] ✅ Resposta recebida do N8N. Baixando Blob...');
        
        const blob = await response.blob();
        
        if (blob.type !== 'application/pdf') {
             console.warn('[WoodQuotationN8NService] ⚠️ Tipo do blob recebido não é PDF:', blob.type);
        }

        return blob;

    } catch (error) {
        console.error('[WoodQuotationN8NService] ❌ Falha na geração remota:', error);
        throw error;
    }
};

/**
 * Sends a full data payload to n8n to generate a Preview Quote PDF.
 * Does not require the quote to be saved in the database.
 */
export const generatePreviewQuotePDF = async (quoteData: any): Promise<Blob> => {
    console.log('[WoodQuotationN8NService] 🚀 Iniciando geração de PREVIEW PDF via N8N...', { customer: quoteData.customer?.name });

    const webhookUrl = await getWebhookUrl();
    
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
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Erro n8n (${response.status}): ${errorText}`);
        }

        console.log('[WoodQuotationN8NService] ✅ Preview recebido do N8N.');
        
        const blob = await response.blob();
        if (blob.type !== 'application/pdf') {
             console.warn('[WoodQuotationN8NService] ⚠️ Tipo do blob recebido não é PDF:', blob.type);
        }
        return blob;

    } catch (error) {
        console.error('[WoodQuotationN8NService] ❌ Falha na geração de preview:', error);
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
