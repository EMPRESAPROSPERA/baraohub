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
    const { calculation, productName, channel } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const prompt = `Você é um consultor especialista em precificação. Analise os seguintes dados de precificação do produto "${productName}" no canal "${channel}":

Dados:
- Preço Sugerido: R$ ${calculation.price.toFixed(2)}
- Custo Direto: R$ ${calculation.directCost.toFixed(2)}
- Custos Variáveis: R$ ${calculation.varCosts.toFixed(2)}
- Margem de Contribuição: ${calculation.mcPercent.toFixed(2)}%
- Margem MC (R$): R$ ${calculation.mcValue.toFixed(2)}
- Markup: ${calculation.markup.toFixed(2)}x
- Preço Mínimo (MC 18%): R$ ${calculation.priceFloor.toFixed(2)}
- Impostos: R$ ${calculation.taxes.toFixed(2)}
- Taxas: R$ ${calculation.fees.toFixed(2)}
- Comissão: R$ ${calculation.commission.toFixed(2)}

Forneça uma análise concisa em 3 parágrafos curtos:
1. Avaliação da saúde da precificação (se a margem está adequada)
2. Recomendações para otimizar o preço ou reduzir custos
3. Insights sobre posicionamento competitivo no canal "${channel}"

Seja direto, prático e use linguagem acessível para gestores.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: "Você é um consultor de pricing especializado em análise de precificação. Forneça análises práticas, diretas e acionáveis."
          },
          {
            role: "user",
            content: prompt
          }
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ 
            error: "Limite de requisições excedido. Tente novamente em alguns instantes." 
          }),
          {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ 
            error: "Créditos insuficientes. Adicione créditos no workspace Lovable." 
          }),
          {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error("Erro ao processar análise de IA");
    }

    const data = await response.json();
    const analysis = data.choices?.[0]?.message?.content;

    return new Response(
      JSON.stringify({ analysis }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error in pricing-ai-analysis:", error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : "Erro desconhecido" 
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});