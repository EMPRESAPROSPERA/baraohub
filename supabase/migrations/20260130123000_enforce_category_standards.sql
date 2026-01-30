-- Enforce Category Standards: Uppercase Name + Slug
-- Table: mod_stock.categories

-- 1. Add slug column
ALTER TABLE mod_stock.categories ADD COLUMN IF NOT EXISTS slug text;

-- 2. Ensure slugify function exists (idempotent)
CREATE OR REPLACE FUNCTION public.slugify(value text)
RETURNS text AS $$
BEGIN
  -- Lowercase
  value := lower(value);
  -- Remove accents
  value := unaccent(value);
  -- Replace non-alphanumeric with hyphens
  value := regexp_replace(value, '[^a-z0-9]+', '-', 'g');
  -- Remove leading/trailing hyphens
  value := trim(BOTH '-' FROM value);
  RETURN value;
END;
$$ LANGUAGE plpgsql IMMUTABLE STRICT;

-- 3. Trigger Function
CREATE OR REPLACE FUNCTION mod_stock.normalize_category_data()
RETURNS trigger AS $$
BEGIN
  -- Force Uppercase Name
  NEW.name := UPPER(NEW.name);
  -- Generate Slug
  NEW.slug := public.slugify(NEW.name);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 4. Create Trigger
DROP TRIGGER IF EXISTS tr_normalize_category ON mod_stock.categories;

CREATE TRIGGER tr_normalize_category
BEFORE INSERT OR UPDATE ON mod_stock.categories
FOR EACH ROW
EXECUTE FUNCTION mod_stock.normalize_category_data();

-- 5. Backfill Existing Data
UPDATE mod_stock.categories 
SET 
  name = UPPER(name),
  slug = public.slugify(name);
