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
    const { creative_type, format, description, style, base_image_url } = await req.json();
    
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

    console.log('Gerando criativo com IA...');

    // Ajustar prompt baseado no formato
    const aspectRatioMap: Record<string, string> = {
      'feed': 'quadrado 1:1',
      'stories': 'vertical 9:16',
      'reels': 'vertical 9:16',
      'landscape': 'paisagem 16:9'
    };

    // Ajustar lógica baseado no tipo de criativo
    let responseData: any = {};
    
    if (creative_type === 'carousel') {
      // Gerar múltiplas imagens para carrossel (3-5 slides)
      const numSlides = 5;
      const carouselImages: string[] = [];
      
      for (let i = 0; i < numSlides; i++) {
        const slidePrompt = `${description}. Slide ${i + 1} de ${numSlides}. Estilo: ${style || 'moderno'}. Formato: ${aspectRatioMap[format] || '1:1'}. Alta qualidade, profissional, otimizado para redes sociais.`;
        
        const slideResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${LOVABLE_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'google/gemini-2.5-flash-image-preview',
            messages: base_image_url ? [
              {
                role: 'user',
                content: [
                  { type: 'text', text: slidePrompt },
                  { type: 'image_url', image_url: { url: base_image_url } }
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
      // Para vídeo, gerar imagem base com prompt específico
      const videoPrompt = `${description}. Imagem estática otimizada para conversão em vídeo animado. Estilo: ${style || 'moderno'}. Formato: ${aspectRatioMap[format] || '1:1'}. Alta qualidade, profissional, elementos visuais dinâmicos.`;
      
      const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${LOVABLE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash-image-preview',
          messages: base_image_url ? [
            {
              role: 'user',
              content: [
                { type: 'text', text: videoPrompt },
                { type: 'image_url', image_url: { url: base_image_url } }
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

      if (!response.ok) {
        throw new Error(`Erro na API: ${response.status}`);
      }

      const data = await response.json();
      const imageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
      
      if (!imageUrl) {
        throw new Error('Nenhuma imagem gerada para vídeo');
      }
      
      responseData.image_url = imageUrl;
      responseData.video_url = imageUrl; // Placeholder - aqui poderia integrar com serviço de geração de vídeo
    } else {
      // Imagem única
      const prompt = `${description}. Estilo: ${style || 'moderno'}. Formato: ${aspectRatioMap[format] || '1:1'}. Alta qualidade, profissional, otimizado para redes sociais.`;

      const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${LOVABLE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash-image-preview',
          messages: base_image_url ? [
            {
              role: 'user',
              content: [
                { type: 'text', text: prompt },
                { type: 'image_url', image_url: { url: base_image_url } }
              ]
            }
          ] : [
            {
              role: 'user',
              content: prompt
            }
          ],
          modalities: ['image', 'text']
        }),
      });

      if (!response.ok) {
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

    // Salvar criativo no banco
    const { data: savedCreative, error: saveError } = await supabaseClient
      .from('generated_creatives')
      .insert({
        company_id: profile.company_id,
        user_id: user.id,
        creative_type,
        format,
        description,
        style,
        image_url: publicUrl,
        carousel_images: carouselUrls.length > 0 ? carouselUrls : null,
        video_url: creative_type === 'video' ? publicUrl : null
      })
      .select()
      .single();

    if (saveError) {
      console.error('Erro ao salvar criativo:', saveError);
    }

    return new Response(
      JSON.stringify({ creative: savedCreative }),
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
