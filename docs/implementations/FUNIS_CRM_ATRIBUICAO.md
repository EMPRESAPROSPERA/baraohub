# 🎯 Sistema de Funis CRM - Atribuição e Multi-Tenancy

## ✅ Correções Aplicadas

### Problemas Corrigidos:

1. **❌ Tabelas antigas**: Hooks estavam usando `sales_funnels` e `funnel_stages` ao invés das tabelas corretas
   - ✅ Corrigido para usar: `mod_comercial_crm_funnels` e `mod_comercial_crm_funnel_stages`

2. **❌ user_id ausente**: Ao criar funil, o `user_id` obrigatório não estava sendo passado
   - ✅ Corrigido: Agora busca o usuário autenticado e passa o `user_id`

3. **❌ Campos multi-tenant ausentes**: Os campos de escopo não eram definidos
   - ✅ Corrigido: Define `is_global=true` e `effective_scope='global'` por padrão

---

## 🏢 Como Funciona a Atribuição Multi-Tenant

O sistema suporta **3 níveis de atribuição** para funis:

### 1️⃣ GLOBAL (Padrão) ✨
**Configuração:**
```sql
is_global = true
effective_scope = 'global'
scope_set_id = NULL
```

**O que significa:**
- ✅ Funil visível para **TODAS** as empresas do grupo
- ✅ Qualquer vendedor de qualquer empresa pode usar
- ✅ **RECOMENDADO para a maioria dos casos**

**Exemplo de uso:**
- Funil de vendas padrão da empresa
- Funil corporativo geral
- Processos de vendas unificados

---

### 2️⃣ POR EMPRESA (Per Company) 🏢
**Configuração:**
```sql
is_global = false
effective_scope = 'per_company'
scope_set_id = [ID do Scope Set criado]
```

**O que significa:**
- ✅ Funil restrito a **empresas específicas**
- ❌ Outras empresas não veem este funil
- ✅ Útil quando empresas do grupo têm processos diferentes

**Exemplo de uso:**
- Barão Madeiras tem funil próprio
- Barão Móveis tem funil diferente
- Cada empresa com processo único

**Como criar:**
```typescript
// 1. Criar um Scope Set para a empresa
const scopeSet = await supabase
  .from('core_hub_scope_sets')
  .insert({
    org_group_id: 'ID_DO_GRUPO',
    name: 'Apenas Barão Madeiras',
    kind: 'company',
    is_active: true
  });

// 2. Adicionar a empresa ao Scope Set
await supabase
  .from('core_hub_scope_set_members')
  .insert({
    scope_set_id: scopeSet.id,
    company_id: 'ID_DA_EMPRESA_MADEIRAS'
  });

// 3. Criar o funil com o scope
await supabase
  .from('mod_comercial_crm_funnels')
  .insert({
    name: 'Funil Madeiras',
    user_id: user.id,
    scope_set_id: scopeSet.id,
    is_global: false,
    effective_scope: 'per_company'
  });
```

---

### 3️⃣ HÍBRIDO (Multiple Companies) 🔀
**Configuração:**
```sql
is_global = false
effective_scope = 'hybrid'
scope_set_id = [ID do Scope Set com várias empresas]
```

**O que significa:**
- ✅ Funil compartilhado entre **algumas empresas selecionadas**
- ❌ Outras empresas não veem este funil
- ✅ Útil para grupos de empresas que trabalham juntas

**Exemplo de uso:**
- Madeiras + Consórcios compartilham funil
- Móveis não tem acesso
- Colaboração entre empresas específicas

---

## 🚀 Recomendação de Uso

### Para a maioria dos casos: USE GLOBAL ✅

```typescript
// Criar funil global (padrão)
await createFunnel({
  name: 'Funil de Vendas Principal',
  type: 'corporate',
  is_active: true
  // Não precisa definir is_global nem scope_set_id
  // O sistema já define automaticamente como global
});
```

### Quando usar Per Company ou Hybrid:

1. **Processos de vendas muito diferentes entre empresas**
2. **Produtos/serviços específicos de cada empresa**
3. **Equipes completamente separadas**
4. **Compliance/regulamentação diferente por empresa**

---

## 🔍 Como Verificar o Escopo de um Funil

```sql
-- Ver todos os funis e seus escopos
SELECT 
  name,
  is_global,
  effective_scope,
  scope_set_id
FROM mod_comercial_crm_funnels
ORDER BY name;

-- Ver quais empresas têm acesso a um funil específico
SELECT 
  f.name as funil,
  f.is_global,
  f.effective_scope,
  c.name as empresa
FROM mod_comercial_crm_funnels f
LEFT JOIN core_hub_scope_sets ss ON f.scope_set_id = ss.id
LEFT JOIN core_hub_scope_set_members ssm ON ss.id = ssm.scope_set_id
LEFT JOIN core_hub_companies c ON ssm.company_id = c.id
WHERE f.name = 'Nome do Funil';
```

---

## 📝 Etapas dos Funis

As **etapas** de um funil **herdam automaticamente** o escopo do funil pai:

```typescript
// Ao criar uma etapa, ela automaticamente:
// - Herda o is_global do funil
// - Herda o effective_scope do funil
// - Herda o scope_set_id do funil

await createStage({
  funnel_id: 'ID_DO_FUNIL',
  name: 'Proposta Enviada',
  position: 1,
  color: '#3B82F6'
  // Não precisa definir escopo, é automático
});
```

---

## 🎨 Interface de Criação

Atualmente, a interface cria funis **GLOBAIS** por padrão. Para criar funis com escopo restrito, você precisa:

1. **Criar via SQL** (temporário) ou
2. **Adicionar UI para seleção de empresas** (futuro)

---

## 🔐 RLS (Row Level Security)

O Supabase **automaticamente filtra** os funis com base no escopo:
- Usuários só veem funis **globais** ou dos quais fazem parte
- A validação é feita no banco de dados
- Não é possível burlar via frontend

---

## 📊 Resumo

| Tipo | is_global | scope_set_id | Visibilidade |
|------|-----------|--------------|--------------|
| **Global** | `true` | `NULL` | Todas empresas ✅ |
| **Per Company** | `false` | ID válido | Empresas no scope |
| **Hybrid** | `false` | ID válido | Empresas no scope |

---

## ✅ Status Atual

- ✅ Sistema multi-tenant implementado
- ✅ Funis globais funcionando
- ✅ Hooks corrigidos
- ✅ user_id sendo passado corretamente
- ⏳ UI para seleção de empresas (a implementar se necessário)
- ⏳ UI para visualizar escopo dos funis (a implementar se necessário)

---

**Data da correção:** 27/10/2025
**Arquivos corrigidos:**
- `src/modules/comercial/crm/hooks/useFunnels.ts`
- `src/modules/comercial/crm/hooks/useFunnelStages.ts`














