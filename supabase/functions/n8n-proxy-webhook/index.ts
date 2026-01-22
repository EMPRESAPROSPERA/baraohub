import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const { webhookUrl, method, headers, body } = await req.json()

    if (!webhookUrl) {
      throw new Error('Missing webhookUrl')
    }

    console.log(`Proxying request to: ${webhookUrl}`)

    // Forward the request to n8n
    const response = await fetch(webhookUrl, {
      method: method || 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      body: JSON.stringify(body),
    })

    // Check content type to decide how to handle the response
    const contentType = response.headers.get('content-type') || ''
    
    // If it's a binary file (PDF, image, or octet-stream), parse as Blob/ArrayBuffer and return
    // We forward the raw body stream if possible, or read as arrayBuffer
    if (
      contentType.includes('application/pdf') || 
      contentType.includes('image/') || 
      contentType.includes('application/octet-stream')
    ) {
        // Retrieve as Blob to preserve binary data
        const blob = await response.blob()
        
        return new Response(blob, {
            headers: { 
                ...corsHeaders, 
                'Content-Type': contentType,
                'Content-Length': response.headers.get('content-length') || String(blob.size)
            },
            status: response.status,
        })
    }

    // Default: Handle as Text/JSON
    const responseText = await response.text()
    
    // Attempt to parse as JSON if possible, otherwise return text
    let responseData
    try {
      responseData = JSON.parse(responseText)
    } catch {
      responseData = { text: responseText }
    }

    // Return the response from n8n to the client
    return new Response(JSON.stringify(responseData), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: response.status,
    })
  } catch (error) {
    console.error('Proxy error:', error)
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})
