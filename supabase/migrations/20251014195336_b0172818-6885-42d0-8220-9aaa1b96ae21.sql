-- Habilitar realtime para a tabela products
ALTER TABLE products REPLICA IDENTITY FULL;

-- Adicionar a tabela products à publicação realtime
ALTER PUBLICATION supabase_realtime ADD TABLE products;