import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { url, apiKey, workflowId } = await req.json();

    if (!url || !apiKey) {
      return new Response(JSON.stringify({ 
        success: false,
        error: 'URL e API Key são obrigatórios' 
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Detectar tipo de autenticação baseado no formato da API Key
    const isJWT = apiKey.includes('.') && apiKey.split('.').length === 3;
    const authType = isJWT ? 'Public API (JWT)' : 'REST API';
    
    // Configurar URL e headers baseado no tipo de autenticação
    let testUrl: string;
    let headers: Record<string, string>;
    
    if (isJWT) {
      // Public API - usar Authorization Bearer + /api/v1/
      testUrl = workflowId 
        ? `${url}/api/v1/workflows/${workflowId}`
        : `${url}/api/v1/workflows`;
      headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      };
    } else {
      // REST API - usar X-N8N-API-KEY + /rest/
      testUrl = workflowId 
        ? `${url}/rest/workflows/${workflowId}`
        : `${url}/rest/workflows`;
      headers = {
        'Content-Type': 'application/json',
        'X-N8N-API-KEY': apiKey,
      };
    }

    console.log('Testing N8N connection:', { 
      url: testUrl, 
      authType,
      hasApiKey: !!apiKey,
      isJWT 
    });

    const response = await fetch(testUrl, {
      method: 'GET',
      headers,
    });

    if (response.ok) {
      const data = await response.json();
      
      return new Response(JSON.stringify({ 
        success: true,
        message: `Conexão com N8N estabelecida com sucesso usando ${authType}`,
        status: response.status,
        authType,
        workflows: Array.isArray(data) ? data.length : (data.id ? 1 : 0),
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    } else {
      const errorText = await response.text();
      console.error('N8N API Error:', response.status, errorText);
      
      let errorMessage = `Falha na conexão com N8N (${authType})`;
      
      if (response.status === 401) {
        if (isJWT) {
          errorMessage = 'JWT inválido ou expirado. Verifique se a Public API Key está correta e ativa.';
        } else {
          errorMessage = 'REST API Key inválida. Verifique se a chave está correta e as permissões estão configuradas.';
        }
      } else if (response.status === 404) {
        errorMessage = workflowId 
          ? 'Workflow não encontrado' 
          : `Endpoint N8N não encontrado. Verifique se a URL está correta e se a ${isJWT ? 'Public' : 'REST'} API está habilitada.`;
      } else if (response.status === 403) {
        errorMessage = 'Acesso negado. Verifique as permissões da API Key';
      }

      return new Response(JSON.stringify({ 
        success: false,
        error: errorMessage,
        status: response.status,
        authType,
        details: errorText
      }), {
        status: response.status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

  } catch (error) {
    console.error('Error testing N8N connection:', error);
    
    let errorMessage = 'Erro ao conectar com N8N';
    
    if (error instanceof TypeError && error.message.includes('fetch')) {
      errorMessage = 'Não foi possível conectar com a URL fornecida. Verifique se a URL está correta e acessível.';
    }

    return new Response(JSON.stringify({ 
      success: false,
      error: errorMessage,
      details: error instanceof Error ? error.message : 'Erro desconhecido'
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});