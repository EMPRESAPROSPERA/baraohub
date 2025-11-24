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
    const { hook } = await req.json();
    
    if (!hook) {
      throw new Error('Hook não fornecido');
    }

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
      .select('company_id, hub_company_id')
      .eq('user_id', user.id)
      .single();

    if (!profile) throw new Error('Perfil não encontrado');

    // Buscar informações da empresa para personalizar
    const { data: companyData } = await supabaseClient
      .from('core_companies')
      .select('name, segment, description')
      .eq('id', profile.hub_company_id)
      .single();

    const companyContext = companyData 
      ? `Empresa: ${companyData.name}, Segmento: ${companyData.segment || 'não especificado'}, Descrição: ${companyData.description || 'não especificada'}`
      : 'Contexto da empresa não disponível';

    console.log('Adaptando hook para empresa:', companyContext);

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
            content: 'Você é um especialista em copywriting e marketing digital. Adapte hooks de conteúdo para negócios específicos mantendo a essência do que funciona.'
          },
          {
            role: 'user',
            content: `Adapte o seguinte hook para o contexto do negócio abaixo.

HOOK ORIGINAL:
"${hook}"

CONTEXTO DO NEGÓCIO:
${companyContext}

INSTRUÇÕES:
- Mantenha a estrutura e o padrão que funciona do hook original
- Adapte palavras-chave, produtos/serviços e tom de voz para o segmento da empresa
- Se o contexto da empresa não for claro, faça adaptações genéricas mas que melhorem o hook original
- Retorne APENAS o hook adaptado, sem explicações ou formatação extra
- Máximo de 2-3 linhas`
          }
        ],
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('Erro na API:', response.status, errorData);
      throw new Error(`Erro na API de IA: ${response.status}`);
    }

    const data = await response.json();
    const adaptedHook = data.choices[0].message.content.trim();

    console.log('Hook adaptado com sucesso');

    return new Response(
      JSON.stringify({ adapted_hook: adaptedHook }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Erro ao adaptar hook:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
