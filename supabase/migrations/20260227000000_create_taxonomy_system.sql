-- ============================================
-- Story 4.1: Recursive Taxonomy System
-- ============================================

-- 1. catalog_niches
CREATE TABLE IF NOT EXISTS mod_stock.catalog_niches (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hub_company_id UUID NOT NULL,
  slug           TEXT NOT NULL UNIQUE,
  name           TEXT NOT NULL,
  description    TEXT,
  icon           TEXT,
  config         JSONB NOT NULL DEFAULT '{}',
  created_at     TIMESTAMPTZ DEFAULT now(),
  updated_at     TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_catalog_niches_hub  ON mod_stock.catalog_niches(hub_company_id);
CREATE INDEX idx_catalog_niches_slug ON mod_stock.catalog_niches(slug);

-- 2. taxonomy_terms (recursive)
CREATE TABLE IF NOT EXISTS mod_stock.taxonomy_terms (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hub_company_id UUID NOT NULL,
  nicho_id       UUID NOT NULL REFERENCES mod_stock.catalog_niches(id) ON DELETE CASCADE,
  parent_term_id UUID REFERENCES mod_stock.taxonomy_terms(id) ON DELETE CASCADE,
  name           TEXT NOT NULL,
  slug           TEXT NOT NULL,
  description    TEXT,
  icon           TEXT,
  level          INT NOT NULL DEFAULT 1,
  is_leaf        BOOLEAN NOT NULL DEFAULT false,
  position       INT NOT NULL DEFAULT 0,
  metadata       JSONB,
  created_at     TIMESTAMPTZ DEFAULT now(),
  updated_at     TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT uq_taxonomy_terms_nicho_slug_parent UNIQUE (nicho_id, slug, parent_term_id)
);
CREATE INDEX idx_taxonomy_terms_nicho  ON mod_stock.taxonomy_terms(nicho_id);
CREATE INDEX idx_taxonomy_terms_parent ON mod_stock.taxonomy_terms(parent_term_id);
CREATE INDEX idx_taxonomy_terms_leaf   ON mod_stock.taxonomy_terms(is_leaf);

-- 3. product_taxonomy (junction: catalog_items ↔ taxonomy_terms)
CREATE TABLE IF NOT EXISTS mod_stock.product_taxonomy (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id       UUID NOT NULL REFERENCES mod_stock.catalog_items(id) ON DELETE CASCADE,
  taxonomy_term_id UUID NOT NULL REFERENCES mod_stock.taxonomy_terms(id) ON DELETE CASCADE,
  term_level       INT NOT NULL,
  created_at       TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT uq_product_taxonomy UNIQUE (product_id, taxonomy_term_id)
);
CREATE INDEX idx_product_taxonomy_product ON mod_stock.product_taxonomy(product_id);
CREATE INDEX idx_product_taxonomy_term    ON mod_stock.product_taxonomy(taxonomy_term_id);

-- 4. product_attributes (dynamic attributes per nicho)
CREATE TABLE IF NOT EXISTS mod_stock.product_attributes (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hub_company_id UUID NOT NULL,
  nicho_id       UUID NOT NULL REFERENCES mod_stock.catalog_niches(id) ON DELETE CASCADE,
  name           TEXT NOT NULL,
  slug           TEXT NOT NULL,
  description    TEXT,
  type           TEXT NOT NULL,
  is_required    BOOLEAN NOT NULL DEFAULT false,
  options        JSONB,
  validation     JSONB,
  position       INT NOT NULL DEFAULT 0,
  metadata       JSONB,
  created_at     TIMESTAMPTZ DEFAULT now(),
  updated_at     TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT uq_product_attributes_nicho_slug UNIQUE (nicho_id, slug)
);
CREATE INDEX idx_product_attributes_nicho ON mod_stock.product_attributes(nicho_id);

-- 5. taxonomy_audit
CREATE TABLE IF NOT EXISTS mod_stock.taxonomy_audit (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hub_company_id UUID NOT NULL,
  entity_type    TEXT NOT NULL,
  entity_id      UUID NOT NULL,
  action         TEXT NOT NULL,
  changes        JSONB NOT NULL DEFAULT '{}',
  user_id        UUID,
  created_at     TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_taxonomy_audit_hub    ON mod_stock.taxonomy_audit(hub_company_id);
CREATE INDEX idx_taxonomy_audit_entity ON mod_stock.taxonomy_audit(entity_type, entity_id);

-- 6. nicho_id em catalog_items (nullable, backward compatible)
ALTER TABLE mod_stock.catalog_items
  ADD COLUMN IF NOT EXISTS nicho_id UUID REFERENCES mod_stock.catalog_niches(id);
CREATE INDEX idx_catalog_items_nicho ON mod_stock.catalog_items(nicho_id);
