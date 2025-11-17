-- ============================================================================
-- FASE 1: CATÁLOGO NORMALIZADO DE ESPÉCIES DE MADEIRA
-- Sistema: Barão das Madeiras - Módulo DOF
-- ============================================================================

-- 1. Criar tabela de catálogo de espécies
create table if not exists public.species_catalog (
  id uuid primary key default gen_random_uuid(),
  hub_company_id uuid not null references public.core_hub_companies(id) on delete cascade,
  popular_name text not null,
  scientific_name text not null,
  is_global boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  constraint species_catalog_unique_per_company unique (hub_company_id, popular_name, scientific_name)
);

-- 2. Índices para performance
create index if not exists idx_species_catalog_company 
  on public.species_catalog(hub_company_id, popular_name);

create index if not exists idx_species_catalog_global 
  on public.species_catalog(is_global) where is_global = true;

-- 3. Trigger para updated_at
create or replace function public.update_species_catalog_updated_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger trg_species_catalog_updated_at
  before update on public.species_catalog
  for each row
  execute function public.update_species_catalog_updated_at();

-- 4. RLS Policies
alter table public.species_catalog enable row level security;

-- Policy: Usuários podem ver espécies globais OU da própria empresa
create policy "species_select_global_or_company"
  on public.species_catalog for select 
  using (
    is_global = true 
    OR hub_company_id in (
      select company_id from public.profiles where user_id = auth.uid()
    )
  );

-- Policy: Apenas usuários da empresa podem gerenciar suas espécies
create policy "species_manage_own_company"
  on public.species_catalog for all 
  using (
    hub_company_id in (
      select company_id from public.profiles where user_id = auth.uid()
    )
  )
  with check (
    hub_company_id in (
      select company_id from public.profiles where user_id = auth.uid()
    )
  );

-- 5. Popular catálogo com espécies fornecidas pelo usuário
-- IMPORTANTE: Ajustar hub_company_id conforme empresa "Barão das Madeiras"
do $$
declare
  v_barao_madeiras_id uuid;
begin
  -- Buscar ID da empresa Barão das Madeiras
  select id into v_barao_madeiras_id
  from public.core_hub_companies
  where code = 'barao_madeiras' or legal_name ilike '%madeiras%'
  limit 1;

  -- Se encontrou a empresa, popular espécies
  if v_barao_madeiras_id is not null then
    insert into public.species_catalog (hub_company_id, popular_name, scientific_name, is_global) values
      (v_barao_madeiras_id, 'Cedrinho', 'Erisma uncinatum', true),
      (v_barao_madeiras_id, 'Champagne', 'Dipteryx odorata', true),
      (v_barao_madeiras_id, 'Cumaru', 'Dipteryx trifoliata', true),
      (v_barao_madeiras_id, 'Champanhe', 'Dipteryx spp.', true),
      (v_barao_madeiras_id, 'Garapeira', 'Apuleia molaris', true),
      (v_barao_madeiras_id, 'Garapeira', 'Apuleia leiocarpa', true),
      (v_barao_madeiras_id, 'Cambará-preto', 'Qualea albiflora', true),
      (v_barao_madeiras_id, 'Cambará', 'Vochysia divergens', true),
      (v_barao_madeiras_id, 'Cumaru', 'Dipteryx odorata', true),
      (v_barao_madeiras_id, 'Pequi', 'Caryocar villosum', true),
      (v_barao_madeiras_id, 'Cambará', 'Qualea paraensis', true)
    on conflict (hub_company_id, popular_name, scientific_name) do nothing;

    raise notice 'Espécies cadastradas com sucesso para empresa %', v_barao_madeiras_id;
  else
    raise warning 'Empresa Barão das Madeiras não encontrada. Espécies não foram cadastradas.';
  end if;
end;
$$;

-- 6. Adicionar coluna species_id em mod_erp_stock_dof_lotes
alter table public.mod_erp_stock_dof_lotes 
  add column if not exists species_id uuid references public.species_catalog(id);

-- 7. Criar índice para FK
create index if not exists idx_dof_lotes_species 
  on public.mod_erp_stock_dof_lotes(species_id);

-- 8. Comentários para documentação
comment on table public.species_catalog is 'Catálogo normalizado de espécies de madeira com nome popular e científico';
comment on column public.species_catalog.is_global is 'Espécies globais são visíveis para todas as empresas';
comment on column public.mod_erp_stock_dof_lotes.species_id is 'FK para catálogo de espécies - substitui wood_species (texto livre)';

-- 9. Query de validação
do $$
declare
  v_count int;
begin
  select count(*) into v_count from public.species_catalog;
  raise notice 'Total de espécies cadastradas: %', v_count;
end;
$$;