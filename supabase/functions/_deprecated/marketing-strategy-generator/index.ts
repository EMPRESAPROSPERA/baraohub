import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { objective, budget, product_info, duration, target_audience } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY não configurada');
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { data: { user } } = await supabaseClient.auth.getUser(
      req.headers.get('Authorization')?.replace('Bearer ', '') ?? ''
    );

    if (!user) throw new Error('Usuário não autenticado');

    const { data: profile } = await supabaseClient
      .from('profiles')
      .select('company_id')
      .eq('user_id', user.id)
      .single();

    if (!profile) throw new Error('Perfil não encontrado');

    console.log('Gerando estratégia com IA...');

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          {
            role: 'system',
            content: 'Você é um especialista em marketing digital e estratégia de campanhas. Crie estratégias detalhadas, práticas e baseadas em dados reais do mercado.'
          },
          {
            role: 'user',
            content: `Crie uma estratégia de marketing completa para:
            
Objetivo: ${objective}
Orçamento: R$ ${budget}
Produto/Serviço: ${product_info}
Duração: ${duration} dias
Público-Alvo: ${target_audience || 'Não especificado'}

Retorne uma estratégia em formato JSON com:
- recommended_channels: array de canais (Meta Ads, Google Ads, Instagram, TikTok, etc)
- audience_insights: insights sobre o público
- budget_allocation: sugestão de distribuição de orçamento por canal
- content_strategy: tipos de conteúdo recomendados
- kpis: principais métricas a acompanhar
- next_steps: array de próximos passos práticos`
          }
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`Erro na API: ${response.status}`);
    }

    const data = await response.json();
    const aiResponse = data.choices[0].message.content;
    
    // Tentar extrair JSON da resposta
    let strategyContent;
    try {
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      strategyContent = jsonMatch ? JSON.parse(jsonMatch[0]) : { full_response: aiResponse };
    } catch {
      strategyContent = { full_response: aiResponse };
    }

    // Salvar estratégia no Supabase
    const { data: savedStrategy, error } = await supabaseClient
      .from('marketing_strategies')
      .insert({
        company_id: profile.company_id,
        user_id: user.id,
        objective,
        budget,
        product_info,
        duration,
        target_audience,
        strategy_content: strategyContent
      })
      .select()
      .single();

    if (error) {
      console.error('Erro ao salvar estratégia:', error);
      throw error;
    }

    return new Response(
      JSON.stringify({ strategy: savedStrategy }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Erro:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});