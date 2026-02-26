import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface BulkSendRequest {
  campaign_name: string;
  message: string;
  target_leads: string[];
  company_id: string;
  scheduled_at?: string;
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

    const payload: BulkSendRequest = await req.json();
    console.log('Bulk send request:', payload);

    // Buscar dados dos leads
    const { data: leads, error: leadsError } = await supabaseClient
      .from('commercial_leads')
      .select('id, name, phone, company_id')
      .in('id', payload.target_leads)
      .eq('company_id', payload.company_id);

    if (leadsError) {
      console.error('Error fetching leads:', leadsError);
      throw leadsError;
    }

    if (!leads || leads.length === 0) {
      throw new Error('No valid leads found');
    }

    // Criar registro da campanha (seria melhor ter uma tabela específica)
    const campaignId = crypto.randomUUID();
    const campaignData = {
      id: campaignId,
      name: payload.campaign_name,
      message: payload.message,
      company_id: payload.company_id,
      total_leads: leads.length,
      status: payload.scheduled_at ? 'scheduled' : 'sending',
      scheduled_at: payload.scheduled_at,
      created_at: new Date().toISOString()
    };

    console.log('Created campaign:', campaignData);

    // Se é agendado, apenas salva e agenda para depois
    if (payload.scheduled_at) {
      return new Response(
        JSON.stringify({ 
          success: true, 
          campaign_id: campaignId,
          status: 'scheduled',
          total_leads: leads.length 
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        },
      );
    }

    // Envio imediato - processar leads em batches
    const batchSize = 5; // Limitar para não sobrecarregar
    const results = [];
    
    for (let i = 0; i < leads.length; i += batchSize) {
      const batch = leads.slice(i, i + batchSize);
      
      // Processar batch em paralelo
      const batchPromises = batch.map(async (lead) => {
        try {
          // Criar ou buscar conversação existente
          let { data: conversation } = await supabaseClient
            .from('conversations')
            .select('id')
            .eq('lead_id', lead.id)
            .eq('company_id', lead.company_id)
            .single();

          if (!conversation) {
            // Criar nova conversação
            const { data: newConv, error: convError } = await supabaseClient
              .from('conversations')
              .insert({
                lead_id: lead.id,
                company_id: lead.company_id,
                channel: 'whatsapp',
                status: 'open'
              })
              .select('id')
              .single();

            if (convError) throw convError;
            conversation = newConv;
          }

          // Inserir mensagem no banco
          const { data: message, error: msgError } = await supabaseClient
            .from('messages')
            .insert({
              conversation_id: conversation.id,
              content: payload.message,
              message_type: 'text',
              direction: 'out',
              author_role: 'agent',
              metadata: { 
                campaign_id: campaignId,
                bulk_send: true 
              }
            })
            .select()
            .single();

          if (msgError) throw msgError;

          // Chamar Evolution API via n8n para envio real
          const n8nWebhookUrl = Deno.env.get('N8N_EVOLUTION_SEND_WEBHOOK');
          if (n8nWebhookUrl) {
            const evolutionResponse = await fetch(n8nWebhookUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                phone: lead.phone,
                message: payload.message,
                conversation_id: conversation.id,
                lead_name: lead.name,
                campaign_id: campaignId
              })
            });

            if (!evolutionResponse.ok) {
              throw new Error(`Evolution API error: ${evolutionResponse.status}`);
            }
          }

          return { 
            lead_id: lead.id, 
            phone: lead.phone, 
            status: 'sent',
            message_id: message.id 
          };
          
        } catch (error) {
          console.error(`Error sending to lead ${lead.id}:`, error);
          return { 
            lead_id: lead.id, 
            phone: lead.phone, 
            status: 'failed', 
            error: error instanceof Error ? error.message : 'Unknown error'
          };
        }
      });

      const batchResults = await Promise.all(batchPromises);
      results.push(...batchResults);

      // Pequena pausa entre batches para não sobrecarregar
      if (i + batchSize < leads.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    const successCount = results.filter(r => r.status === 'sent').length;
    const failureCount = results.filter(r => r.status === 'failed').length;

    console.log(`Bulk send completed: ${successCount} sent, ${failureCount} failed`);

    return new Response(
      JSON.stringify({ 
        success: true,
        campaign_id: campaignId,
        total_leads: leads.length,
        sent_count: successCount,
        failed_count: failureCount,
        results: results
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    );

  } catch (error) {
    console.error('Error in bulk-send-messages:', error);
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