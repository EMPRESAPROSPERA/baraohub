import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const getErrorMessage = (error: unknown) => {
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && error !== null && 'message' in error && typeof (error as { message: unknown }).message === 'string') return (error as { message: string }).message;
  return 'Erro interno inesperado';
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { copy_type, objective, product_info, company_id } = await req.json();

    if (!company_id) throw new Error('company_id é obrigatório');

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { data: { user } } = await supabaseClient.auth.getUser(
      req.headers.get('Authorization')?.replace('Bearer ', '') ?? ''
    );

    if (!user) throw new Error('Usuário não autenticado');

    const { data: userCompany } = await supabaseClient
      .from('vw_core_user_companies')
      .select('company_id')
      .eq('user_id', user.id)
      .eq('company_id', company_id)
      .maybeSingle();

    if (!userCompany) throw new Error('Usuário não tem acesso a esta empresa');

    // Fetch config
    const { data: config, error: configError } = await supabaseClient
      .from('vw_ai_prompts')
      .select('*')
      .eq('feature_code', 'marketing-copywriter')
      .eq('prompt_is_active', true)
      .eq('provider_is_active', true)
      .single();

    if (configError || !config) {
      throw new Error('Configuração de IA desativada ou não encontrada para "marketing-copywriter". Configure no painel.');
    }

    const apiKey = config.api_key || Deno.env.get('LOVABLE_API_KEY') || Deno.env.get('OPENAI_API_KEY');
    if (!apiKey) throw new Error('API Key do provedor não encontrada.');

    const authHeader = config.auth_header_format.replace('{key}', apiKey);

    // Prepare content
    const copyTypeMap: Record<string, string> = {
      feed: 'Post para Feed do Instagram',
      stories: 'Stories do Instagram',
      ad: 'Anúncio Pago (Meta/Google Ads)',
      whatsapp: 'Mensagem de WhatsApp',
      email: 'Email Marketing'
    };
    const cType = copyTypeMap[copy_type] || copy_type;
    
    // User prompt merging
    let finalUserPrompt = config.user_prompt_template;
    const contentToReplace = `Crie 3 variações de copy para:\n\nTipo: ${cType}\nObjetivo: ${objective}\nProduto/Oferta: ${product_info}\n\nPara cada variação, retorne em formato JSON:\n- text: o copy completo\n- explanation: explicação de 1-2 linhas de por que funciona\n- triggers: array de gatilhos mentais usados\n\nRetorne apenas o array JSON.`;
    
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

    console.log(`Gerando copy com IA usando provedor: ${config.provider_name}...`);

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
    
    let copies;
    try {
      const jsonMatch = aiResponse.match(/\[[\s\S]*\]/);
      copies = jsonMatch ? JSON.parse(jsonMatch[0]) : [];
    } catch {
      copies = [{
        text: aiResponse,
        explanation: 'Copy gerado pela IA',
        triggers: ['persuasão']
      }];
    }

    const savedCopies = [];
    for (const copy of copies) {
      try {
        const { data: savedCopy, error: saveError } = await supabaseClient
          .from('vw_mod_marketing_generated_copies')
          .insert({
            company_id,
            user_id: user.id,
            copy_type,
            objective,
            product_info,
            generated_text: copy.text,
            explanation: copy.explanation,
            tags: copy.triggers || []
          })
          .select()
          .single();

        if (!saveError && savedCopy) {
          savedCopies.push(savedCopy);
        } else {
          console.warn('Aviso ao salvar copy:', saveError);
          savedCopies.push(copy);
        }
      } catch (saveErr) {
        console.warn('Aviso ao persistir copy:', saveErr);
        savedCopies.push(copy);
      }
    }

    return new Response(
      JSON.stringify({ copies: savedCopies }),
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
