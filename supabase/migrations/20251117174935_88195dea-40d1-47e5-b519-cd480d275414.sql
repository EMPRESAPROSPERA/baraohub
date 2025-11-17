-- FASE 2: Criar ENUM para tipos de processamento
do $$ begin
  create type public.product_processing_type as enum ('madeira_beneficiada', 'madeira_serrada', 'produto_acabado');
exception when duplicate_object then
  null;
end $$;

-- Adicionar coluna processing_type
alter table public.products add column if not exists processing_type public.product_processing_type;

-- Índice
create index if not exists idx_products_processing_type on public.products(processing_type);