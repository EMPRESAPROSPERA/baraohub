-- Create leads tracking table
CREATE TABLE public.marketing_leads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL,
  campaign_id UUID REFERENCES public.marketing_campaigns(id),
  landing_page_id UUID,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  source TEXT NOT NULL, -- 'Meta Ads', 'Google Ads', 'Landing Page', 'Organic'
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  utm_content TEXT,
  utm_term TEXT,
  conversion_value DECIMAL(10,2) DEFAULT 0,
  status TEXT DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'qualified', 'converted', 'lost')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create marketing tracking events table
CREATE TABLE public.marketing_tracking_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL,
  campaign_id UUID REFERENCES public.marketing_campaigns(id),
  event_type TEXT NOT NULL, -- 'click', 'conversion', 'page_view', 'form_submit'
  source TEXT NOT NULL,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  utm_content TEXT,
  utm_term TEXT,
  page_url TEXT,
  referrer TEXT,
  user_agent TEXT,
  ip_address INET,
  session_id TEXT,
  lead_id UUID REFERENCES public.marketing_leads(id),
  conversion_value DECIMAL(10,2) DEFAULT 0,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create landing pages table
CREATE TABLE public.marketing_landing_pages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL,
  campaign_id UUID REFERENCES public.marketing_campaigns(id),
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  conversion_goal TEXT NOT NULL,
  tracking_code TEXT, -- For Google Analytics/custom tracking
  meta_ads_pixel_id TEXT,
  google_ads_conversion_id TEXT,
  total_visits INTEGER DEFAULT 0,
  total_conversions INTEGER DEFAULT 0,
  conversion_rate DECIMAL(5,2) DEFAULT 0,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'paused', 'draft')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create ads integrations table
CREATE TABLE public.marketing_ads_integrations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL,
  platform TEXT NOT NULL, -- 'meta', 'google'
  access_token TEXT,
  client_id TEXT,
  client_secret TEXT,
  account_id TEXT,
  is_active BOOLEAN DEFAULT true,
  last_sync_at TIMESTAMP WITH TIME ZONE,
  sync_status TEXT DEFAULT 'pending' CHECK (sync_status IN ('pending', 'syncing', 'success', 'error')),
  sync_error TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.marketing_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketing_tracking_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketing_landing_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketing_ads_integrations ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for marketing_leads
CREATE POLICY "Users can view their company leads"
ON public.marketing_leads
FOR SELECT
USING (
  company_id IN (
    SELECT company_id 
    FROM public.profiles 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can create leads for their company"
ON public.marketing_leads
FOR INSERT
WITH CHECK (
  company_id IN (
    SELECT company_id 
    FROM public.profiles 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can update their company leads"
ON public.marketing_leads
FOR UPDATE
USING (
  company_id IN (
    SELECT company_id 
    FROM public.profiles 
    WHERE user_id = auth.uid()
  )
);

-- Create RLS policies for marketing_tracking_events
CREATE POLICY "Users can view their company tracking events"
ON public.marketing_tracking_events
FOR SELECT
USING (
  company_id IN (
    SELECT company_id 
    FROM public.profiles 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can create tracking events for their company"
ON public.marketing_tracking_events
FOR INSERT
WITH CHECK (
  company_id IN (
    SELECT company_id 
    FROM public.profiles 
    WHERE user_id = auth.uid()
  )
);

-- Create RLS policies for marketing_landing_pages
CREATE POLICY "Users can view their company landing pages"
ON public.marketing_landing_pages
FOR SELECT
USING (
  company_id IN (
    SELECT company_id 
    FROM public.profiles 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can create landing pages for their company"
ON public.marketing_landing_pages
FOR INSERT
WITH CHECK (
  company_id IN (
    SELECT company_id 
    FROM public.profiles 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can update their company landing pages"
ON public.marketing_landing_pages
FOR UPDATE
USING (
  company_id IN (
    SELECT company_id 
    FROM public.profiles 
    WHERE user_id = auth.uid()
  )
);

-- Create RLS policies for marketing_ads_integrations
CREATE POLICY "Users can view their company ads integrations"
ON public.marketing_ads_integrations
FOR SELECT
USING (
  company_id IN (
    SELECT company_id 
    FROM public.profiles 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can manage their company ads integrations"
ON public.marketing_ads_integrations
FOR ALL
USING (
  company_id IN (
    SELECT company_id 
    FROM public.profiles 
    WHERE user_id = auth.uid()
  )
);

-- Create triggers for updated_at
CREATE TRIGGER update_marketing_leads_updated_at
  BEFORE UPDATE ON public.marketing_leads
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_marketing_landing_pages_updated_at
  BEFORE UPDATE ON public.marketing_landing_pages
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_marketing_ads_integrations_updated_at
  BEFORE UPDATE ON public.marketing_ads_integrations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for better performance
CREATE INDEX idx_marketing_leads_company_id ON public.marketing_leads(company_id);
CREATE INDEX idx_marketing_leads_campaign_id ON public.marketing_leads(campaign_id);
CREATE INDEX idx_marketing_leads_source ON public.marketing_leads(source);
CREATE INDEX idx_marketing_leads_status ON public.marketing_leads(status);
CREATE INDEX idx_marketing_leads_created_at ON public.marketing_leads(created_at);

CREATE INDEX idx_marketing_tracking_events_company_id ON public.marketing_tracking_events(company_id);
CREATE INDEX idx_marketing_tracking_events_campaign_id ON public.marketing_tracking_events(campaign_id);
CREATE INDEX idx_marketing_tracking_events_event_type ON public.marketing_tracking_events(event_type);
CREATE INDEX idx_marketing_tracking_events_source ON public.marketing_tracking_events(source);
CREATE INDEX idx_marketing_tracking_events_created_at ON public.marketing_tracking_events(created_at);

CREATE INDEX idx_marketing_landing_pages_company_id ON public.marketing_landing_pages(company_id);
CREATE INDEX idx_marketing_landing_pages_campaign_id ON public.marketing_landing_pages(campaign_id);
CREATE INDEX idx_marketing_landing_pages_status ON public.marketing_landing_pages(status);

CREATE INDEX idx_marketing_ads_integrations_company_id ON public.marketing_ads_integrations(company_id);
CREATE INDEX idx_marketing_ads_integrations_platform ON public.marketing_ads_integrations(platform);