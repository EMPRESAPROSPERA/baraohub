# Guia de Testes - Sistema WhatsApp Unificado

## 📋 Visão Geral

Este documento fornece um guia completo para testar o sistema WhatsApp após a unificação do multi-tenancy.

---

## ✅ Checklist Geral de Testes

### Migrações

- [ ] Migração 010 aplicada sem erros
- [ ] Migração 011 aplicada sem erros
- [ ] Campos antigos removidos
- [ ] Campos novos populados
- [ ] View `vw_whatsapp_contacts_with_scope` criada
- [ ] RLS policies atualizadas
- [ ] Índices criados

### Backend

- [ ] Instâncias globais visíveis para todos
- [ ] Instâncias com scope específico visíveis apenas para usuários autorizados
- [ ] Contatos herdam escopo da instância
- [ ] INSERT respeitando RLS
- [ ] UPDATE respeitando RLS
- [ ] DELETE respeitando RLS

### Frontend

- [ ] WhatsAppIntegrationConfig carrega instâncias
- [ ] Auto-seleção da primeira instância funciona
- [ ] Configuração de escopo (global/scope_set_id) funciona
- [ ] Salvar configuração persiste dados
- [ ] Aba "Contatos" exibe dados
- [ ] WhatsAppContactsList exibe todos os contatos acessíveis
- [ ] Estatísticas calculadas corretamente
- [ ] Busca filtra contatos
- [ ] Filtros (tipo, status) funcionam
- [ ] Imagens de perfil carregam ou exibem fallback
- [ ] Real-time updates funcionam

---

## 🧪 Testes de Backend

### Teste 1: Migração de Dados

#### Objetivo
Verificar se dados antigos foram convertidos corretamente para o novo sistema.

#### Passos

```sql
-- 1. Verificar que campos antigos foram removidos
\d mod_comercial_atendimento_whatsapp_instances

-- ✅ Não deve listar:
-- - instance_scope
-- - company_id (na tabela instances)
-- - user_access_type
-- - allowed_roles
-- - allowed_users

-- ✅ Deve listar:
-- - scope_set_id
-- - is_global
-- - effective_scope
```

```sql
-- 2. Verificar que todos os registros têm valores no sistema novo
SELECT 
  id,
  ev_name,
  is_global,
  effective_scope,
  scope_set_id
FROM mod_comercial_atendimento_whatsapp_instances;

-- ✅ Todas as linhas devem ter:
-- - is_global NOT NULL
-- - effective_scope NOT NULL
-- - scope_set_id preenchido se is_global = false
```

```sql
-- 3. Verificar que contatos não têm mais campos de empresa
\d mod_comercial_atendimento_whatsapp_contacts

-- ✅ Não deve listar:
-- - company_id
-- - hub_company_id

-- ✅ Deve listar:
-- - instance_id (NOT NULL)
```

```sql
-- 4. Verificar view criada
SELECT COUNT(*) FROM vw_whatsapp_contacts_with_scope;

-- ✅ Deve retornar o mesmo número de contatos da tabela
SELECT COUNT(*) FROM mod_comercial_atendimento_whatsapp_contacts;
```

---

### Teste 2: RLS - Instância Global

#### Objetivo
Verificar que instâncias globais são visíveis para todos os usuários.

#### Pré-Requisitos

```sql
-- Criar instância global (como admin)
INSERT INTO mod_comercial_atendimento_whatsapp_instances (
  ev_name,
  ev_status,
  is_global,
  effective_scope
) VALUES (
  'WhatsApp Global Test',
  'active',
  true,
  'global'
) RETURNING id;

-- Anote o ID: _________________
```

#### Passos

