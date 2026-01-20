import { supabase } from "@/integrations/supabase/client";

const DEFAULT_N8N_WEBHOOK = 'https://webhookn8n.chatprospero.com.br/webhook/barao-orcamento';

/**
 * Sends a request to n8n to generate the Quote PDF and returns the blob.
 */
export const generateRemoteQuotePDF = async (payload: any): Promise<Blob> => {
    console.log('[WoodQuotationN8NService] 🚀 Iniciando geração de PDF FINAL via N8N...', { quoteNumber: payload.quote_number });

    const webhookUrl = DEFAULT_N8N_WEBHOOK;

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

    const webhookUrl = DEFAULT_N8N_WEBHOOK;

    // Wrap the data in the structure expected by N8N (based on user provided payload example)
    // The user example had "body" inside an array, but typically N8N webhooks receive the body directly.
    // However, the user said "what was sent before was like this: [ { body: ... } ]".
    // That structure looks like the internal N8N execution log.
    // Usually, we just send the JSON object that becomes "body".
    // I will send the quoteData object directly, adding the is_preview flag.
    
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
