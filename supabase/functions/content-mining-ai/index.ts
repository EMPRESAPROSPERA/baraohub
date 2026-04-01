import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';
import { z } from 'https://esm.sh/zod@3.25.76';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const requestSchema = z.object({
  search_term: z.string().trim().min(1, 'Informe um termo para o garimpo'),
  company_id: z.string().uuid('company_id inválido'),
});

const getErrorMessage = (error: unknown) => {
  if (error instanceof Error) return error.message;

  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message;
  }

  return 'Erro interno inesperado';
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const parsedBody = requestSchema.safeParse(await req.json());

    if (!parsedBody.success) {
      const validationMessage = parsedBody.error.issues.map((issue) => issue.message).join(', ');

      return new Response(
        JSON.stringify({ error: validationMessage }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    const { search_term, company_id } = parsedBody.data;

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { data: { user } } = await supabaseClient.auth.getUser(
      req.headers.get('Authorization')?.replace('Bearer ', '') ?? ''
    );

    if (!user) throw new Error('Usuário não autenticado');

    const { data: userCompany, error: userCompanyError } = await supabaseClient
      .from('vw_core_user_companies')
      .select('company_id')
      .eq('user_id', user.id)
      .eq('company_id', company_id)
      .maybeSingle();

    if (userCompanyError) throw userCompanyError;
    if (!userCompany) throw new Error('Usuário não tem acesso a esta empresa');

    // Fetch config
    const { data: config, error: configError } = await supabaseClient
      .from('vw_ai_prompts')
      .select('*')
      .eq('feature_code', 'marketing-mining')
      .eq('prompt_is_active', true)
      .eq('provider_is_active', true)
      .single();

    if (configError || !config) {
      throw new Error('Configuração de IA desativada ou não encontrada para "marketing-mining". Configure no painel.');
    }

    const apiKey = config.api_key || Deno.env.get('LOVABLE_API_KEY') || Deno.env.get('OPENAI_API_KEY');
    if (!apiKey) throw new Error('API Key do provedor não encontrada.');

    const authHeader = config.auth_header_format.replace('{key}', apiKey);

    console.log('Garimpando conteúdo com IA para:', search_term);

    // User prompt merging
    let finalUserPrompt = config.user_prompt_template;
    const contentToReplace = `Analise tendências de marketing digital para o nicho: "${search_term}"\n\nRetorne 3 exemplos de conteúdos/estratégias de sucesso em formato JSON:\n- platform: plataforma (Instagram, TikTok, Meta Ads, Google Ads)\n- type: tipo de conteúdo (Reels, Stories, Carrossel, Vídeo Curto, Anúncio)\n- description: descrição do conteúdo\n- performance: métrica principal (ex: "2.3M visualizações", "ROAS 4.5x")\n- engagement: taxa de engajamento (ex: "15.2% CTR")\n- hook: gancho/copy usado\n- why_works: explicação de 1-2 linhas de por que funciona\n- reference_url: URL de exemplo/referência da plataforma\n\nRetorne apenas o array JSON com os 3 resultados.`;
    
    if (finalUserPrompt.includes('{{content}}')) {
       finalUserPrompt = finalUserPrompt.replace('{{content}}', contentToReplace);
    } else {
       finalUserPrompt += `\n\n${contentToReplace}`;
    }

    const payload = {
      model: config.model_name,
      temperature: parseFloat(config.temperature?.toString() ?? "0.7"),
      messages: [
        { role: 'system', content: config.system_prompt },
        { role: 'user', content: finalUserPrompt }
      ]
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
        const errorText = await response.text();
        console.error(`Erro na API (${response.status}):`, errorText);
        throw new Error(`Erro na API de IA: ${response.status}`);
    }

    const data = await response.json();
    const aiResponse = data.choices[0].message.content;
    
    let results;
    try {
      const jsonMatch = aiResponse.match(/\[[\s\S]*\]/);
      results = jsonMatch ? JSON.parse(jsonMatch[0]) : [];
    } catch {
      results = [];
    }

    let persistenceWarning: string | null = null;

    try {
      const { error: saveError } = await supabaseClient
        .from('vw_mod_marketing_content_mining')
        .insert({
          company_id,
          user_id: user.id,
          search_term,
          results
        })
        .select()
        .single();

      if (saveError) {
        persistenceWarning = getErrorMessage(saveError);
        console.warn('Aviso ao salvar registro de mineração no BD:', saveError);
      }
    } catch (saveError) {
      persistenceWarning = getErrorMessage(saveError);
      console.warn('Aviso ao persistir mineração:', saveError);
    }

    return new Response(
      JSON.stringify({ results, persistence_warning: persistenceWarning }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    const errorMessage = getErrorMessage(error);

    console.error('Erro na Edge Function:', error);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