```sql
-- 1. Conectar como usuário da Empresa A
SET role <usuario_empresa_a>;

-- 2. Buscar instâncias
SELECT id, ev_name, is_global, effective_scope
FROM mod_comercial_atendimento_whatsapp_instances;

-- ✅ DEVE incluir "WhatsApp Global Test"

-- 3. Conectar como usuário da Empresa B
SET role <usuario_empresa_b>;

-- 4. Buscar instâncias
SELECT id, ev_name, is_global, effective_scope
FROM mod_comercial_atendimento_whatsapp_instances;

-- ✅ DEVE incluir "WhatsApp Global Test"
```

---

### Teste 3: RLS - Instância com Scope Específico

#### Objetivo
Verificar que instâncias com scope específico são visíveis apenas para usuários autorizados.

#### Pré-Requisitos

```sql
-- Criar scope set para Empresa A (como admin)
INSERT INTO sys_scope_sets (name, description)
VALUES ('Empresa A', 'Scope da Empresa A')
RETURNING id;

-- Anote o scope_set_id: _________________

-- Vincular scope à Empresa A
INSERT INTO sys_scopes (scope_set_id, scope_type, entity_id)
VALUES ('<scope_set_id>', 'company', '<company_a_id>');

-- Criar instância específica
INSERT INTO mod_comercial_atendimento_whatsapp_instances (
  ev_name,
  ev_status,
  is_global,
  scope_set_id,
  effective_scope
) VALUES (
  'WhatsApp Empresa A',
  'active',
  false,
  '<scope_set_id>',
  'company:<company_a_id>'
) RETURNING id;

-- Anote o ID: _________________
```

#### Passos

```sql
-- 1. Conectar como usuário da Empresa A
SET role <usuario_empresa_a>;

-- 2. Buscar instâncias
SELECT id, ev_name, is_global, scope_set_id
FROM mod_comercial_atendimento_whatsapp_instances;

-- ✅ DEVE incluir "WhatsApp Empresa A"

-- 3. Conectar como usuário da Empresa B
SET role <usuario_empresa_b>;

-- 4. Buscar instâncias
SELECT id, ev_name, is_global, scope_set_id
FROM mod_comercial_atendimento_whatsapp_instances;

-- ❌ NÃO DEVE incluir "WhatsApp Empresa A"
```

---

### Teste 4: Herança de Escopo nos Contatos

#### Objetivo
Verificar que contatos herdam o escopo da instância.

#### Pré-Requisitos

```sql
-- Usar instância global criada no Teste 2
-- Criar contato vinculado a instância global
INSERT INTO mod_comercial_atendimento_whatsapp_contacts (
  instance_id,
  ev_phone,
  ev_name
) VALUES (
  '<instance_global_id>',
  '5511999999999',
  'Contato Teste Global'
) RETURNING id;

-- Anote o ID: _________________
```

#### Passos

```sql
-- 1. Conectar como usuário da Empresa A
SET role <usuario_empresa_a>;

-- 2. Buscar contatos via view
SELECT 
  c.id,
  c.ev_phone,
  c.ev_name,
  c.scope_set_id,
  c.is_global,
  c.effective_scope
FROM vw_whatsapp_contacts_with_scope c
WHERE c.ev_phone = '5511999999999';

-- ✅ DEVE retornar o contato
-- ✅ is_global deve ser true
-- ✅ effective_scope deve ser 'global'

-- 3. Conectar como usuário da Empresa B
SET role <usuario_empresa_b>;

-- 4. Buscar contatos via view
SELECT 
  c.id,
  c.ev_phone,
  c.ev_name,
  c.is_global
FROM vw_whatsapp_contacts_with_scope c
WHERE c.ev_phone = '5511999999999';

-- ✅ DEVE retornar o contato (escopo global)
```

---

### Teste 5: INSERT com RLS

#### Objetivo
Verificar que usuários só podem inserir contatos em instâncias que têm acesso.

#### Passos

