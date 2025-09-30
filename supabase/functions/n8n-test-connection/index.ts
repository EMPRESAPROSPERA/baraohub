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

    // Testar conexão básica com N8N
    let testUrl = `${url}/rest/workflows`;
    if (workflowId) {
      testUrl = `${url}/rest/workflows/${workflowId}`;
    }

    console.log('Testing N8N connection:', { url: testUrl, hasApiKey: !!apiKey });

    const response = await fetch(testUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-N8N-API-KEY': apiKey,
      },
    });

    if (response.ok) {
      const data = await response.json();
      
      return new Response(JSON.stringify({ 
        success: true,
        message: 'Conexão com N8N estabelecida com sucesso',
        status: response.status,
        workflows: Array.isArray(data) ? data.length : (data.id ? 1 : 0),
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    } else {
      const errorText = await response.text();
      console.error('N8N API Error:', response.status, errorText);
      
      let errorMessage = 'Falha na conexão com N8N';
      
      if (response.status === 401) {
        errorMessage = 'API Key inválida ou sem permissão';
      } else if (response.status === 404) {
        errorMessage = workflowId ? 'Workflow não encontrado' : 'Endpoint N8N não encontrado';
      } else if (response.status === 403) {
        errorMessage = 'Acesso negado. Verifique as permissões da API Key';
      }

      return new Response(JSON.stringify({ 
        success: false,
        error: errorMessage,
        status: response.status,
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