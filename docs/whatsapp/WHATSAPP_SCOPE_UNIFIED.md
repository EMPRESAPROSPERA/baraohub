# ✅ Sistema de Escopo WhatsApp UNIFICADO

## 📅 Data: 3 de Dezembro de 2025

---

## 🎯 O QUE MUDOU?

O sistema de controle de escopo das instâncias WhatsApp foi **unificado** para usar apenas o **Sistema Novo de Multi-Tenancy** do Core.

### **❌ REMOVIDO (Sistema Antigo)**

```typescript
// Campos REMOVIDOS da tabela mod_comercial_atendimento_whatsapp_instances:
- instance_scope: TEXT
- company_id: UUID  
- user_access_type: TEXT
- allowed_roles: TEXT[]
- allowed_users: UUID[]
```

### **✅ MANTIDO (Sistema Novo)**

```typescript
// Campos ATIVOS na tabela mod_comercial_atendimento_whatsapp_instances:
+ scope_set_id: UUID → core_hub_scope_sets
+ is_global: BOOLEAN (default: true)
+ effective_scope: hub_tenant_scope (default: 'global')
```

---

## 🔧 COMO FUNCIONA AGORA?

### **1. Instância Global (Padrão)**

```sql
is_global = true
scope_set_id = NULL
effective_scope = 'global'
```

**Comportamento:**
- ✅ Visível para **todas as empresas**
- ✅ Todos os usuários podem usar
- ✅ Sem restrições

### **2. Instância Restrita (Scope Set)**

```sql
is_global = false
scope_set_id = 'uuid-do-scope-set'
effective_scope = 'per_company' | 'per_unit' | 'hybrid'
```

**Comportamento:**
- ✅ Visível apenas para empresas/unidades do Scope Set
- ❌ Usuários de outras empresas NÃO veem
- ✅ Controle granular via `core_hub_scope_sets`

---

## 📋 MIGRATION APLICADA

**Arquivo:** `src/core/systems/database/migrations/010_unify_whatsapp_scope_system.sql`  
**Migration ID:** 016

### **O que a migration faz:**

1. ✅ Converte dados antigos para o novo sistema
2. ✅ Cria `scope_sets` automaticamente para instâncias com `instance_scope = 'company'`
3. ✅ Remove campos obsoletos
4. ✅ Atualiza RLS Policies para usar `check_user_has_scope_access()`
5. ✅ Cria índices otimizados

---

## 🔍 VERIFICAÇÃO DE ACESSO

### **RLS Policy Atualizada:**

```sql
CREATE POLICY "whatsapp_instances_select_policy" 
  ON mod_comercial_atendimento_whatsapp_instances
  FOR SELECT
  USING (
    -- Instâncias globais são visíveis para todos
    is_global = true
    OR
    -- Instâncias com scope_set: verificar se usuário tem acesso
    check_user_has_scope_access(scope_set_id, is_global)
  );
```

### **Função de Verificação:**

```sql
check_user_has_scope_access(scope_set_id, is_global)
```

**Retorna `true` se:**
- Recurso é global (`is_global = true`)
- Usuário é superadmin
- Empresa do usuário está no `scope_set_id`

---

## 💻 CÓDIGO TYPESCRIPT ATUALIZADO

### **State Atualizado:**

```typescript
// src/modules/sistema/integracoes/components/whatsapp/WhatsAppIntegrationConfig.tsx

const [config, setConfig] = useState({
  // ... outros campos ...
  
  // ✅ SISTEMA NOVO
  scope_set_id: null as string | null,
  is_global: true,
  effective_scope: 'global' as 'global' | 'per_company' | 'per_unit' | 'hybrid',
  
  // ❌ REMOVIDO:
  // instance_scope: 'global',
  // company_id: null,
  // user_access_type: 'all',
  // allowed_roles: [],
  // allowed_users: [],
});
```

### **Carregamento dos Dados:**

```typescript
// Carregar da instância
scope_set_id: (integration as any).scope_set_id || null,
is_global: (integration as any).is_global !== undefined ? (integration as any).is_global : true,
effective_scope: (integration as any).effective_scope || 'global',
```

