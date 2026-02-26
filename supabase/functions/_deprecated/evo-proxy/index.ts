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
    const body = await req.json().catch(() => ({}));
    const { action, instance, method = "GET", path, payload } = body;
    
    console.log(`🔍 [evo-proxy] Request: ${method} action=${action} instance=${instance} path=${path}`);

    let endpoint = "";
    
    // 1. If a direct path is provided, use it
    if (path) {
      endpoint = path.startsWith('/') ? path : `/${path}`;
    } 
    // 2. Otherwise map common actions
    else if (action) {
      switch (action) {
        case "find-chats": endpoint = `/chat/findChats/${instance}`; break;
        case "find-messages": endpoint = `/chat/findMessages/${instance}`; break;
        case "find-contacts": endpoint = `/chat/findContacts/${instance}`; break;
        case "find-status": endpoint = `/chat/findStatus/${instance}`; break;
        case "fetch-profile-picture": endpoint = `/chat/fetchProfilePicture/${instance}`; break;
        case "connection-state": endpoint = `/instance/connectionState/${instance}`; break;
        case "fetch-instances": endpoint = `/instance/fetchInstances`; break;
        case "set-settings": endpoint = `/settings/set/${instance}`; break;
        case "set-webhook": endpoint = `/webhook/set/${instance}`; break;
        case "find-settings": endpoint = `/settings/find/${instance}`; break;
        case "find-webhook": endpoint = `/webhook/find/${instance}`; break;
        default: throw new Error(`Action não suportada: ${action}`);
      }
    } else {
      throw new Error("Action ou Path é obrigatório");
    }

    const apiUrl = `${EVOLUTION_API_URL}${endpoint}`;
    console.log(`🚀 [evo-proxy] Forwarding to: ${apiUrl} (${method})`);

    const response = await fetch(apiUrl, {
      method: method.toUpperCase(),
      headers: {
        "Content-Type": "application/json",
        "apikey": EVOLUTION_API_KEY
      },
      body: method.toUpperCase() !== "GET" ? JSON.stringify(payload || body) : undefined
    });

    const contentType = response.headers.get("content-type") || "";
    let responseData;
    
    if (contentType.includes("application/json")) {
      responseData = await response.json();
    } else {
      responseData = { text: await response.text() };
    }

    return new Response(JSON.stringify(responseData), {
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

