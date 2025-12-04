# N8N Setup - Controle de Acesso de Instâncias

## 🔐 Visão Geral

Cada instância WhatsApp pode ter **controles de acesso** configurados em 2 dimensões:
1. **Escopo de Empresa** (Instance Scope)
2. **Acesso de Usuários** (User Access)

---

## 🏢 1. ESCOPO DE EMPRESA (Instance Scope)

Define **quais empresas** podem usar esta instância WhatsApp.

### Opções:

#### 🌍 Global (Todas as empresas)
```json
{
  "instance_scope": "global",
  "company_id": null
}
```

**Quando usar:**
- Instância compartilhada entre todas as empresas do sistema
- Atendimento centralizado
- Call center único

**Exemplo:** 
- "atendimento-geral" usado por todas as empresas

---

#### 🏢 Company (Empresa Específica)
```json
{
  "instance_scope": "company",
  "company_id": "ca5a72d0-55af-4367-bb99-255b2c43c580"
}
```

**Quando usar:**
- Cada empresa tem sua própria instância
- Isolamento total entre empresas
- CNPJ/número diferente por empresa

**Exemplo:**
- "loja-saopaulo" apenas para empresa São Paulo
- "loja-rio" apenas para empresa Rio de Janeiro

---

#### 🏢🏢 Group (Grupo de Empresas)
```json
{
  "instance_scope": "group",
  "company_id": null
}
```

**Quando usar:**
- Grupo específico de empresas (não todas)
- Holdings com filiais selecionadas
- Departamentos multi-empresa

**Exemplo:**
- "grupo-sul" para empresas da região Sul
- "holding-varejo" para empresas de varejo

⚠️ **Nota:** Configuração de grupo deve ser feita após criação.

---

## 👥 2. ACESSO DE USUÁRIOS (User Access)

Define **quais usuários** podem usar esta instância para atendimento.

### Opções:

#### 👥 All (Todos os Usuários)
```json
{
  "user_access_type": "all",
  "allowed_roles": [],
  "allowed_users": []
}
```

**Quando usar:**
- Qualquer usuário logado pode atender
- Atendimento aberto
- Distribuição automática

**Comportamento:**
- Todos os usuários veem conversas desta instância
- Não há restrição por cargo ou pessoa

---

#### 👔 Role (Apenas Admins)
```json
{
  "user_access_type": "role",
  "allowed_roles": ["admin", "superadmin"],
  "allowed_users": []
}
```

**Quando usar:**
- Apenas gestores/admins atendem
- Instância de escalação
- Casos complexos

**Comportamento:**
- Apenas usuários com `role IN ('admin', 'superadmin')` veem as conversas
- Outros usuários não têm acesso

**Roles disponíveis:**
- `superadmin` - Super Administrador
- `admin` - Administrador
- `gerente_comercial` - Gerente Comercial
- `gerente_geral` - Gerente Geral
- `comercial` - Vendedor
- etc.

---

#### 🎯 Specific (Usuários Específicos)
```json
{
  "user_access_type": "specific",
  "allowed_roles": [],
  "allowed_users": [
    "550e8400-e29b-41d4-a716-446655440000",
    "660e8400-e29b-41d4-a716-446655440001"
  ]
}
```

**Quando usar:**
- Apenas alguns vendedores específicos
- VIP ou clientes especiais
- Equipe dedicada

**Comportamento:**
- Apenas os usuários na lista `allowed_users` veem as conversas
- Controle granular por pessoa

⚠️ **Nota:** Seleção de usuários específicos deve ser feita após criação.

---

## 📊 Combinações Comuns

### Caso 1: Atendimento Global Público
```json
{
  "instance_scope": "global",
  "user_access_type": "all"
}
```
✅ Qualquer usuário de qualquer empresa pode atender

---

### Caso 2: Instância Exclusiva da Empresa (Apenas Admins)
```json
{
  "instance_scope": "company",
  "company_id": "xxx",
  "user_access_type": "role",
  "allowed_roles": ["admin", "superadmin"]
}
```
✅ Apenas admins da empresa específica podem atender

---

### Caso 3: Equipe Específica de Vendas
```json
{
  "instance_scope": "company",
  "company_id": "xxx",
  "user_access_type": "specific",
  "allowed_users": ["user1", "user2", "user3"]
}
```
✅ Apenas vendedores selecionados da empresa podem atender

