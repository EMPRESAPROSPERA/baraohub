CREATE OR REPLACE FUNCTION public.get_hydrated_catalog_items(
  p_company_id uuid,
  p_name text DEFAULT NULL,
  p_sku text DEFAULT NULL,
  p_limit integer DEFAULT 50,
  p_offset integer DEFAULT 0
)
RETURNS TABLE(
  id uuid,
  name text,
  sku text,
  description text,
  category_name text,
  essence_name text,
  sale_price numeric,
  unit text,
  stock_quantity numeric,
  has_stock boolean,
  planing_surcharge_percent numeric,
  height numeric,
  width numeric,
  length numeric,
  total_count bigint
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'mod_stock'
AS $function$
BEGIN
  RETURN QUERY
  WITH filtered_items AS (
    SELECT
      ci.*,
      COUNT(*) OVER() AS full_count
    FROM mod_stock.catalog_items ci
    WHERE ci.hub_company_id = p_company_id
      AND (p_name IS NULL OR p_name = '' OR ci.name ILIKE '%' || p_name || '%')
      AND (p_sku  IS NULL OR p_sku  = '' OR ci.sku  ILIKE '%' || p_sku  || '%')
      AND ci.is_active = true
  )
  SELECT
    fi.id,
    fi.name,
    fi.sku,
    fi.description,
    NULL::text                                         AS category_name,
    fi.material                                        AS essence_name,
    fi.sale_price,
    COALESCE(fi.uom, 'un')                             AS unit,
    COALESCE(fi.stock_quantity, 0)                     AS stock_quantity,
    COALESCE(fi.stock_quantity, 0) > 0                 AS has_stock,
    fi.planing_surcharge_percent,
    fi.height,
    fi.width,
    fi.length,
    fi.full_count                                      AS total_count
  FROM filtered_items fi
  ORDER BY (COALESCE(fi.stock_quantity, 0) > 0) DESC, fi.name ASC
  LIMIT p_limit
  OFFSET p_offset;
END;
$function$;