```sql
-- 1. Conectar como usuário da Empresa A
SET role <usuario_empresa_a>;

-- 2. Tentar inserir contato em instância global (deve funcionar)
INSERT INTO mod_comercial_atendimento_whatsapp_contacts (
  instance_id,
  ev_phone,
  ev_name
) VALUES (
  '<instance_global_id>',
  '5511888888888',
  'Contato Teste A'
);

-- ✅ Deve funcionar

-- 3. Tentar inserir contato em instância da Empresa B (deve falhar)
INSERT INTO mod_comercial_atendimento_whatsapp_contacts (
  instance_id,
  ev_phone,
  ev_name
) VALUES (
  '<instance_empresa_b_id>',
  '5511777777777',
  'Contato Teste B'
);

-- ❌ Deve falhar com: new row violates row-level security policy
```

---

### Teste 6: Performance

#### Objetivo
Verificar que queries estão usando índices corretamente.

#### Passos

```sql
-- 1. Explicar query de busca de instâncias
EXPLAIN ANALYZE
SELECT * FROM mod_comercial_atendimento_whatsapp_instances
WHERE is_global = true;

-- ✅ Deve usar: Index Scan using idx_whatsapp_instances_is_global

-- 2. Explicar query de busca de contatos
EXPLAIN ANALYZE
SELECT * FROM vw_whatsapp_contacts_with_scope
ORDER BY ev_last_seen DESC
LIMIT 100;

-- ✅ Verificar tempo de execução < 100ms (para até 10k contatos)

-- 3. Explicar query com filtro de instância
EXPLAIN ANALYZE
SELECT * FROM vw_whatsapp_contacts_with_scope
WHERE instance_id = '<instance_id>'
ORDER BY ev_last_seen DESC;

-- ✅ Deve usar índice em instance_id
```

---

## 🧪 Testes de Frontend

### Teste 7: WhatsAppIntegrationConfig - Carregamento

#### Objetivo
Verificar que o componente carrega e exibe instâncias corretamente.

#### Passos

1. **Acessar página de integrações:**
   - Navegar para Sistema → Integrações
   - Clicar na aba "WhatsApp"

2. **Verificar lista de instâncias:**
   - ✅ Deve exibir sidebar com lista de instâncias
   - ✅ Cada instância deve mostrar nome e badge de status
   - ✅ Primeira instância deve ser auto-selecionada

3. **Verificar painel de configuração:**
   - ✅ Deve exibir nome da instância selecionada
   - ✅ Campos devem estar preenchidos com dados da instância
   - ✅ Switch "Instância Global" deve refletir o valor `is_global`

#### Resultado Esperado

```
┌─────────────────────┬──────────────────────────────┐
│ Instâncias          │ Configuração                 │
│                     │                              │
│ ✓ WhatsApp Prod     │ Nome: WhatsApp Prod          │
│   [active]          │ API URL: https://...         │
│                     │ Webhook: https://...         │
│   WhatsApp Dev      │                              │
│   [inactive]        │ [x] Instância Global         │
│                     │                              │
│   WhatsApp Teste    │ [Salvar Configuração]        │
│   [pending]         │                              │
└─────────────────────┴──────────────────────────────┘
```

---

### Teste 8: WhatsAppIntegrationConfig - Alteração de Escopo

#### Objetivo
Verificar que é possível alterar o escopo de uma instância.

#### Passos

1. **Selecionar instância global:**
   - Clicar em instância com `is_global = true`
   - ✅ Switch "Instância Global" deve estar marcado
   - ✅ Campo "Conjunto de Escopo" não deve aparecer

2. **Desmarcar "Instância Global":**
   - Clicar no switch
   - ✅ Campo "Conjunto de Escopo" deve aparecer
   - ✅ Select deve listar scope sets disponíveis

3. **Selecionar scope set:**
   - Escolher um scope set no select
   - ✅ Valor deve ser atualizado

4. **Salvar configuração:**
   - Clicar em "Salvar Configuração"
   - ✅ Deve exibir toast de sucesso
   - ✅ Dados devem ser persistidos no banco

