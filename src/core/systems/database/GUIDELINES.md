# Database Guidelines - Padrões para Módulos

## Princípio Fundamental

**TODO módulo que usa banco de dados DEVE ter uma pasta `database/` com documentação completa.**

---

## 📁 Estrutura Obrigatória

### Para Módulos que USAM Banco de Dados

```
src/modules/{nome-do-modulo}/
└── database/                    ← OBRIGATÓRIO
    ├── README.md                ← OBRIGATÓRIO
    ├── schema.sql               ← OBRIGATÓRIO
    ├── tables.md                ← OBRIGATÓRIO
    ├── relations.md             ← OBRIGATÓRIO (se tem FKs)
    ├── triggers.sql             ← Se usa triggers/functions
    ├── rls-policies.sql         ← Se usa RLS
    └── seed.sql                 ← Se precisa dados iniciais
```

### Para Módulos que NÃO Usam Banco de Dados

- **Não** criar pasta `database/`
- Documentar no `README.md` do módulo: "Este módulo não usa banco de dados próprio"

---

## 📋 Conteúdo de Cada Arquivo

### 1. `README.md` (Obrigatório)

Deve conter:

- ✅ Visão geral do que o módulo armazena no BD
- ✅ Lista de todas as tabelas usadas
- ✅ Dependências de outras tabelas/módulos
- ✅ Ordem de instalação dos scripts
- ✅ Como validar que instalação funcionou

**Template:**

```markdown
# Database - Módulo {Nome}

## Tabelas Criadas
- `tabela1` - Descrição
- `tabela2` - Descrição

## Tabelas Usadas (de outros módulos)
- `profiles` (Core) - Para user_id, created_by, etc
- `companies` (CRM) - Para relacionar com empresas

## Dependências
Este módulo requer:
- ✅ Core (profiles, settings)
- ✅ CRM (se aplicável)

## Instalação
1. Executar `schema.sql`
2. Executar `triggers.sql` (se existir)
3. Executar `rls-policies.sql`
4. Executar `seed.sql` (opcional)

## Validação
```sql
SELECT COUNT(*) FROM tabela1; -- Deve existir
```

```

### 2. `schema.sql` (Obrigatório)

Script SQL completo e executável com:

```sql
-- ==========================================
-- MÓDULO: {NOME}
-- Descrição: {descrição breve}
-- Dependências: {listar dependências}
-- ==========================================

-- 1. CRIAR TABELAS
CREATE TABLE IF NOT EXISTS nome_tabela (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  -- ... outros campos
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. CRIAR ÍNDICES
CREATE INDEX IF NOT EXISTS idx_nome_user_id ON nome_tabela(user_id);

-- 3. COMENTÁRIOS
COMMENT ON TABLE nome_tabela IS 'Descrição da tabela';
COMMENT ON COLUMN nome_tabela.campo IS 'Descrição do campo';

-- ==========================================
-- FIM DO SCHEMA
-- ==========================================
```

**Princípios:**

- ✅ Usar `IF NOT EXISTS` para segurança
- ✅ Sempre incluir `user_id` (FK para auth.users ou profiles)
- ✅ Sempre incluir `created_at` e `updated_at`
- ✅ Usar `ON DELETE CASCADE` apropriadamente
- ✅ Adicionar comentários nas tabelas e campos importantes

### 3. `tables.md` (Obrigatório)

Documentação detalhada de cada tabela:

```markdown
# Tabelas - Módulo {Nome}

## `nome_tabela`

**Descrição**: Armazena dados de...

### Campos

| Campo | Tipo | Nullable | Default | Descrição |
|-------|------|----------|---------|-----------|
| id | UUID | NOT NULL | gen_random_uuid() | ID único |
| user_id | UUID | NOT NULL | - | Usuário proprietário |
| campo | TEXT | NULL | - | Descrição do campo |
| created_at | TIMESTAMPTZ | NOT NULL | NOW() | Data de criação |

### Relacionamentos

- `user_id` → `auth.users.id` (CASCADE)
- `outra_fk` → `outra_tabela.id`

### Índices

- `idx_nome_user_id` - Performance em queries por usuário

### Uso no Código

- `src/modules/{modulo}/hooks/useNome.ts` - Hook principal
- `src/modules/{modulo}/services/nomeService.ts` - Service layer
```

### 4. `relations.md` (Obrigatório se tem FKs)

Diagrama ER em Mermaid:

```markdown
# Relações - Módulo {Nome}

## Diagrama ER

\`\`\`mermaid
erDiagram
    profiles ||--o{ minhas_tabelas : owns
    minhas_tabelas }o--|| outra_tabela : references
\`\`\`

## Descrição dos Relacionamentos

### profiles → minhas_tabelas (1:N)
- **Tipo**: One-to-Many
- **Campo**: `user_id`
- **On Delete**: CASCADE
- **Descrição**: Cada usuário pode ter múltiplos registros

### minhas_tabelas → outra_tabela (N:1)
- **Tipo**: Many-to-One
- **Campo**: `outra_id`
- **On Delete**: RESTRICT
- **Descrição**: Cada registro referencia outra entidade
```

### 5. `triggers.sql` (Se usa triggers)

Functions e triggers:

