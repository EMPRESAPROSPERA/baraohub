import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { calculation, productName, channel, monthlyExpenses, expectedVolume } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const prompt = `Analise esta precificação estratégica:

Produto: ${productName} | Canal: ${channel}
Preço: R$ ${calculation.price.toFixed(2)}
Custo Total: R$ ${calculation.totalCost.toFixed(2)} (Direto + Variável + Fixo)
MC: ${calculation.mcPercent.toFixed(1)}% | Lucro Líquido: ${calculation.netProfitPercent.toFixed(1)}%
${monthlyExpenses ? `Despesas Fixas: R$ ${monthlyExpenses.toFixed(2)}` : ''}

Forneça análise em 3 parágrafos: 1) Viabilidade 2) Recomendações 3) Estratégia`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) return new Response(JSON.stringify({ error: "Limite excedido" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (response.status === 402) return new Response(JSON.stringify({ error: "Créditos insuficientes" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      throw new Error("AI error");
    }

    const data = await response.json();
    return new Response(JSON.stringify({ analysis: data.choices?.[0]?.message?.content }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
