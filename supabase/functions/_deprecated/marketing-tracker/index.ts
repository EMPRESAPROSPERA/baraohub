import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const body = await req.json();
    const {
      event_type,
      source,
      landing_page_id,
      campaign_id,
      page_url,
      referrer,
      user_agent,
      utm_source,
      utm_medium,
      utm_campaign,
      utm_content,
      utm_term,
      conversion_value = 0,
      email,
      name,
      phone,
      metadata = {}
    } = body;

    console.log('Tracking event:', { event_type, source, utm_campaign });

    // Get user's IP address
    const ip_address = req.headers.get('x-forwarded-for') || 
                      req.headers.get('x-real-ip') || 
                      'unknown';

    // Generate session ID from IP and user agent
    const session_id = btoa(`${ip_address}-${user_agent}`).substring(0, 32);

    // Get company_id from landing page or campaign
    let company_id = null;
    
    if (landing_page_id) {
      const { data: landingPage } = await supabase
        .from('marketing_landing_pages')
        .select('company_id')
        .eq('id', landing_page_id)
        .single();
      
      company_id = landingPage?.company_id;
    } else if (campaign_id) {
      const { data: campaign } = await supabase
        .from('marketing_campaigns')
        .select('company_id')
        .eq('id', campaign_id)
        .single();
      
      company_id = campaign?.company_id;
    }

    if (!company_id) {
      console.error('No company_id found for tracking event');
      return new Response(
        JSON.stringify({ error: 'Invalid landing page or campaign' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    let lead_id = null;

    // If this is a form submission with email, create or update lead
    if (event_type === 'form_submit' && email) {
      console.log('Creating lead for form submission:', { email, name });
      
      // Check if lead already exists
      const { data: existingLead } = await supabase
        .from('marketing_leads')
        .select('id')
        .eq('company_id', company_id)
        .eq('email', email)
        .single();

      if (existingLead) {
        lead_id = existingLead.id;
        
        // Update existing lead with new information if provided
        const updateData: unknown = {};
        if (name) updateData.name = name;
        if (phone) updateData.phone = phone;
        if (utm_source) updateData.utm_source = utm_source;
        if (utm_medium) updateData.utm_medium = utm_medium;
        if (utm_campaign) updateData.utm_campaign = utm_campaign;
        if (utm_content) updateData.utm_content = utm_content;
        if (utm_term) updateData.utm_term = utm_term;
        
        if (Object.keys(updateData).length > 0) {
          await supabase
            .from('marketing_leads')
            .update(updateData)
            .eq('id', lead_id);
        }
      } else {
        // Create new lead
        const { data: newLead, error: leadError } = await supabase
          .from('marketing_leads')
          .insert([{
            company_id,
            campaign_id,
            landing_page_id,
            name: name || email.split('@')[0],
            email,
            phone: phone || null,
            source: source || 'Landing Page',
            utm_source,
            utm_medium,
            utm_campaign,
            utm_content,
            utm_term,
            conversion_value,
            status: 'new'
          }])
          .select('id')
          .single();

        if (leadError) {
          console.error('Error creating lead:', leadError);
        } else {
          lead_id = newLead?.id;
          console.log('Created new lead:', lead_id);
        }
      }
    }

    // Create tracking event
    const { error: eventError } = await supabase
      .from('marketing_tracking_events')
      .insert([{
        company_id,
        campaign_id,
        event_type,
        source: source || 'Landing Page',
        utm_source,
        utm_medium,
        utm_campaign,
        utm_content,
        utm_term,
        page_url,
        referrer,
        user_agent,
        ip_address,
        session_id,
        lead_id,
        conversion_value: Number(conversion_value),
        metadata: {
          ...metadata,
          timestamp: new Date().toISOString()
        }
      }]);

    if (eventError) {
      console.error('Error creating tracking event:', eventError);
      return new Response(
        JSON.stringify({ error: 'Failed to track event' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Update landing page statistics if applicable
    if (landing_page_id) {
      if (event_type === 'page_view') {
        await supabase
          .from('marketing_landing_pages')
          .update({ 
            total_visits: supabase.rpc('increment_field', { 
              table_name: 'marketing_landing_pages',
              field_name: 'total_visits',
              row_id: landing_page_id
            })
          })
          .eq('id', landing_page_id);
      } else if (event_type === 'form_submit') {
        await supabase
          .from('marketing_landing_pages')
          .update({ 
            total_conversions: supabase.rpc('increment_field', { 
              table_name: 'marketing_landing_pages',
              field_name: 'total_conversions',
              row_id: landing_page_id
            })
          })
          .eq('id', landing_page_id);
      }
    }

    console.log('Successfully tracked event:', event_type);

    return new Response(
      JSON.stringify({ 
        success: true,
        event_id: crypto.randomUUID(),
        lead_id 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Error in marketing tracker:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
})