```sql
-- Function personalizada
CREATE OR REPLACE FUNCTION minha_function()
RETURNS TRIGGER AS $$
BEGIN
  -- lógica
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger
DROP TRIGGER IF EXISTS meu_trigger ON tabela;
CREATE TRIGGER meu_trigger
  BEFORE INSERT ON tabela
  FOR EACH ROW
  EXECUTE FUNCTION minha_function();
```

### 6. `rls-policies.sql` (Se usa RLS)

Policies de Row Level Security:

```sql
-- Habilitar RLS
ALTER TABLE tabela ENABLE ROW LEVEL SECURITY;

-- Policy: Usuários veem apenas próprios registros
DROP POLICY IF EXISTS "Users view own records" ON tabela;
CREATE POLICY "Users view own records" ON tabela
  FOR SELECT
  USING (auth.uid() = user_id);

-- Policy: Admins veem tudo
DROP POLICY IF EXISTS "Admins view all" ON tabela;
CREATE POLICY "Admins view all" ON tabela
  FOR SELECT
  USING (is_admin());
```

### 7. `seed.sql` (Opcional)

Dados iniciais importantes:

```sql
-- Dados padrão que o módulo precisa para funcionar
INSERT INTO tabela (id, name, type) VALUES
  ('uuid-fixo-1', 'Padrão 1', 'tipo1'),
  ('uuid-fixo-2', 'Padrão 2', 'tipo2')
ON CONFLICT (id) DO NOTHING;
```

---

## 🚫 O Que NÃO Fazer

### ❌ NUNCA Modificar Tabelas do Core

```sql
-- ❌ ERRADO - Não adicionar campos em profiles
ALTER TABLE profiles ADD COLUMN meu_campo TEXT;

-- ✅ CERTO - Criar tabela própria
CREATE TABLE meus_dados_usuario (
  user_id UUID REFERENCES profiles(id),
  meu_campo TEXT
);
```

### ❌ NUNCA Hardcod

ar UUIDs de Usuários

```sql
-- ❌ ERRADO
INSERT INTO tabela (user_id) VALUES ('abc-123-...');

-- ✅ CERTO - Usar auth.uid() ou variável
INSERT INTO tabela (user_id) VALUES (auth.uid());
```

### ❌ NUNCA Criar Tabelas Sem Documentação

Se criou tabela, DEVE documentar em `tables.md`.

---

## ✅ Boas Práticas

### 1. Sempre Referenciar Usuários

Toda tabela que pertence a um usuário DEVE ter:

```sql
user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE
```

### 2. Sempre Incluir Timestamps

```sql
created_at TIMESTAMPTZ DEFAULT NOW(),
updated_at TIMESTAMPTZ DEFAULT NOW()
```

E criar trigger para `updated_at`:

```sql
CREATE TRIGGER update_{tabela}_updated_at
  BEFORE UPDATE ON {tabela}
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
```

### 3. Sempre Usar RLS

Proteja dados dos usuários:

```sql
ALTER TABLE tabela ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own data" ON tabela
  FOR SELECT
  USING (auth.uid() = user_id);
```

### 4. Sempre Adicionar Comentários

```sql
COMMENT ON TABLE tabela IS 'Descrição clara do propósito';
COMMENT ON COLUMN tabela.campo_complexo IS 'Explicação do campo';
```

### 5. Sempre Usar IF NOT EXISTS

Scripts devem ser idempotentes:

```sql
CREATE TABLE IF NOT EXISTS nome (...);
CREATE INDEX IF NOT EXISTS idx_nome ON tabela(campo);
```

---

## 📊 Checklist de Qualidade

Antes de considerar a documentação de BD completa:

### Estrutura

- [ ] Pasta `database/` criada
- [ ] Todos os arquivos obrigatórios presentes
- [ ] Arquivos opcionais presentes se aplicável

### Conteúdo

- [ ] README.md está completo e claro
- [ ] schema.sql pode ser executado sem erros
- [ ] Todas as tabelas documentadas em tables.md
- [ ] Relacionamentos documentados em relations.md
- [ ] Triggers documentados e incluídos
- [ ] RLS policies documentadas e incluídas

### Qualidade do SQL

- [ ] Scripts são idempotentes (IF NOT EXISTS)
- [ ] Todas as FKs têm ON DELETE especificado
- [ ] Índices criados para campos usados em WHERE/JOIN
- [ ] Comentários em tabelas e campos importantes
- [ ] Constraints de validação incluídas

### Segurança

- [ ] RLS habilitado em todas as tabelas
- [ ] Policies impedem acesso não autorizado
- [ ] Functions críticas usam SECURITY DEFINER
- [ ] Não há SQL injection possível

### Portabilidade

- [ ] Dependências explicitamente declaradas
- [ ] Scripts podem ser executados em ordem
- [ ] Nenhum hardcode de UUIDs ou dados específicos
- [ ] Dados de seed separados do schema

---

## 🎯 Exemplo Completo

Veja `src/modules/__template__/database/` para exemplos completos de cada arquivo.

Veja `src/core/database/` para referência de implementação real.

---

## 📚 Referências

- [Supabase Database Documentation](https://supabase.com/docs/guides/database)
- [PostgreSQL Best Practices](https://wiki.postgresql.org/wiki/Don%27t_Do_This)
- [Row Level Security Guide](https://supabase.com/docs/guides/auth/row-level-security)

---

**Criado**: 10 de Outubro de 2025  
**Versão**: 1.0  
**Mantido por**: Core Team
