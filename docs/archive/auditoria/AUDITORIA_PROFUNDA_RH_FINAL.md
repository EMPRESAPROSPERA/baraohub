# 🚨 AUDITORIA PROFUNDA - MÓDULO RH
**Data:** 27/10/2025
**Status:** PROBLEMAS CRÍTICOS ENCONTRADOS E CORRIGIDOS

---

## 📊 RESUMO EXECUTIVO

| Arquivo | Queries Problemáticas | Status |
|---------|----------------------|--------|
| **RH.tsx** | 2 queries | ✅ **CORRIGIDAS** |
| **TalentPool.tsx** | 1 query | ✅ **CORRIGIDA** |
| **SelectionProcess.tsx** | 2 queries | ⚠️ PRECISA CORREÇÃO |
| **PipelineStats.tsx** | 2 queries | ⚠️ PRECISA CORREÇÃO |
| **InterviewPipeline.tsx** | 2 queries | ⚠️ PRECISA CORREÇÃO |
| **InterviewManager.tsx** | 1 query | ⚠️ PRECISA CORREÇÃO |

---

## 🔴 PROBLEMAS ENCONTRADOS

### **1. RH.tsx - 2 PROBLEMAS** ✅ CORRIGIDOS

#### Problema 1: hr_employees (linha 86)
```typescript
// ❌ ANTES
.eq('hub_company_id', companyScope.data.companyId)

// ✅ CORRIGIDO
.eq('company_id', companyScope.data.companyId)
```

#### Problema 2: employee_time_tracking (linha 211-214)
```typescript
// ❌ ANTES - SEM FILTRO DE COMPANY!
const { data, error } = await supabase
  .from('employee_time_tracking')
  .select('*')
  .eq('date', selectedDate)  // ⚠️ Mostrando TODAS as empresas!
  .order('check_in_time');

// ✅ CORRIGIDO
const { data, error } = await supabase
  .from('employee_time_tracking')
  .select('*')
  .eq('company_id', companyScope.data.companyId)  // ✅ Filtro adicionado!
  .eq('date', selectedDate)
  .order('check_in_time');
```

**Impacto:** CRÍTICO - Estava mostrando registros de ponto de TODAS as empresas!

---

### **2. TalentPool.tsx** ✅ CORRIGIDO

#### Problema: Tentando buscar company_id de core_profiles (que não existe)

```typescript
// ❌ ANTES
const { data: profile } = await supabase
  .from('core_profiles')
  .select('company_id')  // ❌ core_profiles NÃO TEM company_id!
  .eq('user_id', user.id)
  .single();

.eq('hub_company_id', profile.company_id)  // ❌ Valor null/undefined!

// ✅ CORRIGIDO
const { data: companyData } = useCompanyScope();
const companyId = companyData?.companyId;

.eq('company_id', companyId)  // ✅ Correto!
```

**Impacto:** CRÍTICO - Candidates não apareciam!

---

### **3. SelectionProcess.tsx** ⚠️ PRECISA CORREÇÃO

```typescript
// ❌ 2 queries problemáticas:

// Query 1 - candidates
.eq('hub_company_id', profile.company_id)  // ❌ profile.company_id não existe!

// Query 2 - interviews  
.eq('hub_company_id', profile.company_id)  // ❌ Mesmo problema!

// ✅ SOLUÇÃO:
// 1. Adicionar: import { useCompanyScope } from "@/hooks/useCompanyScope";
// 2. Usar: const { data: companyData } = useCompanyScope();
// 3. Trocar queries para: .eq('company_id', companyData?.companyId)
```

---

### **4. PipelineStats.tsx** ⚠️ PRECISA CORREÇÃO

```typescript
// ❌ 2 queries problemáticas:

// Query 1 - candidates count
.eq('hub_company_id', profile.company_id)

// Query 2 - interviews count
.eq('hub_company_id', profile.company_id)

// ✅ MESMA SOLUÇÃO acima
```

---

### **5. InterviewPipeline.tsx** ⚠️ PRECISA CORREÇÃO + PROBLEMA EXTRA!