---

## 📊 EXEMPLOS DE USO

### **Exemplo 1: Criar Instância Global**

```typescript
{
  instance_name: "atendimento-geral",
  is_global: true,
  scope_set_id: null,
  effective_scope: "global"
}
```

### **Exemplo 2: Criar Instância para Uma Empresa**

**Passo 1:** Criar Scope Set

```sql
INSERT INTO core_hub_scope_sets (org_group_id, code, name)
VALUES ('org-group-id', 'whatsapp_sp', 'WhatsApp São Paulo')
RETURNING id;
```

**Passo 2:** Adicionar Empresa ao Scope Set

```sql
INSERT INTO core_hub_scope_set_members (scope_set_id, org_group_id, company_id)
VALUES ('scope-set-id', 'org-group-id', 'company-sp-id');
```

**Passo 3:** Criar Instância

```typescript
{
  instance_name: "atendimento-sp",
  is_global: false,
  scope_set_id: "scope-set-id",
  effective_scope: "per_company"
}
```

---

## 🚀 BENEFÍCIOS DA UNIFICAÇÃO

### **Antes (Sistema Duplicado):**
- ❌ Dois sistemas fazendo a mesma coisa
- ❌ Código confuso e duplicado
- ❌ Difícil de manter
- ❌ Inconsistências possíveis

### **Agora (Sistema Unificado):**
- ✅ Um único sistema
- ✅ Integrado com Core Multi-Tenancy
- ✅ Mais flexível e poderoso
- ✅ Fácil de entender
- ✅ Pronto para escalar

---

## 📝 TAREFAS PENDENTES

### **✅ Concluído:**
1. ✅ Migration SQL criada e registrada
2. ✅ State TypeScript atualizado
3. ✅ Carregamento de dados atualizado
4. ✅ RLS Policies atualizadas
5. ✅ Documentação criada

### **⏳ Pendente:**
1. ⏳ Atualizar UI para remover referências aos campos antigos
2. ⏳ Atualizar hooks e queries
3. ⏳ Testar a unificação
4. ⏳ Atualizar documentação antiga (N8N_INSTANCE_ACCESS_CONTROL.md)

---

## 🔗 ARQUIVOS RELACIONADOS

- **Migration:** `src/core/systems/database/migrations/010_unify_whatsapp_scope_system.sql`
- **Migrations Registry:** `src/core/systems/database/installer/migrations.ts`
- **Config Component:** `src/modules/sistema/integracoes/components/whatsapp/WhatsAppIntegrationConfig.tsx`
- **Scope Functions:** `src/core/systems/database/migrations/009_scope_check_functions.sql`
- **Multi-Tenancy Core:** `src/core/systems/database/migrations/007_hub_multi_tenancy.sql`

---

## 💡 DÚVIDAS FREQUENTES

### **Q: E se eu já tinha instâncias criadas?**
A: A migration converte automaticamente os dados antigos para o novo formato!

### **Q: Como sei se uma instância é global?**
A: Verifique o campo `is_global`. Se `true`, é global.

### **Q: Como restringir uma instância para uma empresa?**
A: 
1. Crie um Scope Set
2. Adicione a empresa ao Scope Set
3. Configure `is_global = false` e `scope_set_id = <id-do-scope-set>`

### **Q: O sistema antigo ainda funciona?**
A: NÃO! Os campos foram removidos pela migration 016.

---

## ⚠️ AVISOS IMPORTANTES

1. **Backup:** Sempre faça backup antes de rodar migrations em produção
2. **Teste:** Teste em ambiente de desenvolvimento primeiro
3. **UI:** A UI ainda precisa ser atualizada para refletir as mudanças
4. **Docs:** Documente qualquer customização adicional

---

**Última atualização:** 3 de Dezembro de 2025  
**Autor:** Sistema - Unificação de Escopo WhatsApp  
**Status:** ✅ Migration pronta | ⏳ UI pendente

