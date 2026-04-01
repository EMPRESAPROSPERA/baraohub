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
    const { creative_type, format, description, headline, style, correction_instructions, company_id } = await req.json();

    if (!company_id) throw new Error('company_id é obrigatório');

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const authHeaderToken = req.headers.get('Authorization')?.replace('Bearer ', '') ?? '';
    const { data: { user } } = await supabaseClient.auth.getUser(authHeaderToken);

    if (!user) throw new Error('Sessão expirada ou não autenticado');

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
      .eq('feature_code', 'marketing-creatives')
      .eq('prompt_is_active', true)
      .eq('provider_is_active', true)
      .single();

    if (configError || !config) {
      throw new Error('Configuração de IA desativada ou não encontrada para "marketing-creatives". Configure no painel.');
    }

    const apiKey = config.api_key || Deno.env.get('LOVABLE_API_KEY') || Deno.env.get('OPENAI_API_KEY');
    if (!apiKey) throw new Error('API Key do provedor não encontrada.');

    const authHeader = config.auth_header_format.replace('{key}', apiKey);
    const parsedTemperature = parseFloat(config.temperature?.toString() ?? "0.7");

    console.log('Gerando criativo com IA...');

    // Generate Headline if missing (always using text completion endpoint)
    let generatedHeadline = headline;
    if (!headline && description) {
      const headlinePayload = {
         model: config.model_name.includes('dall-e') ? 'gpt-4o-mini' : config.model_name, // fallback for headline
         temperature: parsedTemperature,
         messages: [
            { role: 'system', content: 'You are a creative headline generator. Make it punchy and short in Portuguese.' },
            { role: 'user', content: `Create a headline for: ${description}` }
         ]
       };
       const hUrl = config.base_url.includes('openai.com') ? 'https://api.openai.com/v1/chat/completions' : config.base_url;
       const headlineRes = await fetch(hUrl, {
          method: 'POST',
          headers: { 'Authorization': authHeader, 'Content-Type': 'application/json' },
          body: JSON.stringify(headlinePayload)
       });
       if (headlineRes.ok) {
          const hData = await headlineRes.json();
          generatedHeadline = hData.choices?.[0]?.message?.content?.trim();
       }
    }

    const aspectRatioMap: Record<string, string> = {
      'feed': 'square 1:1',
      'stories': 'vertical 9:16',
      'reels': 'vertical 9:16',
      'landscape': 'landscape 16:9'
    };

    let imagePrompt = config.user_prompt_template;
    const instructions = `Create a marketing creative. Headline: "${generatedHeadline}". Theme: ${description}. Style: ${style || 'modern'}. Format: ${aspectRatioMap[format] || 'square 1:1'}.`;
    if (imagePrompt.includes('{{content}}')) {
       imagePrompt = imagePrompt.replace('{{content}}', instructions);
    } else {
       imagePrompt = `${imagePrompt}\n\n${instructions}`;
    }

    if (correction_instructions) {
      imagePrompt = `Apply changes: ${correction_instructions}. Original context: ${imagePrompt}`;
    }

    let imageUrl = '';

    // Handle Image Generation based on provider
    if (config.base_url.includes('openai.com')) {
       // OpenAI Logic (DALL-E)
       const aiResponse = await fetch('https://api.openai.com/v1/images/generations', {
         method: 'POST',
         headers: { 'Authorization': authHeader, 'Content-Type': 'application/json' },
         body: JSON.stringify({
           model: 'dall-e-3', // Force DALL-E 3 for OpenAI if it's image generation
           prompt: imagePrompt.substring(0, 4000), // DALL-E 3 limit
           n: 1,
           size: '1024x1024' // Standardize size
         })
       });

       if (!aiResponse.ok) {
          const err = await aiResponse.text();
          console.error('Erro DALL-E:', err);
          throw new Error('Erro na geração da imagem via OpenAI DALL-E');
       }
       const aiData = await aiResponse.json();
       imageUrl = aiData.data?.[0]?.url;

    } else {
       // Lovable/Gemini Logic (modalities array)
       const aiResponse = await fetch(config.base_url, {
         method: 'POST',
         headers: { 'Authorization': authHeader, 'Content-Type': 'application/json' },
         body: JSON.stringify({
           model: 'google/gemini-2.5-flash-image-preview', // Force preview mode for image
           messages: [{ role: 'user', content: imagePrompt }],
           modalities: ['image', 'text']
         })
       });

       if (!aiResponse.ok) {
          const err = await aiResponse.text();
          console.error('Erro Lovable Image:', err);
          throw new Error('Erro na geração da imagem via IA alternativa');
       }
       const aiData = await aiResponse.json();
       imageUrl = aiData.choices?.[0]?.message?.images?.[0]?.image_url?.url;
    }

    if (!imageUrl) throw new Error('Nenhuma imagem foi gerada pela IA');

    // Salvar criativo no banco (non-blocking)
    let savedCreative = null;
    try {
      const { data, error } = await supabaseClient
        .from('vw_mod_marketing_generated_creatives')
        .insert({
          company_id,
          user_id: user.id,
          creative_type,
          format,
          description,
          headline: generatedHeadline,
          style: style || 'modern',
          image_url: imageUrl
        })
        .select()
        .single();

      if (!error && data) {
        savedCreative = data;
      } else {
        console.warn('Aviso ao salvar criativo:', error);
      }
    } catch (saveErr) {
      console.warn('Aviso ao persistir criativo:', saveErr);
    }

    const creative = savedCreative || {
      id: crypto.randomUUID(),
      creative_type,
      format,
      description,
      headline: generatedHeadline,
      style: style || 'modern',
      image_url: imageUrl
    };

    return new Response(JSON.stringify({ creative }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (error) {
    console.error('Erro na Edge Function de Imagem:', error);
    return new Response(JSON.stringify({ error: getErrorMessage(error) }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
