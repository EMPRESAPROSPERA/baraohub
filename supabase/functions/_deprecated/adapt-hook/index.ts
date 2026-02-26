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

    // ✅ CORE LOGIC: Resolução de Empresa Consistente (RPC > Admin > Vínculo)
    let targetCompanyId = null;

    // 1. Tentar obter via RPC de contexto (Ideal)
    const { data: rpcId } = await supabaseClient.rpc('get_current_user_company_id');
    if (rpcId) targetCompanyId = rpcId;

    // 2. Se falhar e for admin, pegar primeira empresa (Fallback Superadmin)
    if (!targetCompanyId) {
      const { data: profile } = await supabaseClient
        .from('core_profiles')
        .select('role')
        .eq('user_id', user.id)
        .single();
      
      if (['superadmin', 'admin', 'admin_grupo'].includes(profile?.role || '')) {
         const { data: anyCompany } = await supabaseClient
          .from('core_hub_companies')
          .select('id')
          .eq('status', 'active')
          .limit(1)
          .single();
          
         if (anyCompany) targetCompanyId = anyCompany.id;
      }
    }

    // 3. Fallback legado: Tabela de vínculos
    if (!targetCompanyId) {
      const { data: linkCompany } = await supabaseClient
        .from('core_user_companies')
        .select('company_id')
        .eq('user_id', user.id)
        .eq('is_default', true)
        .maybeSingle();
        
      if (linkCompany) targetCompanyId = linkCompany.company_id;
    }

    if (!targetCompanyId) {
      console.error('Falha: Empresa não identificada para usuário', user.id);
      return new Response(
        JSON.stringify({ 
          error: 'Não foi possível identificar sua empresa. Verifique suas permissões.' 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }
    
    // Objeto de compatibilidade
    const userCompany = { company_id: targetCompanyId };

    // Buscar informações da empresa para personalizar
    const { data: companyData, error: companyError } = await supabaseClient
      .from('core_hub_companies')
      .select('legal_name, trade_name, metadata')
      .eq('id', userCompany.company_id)
      .single();

    if (companyError) {
      console.error('Erro ao buscar dados da empresa:', companyError);
    }

    // Extrair informações da empresa
    const companyName = companyData?.trade_name || companyData?.legal_name || 'Empresa';
    const segment = companyData?.metadata?.segment || 'não especificado';
    const description = companyData?.metadata?.description || 'não especificada';
    
    const companyContext = companyData 
      ? `Empresa: ${companyName}, Segmento: ${segment}, Descrição: ${description}`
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
      console.error('Erro na API de IA:', response.status, errorData);
      
      // Tratar erros específicos da API de IA
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ 
            error: 'Muitas solicitações. Por favor, aguarde alguns instantes e tente novamente.' 
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 429 }
        );
      }
      
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ 
            error: 'Créditos de IA esgotados. Entre em contato com o suporte.' 
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 402 }
        );
      }
      
      return new Response(
        JSON.stringify({ 
          error: 'Erro ao processar adaptação. Tente novamente em alguns minutos.' 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
      );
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
    
    // Retornar mensagem amigável para o usuário
    const userMessage = error.message === 'Hook não fornecido'
      ? 'Nenhum conteúdo foi fornecido para adaptação.'
      : error.message === 'Usuário não autenticado'
      ? 'Sessão expirada. Por favor, faça login novamente.'
      : error.message === 'LOVABLE_API_KEY não configurada'
      ? 'Serviço temporariamente indisponível. Entre em contato com o suporte.'
      : 'Não foi possível adaptar o conteúdo agora. Tente novamente em alguns minutos.';
    
    return new Response(
      JSON.stringify({ error: userMessage }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
