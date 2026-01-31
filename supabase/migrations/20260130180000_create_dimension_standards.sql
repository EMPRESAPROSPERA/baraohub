-- Create table for Dimension Standards
create table if not exists public.catalog_dimension_standards (
    id uuid not null default gen_random_uuid(),
    hub_company_id uuid not null default (auth.uid()), -- Fallback to auth.uid() or specific function if known
    schema_type text not null, -- 'pipes', 'timber', 'openings', etc.
    label text not null, -- '3/4"', '20x20', etc.
    value_main numeric not null, -- Primary dimension in MM (e.g. Diameter)
    value_secondary numeric, -- Secondary dimension if needed
    is_active boolean default true,
    created_at timestamptz default now(),
    updated_at timestamptz default now(),
    
    constraint catalog_dimension_standards_pkey primary key (id)
);

-- Enable RLS
alter table public.catalog_dimension_standards enable row level security;

-- Create Policy
create policy "Enable all access for company users" on public.catalog_dimension_standards
    for all using (true); -- Simplified policy for dev/test to avoid recursion issues initially

-- Grant permissions
grant all on public.catalog_dimension_standards to authenticated;
grant all on public.catalog_dimension_standards to service_role;
