# 🎯 Sistema de Filtragem de Funis por Empresa

## ✅ Implementado

Agora os **funis são filtrados automaticamente** baseado na **empresa selecionada** no menu do CRM!

---

## 🔍 Como Funciona

### Lógica de Filtragem

Quando o usuário seleciona uma empresa, o sistema mostra:

```
📊 FUNIS VISÍVEIS:
├─ ✅ Funis GLOBAIS (is_global = true)
│   └─ Visíveis para TODAS as empresas
│
├─ ✅ Funis da EMPRESA atual
│   └─ Vinculados via scope_set_members
│
└─ ✅ Funis de GRUPOS que a empresa pertence
    └─ Também via scope_set_members
```

---

## 🛠️ Implementação Técnica

### Hook Atualizado: `useAvailableFunnels`

```typescript
// ANTES (mostrava TODOS os funis):
const { data } = useAvailableFunnels();
// ❌ Retornava 100% dos funis do banco

// DEPOIS (filtra por empresa):
const { data } = useAvailableFunnels();
// ✅ Retorna apenas funis acessíveis pela empresa atual
```

### Passo a Passo da Query

```typescript
// 1️⃣ Buscar empresa atual do contexto
const companyId = useCompanyScope().companyId;

// 2️⃣ Buscar funis GLOBAIS (sempre visíveis)
SELECT * FROM mod_comercial_crm_funnels
WHERE is_global = true AND is_active = true;

// 3️⃣ Buscar scope_sets que incluem esta empresa
SELECT scope_set_id FROM core_hub_scope_set_members
WHERE company_id = '{companyId}';

// 4️⃣ Buscar funis vinculados a esses scope_sets
SELECT * FROM mod_comercial_crm_funnels
WHERE scope_set_id IN ({scopeSetIds})
  AND is_active = true;

// 5️⃣ Combinar globais + empresa (sem duplicatas)
const uniqueFunnels = [...globalFunnels, ...companyFunnels]
  .filter((v, i, a) => a.findIndex(t => t.id === v.id) === i);
```

---

## 📊 Exemplos Práticos

### Exemplo 1: Empresa com Funis Exclusivos

```
Empresa: Barão Madeiras
Contexto: companyId = 'madeiras-123'

Funis Disponíveis:
├─ 🌐 Funil Vendas Geral (Global)
├─ 🌐 Funil Parcerias (Global)
├─ 🏢 Funil Madeiras B2B (Exclusivo Madeiras)
└─ 🏢 Funil Atacado Madeiras (Exclusivo Madeiras)

Total: 4 funis
```

### Exemplo 2: Empresa Sem Funis Exclusivos

```
Empresa: Barão Móveis
Contexto: companyId = 'moveis-456'

Funis Disponíveis:
├─ 🌐 Funil Vendas Geral (Global)
└─ 🌐 Funil Parcerias (Global)

Total: 2 funis (apenas globais)
```

### Exemplo 3: Empresa em Grupo Compartilhado

```
Empresas: Barão Madeiras + Barão Consórcios
Grupo: "Vendas Industriais"
Scope Set: scope-vendas-industriais

Funis Disponíveis para AMBAS:
├─ 🌐 Funil Vendas Geral (Global)
├─ 🏢 Funil B2B Industrial (Grupo)
└─ 🏢 Funil Grandes Contratos (Grupo)

✅ Madeiras e Consórcios veem os MESMOS funis do grupo
```

---

## 🎨 Interface do Usuário

### Seletor de Empresa

```
┌────────────────────────────────┐
│ Empresa: [Barão Madeiras ▼]   │ ← Usuário seleciona
└────────────────────────────────┘
          ↓
┌────────────────────────────────┐
│ Funis Disponíveis:             │
├────────────────────────────────┤
│ 🌐 Vendas Geral (Global)       │
│ 🏢 Madeiras B2B (Madeiras)     │
│ 🏢 Atacado (Madeiras)          │
└────────────────────────────────┘
```

### Quando Muda de Empresa

```
┌────────────────────────────────┐
│ Empresa: [Barão Móveis ▼]     │ ← Mudou para Móveis
└────────────────────────────────┘
          ↓
┌────────────────────────────────┐
│ Funis Disponíveis:             │
├────────────────────────────────┤
│ 🌐 Vendas Geral (Global)       │ ← Funis mudaram!
│ 🏢 Móveis Sob Medida (Móveis)  │
└────────────────────────────────┘
```

---

## 🔧 Arquivos Modificados

### 1. `useAvailableFunnels.ts` - **ATUALIZADO**

```typescript
// Agora recebe companyId do contexto
const { data: companyScope } = useCompanyScope();
const companyId = companyScope?.companyId;

// Query reativa: muda quando empresa muda
queryKey: ['available-funnels', companyId]
```

