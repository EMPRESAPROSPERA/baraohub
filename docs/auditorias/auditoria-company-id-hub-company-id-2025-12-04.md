# 🔍 Auditoria: Uso de company_id vs hub_company_id

**Data:** 04/12/2025  
**Auditor:** Sistema Automático  
**Escopo:** Módulo ERP Lumber - Estoque e Precificação

---

## 📋 SUMÁRIO EXECUTIVO

Esta auditoria verifica se o código está seguindo o padrão correto de usar apenas `hub_company_id` (padrão multi-tenant) em vez de `company_id` (campo legado/deprecated).

### Status Geral

- ✅ **CORRIGIDO:** `mod_estoque_produto_categoria` - Trigger criado
- ✅ **CORRIGIDO:** `mod_estoque_produto` - Trigger criado
- ⚠️ **PROBLEMA ENCONTRADO:** Tabelas `species` e `grades` usando `company_id` no insert
- ✅ **OK:** `mod_estoque_produto_comprimento` - Usa apenas `hub_company_id`
- ✅ **OK:** Outras tabelas mod_estoque - Seguem padrão correto

---

## 🔴 PROBLEMAS ENCONTRADOS

### 1. ❌ SpeciesManager - Usando `company_id` no INSERT

**Arquivo:** `src/modules/erp-lumber/precificacao/components/SpeciesManager.tsx`

**Problema:**
```typescript
// Linha 42 - ❌ ERRADO
.insert([{ ...data, company_id: COMPANY_IDS.MADEIRAS }]);

// Linha 31 - ✅ CORRETO (na query)
.eq('hub_company_id', COMPANY_IDS.MADEIRAS)
```

**Impacto:** 
- Inconsistência: usa `hub_company_id` na query mas `company_id` no insert
- Pode causar erro se a tabela `species` exigir apenas `hub_company_id`

**Correção Necessária:**
```typescript
.insert([{ ...data, hub_company_id: COMPANY_IDS.MADEIRAS }]);
```

---

### 2. ❌ GradesManager - Usando `company_id` no INSERT

**Arquivo:** `src/modules/erp-lumber/precificacao/components/GradesManager.tsx`

**Problema:**
```typescript
// Linha 42 - ❌ ERRADO
.insert([{ ...data, company_id: COMPANY_IDS.MADEIRAS }]);

// Linha 31 - ✅ CORRETO (na query)
.eq('hub_company_id', COMPANY_IDS.MADEIRAS)
```

**Impacto:** 
- Inconsistência: usa `hub_company_id` na query mas `company_id` no insert
- Pode causar erro se a tabela `grades` exigir apenas `hub_company_id`

**Correção Necessária:**
```typescript
.insert([{ ...data, hub_company_id: COMPANY_IDS.MADEIRAS }]);
```

---

### 3. ❌ Arquivos Duplicados

**Problema:** Existem arquivos duplicados que também precisam correção:

- `src/modules/erp-lumber/precificacao/precificacao-madeiras/components/SpeciesManager.tsx`
- `src/modules/erp-lumber/precificacao/precificacao-madeiras/components/GradesManager.tsx`

Estes arquivos têm o mesmo problema e precisam das mesmas correções.

---

## ✅ CORREÇÕES APLICADAS

### 1. ✅ mod_estoque_produto_categoria

**Arquivo:** `src/modules/erp-lumber/estoque-erp/components/CategoryManager.tsx`

**Problema Original:**
- Usava apenas `hub_company_id` no insert
- Tabela exigia `company_id` (NOT NULL)

**Solução Implementada:**
- ✅ Código corrigido para usar apenas `hub_company_id` (padrão correto)
- ✅ Trigger criado no banco: `sync_company_id_from_hub_company_id_categoria()`
- ✅ Migração aplicada via MCP: `20251204000000_sync_company_id_from_hub_company_id_categoria.sql`

**Status:** ✅ RESOLVIDO

---

### 2. ✅ mod_estoque_produto

**Arquivo:** `src/modules/erp-lumber/estoque-erp/components/ProductForm.tsx`

**Problema Original:**
- Erro: `null value in column "company_id" of relation "mod_estoque_produto" violates not-null constraint`
- Código já usava apenas `hub_company_id` (correto)
- Tabela exigia `company_id` (NOT NULL)

**Solução Implementada:**
- ✅ Código já estava correto (usando apenas `hub_company_id`)
- ✅ Trigger criado no banco: `sync_company_id_from_hub_company_id_produto()`
- ✅ Migração aplicada via MCP: `20251204000001_sync_company_id_from_hub_company_id_produto.sql`

**Status:** ✅ RESOLVIDO

---

## 📊 VERIFICAÇÃO DO BANCO DE DADOS

### Tabelas Mod_Estoque Auditadas