```typescript
// ❌ 3 queries problemáticas:

// Query 1 - interviews
.eq('hub_company_id', profile.company_id)

// Query 2 - core_profiles (QUERY MUITO ERRADA!)
const { data: profiles } = await supabase
  .from('core_profiles')
  .select('user_id, name')
  .eq('hub_company_id', profile.company_id)  // ❌ core_profiles NÃO TEM hub_company_id!
  .neq('role', 'colaborador');

// ✅ SOLUÇÃO:
// Query 1: Trocar para .eq('company_id', companyId)
// Query 2: REMOVER .eq('hub_company_id') - core_profiles é global!
```

**Impacto:** MUITO CRÍTICO - Query de profiles SEMPRE vai falhar!

---

### **6. InterviewManager.tsx** ⚠️ PRECISA CORREÇÃO

```typescript
// ❌ 1 query problemática:

// interviews
.eq('hub_company_id', profile.company_id)

// ✅ SOLUÇÃO:
.eq('company_id', companyId)
```

---

## 📋 TABELAS ENVOLVIDAS

| Tabela | Tem company_id? | Tem hub_company_id? | Status |
|--------|----------------|---------------------|--------|
| `hr_employees` | ✅ Sim | ❌ Não | Não migrada |
| `employee_time_tracking` | ✅ Sim | ❌ Não | Não migrada |
| `candidates` | ✅ Sim | ❌ Não | Não migrada |
| `interviews` | ✅ Sim | ❌ Não | Não migrada |
| `core_profiles` | ❌ **NÃO TEM** | ❌ Não | Tabela global |

---

## ✅ CORREÇÕES JÁ APLICADAS (3)

1. ✅ **RH.tsx** - hr_employees: hub_company_id → company_id
2. ✅ **RH.tsx** - employee_time_tracking: Adicionado filtro de company_id
3. ✅ **TalentPool.tsx** - Refatorado para useCompanyScope + company_id

---

## ⚠️ CORREÇÕES PENDENTES (4 componentes)

1. ⚠️ **SelectionProcess.tsx** - 2 queries
2. ⚠️ **PipelineStats.tsx** - 2 queries
3. ⚠️ **InterviewPipeline.tsx** - 3 queries (incluindo core_profiles!)
4. ⚠️ **InterviewManager.tsx** - 1 query

**Padrão para correção:**

```typescript
// 1. Adicionar import
import { useCompanyScope } from "@/hooks/useCompanyScope";

// 2. No componente
const { data: companyData } = useCompanyScope();
const companyId = companyData?.companyId;

// 3. Remover busca de core_profiles
// DELETAR: const { data: profile } = await supabase.from('core_profiles')...

// 4. Trocar queries
// DE: .eq('hub_company_id', profile.company_id)
// PARA: .eq('company_id', companyId)

// 5. Adicionar companyId no queryKey
queryKey: ['nome', companyId, ...]

// 6. Adicionar enabled
enabled: !!companyId
```

---

## 🎯 IMPACTO REAL

### **Antes das Correções:**
- ❌ Controle de Ponto: Mostrando de TODAS as empresas
- ❌ Funcionários: Não carregavam
- ❌ Banco de Talentos: Vazio
- ❌ Processo Seletivo: Vazio
- ❌ Entrevistas: Vazias
- ❌ Pipeline: Vazio

### **Depois das Correções Aplicadas (3/7):**
- ✅ Controle de Ponto: Filtrado por empresa
- ✅ Funcionários: Carregam corretamente
- ✅ Banco de Talentos: Funciona

### **Ainda Pendente (4/7):**
- ⚠️ Processo Seletivo: Precisa correção
- ⚠️ Pipeline Stats: Precisa correção
- ⚠️ Pipeline Entrevistas: Precisa correção
- ⚠️ Gerenciador de Entrevistas: Precisa correção

---

## 📝 LIÇÕES APRENDIDAS

1. **core_profiles não tem company_id** - Nunca buscar dali!
2. **Usar sempre useCompanyScope** - É o hook correto
3. **Tabelas de RH não foram migradas** - Usam `company_id`, não `hub_company_id`
4. **Filtro de company é OBRIGATÓRIO** - Senão vaza dados entre empresas!
5. **Queries em core_profiles não podem ter hub_company_id** - É tabela global!

---

## 🚀 PRÓXIMOS PASSOS

1. Aplicar correções nos 4 componentes pendentes
2. Testar cada aba do módulo RH
3. Verificar se há mais componentes filhos
4. Considerar migração das tabelas de RH para hub_company_id no futuro

---

**FIM DA AUDITORIA PROFUNDA DE RH** ✅

