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
    const { search_term } = await req.json();
    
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

    console.log('Garimpando conteúdo com IA para:', search_term);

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
            content: 'Você é um especialista em marketing digital e análise de tendências. Identifique formatos de conteúdo viral e estratégias de alta performance.'
          },
          {
            role: 'user',
            content: `Analise tendências de marketing digital para o nicho: "${search_term}"

Retorne 3 exemplos de conteúdos/estratégias de sucesso em formato JSON:
- platform: plataforma (Instagram, TikTok, Meta Ads, Google Ads)
- type: tipo de conteúdo (Reels, Stories, Carrossel, Vídeo Curto, Anúncio)
- description: descrição do conteúdo
- performance: métrica principal (ex: "2.3M visualizações", "ROAS 4.5x")
- engagement: taxa de engajamento (ex: "15.2% CTR")
- hook: gancho/copy usado
- why_works: explicação de 1-2 linhas de por que funciona
- reference_url: URL de exemplo/referência da plataforma onde esse tipo de conteúdo seria encontrado (use URLs reais de exemplo como instagram.com/reel/exemplo, tiktok.com/@usuario/video/123, etc)

Retorne apenas o array JSON com os 3 resultados.`
          }
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`Erro na API: ${response.status}`);
    }

    const data = await response.json();
    const aiResponse = data.choices[0].message.content;
    
    let results;
    try {
      const jsonMatch = aiResponse.match(/\[[\s\S]*\]/);
      results = jsonMatch ? JSON.parse(jsonMatch[0]) : [];
    } catch {
      console.error('Erro ao parsear resposta da IA');
      results = [];
    }

    // Salvar resultados no Supabase
    const { data: savedResult, error } = await supabaseClient
      .from('content_mining_results')
      .insert({
        company_id: profile.company_id,
        user_id: user.id,
        search_term,
        results
      })
      .select()
      .single();

    if (error) {
      console.error('Erro ao salvar:', error);
    }

    return new Response(
      JSON.stringify({ results }),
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
