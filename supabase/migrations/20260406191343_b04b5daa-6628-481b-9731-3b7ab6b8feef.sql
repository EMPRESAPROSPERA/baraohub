
CREATE TABLE public.scheduled_posts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  hub_company_id UUID NOT NULL,
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  campaign_id UUID NULL,
  platform TEXT NOT NULL,
  post_type TEXT NOT NULL,
  scheduled_date DATE NOT NULL,
  scheduled_time TEXT NOT NULL,
  content TEXT NOT NULL,
  media_urls JSONB NULL,
  status TEXT NOT NULL DEFAULT 'scheduled',
  published_at TIMESTAMP WITH TIME ZONE NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.scheduled_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view scheduled posts for their company"
  ON public.scheduled_posts
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can create scheduled posts"
  ON public.scheduled_posts
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own scheduled posts"
  ON public.scheduled_posts
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own scheduled posts"
  ON public.scheduled_posts
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
