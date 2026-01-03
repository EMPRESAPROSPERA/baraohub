-- Migration: Create builder_presets table
-- Date: 2026-01-02
-- Description: Stores saved presets for visual builder modules

CREATE TABLE IF NOT EXISTS builder_presets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  module_type TEXT NOT NULL,
  settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_global BOOLEAN DEFAULT false,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  hub_company_id UUID REFERENCES core_hub_companies(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_builder_presets_hub_company_id ON builder_presets(hub_company_id);
CREATE INDEX IF NOT EXISTS idx_builder_presets_user_id ON builder_presets(user_id);
CREATE INDEX IF NOT EXISTS idx_builder_presets_module_type ON builder_presets(module_type);

-- Trigger for updated_at
CREATE TRIGGER update_builder_presets_updated_at
  BEFORE UPDATE ON builder_presets
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE builder_presets ENABLE ROW LEVEL SECURITY;

-- Policies

-- Select: Users can view presets from their company or their own private presets (if company is null for some reason, though unlikely in this multi-tenant setup)
CREATE POLICY "Users can view presets from their hub company"
  ON builder_presets FOR SELECT
  USING (hub_company_id IN (
    SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
  ));

-- Insert: Users can create presets for their company
CREATE POLICY "Users can insert presets for their hub company"
  ON builder_presets FOR INSERT
  WITH CHECK (hub_company_id IN (
    SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
  ));

-- Update: Users can update presets from their company
CREATE POLICY "Users can update presets from their hub company"
  ON builder_presets FOR UPDATE
  USING (hub_company_id IN (
    SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
  ));

-- Delete: Users can delete presets from their company
CREATE POLICY "Users can delete presets from their hub company"
  ON builder_presets FOR DELETE
  USING (hub_company_id IN (
    SELECT company_id FROM core_user_companies WHERE user_id = auth.uid()
  ));

COMMENT ON TABLE builder_presets IS 'Stores style presets for visual builder modules';
