import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { conversation_id, from, to, message, direction, message_type = 'text' } = await req.json();

    console.log('Webhook received:', { conversation_id, from, to, message, direction, message_type });

    // Se for mensagem de entrada (WhatsApp -> Sistema)
    if (direction === 'in') {
      // Buscar ou criar lead
      let lead;
      const { data: existingLead } = await supabase
        .from('commercial_leads')
        .select('*')
        .eq('phone', from)
        .single();

      if (existingLead) {
        lead = existingLead;
      } else {
        // Criar novo lead
        const { data: newLead, error: leadError } = await supabase
          .from('commercial_leads')
          .insert({
            phone: from,
            source: 'whatsapp',
            stage: 'lead'
          })
          .select()
          .single();

        if (leadError) {
          console.error('Error creating lead:', leadError);
          throw leadError;
        }
        lead = newLead;
      }

      // Buscar ou criar conversa
      let conversation;
      const { data: existingConversation } = await supabase
        .from('conversations')
        .select('*')
        .eq('lead_id', lead.id)
        .eq('status', 'open')
        .single();

      if (existingConversation) {
        conversation = existingConversation;
      } else {
        // Criar nova conversa
        const { data: newConversation, error: convError } = await supabase
          .from('conversations')
          .insert({
            lead_id: lead.id,
            company_id: lead.company_id,
            instance_id: to,
            channel: 'whatsapp',
            status: 'open'
          })
          .select()
          .single();

        if (convError) {
          console.error('Error creating conversation:', convError);
          throw convError;
        }
        conversation = newConversation;
      }

      // Gravar mensagem
      const { error: messageError } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversation.id,
          direction: 'in',
          content: message,
          message_type,
          author_role: 'customer'
        });

      if (messageError) {
        console.error('Error saving message:', messageError);
        throw messageError;
      }

      // Atualizar última mensagem da conversa
      await supabase
        .from('conversations')
        .update({ last_message_at: new Date().toISOString() })
        .eq('id', conversation.id);

      // Atualizar último contato do lead
      await supabase
        .from('commercial_leads')
        .update({ last_contact_at: new Date().toISOString() })
        .eq('id', lead.id);

      console.log('Message processed successfully');

      // Aqui você pode adicionar lógica de IA para resposta automática
      // Exemplo: chamar OpenAI API para gerar resposta
      
      return new Response(JSON.stringify({ 
        success: true, 
        lead_id: lead.id,
        conversation_id: conversation.id 
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Se for mensagem de saída (Sistema -> WhatsApp)
    if (direction === 'out') {
      // Buscar conversa
      const { data: conversation } = await supabase
        .from('conversations')
        .select(`
          *,
          commercial_leads (*)
        `)
        .eq('id', conversation_id)
        .single();

      if (!conversation) {
        throw new Error('Conversation not found');
      }

      // Aqui você chamaria a Evolution API para enviar a mensagem
      // Exemplo de chamada para Evolution API:
      /*
      const evolutionResponse = await fetch('https://your-evolution-api.com/message/sendText', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer YOUR_EVOLUTION_TOKEN'
        },
        body: JSON.stringify({
          number: conversation.commercial_leads.phone,
          text: message
        })
      });
      */

      // Por enquanto, apenas simular o envio
      console.log('Sending message via Evolution API:', {
        to: conversation.commercial_leads.phone,
        message
      });

      // Gravar mensagem no banco
      const { error: messageError } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversation_id,
          direction: 'out',
          content: message,
          message_type,
          author_role: 'agent'
        });

      if (messageError) {
        console.error('Error saving outbound message:', messageError);
        throw messageError;
      }

      // Atualizar primeira resposta se for a primeira
      if (!conversation.first_response_at) {
        await supabase
          .from('conversations')
          .update({ 
            first_response_at: new Date().toISOString(),
            last_message_at: new Date().toISOString()
          })
          .eq('id', conversation_id);
      } else {
        await supabase
          .from('conversations')
          .update({ last_message_at: new Date().toISOString() })
          .eq('id', conversation_id);
      }

      return new Response(JSON.stringify({ 
        success: true,
        message: 'Message sent successfully'
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    throw new Error('Invalid direction');

  } catch (error) {
    console.error('Error in n8n webhook:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'Unknown error'
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});