5. **Verificar persistência:**
   - Recarregar página
   - Selecionar mesma instância
   - ✅ Configurações devem estar mantidas

#### Resultado Esperado

```sql
-- Verificar no banco
SELECT 
  ev_name,
  is_global,
  scope_set_id,
  effective_scope
FROM mod_comercial_atendimento_whatsapp_instances
WHERE id = '<instance_id>';

-- Deve refletir mudanças feitas na UI
```

---

### Teste 9: WhatsAppIntegrationConfig - Aba Contatos

#### Objetivo
Verificar que a aba "Contatos" exibe dados corretamente.

#### Passos

1. **Selecionar instância com contatos:**
   - Clicar em instância que tenha contatos
   - ✅ Aba "Contatos" deve estar disponível

2. **Clicar na aba "Contatos":**
   - ✅ Deve exibir total de contatos
   - ✅ Deve listar contatos da instância selecionada
   - ✅ Cada contato deve ter avatar (com fallback se imagem falhar)
   - ✅ Cada contato deve ter nome ou telefone
   - ✅ Cada contato deve ter botão de deletar

3. **Testar busca (se implementada):**
   - Digitar nome ou telefone na busca
   - ✅ Lista deve filtrar resultados

4. **Testar deleção:**
   - Clicar em "Deletar" em um contato
   - Confirmar ação
   - ✅ Contato deve ser removido da lista
   - ✅ Total deve ser atualizado

#### Resultado Esperado

```
┌──────────────────────────────────────────────┐
│ Contatos (960)                               │
│                                              │
│ ┌──────────────────────────────────────┐   │
│ │ [🧑] João Silva                       │   │
│ │      5511999999999                    │   │
│ │      [Deletar]                        │   │
│ └──────────────────────────────────────┘   │
│                                              │
│ ┌──────────────────────────────────────┐   │
│ │ [👤] Maria Santos                     │   │
│ │      5511888888888                    │   │
│ │      [Deletar]                        │   │
│ └──────────────────────────────────────┘   │
│                                              │
│ [Deletar Todos os Contatos]                 │
└──────────────────────────────────────────────┘
```

---

### Teste 10: WhatsAppContactsList - Exibição

#### Objetivo
Verificar que o componente exibe todos os contatos acessíveis.

#### Passos

1. **Acessar página de contatos:**
   - Navegar para CRM → Comercial → Atendimento
   - Clicar na aba "WhatsApp"

2. **Verificar header com estatísticas:**
   - ✅ Deve exibir "Contatos WhatsApp"
   - ✅ Deve exibir total de contatos
   - ✅ Deve exibir cards com estatísticas:
     - Total
     - Indivíduos
     - Grupos
     - Ativos

3. **Verificar barra de busca e filtros:**
   - ✅ Deve ter input de busca
   - ✅ Deve ter select de tipo (Todos/Indivíduos/Grupos)
   - ✅ Deve ter select de status (Todos/Ativos/Inativos)

4. **Verificar lista de contatos:**
   - ✅ Deve separar "Contatos Individuais" e "Grupos"
   - ✅ Cada contato deve ter:
     - Avatar (com fallback se imagem falhar)
     - Nome ou "Sem nome"
     - Telefone
     - Badge de status
     - Data de último acesso
     - Data de cadastro

#### Resultado Esperado

