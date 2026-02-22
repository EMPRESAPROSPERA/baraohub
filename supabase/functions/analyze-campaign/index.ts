import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { Anthropic } from "https://esm.sh/@anthropic-ai/sdk@0.20.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

interface CampaignData {
  campaign_id: string;
  views: number;
  clicks: number;
  conversions: number;
  spend: number;
}

interface CampaignMetrics {
  ctr: number;
  cpc: number;
  cpa: number;
  roas: number;
  conversion_rate: number;
}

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
    const { campaign_id, views, clicks, conversions, spend } = await req.json() as CampaignData;

    // Validate required fields
    if (!campaign_id || views === undefined || clicks === undefined || conversions === undefined || spend === undefined) {
      return new Response(
        JSON.stringify({
          error: "Validation failed",
          details: "Missing required fields: campaign_id, views, clicks, conversions, spend"
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate numeric fields
    if (views < 0 || clicks < 0 || conversions < 0 || spend < 0) {
      return new Response(
        JSON.stringify({
          error: "Validation failed",
          details: "All numeric fields must be non-negative"
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Calculate metrics
    const metrics = calculateMetrics(views, clicks, conversions, spend);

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

    // Generate analysis using Claude
    console.log(`Analyzing campaign: ${campaign_id}`);

    const message = await client.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 1500,
      messages: [
        {
          role: "user",
          content: `Analyze the following marketing campaign performance data and provide actionable recommendations:

Campaign ID: ${campaign_id}
Views: ${views}
Clicks: ${clicks}
Conversions: ${conversions}
Spend: R$ ${spend.toFixed(2)}

Calculated Metrics:
- Click-Through Rate (CTR): ${(metrics.ctr * 100).toFixed(2)}%
- Cost Per Click (CPC): R$ ${metrics.cpc.toFixed(2)}
- Cost Per Acquisition (CPA): R$ ${metrics.cpa.toFixed(2)}
- Return on Ad Spend (ROAS): ${metrics.roas.toFixed(2)}x
- Conversion Rate: ${(metrics.conversion_rate * 100).toFixed(2)}%

Please provide:
1. Overall Performance Assessment (strengths and weaknesses)
2. Key Insights from the metrics
3. Specific Recommendations for improvement
4. Budget optimization suggestions
5. Next steps for campaign optimization

Format your analysis as clear, actionable bullet points.`
        }
      ]
    });

    // Extract text response
    const analysisText = message.content[0].type === "text" ? message.content[0].text : "";

    if (!analysisText) {
      return new Response(
        JSON.stringify({ error: "Failed to generate analysis" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Return successful response
    return new Response(
      JSON.stringify({
        status: "success",
        campaign_id,
        metrics,
        summary: analysisText,
        recommendations: extractRecommendations(analysisText),
        analyzed_at: new Date().toISOString()
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      }
    );

  } catch (error) {
    console.error("Error in analyze-campaign function:", error);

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
      errorMessage = "Request timeout - analysis took too long";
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

/**
 * Calculate key campaign metrics
 */
function calculateMetrics(views: number, clicks: number, conversions: number, spend: number): CampaignMetrics {
  return {
    ctr: views > 0 ? clicks / views : 0,
    cpc: clicks > 0 ? spend / clicks : 0,
    cpa: conversions > 0 ? spend / conversions : 0,
    roas: spend > 0 ? (conversions * 100) / spend : 0, // Assuming each conversion = R$ 100
    conversion_rate: clicks > 0 ? conversions / clicks : 0
  };
}

/**
 * Extract key recommendations from analysis text
 */
function extractRecommendations(analysisText: string): string[] {
  // Simple extraction of lines starting with bullet points or numbers
  const lines = analysisText.split('\n');
  const recommendations: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.match(/^[-•*]\s/) || trimmed.match(/^\d+\.\s/)) {
      recommendations.push(trimmed.replace(/^[-•*]\s|^\d+\.\s/, ''));
    }
  }

  return recommendations.length > 0 ? recommendations : [analysisText];
}
