-- Migration 006: Seeds
-- Dados iniciais do sistema

-- Inserir níveis de acesso padrão
INSERT INTO core_access_levels (name, description, permissions) VALUES
('superadmin', 'Super Administrador', '{"all": true}'::jsonb),
('admin', 'Administrador', '{"users": true, "settings": true, "modules": true}'::jsonb),
('manager', 'Gerente', '{"users": true, "reports": true}'::jsonb),
('user', 'Usuário', '{"profile": true}'::jsonb)
ON CONFLICT (name) DO NOTHING;

-- Inserir roles de usuário padrão
INSERT INTO core_user_roles (name, description, permissions) VALUES
('superadmin', 'Super Administrador', '{"all": true}'::jsonb),
('admin', 'Administrador', '{"users": true, "settings": true}'::jsonb),
('manager', 'Gerente', '{"users": true, "reports": true}'::jsonb),
('user', 'Usuário', '{"profile": true}'::jsonb)
ON CONFLICT (name) DO NOTHING;

-- Inserir regras de acesso para módulos core
INSERT INTO core_module_access_rules (module_id, access_level, permissions) VALUES
('core', 'superadmin', '{"all": true}'::jsonb),
('core', 'admin', '{"users": true, "settings": true}'::jsonb),
('configuracoes', 'admin', '{"all": true}'::jsonb),
('configuracoes', 'manager', '{"view": true}'::jsonb)
ON CONFLICT DO NOTHING;

-- Inserir configurações padrão
INSERT INTO core_settings (key, value, description, category, is_public) VALUES
('app_name', '"MP Consórcio"', 'Nome da aplicação', 'general', true),
('app_version', '"2.0.0"', 'Versão da aplicação', 'general', true),
('maintenance_mode', 'false', 'Modo de manutenção', 'system', false),
('max_file_size', '10485760', 'Tamanho máximo de arquivo (bytes)', 'system', false)
ON CONFLICT (key) DO NOTHING;
