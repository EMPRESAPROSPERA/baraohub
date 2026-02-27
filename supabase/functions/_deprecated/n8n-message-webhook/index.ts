import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface MessagePayload {
  conversation_id: string;
  content: string;
  message_type: 'text' | 'audio' | 'image' | 'document';
  direction: 'inbound' | 'outbound';
  phone_number?: string;
  lead_name?: string;
  media_url?: string;
  audio_transcription?: string;
  metadata?: Record<string, unknown>;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    );

    const payload: MessagePayload = await req.json();
    console.log('Received message payload:', payload);

    // Buscar ou criar conversação
    let { data: conversation } = await supabaseClient
      .from('conversations')
      .select('*')
      .eq('id', payload.conversation_id)
      .single();

    if (!conversation) {
      // Criar nova conversação se não existir
      const { data: newConversation, error: convError } = await supabaseClient
        .from('conversations')
        .insert({
          id: payload.conversation_id,
          lead_id: payload.conversation_id, // Usar como referência temporária
          channel: 'whatsapp',
          status: 'open',
          company_id: req.headers.get('company-id') || '',
        })
        .select()
        .single();

      if (convError) {
        console.error('Error creating conversation:', convError);
        throw convError;
      }
      conversation = newConversation;
    }

    // Processar mensagem baseada no tipo
    let processedContent = payload.content;
    let messageMetadata = payload.metadata || {};

    switch (payload.message_type) {
      case 'audio':
        // Para áudio, incluir transcrição se disponível
        if (payload.audio_transcription) {
          processedContent = payload.audio_transcription;
          messageMetadata = {
            ...messageMetadata,
            original_audio_url: payload.media_url,
            transcribed: true
          };
        }
        break;
        
      case 'image':
        // Para imagem, manter URL da mídia
        processedContent = payload.content || '[Imagem enviada]';
        messageMetadata = {
          ...messageMetadata,
          image_url: payload.media_url,
          image_caption: payload.content
        };
        break;
        
      case 'document':
        // Para documento, incluir informações do arquivo
        processedContent = payload.content || '[Documento enviado]';
        messageMetadata = {
          ...messageMetadata,
          document_url: payload.media_url,
          document_name: payload.content
        };
        break;
    }

    // Inserir mensagem na base de dados
    const { data: message, error: messageError } = await supabaseClient
      .from('messages')
      .insert({
        conversation_id: payload.conversation_id,
        content: processedContent,
        message_type: payload.message_type,
        direction: payload.direction,
        author_role: payload.direction === 'inbound' ? 'customer' : 'agent',
        metadata: messageMetadata
      })
      .select()
      .single();

    if (messageError) {
      console.error('Error inserting message:', messageError);
      throw messageError;
    }

    // Atualizar última mensagem da conversação
    await supabaseClient
      .from('conversations')
      .update({ 
        last_message_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', payload.conversation_id);

    // Trigger para automações baseadas no tipo de mensagem
    if (payload.direction === 'inbound') {
      // Enviar para n8n para processamento adicional
      const n8nWebhookUrl = Deno.env.get('N8N_WEBHOOK_URL');
      if (n8nWebhookUrl) {
        try {
          await fetch(n8nWebhookUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              event: 'message_received',
              message_type: payload.message_type,
              conversation_id: payload.conversation_id,
              content: processedContent,
              phone_number: payload.phone_number,
              lead_name: payload.lead_name,
              metadata: messageMetadata,
              timestamp: new Date().toISOString()
            }),
          });
        } catch (n8nError) {
          console.error('Error sending to n8n:', n8nError);
          // Não falhar a operação principal se n8n falhar
        }
      }

      // Auto-resposta baseada no tipo de mídia
      if (payload.message_type === 'audio') {
        // Resposta automática para áudio
        await supabaseClient
          .from('messages')
          .insert({
            conversation_id: payload.conversation_id,
            content: 'Recebemos seu áudio! Nossa equipe irá analisar e responder em breve.',
            message_type: 'text',
            direction: 'outbound',
            author_role: 'bot',
            metadata: { auto_response: true, trigger: 'audio_received' }
          });
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message_id: message.id,
        processed_type: payload.message_type 
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    );

  } catch (error) {
    console.error('Error in n8n-message-webhook:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error occurred' 
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      },
    );
  }
});