```
┌──────────────────────────────────────────────────────────┐
│ Contatos WhatsApp                                        │
│ 960 contatos encontrados                                 │
│                                                          │
│ ┌────────┬────────┬────────┬────────┐                  │
│ │ Total  │ Indiv. │ Grupos │ Ativos │                  │
│ │  960   │  850   │  110   │  920   │                  │
│ └────────┴────────┴────────┴────────┘                  │
│                                                          │
│ [🔍 Buscar...] [Tipo ▼] [Status ▼] [❌ Limpar]        │
│                                                          │
│ 👤 Contatos Individuais (850)                           │
│ ┌────────────────────────────────────────────────┐     │
│ │ [🧑] João Silva              [active]          │     │
│ │      5511999999999                             │     │
│ │      👁️ Visto: há 2 horas                      │     │
│ │      📅 Cadastrado: 04/11/2025                 │     │
│ └────────────────────────────────────────────────┘     │
│                                                          │
│ 👥 Grupos (110)                                         │
│ ┌────────────────────────────────────────────────┐     │
│ │ [👥] Equipe de Vendas        [active]          │     │
│ │      551199999999@g.us                         │     │
│ │      👁️ Visto: há 1 hora                       │     │
│ │      📅 Cadastrado: 01/11/2025                 │     │
│ └────────────────────────────────────────────────┘     │
└──────────────────────────────────────────────────────────┘
```

---

### Teste 11: WhatsAppContactsList - Busca

#### Objetivo
Verificar que a busca filtra contatos corretamente.

#### Passos

1. **Buscar por nome:**
   - Digitar "João" na busca
   - ✅ Deve exibir apenas contatos com "João" no nome
   - ✅ Total deve ser atualizado

2. **Buscar por telefone:**
   - Digitar "5511999" na busca
   - ✅ Deve exibir contatos com telefone correspondente
   - ✅ Total deve ser atualizado

3. **Busca sem resultados:**
   - Digitar "XYZ123" (termo que não existe)
   - ✅ Deve exibir mensagem "Nenhum contato encontrado"

4. **Limpar busca:**
   - Clicar em botão "Limpar" ou limpar input
   - ✅ Deve exibir todos os contatos novamente

---

### Teste 12: WhatsAppContactsList - Filtros

#### Objetivo
Verificar que os filtros funcionam corretamente.

#### Passos

1. **Filtrar por tipo - Indivíduos:**
   - Selecionar "Indivíduos" no filtro de tipo
   - ✅ Deve exibir apenas contatos individuais
   - ✅ Seção "Grupos" não deve aparecer

2. **Filtrar por tipo - Grupos:**
   - Selecionar "Grupos" no filtro de tipo
   - ✅ Deve exibir apenas grupos
   - ✅ Seção "Contatos Individuais" não deve aparecer

3. **Filtrar por status - Ativos:**
   - Selecionar "Ativos" no filtro de status
   - ✅ Deve exibir apenas contatos com status "active"

4. **Filtrar por status - Inativos:**
   - Selecionar "Inativos" no filtro de status
   - ✅ Deve exibir apenas contatos com status "inactive"

5. **Combinar filtros:**
   - Selecionar "Indivíduos" + "Ativos"
   - ✅ Deve exibir apenas indivíduos ativos
   - Adicionar busca "João"
   - ✅ Deve exibir apenas indivíduos ativos com "João" no nome

6. **Limpar filtros:**
   - Clicar em "Limpar"
   - ✅ Deve resetar todos os filtros
   - ✅ Deve exibir todos os contatos

---

### Teste 13: Imagens de Perfil

#### Objetivo
Verificar que imagens de perfil carregam ou exibem fallback.

#### Passos

1. **Contato com imagem válida:**
   - ✅ Avatar deve exibir foto do WhatsApp

2. **Contato sem imagem:**
   - ✅ Avatar deve exibir ícone padrão (👤 ou 👥)

3. **Contato com imagem expirada/CORS:**
   - ✅ Avatar deve exibir ícone padrão (fallback automático)

4. **Verificar meta tag:**
   - Abrir DevTools → Elements
   - Verificar `<head>`
   - ✅ Deve conter: `<meta name="referrer" content="no-referrer" />`

5. **Verificar atributo referrerPolicy:**
   - Inspecionar elemento de imagem
   - ✅ Deve conter: `referrerPolicy="no-referrer"`

---

