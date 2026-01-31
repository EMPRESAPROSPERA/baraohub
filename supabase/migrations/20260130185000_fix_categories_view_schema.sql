-- Add dimension_schema to view
create or replace view public.vw_mod_stock_categories as
select 
    c.id,
    c.hub_company_id,
    c.name,
    c.slug,
    c.description,
    c.parent_id,
    c.is_active,
    c.dimension_schema, -- Added this field
    c.created_at,
    c.updated_at
from public.mod_estoque_produto_categoria c
where c.is_active = true;

-- Grant permissions again just in case replacment drops them (though for views it usually persists but good practice)
grant select on public.vw_mod_stock_categories to authenticated;
grant select on public.vw_mod_stock_categories to service_role;