---

### Caso 4: Call Center Global (Apenas Admins)
```json
{
  "instance_scope": "global",
  "user_access_type": "role",
  "allowed_roles": ["admin", "superadmin", "gerente_comercial"]
}
```
✅ Gerentes de todas as empresas podem atender

---

## 💾 Campos no Banco de Dados

### Tabela: `mod_comercial_atendimento_whatsapp_instances`

| Campo | Tipo | Valores | Padrão | Descrição |
|-------|------|---------|--------|-----------|
| `instance_scope` | TEXT | global, company, group | global | Escopo da instância |
| `company_id` | UUID | UUID ou NULL | NULL | ID da empresa (se scope=company) |
| `user_access_type` | TEXT | all, role, specific | all | Tipo de acesso |
| `allowed_roles` | TEXT[] | Array de roles | {} | Roles permitidos |
| `allowed_users` | UUID[] | Array de UUIDs | {} | Usuários permitidos |

---

## 🔍 Consultas SQL

### Listar instâncias globais:
```sql
SELECT * FROM mod_comercial_atendimento_whatsapp_instances
WHERE instance_scope = 'global';
```

### Listar instâncias da empresa:
```sql
SELECT * FROM mod_comercial_atendimento_whatsapp_instances
WHERE instance_scope = 'company' 
  AND company_id = 'xxx';
```

### Verificar se usuário tem acesso:
```sql
SELECT * FROM mod_comercial_atendimento_whatsapp_instances
WHERE instance_scope = 'global'
  AND (
    user_access_type = 'all' 
    OR (user_access_type = 'role' AND 'admin' = ANY(allowed_roles))
    OR (user_access_type = 'specific' AND 'user-uuid' = ANY(allowed_users))
  );
```

---

## 🎨 UI - Formulário de Criação

```
┌─────────────────────────────────────────────┐
│ Nome da Instância *                         │
│ [minha-instancia                    ]       │
│ Nome único (sem espaços)                    │
│                                             │
│ Escopo da Instância *                       │
│ [Global (Todas as empresas)        ▼]      │
│ Define quais empresas podem usar            │
│                                             │
│ Acesso de Usuários *                        │
│ [Todos os Usuários                 ▼]      │
│ Qualquer usuário poderá usar               │
│                                             │
│ ┌─────────────────────────────────────┐    │
│ │ ℹ️ Configuração atual:              │    │
│ │ • Escopo: Disponível para todas as │    │
│ │   empresas                          │    │
│ │ • Acesso: Todos os usuários         │    │
│ └─────────────────────────────────────┘    │
│                                             │
│ [Criar Instância]                           │
└─────────────────────────────────────────────┘
```

---

## 📋 Dados Salvos

### Em `mod_comercial_atendimento_whatsapp_instances`:
```json
{
  "instance_name": "atendimento-vip",
  "instance_scope": "company",
  "company_id": "ca5a72d0-55af-4367-bb99-255b2c43c580",
  "user_access_type": "role",
  "allowed_roles": ["admin", "superadmin"],
  "allowed_users": []
}
```

### Em `mod_comercial_atendimento_whatsapp_n8n_setup.step_create_data`:
```json
{
  "instance_name": "atendimento-vip",
  "instance_scope": "company",
  "user_access_type": "role",
  "allowed_roles": ["admin", "superadmin"],
  "allowed_users": [],
  "instance_id_evolution": "...",
  "hash": "...",
  "settings": {...},
  "webhook": {...}
}
```

---

## 🚀 Implementado

- ✅ Campos adicionados à tabela `mod_comercial_atendimento_whatsapp_instances`
- ✅ UI com Select para `instance_scope`
- ✅ UI com Select para `user_access_type`
- ✅ Valores padrão: `global` + `all`
- ✅ Quando `role` → define automaticamente `['admin', 'superadmin']`
- ✅ Dados salvos no banco
- ✅ Dados salvos no `step_create_data` para auditoria
- ✅ Feedback visual da configuração escolhida

---

## 📝 Próximos Passos

Para implementar **filtros baseados em acesso** nas telas de atendimento, será necessário:

1. Criar função RLS (Row Level Security) no Supabase
2. Filtrar conversas por `instance_id` + verificar acesso
3. Adicionar UI para gerenciar `allowed_users` quando `specific`
4. Adicionar UI para gerenciar grupo de empresas quando `group`


