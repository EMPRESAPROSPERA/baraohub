-- Add dimension_schema to mod_stock.categories
alter table mod_stock.categories 
add column if not exists dimension_schema text default 'general';

-- Update view to include dimension_schema
create or replace view public.vw_mod_stock_categories as
select 
    id,
    name,
    description,
    is_active,
    hub_company_id,
    created_at,
    updated_at,
    parent_id,
    slug,
    dimension_schema
from mod_stock.categories;

-- Grant permissions again just in case replacment drops them (though for views it usually persists but good practice)
grant select on public.vw_mod_stock_categories to authenticated;
grant select on public.vw_mod_stock_categories to service_role;