| Tabela | company_id | hub_company_id | Status |
|--------|-----------|----------------|--------|
| `mod_estoque_produto_categoria` | NOT NULL | NOT NULL | ✅ Trigger criado |
| `mod_estoque_produto` | NOT NULL | NOT NULL | ✅ Trigger criado |
| `mod_estoque_produto_comprimento` | - | NOT NULL | ✅ OK (apenas hub) |
| `mod_estoque_produto_madeira` | - | NOT NULL | ✅ OK (apenas hub) |
| `mod_estoque_produto_movimentacoes` | - | NOT NULL | ✅ OK (apenas hub) |
| `mod_estoque_especies_catalogo` | - | NOT NULL | ✅ OK (apenas hub) |

---

## 🔧 AÇÕES RECOMENDADAS

### Prioridade ALTA

1. **Corrigir SpeciesManager** (4 arquivos)
   - [ ] `src/modules/erp-lumber/precificacao/components/SpeciesManager.tsx`
   - [ ] `src/modules/erp-lumber/precificacao/precificacao-madeiras/components/SpeciesManager.tsx`
   - Mudar `company_id` → `hub_company_id` no insert

2. **Corrigir GradesManager** (4 arquivos)
   - [ ] `src/modules/erp-lumber/precificacao/components/GradesManager.tsx`
   - [ ] `src/modules/erp-lumber/precificacao/precificacao-madeiras/components/GradesManager.tsx`
   - Mudar `company_id` → `hub_company_id` no insert

### Prioridade MÉDIA

3. **Verificar tabelas `species` e `grades`**
   - Verificar se estas tabelas têm `company_id` como NOT NULL
   - Se sim, considerar criar triggers similares ou migrar para apenas `hub_company_id`

4. **Padronizar uso de COMPANY_IDS**
   - Verificar se `COMPANY_IDS.MADEIRAS` retorna `hub_company_id` ou `company_id`
   - Documentar qual deve ser usado

---

## 📝 PADRÃO ESTABELECIDO

### ✅ Como deve ser feito

```typescript
// ✅ CORRETO: Usar apenas hub_company_id
await supabase
  .from('mod_estoque_produto_categoria')
  .insert([{
    name: data.name,
    hub_company_id: companyId  // Apenas hub_company_id
  }]);
```

### ❌ Como NÃO deve ser feito

```typescript
// ❌ ERRADO: Usar company_id
await supabase
  .from('mod_estoque_produto_categoria')
  .insert([{
    name: data.name,
    company_id: companyId  // Campo legado
  }]);

// ❌ ERRADO: Usar ambos explicitamente
await supabase
  .from('mod_estoque_produto_categoria')
  .insert([{
    name: data.name,
    hub_company_id: companyId,
    company_id: companyId  // Não é necessário
  }]);
```

---

## 🔄 TRIGGERS DE SINCRONIZAÇÃO

### Trigger Criado

**Nome:** `sync_company_id_from_hub_company_id_categoria()`  
**Tabela:** `mod_estoque_produto_categoria`  
**Função:** Preenche `company_id` automaticamente quando `hub_company_id` é fornecido

**Quando aplicar trigger:**
- Tabela tem ambos os campos (`company_id` e `hub_company_id`)
- `company_id` é NOT NULL (obrigatório)
- Queremos usar apenas `hub_company_id` no código

**Alternativa:**
- Se possível, tornar `company_id` NULLABLE ou removê-lo completamente
- Migrar completamente para apenas `hub_company_id`

---

## 📚 REFERÊNCIAS

- **Documentação da Correção:** `docs/correcoes/erro-company-id-categoria.md`
- **Migração Aplicada:** `supabase/migrations/20251204000000_sync_company_id_from_hub_company_id_categoria.sql`
- **Padrão Multi-Tenant:** `docs/WORKFLOW_E_ESTRUTURA.md`

---

## ✅ CONCLUSÃO

### Resumo

- **2 problemas corrigidos:** 
  - `mod_estoque_produto_categoria` ✅
  - `mod_estoque_produto` ✅
- **4 arquivos com problema:** SpeciesManager e GradesManager (2 versões cada)
- **0 problemas críticos:** Nenhum erro bloqueando funcionalidade
- **Padrão estabelecido:** Usar apenas `hub_company_id` no código
- **Triggers criados:** 2 (ambos aplicados via MCP)

### Próximos Passos

1. Corrigir os 4 arquivos identificados
2. Verificar se tabelas `species` e `grades` precisam de triggers
3. Considerar criar migração para remover `company_id` completamente (futuro)

---

**Status:** 🔄 AUDITORIA COMPLETA - AGUARDANDO CORREÇÕES  
**Próxima Revisão:** Após correções dos arquivos identificados

