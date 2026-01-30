-- Add slug column to mod_stock.wood_types
ALTER TABLE mod_stock.wood_types ADD COLUMN IF NOT EXISTS slug text;

-- Function to slugify text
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

-- Trigger function
CREATE OR REPLACE FUNCTION mod_stock.set_wood_type_slug()
RETURNS trigger AS $$
BEGIN
  -- Generate slug from nome_popular
  IF NEW.nome_popular IS NOT NULL THEN
    NEW.slug := public.slugify(NEW.nome_popular);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop trigger if exists
DROP TRIGGER IF EXISTS tr_wood_types_slug ON mod_stock.wood_types;

-- Create trigger
CREATE TRIGGER tr_wood_types_slug
BEFORE INSERT OR UPDATE ON mod_stock.wood_types
FOR EACH ROW
EXECUTE FUNCTION mod_stock.set_wood_type_slug();

-- Update existing rows
UPDATE mod_stock.wood_types SET slug = public.slugify(nome_popular) WHERE slug IS NULL;
