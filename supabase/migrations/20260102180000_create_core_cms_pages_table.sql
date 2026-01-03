-- Migration: Create core_cms_pages table
-- Date: 2026-01-02
-- Description: Stores visual builder page layouts with multi-tenant support

CREATE TABLE IF NOT EXISTS core_cms_pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL,
  content jsonb, 
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  hub_company_id UUID REFERENCES core_hub_companies(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(slug, hub_company_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_core_cms_pages_hub_company_id ON core_cms_pages(hub_company_id);
CREATE INDEX IF NOT EXISTS idx_core_cms_pages_slug ON core_cms_pages(slug);

-- Trigger for updated_at
CREATE TRIGGER update_core_cms_pages_updated_at
  BEFORE UPDATE ON core_cms_pages
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE core_cms_pages ENABLE ROW LEVEL SECURITY;

-- Policies

-- Select: Public pages? Or restricted to company? Assuming company access for now + internal tools
CREATE POLICY "Users can view pages from their hub company"
  ON core_cms_pages FOR SELECT
  USING (hub_company_id IN (
    SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
  ));

-- Insert: Users can create pages for their company
CREATE POLICY "Users can insert pages for their hub company"
  ON core_cms_pages FOR INSERT
  WITH CHECK (hub_company_id IN (
    SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
  ));

-- Update: Users can update pages from their company
CREATE POLICY "Users can update pages from their hub company"
  ON core_cms_pages FOR UPDATE
  USING (hub_company_id IN (
    SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
  ));

-- Delete: Users can delete pages from their company
CREATE POLICY "Users can delete pages from their hub company"
  ON core_cms_pages FOR DELETE
  USING (hub_company_id IN (
    SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
  ));

COMMENT ON TABLE core_cms_pages IS 'Stores visual builder page layouts per company';
