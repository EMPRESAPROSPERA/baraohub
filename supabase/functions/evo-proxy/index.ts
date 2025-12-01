import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const EVOLUTION_API_URL = "https://api.chatprospero.com.br";
const EVOLUTION_API_KEY = "d886b9705637e98de422c683b5ce84d6";

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { action, instance, ...rest } = await req.json();
    
    // Mapear action para endpoint da Evolution
    let endpoint = "";
    let method = "POST";
    let body = rest;

    // Compatibilidade com chamadas diretas de subpath do frontend
    const url = new URL(req.url);
    const pathParts = url.pathname.split('/');
    const subpath = pathParts[pathParts.length - 1]; // 'evo-proxy' ou subcaminho se houver
    
    // Se action não for fornecido, tentar inferir do subpath ou body
    const targetAction = action || (subpath !== 'evo-proxy' ? subpath : null);

    console.log(`🔍 [evo-proxy] Action: ${targetAction}, Instance: ${instance}`);

    if (targetAction === "find-chats") {
      endpoint = `/chat/findChats/${instance}`;
    } else if (targetAction === "find-messages") {
      endpoint = `/chat/findMessages/${instance}`;
    } else if (targetAction === "find-contacts") {
      endpoint = `/chat/findContacts/${instance}`;
    } else if (targetAction === "find-status") {
      endpoint = `/chat/findStatus/${instance}`;
    } else if (targetAction === "fetch-profile-picture") {
      endpoint = `/chat/fetchProfilePicture/${instance}`;
    } else {
      throw new Error(`Action não suportada: ${targetAction}`);
    }

    const apiUrl = `${EVOLUTION_API_URL}${endpoint}`;
    console.log(`🔍 [evo-proxy] Forwarding to: ${apiUrl}`);

    const response = await fetch(apiUrl, {
      method,
      headers: {
        "Content-Type": "application/json",
        "apikey": EVOLUTION_API_KEY
      },
      body: JSON.stringify(body)
    });

    const data = await response.json();

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: response.status,
    });
  } catch (error) {
    console.error("❌ [evo-proxy] Error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    });
  }
});

