-- FASE 3 corrigida: View produtos por espécie sem product_hint
create or replace view public.v_products_by_species as
select 
  p.id as product_id, p.name as product_name, p.sku, p.description,
  p.unit_of_measure, p.price, p.processing_type, p.hub_company_id,
  p.company_id, p.is_active, p.wood_essence,
  sc.id as species_id, sc.popular_name, sc.scientific_name
from public.products p
inner join public.species_catalog sc 
  on lower(trim(p.wood_essence)) = lower(trim(sc.popular_name))
  and p.hub_company_id = sc.hub_company_id
where p.is_active = true
order by sc.popular_name, p.name;

alter view public.v_products_by_species set (security_invoker = on);