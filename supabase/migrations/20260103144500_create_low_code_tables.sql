-- Tabela para armazenar os layouts das telas (Visual Builder)
CREATE TABLE IF NOT EXISTS public.ui_layouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    layout_json JSONB NOT NULL, -- O desenho da tela (estrutura do Builder)
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

-- Tabela para armazenar os fluxos de automação (LogicFlow)
CREATE TABLE IF NOT EXISTS public.automation_workflows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    logic_json JSONB NOT NULL, -- O grafo do LogicFlow (nodes e edges)
    n8n_webhook_url TEXT, -- URL do webhook mestre no n8n (opcional, se não for dinâmico)
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

-- Políticas de Segurança (RLS) - Exemplo básico
ALTER TABLE ui_layouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_workflows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow read access to authenticated users" ON ui_layouts
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow write access to authenticated users" ON ui_layouts
    FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Allow update access to authenticated users" ON ui_layouts
    FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Allow read access to authenticated users" ON automation_workflows
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow write access to authenticated users" ON automation_workflows
    FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Allow update access to authenticated users" ON automation_workflows
    FOR UPDATE TO authenticated USING (true);
