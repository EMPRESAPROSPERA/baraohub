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
    const { creative_type, format, description, headline, style, base_image_urls, base_image_url, correction_instructions } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY não configurada');
    }

    // Extrair e validar token de autenticação
    const authHeader = req.headers.get('Authorization');
    console.log('[AUTH] Header presente:', !!authHeader);
    
    if (!authHeader) {
      console.error('[AUTH] Nenhum header de autorização fornecido');
      return new Response(
        JSON.stringify({ error: 'Token de autenticação não fornecido. Por favor, faça login novamente.' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
      );
    }

    // Validar formato do token (deve ser "Bearer <jwt>")
    if (!authHeader.startsWith('Bearer ')) {
      console.error('[AUTH] Formato de token inválido:', authHeader.substring(0, 20));
      return new Response(
        JSON.stringify({ error: 'Formato de token inválido. Por favor, faça login novamente.' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    console.log('[AUTH] Token extraído, comprimento:', token.length);

    // Criar cliente Supabase com ANON_KEY
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: authHeader },
        },
      }
    );

    console.log('[AUTH] Cliente Supabase criado, tentando obter usuário...');

    // Obter usuário autenticado (passando token explicitamente)
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token);

    if (userError) {
      console.error('[AUTH] Erro ao obter usuário:', userError.message);
      console.error('[AUTH] Código do erro:', userError.status);
      return new Response(
        JSON.stringify({ 
          error: userError.message === 'invalid JWT' 
            ? 'Sua sessão expirou. Por favor, faça login novamente.' 
            : 'Erro de autenticação. Por favor, tente fazer login novamente.' 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
      );
    }

    if (!user) {
      console.error('[AUTH] Nenhum usuário retornado após validação');
      return new Response(
        JSON.stringify({ error: 'Sessão expirada. Por favor, faça login novamente.' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
      );
    }
    
    console.log('[AUTH] ✅ Usuário autenticado com sucesso:', user.id, '| Email:', user.email);

    // ✅ CORE LOGIC: Buscar empresa do usuário de forma segura (compatível com Superadmin)
    let finalCompanyId = null;

    // 1. Tentar buscar via RPC de empresa atual (Padrão Ouro)
    // Nota: Como estamos em Edge Function sem RPC client typed, fazemos via call normal
    const { data: rpcCompanyId, error: rpcError } = await supabaseClient
      .rpc('get_current_user_company_id');

    if (rpcCompanyId) {
      finalCompanyId = rpcCompanyId;
      console.log('[COMPANY] Empresa detectada via RPC:', finalCompanyId);
    } else {
      // 2. Fallback: Se for Superadmin/Admin sem default, pegar a primeira empresa do sistema
      // Verificar role
      const { data: profile } = await supabaseClient
        .from('core_profiles')
        .select('role')
        .eq('user_id', user.id)
        .single();

      if (profile?.role === 'superadmin' || profile?.role === 'admin' || profile?.role === 'admin_grupo') {
        console.log('[COMPANY] Usuário é Admin/Superadmin sem default. Buscando primeira empresa disponível...');
        const { data: firstCompany } = await supabaseClient
          .from('core_hub_companies')
          .select('id')
          .eq('status', 'active')
          .limit(1)
          .single();
          
        if (firstCompany) {
          finalCompanyId = firstCompany.id;
        }
      }
    }

    // 3. Última tentativa: buscar vínculo direto (Legado)
    if (!finalCompanyId) {
      const { data: userCompany } = await supabaseClient
        .from('core_user_companies')
        .select('company_id')
        .eq('user_id', user.id)
        .eq('is_default', true)
        .maybeSingle(); // maybeSingle para não estourar erro

      if (userCompany) {
        finalCompanyId = userCompany.company_id;
      }
    }

    if (!finalCompanyId) {
      console.error('[COMPANY] Falha crítica: Nenhuma empresa identificada para o usuário');
      throw new Error('Empresa do usuário não identificada. Entre em contato com o suporte.');
    }

    console.log('[COMPANY] Contexto definido:', finalCompanyId);
    
    // Mock userCompany object for compatibility with rest of code
    const userCompany = { company_id: finalCompanyId };

    console.log('Gerando criativo com IA...');

    // Gerar headline automaticamente com base na descrição
    let generatedHeadline = headline;
    if (!headline && description) {
      console.log('Gerando headline automaticamente...');
      const headlineResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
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
              content: 'You are a creative headline generator. Create short, catchy, and impactful headlines for marketing creatives. Keep headlines under 10 words and make them attention-grabbing.'
            },
            {
              role: 'user',
              content: `Based on this description, create a powerful headline for a ${creative_type} creative:\n\n${description}\n\nReturn ONLY the headline text, nothing else.`
            }
          ],
          max_completion_tokens: 50
        }),
      });

      if (headlineResponse.ok) {
        const headlineData = await headlineResponse.json();
        generatedHeadline = headlineData.choices?.[0]?.message?.content?.trim() || headline;
        console.log('Headline gerada:', generatedHeadline);
      }
    }

    // Ajustar prompt baseado no formato
    const aspectRatioMap: Record<string, string> = {
      'feed': 'square 1:1 aspect ratio',
      'stories': 'vertical 9:16 aspect ratio for Instagram Stories',
      'reels': 'vertical 9:16 aspect ratio for Reels',
      'landscape': 'landscape 16:9 aspect ratio'
    };

    // Ajustar lógica baseado no tipo de criativo
    const responseData: unknown = {};
    
    if (creative_type === 'carousel') {
      // Gerar múltiplas imagens para carrossel (3-5 slides)
      const numSlides = 5;
      const carouselImages: string[] = [];
      
      for (let i = 0; i < numSlides; i++) {
        let slidePrompt = '';
        
        if (correction_instructions) {
          // Modo correção: preservar tudo exceto o que foi explicitamente pedido
          slidePrompt = `CONTEXT - Original Creative:
- Original headline: "${generatedHeadline || ''}"
- Visual theme: ${description}
- Style: ${style || 'modern'}

USER INSTRUCTIONS - Apply ONLY these specific changes:
${correction_instructions}

CRITICAL RULES:
1. PRESERVE everything not mentioned in user instructions above
2. Make ONLY the changes explicitly requested
3. DO NOT modify colors, layout, fonts, or any element not mentioned
4. Display ONLY the headline text on the image: "${generatedHeadline || ''}"
5. NO subtitles, CTAs, descriptions, hashtags, or additional text on the image

Create slide ${i + 1} of ${numSlides}. Format: ${aspectRatioMap[format] || 'square 1:1'}`;
        } else {
          // Modo criação inicial
          slidePrompt = `Create slide ${i + 1} of ${numSlides} for a carousel post.

CRITICAL TEXT RENDERING RULES:
- Display ONLY this exact headline on the image: "${generatedHeadline || ''}"
- ABSOLUTELY NO other text should appear on the image
- NO subtitles, NO descriptions, NO CTAs, NO hashtags, NO discounts
- The headline "${generatedHeadline || ''}" is the ONLY text overlay allowed

Visual theme for design (NOT to be rendered as text): ${description}
Style: ${style || 'modern'}
Format: ${aspectRatioMap[format] || 'square 1:1'}
Professional, high quality, optimized for social media.`;
        }
        
        // Usar diferentes imagens base para cada slide se disponível
        const currentBaseImage = correction_instructions && base_image_url 
          ? base_image_url 
          : base_image_urls && base_image_urls[i % base_image_urls.length];
        
        const slideResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${LOVABLE_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'google/gemini-2.5-flash-image-preview',
            messages: currentBaseImage ? [
              {
                role: 'user',
                content: [
                  { type: 'text', text: slidePrompt },
                  { type: 'image_url', image_url: { url: currentBaseImage } }
                ]
              }
            ] : [
              {
                role: 'user',
                content: slidePrompt
              }
            ],
            modalities: ['image', 'text']
          }),
        });

        if (!slideResponse.ok) {
          throw new Error(`Erro na API ao gerar slide ${i + 1}: ${slideResponse.status}`);
        }

        const slideData = await slideResponse.json();
        const slideImageUrl = slideData.choices?.[0]?.message?.images?.[0]?.image_url?.url;
        
        if (slideImageUrl) {
          carouselImages.push(slideImageUrl);
        }
      }
      
      responseData.carousel_images = carouselImages;
      responseData.image_url = carouselImages[0]; // Primeira imagem como thumbnail
    } else if (creative_type === 'video') {
      // Para vídeos, retornar URL de vídeo de placeholder
      let videoPrompt = '';
      
      if (correction_instructions) {
        // Modo correção: preservar tudo exceto o que foi explicitamente pedido
        videoPrompt = `CONTEXT - Original Creative:
- Original headline: "${generatedHeadline || ''}"
- Visual theme: ${description}
- Style: ${style || 'modern'}

USER INSTRUCTIONS - Apply ONLY these specific changes:
${correction_instructions}

CRITICAL RULES:
1. PRESERVE everything not mentioned in user instructions above
2. Make ONLY the changes explicitly requested
3. DO NOT modify colors, layout, fonts, or any element not mentioned
4. Display ONLY the headline text on the image: "${generatedHeadline || ''}"
5. NO subtitles, CTAs, descriptions, hashtags, or additional text on the image

Create video thumbnail. Format: ${aspectRatioMap[format] || 'vertical 9:16'}`;
      } else {
        // Modo criação inicial
        videoPrompt = `Create a video thumbnail.

CRITICAL TEXT RENDERING RULES:
- Display ONLY this exact headline on the image: "${generatedHeadline || ''}"
- ABSOLUTELY NO other text should appear on the image
- NO subtitles, NO descriptions, NO CTAs, NO hashtags, NO discounts
- The headline "${generatedHeadline || ''}" is the ONLY text overlay allowed

Visual theme for design (NOT to be rendered as text): ${description}
Style: ${style || 'modern'}
Format: ${aspectRatioMap[format] || 'vertical 9:16'}
Professional, high quality, optimized for social media.`;
      }
      
      console.log('Gerando imagem para vídeo...');
      
      const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${LOVABLE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash-image-preview',
          messages: (correction_instructions && base_image_url) || (base_image_urls && base_image_urls.length > 0) ? [
            {
              role: 'user',
              content: [
                { type: 'text', text: videoPrompt },
                ...(correction_instructions && base_image_url 
                  ? [{ type: 'image_url', image_url: { url: base_image_url } }]
                  : base_image_urls.map((url: string) => ({ 
                      type: 'image_url', 
                      image_url: { url } 
                    }))
                )
              ]
            }
          ] : [
            {
              role: 'user',
              content: videoPrompt
            }
          ],
          modalities: ['image', 'text']
        }),
      });

      console.log('Response status da API:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Erro na resposta da API:', errorText);
        throw new Error(`Erro na API Lovable: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      console.log('Resposta da API recebida');
      
      const imageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
      
      if (!imageUrl) {
        console.error('Estrutura da resposta não contém imagem');
        throw new Error('A API não retornou uma imagem. Por favor, tente novamente.');
      }
      
      console.log('Imagem gerada com sucesso para vídeo');
      responseData.image_url = imageUrl;
      responseData.video_url = imageUrl; // Por enquanto, usando a mesma imagem
    } else {
      // Imagem única
      let imagePrompt = '';
      
      if (correction_instructions) {
        // Modo correção: preservar tudo exceto o que foi explicitamente pedido
        imagePrompt = `CONTEXT - Original Creative:
- Original headline: "${generatedHeadline || ''}"
- Visual theme: ${description}
- Style: ${style || 'modern'}

USER INSTRUCTIONS - Apply ONLY these specific changes:
${correction_instructions}

CRITICAL RULES:
1. PRESERVE everything not mentioned in user instructions above
2. Make ONLY the changes explicitly requested
3. DO NOT modify colors, layout, fonts, or any element not mentioned
4. Display ONLY the headline text on the image: "${generatedHeadline || ''}"
5. NO subtitles, CTAs, descriptions, hashtags, or additional text on the image

Create social media post. Format: ${aspectRatioMap[format] || 'square 1:1'}`;
      } else {
        // Modo criação inicial
        imagePrompt = `Create a social media post.

CRITICAL TEXT RENDERING RULES:
- Display ONLY this exact headline on the image: "${generatedHeadline || ''}"
- ABSOLUTELY NO other text should appear on the image
- NO subtitles, NO descriptions, NO CTAs, NO hashtags, NO discounts
- The headline "${generatedHeadline || ''}" is the ONLY text overlay allowed

Visual theme for design (NOT to be rendered as text): ${description}
Style: ${style || 'modern'}
Format: ${aspectRatioMap[format] || 'square 1:1'}
Professional, high quality, optimized for social media.`;
      }

      const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${LOVABLE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash-image-preview',
          messages: (correction_instructions && base_image_url) || (base_image_urls && base_image_urls.length > 0) ? [
            {
              role: 'user',
              content: [
                { type: 'text', text: imagePrompt },
                ...(correction_instructions && base_image_url 
                  ? [{ type: 'image_url', image_url: { url: base_image_url } }]
                  : base_image_urls.map((url: string) => ({ 
                      type: 'image_url', 
                      image_url: { url } 
                    }))
                )
              ]
            }
          ] : [
            {
              role: 'user',
              content: imagePrompt
            }
          ],
          modalities: ['image', 'text']
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Erro na resposta da API:', errorText);
        throw new Error(`Erro na API: ${response.status}`);
      }

      const data = await response.json();
      responseData.image_url = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
      
      if (!responseData.image_url) {
        throw new Error('Nenhuma imagem gerada');
      }
    }

    // Upload de imagens para storage
    let publicUrl = '';
    const carouselUrls: string[] = [];
    
    if (responseData.carousel_images && responseData.carousel_images.length > 0) {
      // Upload de todas as imagens do carrossel
      for (let i = 0; i < responseData.carousel_images.length; i++) {
        const base64Data = responseData.carousel_images[i].split(',')[1];
        const binaryData = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
        
        const fileName = `${user.id}/${Date.now()}_slide_${i}.png`;
        const { data: uploadData, error: uploadError } = await supabaseClient
          .storage
          .from('marketing-creatives')
          .upload(fileName, binaryData, {
            contentType: 'image/png',
            upsert: false
          });

        if (uploadError) {
          console.error('Erro no upload do slide:', uploadError);
          continue;
        }

        const { data: { publicUrl: slideUrl } } = supabaseClient
          .storage
          .from('marketing-creatives')
          .getPublicUrl(fileName);
        
        carouselUrls.push(slideUrl);
        if (i === 0) publicUrl = slideUrl; // Primeira imagem como thumbnail
      }
    } else if (responseData.image_url) {
      // Upload de imagem única
      const base64Data = responseData.image_url.split(',')[1];
      const binaryData = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
      
      const fileName = `${user.id}/${Date.now()}.png`;
      const { data: uploadData, error: uploadError } = await supabaseClient
        .storage
        .from('marketing-creatives')
        .upload(fileName, binaryData, {
          contentType: 'image/png',
          upsert: false
        });

      if (uploadError) {
        console.error('Erro no upload:', uploadError);
        throw uploadError;
      }

      const { data: { publicUrl: imagePublicUrl } } = supabaseClient
        .storage
        .from('marketing-creatives')
        .getPublicUrl(fileName);
      
      publicUrl = imagePublicUrl;
    }

    // Validar que temos imagem para retornar
    if (!publicUrl && carouselUrls.length === 0) {
      console.error('Nenhuma URL de imagem foi gerada');
      return new Response(
        JSON.stringify({ error: 'Não foi possível gerar a imagem. Tente novamente.' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
      );
    }

    // Salvar criativo no banco
    const { data: savedCreative, error: saveError } = await supabaseClient
      .from('generated_creatives')
      .insert({
        company_id: userCompany.company_id,
        user_id: user.id,
        creative_type,
        format,
        description,
        headline: generatedHeadline,
        style,
        image_url: publicUrl,
        carousel_images: carouselUrls.length > 0 ? carouselUrls : null,
        video_url: creative_type === 'video' ? publicUrl : null
      })
      .select()
      .single();

    if (saveError || !savedCreative) {
      console.error('Erro ao salvar criativo no banco:', saveError);
      return new Response(
        JSON.stringify({ error: 'Não foi possível salvar o criativo. Tente novamente.' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
      );
    }

    console.log('Criativo salvo com sucesso:', savedCreative.id);

    return new Response(
      JSON.stringify({ 
        creative: {
          ...savedCreative,
          generated_headline: generatedHeadline
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );

  } catch (error: unknown) {
    console.error('Erro ao gerar criativo:', error);
    
    // Mensagens amigáveis baseadas no tipo de erro
    let userMessage = 'Não foi possível gerar o criativo agora. Tente novamente em alguns minutos.';
    let statusCode = 500;
    
    if (error.message?.includes('429') || error.message?.includes('rate limit')) {
      userMessage = 'Limite de requisições atingido. Aguarde alguns instantes e tente novamente.';
      statusCode = 429;
    } else if (error.message?.includes('402') || error.message?.includes('credits')) {
      userMessage = 'Créditos de IA esgotados. Adicione créditos em Settings → Workspace → Usage.';
      statusCode = 402;
    } else if (error.message?.includes('LOVABLE_API_KEY')) {
      userMessage = 'Serviço temporariamente indisponível. Entre em contato com o suporte.';
    } else if (error.message?.includes('não autenticado') || error.message?.includes('Perfil não encontrado')) {
      userMessage = 'Sessão expirada. Por favor, faça login novamente.';
      statusCode = 401;
    } else if (error.message) {
      userMessage = error.message;
    }
    
    return new Response(
      JSON.stringify({ error: userMessage }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: statusCode }
    );
  }
});
