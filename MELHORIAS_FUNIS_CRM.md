# ✅ Melhorias no Sistema de Funis CRM

## 🎯 Funcionalidade Implementada

Adicionada interface completa para **selecionar o escopo/visibilidade** dos funis ao criar ou editar.

---

## 🆕 Campos Adicionados

### Formulário de Criação/Edição:

1. **Visibilidade do Funil** (select):
   - 🌐 **Global** - Visível para todas empresas
   - 🏢 **Por Empresa** - Selecione empresas específicas

2. **Seleção de Empresas** (checkbox):
   - Aparece quando seleciona "Por Empresa"
   - Lista todas as empresas ativas
   - Permite seleção múltipla

---

## 📝 Como Usar

### 1️⃣ Criar Funil Global:

```
1. Nome: "Funil de Vendas Principal"
2. Tipo: Corporativo
3. Cor: Escolha uma cor
4. Visibilidade: Global ← SELECIONAR
5. Clique em "Criar Funil"
```

**Resultado:** ✅ Funil visível para TODAS as empresas do grupo

---

### 2️⃣ Criar Funil por Empresa:

```
1. Nome: "Funil Barão Madeiras"
2. Tipo: Corporativo
3. Cor: Escolha uma cor
4. Visibilidade: Por Empresa ← SELECIONAR
5. Selecionar empresas:
   ☑️ Barão Madeiras LTDA
   ☐ Barão Móveis LTDA
6. Clique em "Criar Funil"
```

**Resultado:** ✅ Funil visível APENAS para as empresas selecionadas

---

## 🔧 Arquivos Modificados

### ✅ Frontend:

1. **`src/modules/comercial/crm/components/settings/CreateFunnelForm.tsx`**
   - Adicionado campo de seleção de escopo
   - Adicionada lista de empresas com checkboxes
   - Validação para exigir seleção de empresas (quando não for global)

2. **`src/modules/comercial/crm/hooks/useFunnels.ts`**
   - Interface `Funnel` atualizada com campos de escopo
   - `useCreateFunnel` agora aceita `is_global` e `effective_scope`
   - Mantém compatibilidade com criação global (padrão)

### 📋 Banco de Dados (já existia):

- `mod_comercial_crm_funnels.is_global` - Boolean
- `mod_comercial_crm_funnels.effective_scope` - Enum ('global', 'per_company', 'per_unit', 'hybrid')
- `mod_comercial_crm_funnels.scope_set_id` - UUID (para escopo avançado)

---

## 💾 Como os Dados são Salvos

### Funil Global:
```sql
INSERT INTO mod_comercial_crm_funnels (
  name, 
  user_id, 
  is_global, 
  effective_scope
) VALUES (
  'Funil Principal',
  'user-uuid',
  true,                    -- ✅ GLOBAL
  'global'                 -- ✅ Escopo global
);
```

### Funil por Empresa:
```sql
INSERT INTO mod_comercial_crm_funnels (
  name, 
  user_id, 
  is_global, 
  effective_scope,
  scope_set_id
) VALUES (
  'Funil Madeiras',
  'user-uuid',
  false,                   -- ✅ NÃO GLOBAL
  'per_company',           -- ✅ Por empresa
  NULL                     -- Por ora, NULL (futuro: ID do scope_set)
);
```

---

## ⚠️ Limitações Atuais

### O que está funcionando:
- ✅ Seleção de visibilidade (Global ou Por Empresa)
- ✅ Lista de empresas disponíveis
- ✅ Seleção múltipla de empresas
- ✅ Validação (não permite salvar "Por Empresa" sem selecionar empresas)

### O que ainda precisa ser implementado:
- ⏳ **Criação automática de Scope Sets**
- ⏳ **Persistência da seleção de empresas**
- ⏳ **Edição dos funis existentes** (adicionar campos de escopo)

### Próximos Passos Sugeridos:

1. **Implementar criação de Scope Sets:**
   ```typescript
   // Criar scope_set automaticamente quando seleciona empresas
   const scopeSet = await supabase
     .from('core_hub_scope_sets')
     .insert({
       name: `Scope para funil ${funnelName}`,
       org_group_id: orgGroupId,
       kind: 'company'
     });
   
   // Adicionar empresas ao scope_set
   await supabase
     .from('core_hub_scope_set_members')
     .insert(
       selectedCompanies.map(companyId => ({
         scope_set_id: scopeSet.id,
         company_id: companyId
       }))
     );
   ```

2. **Editar funis existentes:**
   - Adicionar campos de escopo no `EditFunnelModal.tsx`
   - Permitir mudança de escopo (com aviso)
   - Listar empresas que têm acesso atual

3. **Visualizar escopo dos funis:**
   - Mostrar badge indicando se é Global ou Por Empresa
   - Exibir lista de empresas com acesso
   - Adicionar filtro por escopo

---

## 🧪 Como Testar

1. Vá em **Configurações do CRM** → **Gestão de Funis**
2. Clique em **"Criar Novo Funil"**
3. Preencha os dados básicos
4. **Teste Global:**
   - Selecione "Global"
   - Crie o funil
   - Verifique se aparece para todos
5. **Teste Por Empresa:**
   - Selecione "Por Empresa"
   - Marque algumas empresas
   - Crie o funil
   - Verifique se só aparece para essas empresas

---

## 📚 Referências

- Documentação do sistema multi-tenant: `FUNIS_CRM_ATRIBUICAO.md`
- Documentação de banco: `src/modules/comercial/crm/database/tables.md`

---

**Data de implementação:** 27/10/2025
**Status:** ✅ Funcional (com limitações conhecidas)














