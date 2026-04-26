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
    const { objective, budget, product_info, duration, target_audience, company_id: bodyCompanyId } = await req.json();
    
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { data: { user } } = await supabaseClient.auth.getUser(
      req.headers.get('Authorization')?.replace('Bearer ', '') ?? ''
    );

    if (!user) throw new Error('Usuário não autenticado');

    let company_id = bodyCompanyId;

    if (company_id) {
      // Verificar se o usuário tem acesso a essa empresa
      const { data: userCompany } = await supabaseClient
        .from('vw_core_user_companies')
        .select('company_id')
        .eq('user_id', user.id)
        .eq('company_id', company_id)
        .maybeSingle();

      if (!userCompany) throw new Error('Usuário não tem acesso a esta empresa');
    } else {
      // Fallback: buscar primeira empresa do usuário
      const { data: fallbackCompany } = await supabaseClient
        .from('vw_core_user_companies')
        .select('company_id')
        .eq('user_id', user.id)
        .limit(1)
        .maybeSingle();

      if (!fallbackCompany) throw new Error('Usuário não possui nenhuma empresa associada');
      company_id = fallbackCompany.company_id;
      console.log(`Fallback: usando company_id ${company_id} do usuário ${user.id}`);
    }

    const { data: config, error: configError } = await supabaseClient
      .from('vw_ai_prompts')
      .select('*')
      .eq('feature_code', 'marketing-strategy')
      .eq('prompt_is_active', true)
      .eq('provider_is_active', true)
      .single();

    if (configError || !config) {
      throw new Error('Configuração de inteligência artificial desativada ou não encontrada para a feature "marketing-strategy". Vá para o painel de Gerenciamento de IA e configure.');
    }

    const apiKey = config.api_key || Deno.env.get('LOVABLE_API_KEY') || Deno.env.get('OPENAI_API_KEY');
    if (!apiKey) {
      throw new Error(`A API Key do provedor ${config.provider_name} não foi encontrada. Configure-a no Gerenciador de Inteligência Artificial.`);
    }

    console.log(`Gerando estratégia com IA usando provedor: ${config.provider_name} (Modelo: ${config.model_name})...`);

    const authHeader = config.auth_header_format.replace('{key}', apiKey);

    // Substituição de variáveis no template do usuário
    let finalUserPrompt = config.user_prompt_template;
    finalUserPrompt = finalUserPrompt.replace('{{objective}}', objective || '');
    finalUserPrompt = finalUserPrompt.replace('{{budget}}', budget || '');
    finalUserPrompt = finalUserPrompt.replace('{{product_info}}', product_info || '');
    finalUserPrompt = finalUserPrompt.replace('{{duration}}', duration || '');
    finalUserPrompt = finalUserPrompt.replace('{{target_audience}}', target_audience || 'Não especificado');

    // Adaptador de payload (OpenAI / Lovable / genérico)
    // Se no futuro a model Nano Banana usar endpoint diferenciado (tipo v2 ao invez de openai compat), adicionamos condicional pelo config.provider_code
    const payload = {
      model: config.model_name,
      temperature: config.temperature,
      messages: [
        {
          role: 'system',
          content: config.system_prompt
        },
        {
          role: 'user',
          content: finalUserPrompt
        }
      ],
    };

    const response = await fetch(config.base_url, {
      method: 'POST',
      headers: {
        'Authorization': authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const respError = await response.text();
      console.error('Resposta erro da API:', respError);
      throw new Error(`Erro na API (${response.status}): ${respError}`);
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

    // Tentar salvar estratégia no Supabase
    let savedStrategy = null;
    try {
      const { data: saved, error } = await supabaseClient
        .from('vw_mod_marketing_strategies')
        .insert({
          company_id: company_id,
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

      if (!error && saved) {
        savedStrategy = saved;
      } else {
        console.warn('Não foi possível salvar estratégia no banco (view pode não existir):', error?.message);
      }
    } catch (saveErr) {
      console.warn('Erro ao salvar estratégia:', saveErr);
    }

    // Retornar estratégia mesmo se não foi salva no banco
    const strategyResponse = savedStrategy || {
      id: null,
      objective,
      budget,
      product_info,
      duration,
      target_audience,
      strategy_content: strategyContent,
      created_at: new Date().toISOString()
    };

    return new Response(
      JSON.stringify({ strategy: strategyResponse }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Erro na Edge Function:', error);
    const message = error instanceof Error ? error.message : String(error);
    return new Response(
      JSON.stringify({ error: message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
