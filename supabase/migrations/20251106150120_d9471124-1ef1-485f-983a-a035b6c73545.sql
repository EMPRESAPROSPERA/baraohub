-- Habilitar Realtime para tabelas de orçamentos
ALTER TABLE public.mod_comercial_orcamentos_propostas REPLICA IDENTITY FULL;
ALTER TABLE public.mod_comercial_orcamentos_itens REPLICA IDENTITY FULL;

-- Adicionar tabelas à publicação realtime se ainda não estiverem
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND schemaname = 'public' 
    AND tablename = 'mod_comercial_orcamentos_propostas'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.mod_comercial_orcamentos_propostas;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND schemaname = 'public' 
    AND tablename = 'mod_comercial_orcamentos_itens'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.mod_comercial_orcamentos_itens;
  END IF;
END $$;