### 2. `useFunnelsFiltered.ts` - **NOVO**

```typescript
// Hook adicional para casos avançados
export const useFunnelsFiltered = () => {
  // Mesma lógica de filtragem
  // Mais verboso para debugging
};
```

---

## 🧪 Como Testar

### Teste 1: Filtragem Básica

```
1. Crie 2 funis:
   - Funil A: Global
   - Funil B: Apenas para "Empresa X"

2. Selecione "Empresa X" no menu
   → Deve ver: Funil A + Funil B ✅

3. Selecione "Empresa Y" no menu
   → Deve ver: Apenas Funil A ✅
```

### Teste 2: Grupo Compartilhado

```
1. Crie funil "Funil Grupo" para:
   - Empresa X
   - Empresa Y

2. Selecione "Empresa X"
   → Deve ver "Funil Grupo" ✅

3. Selecione "Empresa Y"
   → Também deve ver "Funil Grupo" ✅
```

### Teste 3: Console Log

```
Abra DevTools → Console

Ao trocar de empresa, você verá:
┌──────────────────────────────────────────┐
│ [useAvailableFunnels] 🔍 Buscando funis │
│ para empresa: madeiras-123               │
│                                          │
│ ✅ Funis globais: 2                      │
│ 📋 Scope sets da empresa: 1              │
│ ✅ Funis da empresa: 3                   │
│ 🎯 Total disponível: 5                   │
└──────────────────────────────────────────┘
```

---

## 📋 Checklist de Verificação

- [x] Hook `useAvailableFunnels` atualizado
- [x] Filtragem por `companyId`
- [x] Busca funis globais
- [x] Busca funis da empresa
- [x] Busca funis de grupos
- [x] Remove duplicatas
- [x] Query reativa (muda com empresa)
- [x] Logs para debugging
- [x] Fallback se sem empresa
- [x] Tratamento de erros

---

## 🎯 Casos de Uso Cobertos

### ✅ Caso 1: Admin Vendo Tudo
```
Usuário: Admin (role: admin)
Empresa: Nenhuma selecionada

Resultado: Vê apenas funis GLOBAIS
```

### ✅ Caso 2: Vendedor de Uma Empresa
```
Usuário: João (role: seller)
Empresa: Barão Madeiras

Resultado: Vê funis globais + funis da Madeiras
```

### ✅ Caso 3: Gerente Multi-Empresa
```
Usuário: Maria (role: manager)
Empresas: Madeiras + Consórcios (pode trocar)

Quando em Madeiras:
→ Globais + Madeiras

Quando em Consórcios:
→ Globais + Consórcios
```

### ✅ Caso 4: Grupo Compartilhado
```
Funil: "Vendas Industriais"
Scope Set: Inclui Madeiras + Consórcios

Ambas empresas veem o mesmo funil de grupo
```

---

## 🔍 Debugging

### Ver Funis Disponíveis

```sql
-- Para uma empresa específica
SELECT 
  f.name as funil,
  f.is_global,
  ss.name as scope_set,
  c.trade_name as empresa
FROM mod_comercial_crm_funnels f
LEFT JOIN core_hub_scope_sets ss ON f.scope_set_id = ss.id
LEFT JOIN core_hub_scope_set_members ssm ON ss.id = ssm.scope_set_id
LEFT JOIN core_hub_companies c ON ssm.company_id = c.id
WHERE f.is_active = true
  AND (f.is_global = true OR ssm.company_id = 'empresa-id')
ORDER BY f.name;
```

### Verificar Scope Sets

```sql
-- Ver scope sets de uma empresa
SELECT 
  ss.name as scope_set,
  c.trade_name as empresa,
  COUNT(f.id) as num_funis
FROM core_hub_scope_sets ss
JOIN core_hub_scope_set_members ssm ON ss.id = ssm.scope_set_id
JOIN core_hub_companies c ON ssm.company_id = c.id
LEFT JOIN mod_comercial_crm_funnels f ON ss.id = f.scope_set_id
WHERE c.id = 'empresa-id'
GROUP BY ss.id, ss.name, c.trade_name;
```

---

## 🚀 Status

**✅ FUNCIONANDO COMPLETAMENTE!**

Agora os funis são **filtrados automaticamente** baseado na empresa selecionada, incluindo:
- ✅ Funis globais
- ✅ Funis da empresa atual
- ✅ Funis de grupos compartilhados
- ✅ Query reativa (atualiza ao trocar empresa)
- ✅ Sem duplicatas
- ✅ Logs para debugging

---

**Data:** 27/10/2025  
**Versão:** 4.0 - Filtragem Inteligente  
**Status:** ✅ Pronto para uso














