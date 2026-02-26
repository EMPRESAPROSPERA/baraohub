import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { Anthropic } from "https://esm.sh/@anthropic-ai/sdk@0.20.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Validate request method
    if (req.method !== "POST") {
      return new Response(
        JSON.stringify({ error: "Method not allowed" }),
        { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate Authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse request body
    const { company_id, product_type, market_segment } = await req.json();

    // Validate required fields
    if (!company_id || !product_type || !market_segment) {
      return new Response(
        JSON.stringify({
          error: "Validation failed",
          details: "Missing required fields: company_id, product_type, market_segment"
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get Anthropic API key from environment
    const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (!apiKey) {
      console.error("ANTHROPIC_API_KEY not configured");
      return new Response(
        JSON.stringify({ error: "API configuration error" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Initialize Anthropic client
    const client = new Anthropic({ apiKey });

    // Generate marketing strategy using Claude
    console.log(`Generating strategy for company: ${company_id}, product: ${product_type}, segment: ${market_segment}`);

    const message = await client.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 2048,
      messages: [
        {
          role: "user",
          content: `Generate a detailed marketing strategy for:
Product Type: ${product_type}
Market Segment: ${market_segment}
Company ID: ${company_id}

Include the following sections in your response:
1. Target Audience Profile
2. Value Proposition
3. Recommended Channels
4. Content Strategy
5. Key Performance Indicators (KPIs)
6. Budget Allocation (suggested percentage by channel)
7. Implementation Timeline (30, 60, 90 day plan)
8. Risk Mitigation Strategies

Format your response as clear, actionable recommendations suitable for implementation.`
        }
      ]
    });

    // Extract text response
    const strategy = message.content[0].type === "text" ? message.content[0].text : "";

    if (!strategy) {
      return new Response(
        JSON.stringify({ error: "Failed to generate strategy" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Return successful response
    return new Response(
      JSON.stringify({
        status: "success",
        company_id,
        product_type,
        market_segment,
        strategy,
        generated_at: new Date().toISOString()
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      }
    );

  } catch (error) {
    console.error("Error in marketing-strategy function:", error);

    // Determine status code based on error type
    let statusCode = 500;
    let errorMessage = "Internal server error";

    if (error instanceof SyntaxError) {
      statusCode = 400;
      errorMessage = "Invalid request format";
    } else if (error.message?.includes("API key")) {
      statusCode = 500;
      errorMessage = "API configuration error";
    } else if (error.message?.includes("timeout")) {
      statusCode = 504;
      errorMessage = "Request timeout - strategy generation took too long";
    }

    return new Response(
      JSON.stringify({
        status: "error",
        error: errorMessage,
        details: error.message
      }),
      {
        status: statusCode,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      }
    );
  }
});
