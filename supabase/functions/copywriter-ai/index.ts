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
    const { copy_type, objective, product_info } = await req.json();
    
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

    console.log('Gerando copy com IA...');

    const copyTypeMap: Record<string, string> = {
      feed: 'Post para Feed do Instagram',
      stories: 'Stories do Instagram',
      ad: 'Anúncio Pago (Meta/Google Ads)',
      whatsapp: 'Mensagem de WhatsApp',
      email: 'Email Marketing'
    };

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
            content: 'Você é um especialista em copywriting e marketing digital. Crie textos persuasivos, diretos e com alto potencial de conversão. Use gatilhos mentais apropriados.'
          },
          {
            role: 'user',
            content: `Crie 3 variações de copy para:

Tipo: ${copyTypeMap[copy_type] || copy_type}
Objetivo: ${objective}
Produto/Oferta: ${product_info}

Para cada variação, retorne em formato JSON:
- text: o copy completo
- explanation: explicação de 1-2 linhas de por que esse copy funciona
- triggers: array de gatilhos mentais usados (ex: urgência, escassez, prova social)

Retorne apenas o array JSON com as 3 variações.`
          }
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`Erro na API: ${response.status}`);
    }

    const data = await response.json();
    const aiResponse = data.choices[0].message.content;
    
    let copies;
    try {
      const jsonMatch = aiResponse.match(/\[[\s\S]*\]/);
      copies = jsonMatch ? JSON.parse(jsonMatch[0]) : [];
    } catch {
      console.error('Erro ao parsear resposta da IA');
      copies = [{
        text: aiResponse,
        explanation: 'Copy gerado pela IA',
        triggers: ['persuasão']
      }];
    }

    // Salvar copies no Supabase
    const savedCopies = [];
    for (const copy of copies) {
      const { data: savedCopy, error } = await supabaseClient
        .from('generated_copies')
        .insert({
          company_id: profile.company_id,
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

      if (!error && savedCopy) {
        savedCopies.push(savedCopy);
      }
    }

    return new Response(
      JSON.stringify({ copies: savedCopies }),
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