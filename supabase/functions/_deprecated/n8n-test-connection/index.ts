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

    const baseUrl = String(url).replace(/\/$/, '');

    // Detectar tipo de autenticação baseado no formato da API Key
    const looksLikeJwt = apiKey.includes('.') && apiKey.split('.').length === 3;

    type Mode = 'public' | 'rest';

    const buildRequest = (mode: Mode) => {
      const isPublic = mode === 'public';
      const testUrl = workflowId
        ? `${baseUrl}/${isPublic ? 'api/v1' : 'rest'}/workflows/${workflowId}`
        : `${baseUrl}/${isPublic ? 'api/v1' : 'rest'}/workflows`;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(isPublic ? { Authorization: `Bearer ${apiKey}` } : { 'X-N8N-API-KEY': apiKey })
      };
      return { testUrl, headers, authType: isPublic ? 'Public API (JWT)' : 'REST API' } as const;
    };

    const attempt = async (mode: Mode) => {
      const { testUrl, headers, authType } = buildRequest(mode);
      console.log('Testing N8N connection attempt:', { url: testUrl, authType });
      const response = await fetch(testUrl, { method: 'GET', headers });
      let text = '';
      let data: unknown = null;
      if (response.headers.get('content-type')?.includes('application/json')) {
        data = await response.json().catch(() => null);
      } else {
        text = await response.text().catch(() => '');
      }
      return { response, data, text, authType } as const;
    };

    // 1º tentativa: conforme o formato da chave
    const primaryMode: Mode = looksLikeJwt ? 'public' : 'rest';
    const secondaryMode: Mode = primaryMode === 'public' ? 'rest' : 'public';

    const res = await attempt(primaryMode);

    // Heurística de fallback: 401 / cabeçalho exigido / unauthorized
    const shouldFallback = res.response.status === 401 ||
      (res.text && /X-N8N-API-KEY|header required|unauthorized/i.test(res.text)) ||
      (res.data && typeof res.data === 'object' && /unauthorized/i.test(JSON.stringify(res.data)));

    if (!res.response.ok && shouldFallback) {
      console.log('Primary attempt failed, trying fallback with different auth mode');
      const fallback = await attempt(secondaryMode);
      if (fallback.response.ok) {
        const payload = fallback.data ?? {};
        const workflows = Array.isArray(payload)
          ? payload.length
          : Array.isArray(payload.data)
            ? payload.data.length
            : (payload.id ? 1 : 0);
        return new Response(JSON.stringify({
          success: true,
          message: `Conexão com N8N estabelecida (fallback)` ,
          status: fallback.response.status,
          authType: buildRequest(secondaryMode).authType,
          workflows,
        }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }
      // Se o fallback também falhar, retornar o melhor erro
      const detail = fallback.text || JSON.stringify(fallback.data || {});
      const errMsg = fallback.response.status === 401
        ? (secondaryMode === 'public'
            ? 'JWT inválido/expirado ou Public API desativada no N8N.'
            : 'REST API Key ausente/ inválida ou REST API desativada no N8N.')
        : `Falha na conexão com N8N (${buildRequest(secondaryMode).authType})`;
      return new Response(JSON.stringify({
        success: false,
        error: errMsg,
        status: fallback.response.status,
        authTypeTried: [buildRequest(primaryMode).authType, buildRequest(secondaryMode).authType],
        details: detail,
      }), { status: fallback.response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Se a primeira tentativa funcionou
    if (res.response.ok) {
      const payload = res.data ?? {};
      const workflows = Array.isArray(payload)
        ? payload.length
        : Array.isArray(payload.data)
          ? payload.data.length
          : (payload.id ? 1 : 0);
      return new Response(JSON.stringify({
        success: true,
        message: `Conexão com N8N estabelecida com sucesso`,
        status: res.response.status,
        authType: buildRequest(primaryMode).authType,
        workflows,
      }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Se falhou mas não é caso de fallback
    const detail = res.text || JSON.stringify(res.data || {});
    let errorMessage = `Falha na conexão com N8N (${buildRequest(primaryMode).authType})`;
    if (res.response.status === 401) {
      errorMessage = primaryMode === 'public'
        ? 'JWT inválido/expirado ou Public API desativada no N8N.'
        : 'REST API Key inválida ou ausente.';
    } else if (res.response.status === 404) {
      errorMessage = workflowId
        ? 'Workflow não encontrado'
        : 'Endpoint N8N não encontrado (verifique a URL e se a API correspondente está habilitada).';
    }
    return new Response(JSON.stringify({
      success: false,
      error: errorMessage,
      status: res.response.status,
      authType: buildRequest(primaryMode).authType,
      details: detail,
    }), { status: res.response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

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