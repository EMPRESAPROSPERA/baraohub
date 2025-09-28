import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SendMessageRequest {
  conversation_id: string;
  phone: string;
  message: string;
  lead_name?: string;
  campaign_id?: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    const payload: SendMessageRequest = await req.json();
    console.log('Send message request:', payload);

    // Buscar configurações da Evolution API (seria melhor ter uma tabela para isso)
    const evolutionApiUrl = Deno.env.get('EVOLUTION_API_URL');
    const evolutionApiKey = Deno.env.get('EVOLUTION_API_KEY');
    const evolutionInstance = Deno.env.get('EVOLUTION_INSTANCE_NAME');

    if (!evolutionApiUrl || !evolutionApiKey || !evolutionInstance) {
      throw new Error('Evolution API configuration missing');
    }

    // Formatar número (remover caracteres especiais)
    const cleanPhone = payload.phone.replace(/\D/g, '');
    const formattedPhone = cleanPhone.includes('@') ? cleanPhone : `${cleanPhone}@s.whatsapp.net`;

    // Payload para Evolution API
    const evolutionPayload = {
      number: formattedPhone,
      textMessage: {
        text: payload.message
      }
    };

    console.log('Sending to Evolution API:', evolutionPayload);

    // Enviar mensagem via Evolution API
    const evolutionResponse = await fetch(`${evolutionApiUrl}/message/sendText/${evolutionInstance}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': evolutionApiKey
      },
      body: JSON.stringify(evolutionPayload)
    });

    const evolutionResult = await evolutionResponse.json();
    console.log('Evolution API response:', evolutionResult);

    if (!evolutionResponse.ok) {
      throw new Error(`Evolution API error: ${evolutionResult.message || evolutionResponse.status}`);
    }

    // Atualizar mensagem no banco com ID da Evolution (se disponível)
    if (evolutionResult.key?.id) {
      await supabaseClient
        .from('messages')
        .update({ 
          metadata: { 
            evolution_message_id: evolutionResult.key.id,
            evolution_response: evolutionResult 
          } 
        })
        .eq('conversation_id', payload.conversation_id)
        .eq('direction', 'out')
        .order('created_at', { ascending: false })
        .limit(1);
    }

    // Atualizar última mensagem da conversação
    await supabaseClient
      .from('conversations')
      .update({ 
        last_message_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', payload.conversation_id);

    return new Response(
      JSON.stringify({ 
        success: true,
        evolution_message_id: evolutionResult.key?.id,
        message: 'Message sent successfully'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    );

  } catch (error) {
    console.error('Error in evolution-send-message:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        success: false 
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      },
    );
  }
});