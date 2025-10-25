-- Migration 005: Storage Buckets
-- Configuração de buckets de armazenamento

-- NOTA: Criação de buckets é feita via Supabase Storage API
-- Este arquivo serve como documentação das políticas necessárias

-- Comentário: Buckets são criados programaticamente via:
-- supabase.storage.createBucket('avatars', { public: true })
-- supabase.storage.createBucket('documents', { public: false })
-- supabase.storage.createBucket('uploads', { public: false })