-- Automação interna (flows, nodes e conexões)
-- Suporte a versionamento, status e variáveis por empresa (multi-tenant)

create table if not exists automation_flows (
  id uuid primary key default uuid_generate_v4(),
  hub_company_id uuid references core_hub_companies(id) not null,
  name text not null,
  description text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  version integer not null default 1,
  variables jsonb not null default '{}'::jsonb,
  definition jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_automation_flows_company on automation_flows(hub_company_id);
create index if not exists idx_automation_flows_status on automation_flows(status);
create index if not exists idx_automation_flows_version on automation_flows(id, version desc);

create table if not exists automation_nodes (
  id uuid primary key default uuid_generate_v4(),
  flow_id uuid not null references automation_flows(id) on delete cascade,
  type text not null check (type in ('trigger', 'action', 'condition')),
  name text not null,
  config jsonb not null default '{}'::jsonb,
  position jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_automation_nodes_flow on automation_nodes(flow_id);
create index if not exists idx_automation_nodes_type on automation_nodes(type);

create table if not exists automation_connections (
  id uuid primary key default uuid_generate_v4(),
  flow_id uuid not null references automation_flows(id) on delete cascade,
  from_node_id uuid not null references automation_nodes(id) on delete cascade,
  to_node_id uuid not null references automation_nodes(id) on delete cascade,
  path_label text,
  condition jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_automation_connections_flow on automation_connections(flow_id);
create index if not exists idx_automation_connections_from_to on automation_connections(from_node_id, to_node_id);

alter table automation_flows enable row level security;
alter table automation_nodes enable row level security;
alter table automation_connections enable row level security;

create policy "Automation flows are isolated by hub company" on automation_flows
  for select using (user_has_access_to_company(hub_company_id));

create policy "Insert automation flows per company" on automation_flows
  for insert with check (user_has_access_to_company(hub_company_id));

create policy "Update automation flows per company" on automation_flows
  for update using (user_has_access_to_company(hub_company_id))
  with check (user_has_access_to_company(hub_company_id));

create policy "Delete automation flows per company" on automation_flows
  for delete using (user_has_access_to_company(hub_company_id));

create policy "Automation nodes follow parent flow access" on automation_nodes
  for select using (
    exists (
      select 1 from automation_flows f
      where f.id = flow_id and user_has_access_to_company(f.hub_company_id)
    )
  );

create policy "Insert automation nodes follow parent flow" on automation_nodes
  for insert with check (
    exists (
      select 1 from automation_flows f
      where f.id = flow_id and user_has_access_to_company(f.hub_company_id)
    )
  );

create policy "Update automation nodes follow parent flow" on automation_nodes
  for update using (
    exists (
      select 1 from automation_flows f
      where f.id = flow_id and user_has_access_to_company(f.hub_company_id)
    )
  )
  with check (
    exists (
      select 1 from automation_flows f
      where f.id = flow_id and user_has_access_to_company(f.hub_company_id)
    )
  );

create policy "Delete automation nodes follow parent flow" on automation_nodes
  for delete using (
    exists (
      select 1 from automation_flows f
      where f.id = flow_id and user_has_access_to_company(f.hub_company_id)
    )
  );

create policy "Automation connections follow parent flow access" on automation_connections
  for select using (
    exists (
      select 1 from automation_flows f
      where f.id = flow_id and user_has_access_to_company(f.hub_company_id)
    )
  );

create policy "Insert automation connections follow parent flow" on automation_connections
  for insert with check (
    exists (
      select 1 from automation_flows f
      where f.id = flow_id and user_has_access_to_company(f.hub_company_id)
    )
  );

create policy "Update automation connections follow parent flow" on automation_connections
  for update using (
    exists (
      select 1 from automation_flows f
      where f.id = flow_id and user_has_access_to_company(f.hub_company_id)
    )
  )
  with check (
    exists (
      select 1 from automation_flows f
      where f.id = flow_id and user_has_access_to_company(f.hub_company_id)
    )
  );

create policy "Delete automation connections follow parent flow" on automation_connections
  for delete using (
    exists (
      select 1 from automation_flows f
      where f.id = flow_id and user_has_access_to_company(f.hub_company_id)
    )
  );