### Teste 14: Real-Time Updates

#### Objetivo
Verificar que mudanças no banco refletem na UI em tempo real.

#### Preparação

```sql
-- Em uma janela de SQL, preparar comandos
```

#### Passos

1. **Manter página aberta:**
   - Abrir WhatsAppContactsList

2. **Inserir novo contato no banco:**
   ```sql
   INSERT INTO mod_comercial_atendimento_whatsapp_contacts (
     instance_id,
     ev_phone,
     ev_name
   ) VALUES (
     '<instance_global_id>',
     '5511111111111',
     'Teste Real-Time'
   );
   ```
   - ✅ Novo contato deve aparecer na lista automaticamente

3. **Atualizar contato existente:**
   ```sql
   UPDATE mod_comercial_atendimento_whatsapp_contacts
   SET ev_name = 'Nome Atualizado'
   WHERE ev_phone = '5511111111111';
   ```
   - ✅ Nome deve atualizar na UI

4. **Deletar contato:**
   ```sql
   DELETE FROM mod_comercial_atendimento_whatsapp_contacts
   WHERE ev_phone = '5511111111111';
   ```
   - ✅ Contato deve sumir da lista

**Nota:** Se real-time não estiver configurado, o refresh ocorrerá no intervalo definido (30s por padrão).

---

## 🐛 Troubleshooting

### Problema: "0 contatos encontrados" mas há dados no banco

**Checklist:**
1. Está usando `vw_whatsapp_contacts_with_scope`?
2. RLS policies foram aplicadas?
3. Contatos têm `instance_id` válido?
4. Instância está acessível ao usuário logado?

**Debug:**
```typescript
// No console do browser
const { data: contacts } = await supabase
  .from('vw_whatsapp_contacts_with_scope')
  .select('*')

console.log('Contatos:', contacts)
// Se retornar [], problema é RLS
// Se retornar dados, problema é no componente
```

### Problema: Imagens não carregam

**Checklist:**
1. Meta tag `referrer` está no `index.html`?
2. Atributo `referrerPolicy="no-referrer"` está nas tags `<img>`?
3. Componente tem fallback implementado?

**Debug:**
```typescript
// Abrir DevTools → Network
// Filtrar por "whatsapp.net"
// Verificar status das requisições
// Se 403/CORS: problema de referrer
// Se 404: URL expirada/inválida
```

### Problema: Filtros não funcionam

**Checklist:**
1. Estado está sendo atualizado?
2. `useMemo` de `filteredContacts` está correto?
3. Dependências do `useMemo` estão completas?

**Debug:**
```typescript
// No componente, adicionar console.log
console.log('Filters:', { searchTerm, filterType, filterStatus })
console.log('Filtered:', filteredContacts.length)
```

---

## 📊 Métricas de Sucesso

### Performance
- [ ] Query de instâncias < 50ms
- [ ] Query de contatos < 100ms (até 10k)
- [ ] Renderização inicial < 500ms
- [ ] Hot reload < 1s

### Funcionalidade
- [ ] 100% das instâncias visíveis carregam
- [ ] 100% dos contatos acessíveis aparecem
- [ ] 0 erros de RLS em operações válidas
- [ ] 100% de bloqueio em operações inválidas

### UX
- [ ] Imagens carregam ou fallback em < 2s
- [ ] Feedback visual em todas as ações
- [ ] Estados de loading visíveis
- [ ] Mensagens de erro claras

---

## 📚 Documentos Relacionados

- [CHANGELOG_WHATSAPP_UNIFICATION.md](./CHANGELOG_WHATSAPP_UNIFICATION.md)
- [MIGRATION_GUIDE_010_011.md](./MIGRATION_GUIDE_010_011.md)
- [API_WHATSAPP_CONTACTS.md](./API_WHATSAPP_CONTACTS.md)

---

**Última atualização:** 04/12/2025  
**Versão:** 1.0.0

