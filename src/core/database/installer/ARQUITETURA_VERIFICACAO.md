# 🏗️ Arquitetura do Sistema de Verificação

## 📋 Templates Unificados

O sistema possui **2 hooks principais** que compartilham a **mesma lógica de verificação**:

### **1. useInstallation.ts** (Core Database)

**Usado por**: Core Database (todos os submódulos)

**Tabelas verificadas**:
- ✅ profiles
- ✅ settings  
- ✅ module_access_rules
- ✅ access_levels
- ✅ user_roles
- ✅ audit_logs
- ✅ hub_org_groups
- ✅ hub_companies
- ✅ hub_business_units
- ✅ hub_scope_sets
- ✅ hub_scope_set_members
- ✅ hub_module_tenant_configs
- ✅ hub_user_scope_assignments

**Recursos extras**:
- Verificação de colunas (`EXPECTED_COLUMNS`)
- Correção automática de colunas faltantes (`fixMissingColumns`)
- Logs detalhados por coluna

---

### **2. useModuleInstallation.ts** (Módulos Externos)

**Usado por**: 
- CRM
- Vendas
- Atendimento Live
- Disparo em Massa
- Qualquer módulo futuro

**Tabelas verificadas**: Definidas em `databaseConfig.tables`

**Recursos extras**:
- Instalação automática (`install()`)
- Mais simples e direto
- Foco em verificação de existência (não valida colunas)

---

## 🔬 Lógica de Verificação Unificada

**AMBOS** os hooks usam a **mesma lógica corrigida**:

```typescript
// ═══════════════════════════════════════════════════════════
// FIX: Supabase JS transforma HTTP 404 em status 204
// ═══════════════════════════════════════════════════════════

const response = await supabase
  .from(tableName)
  .select('*', { count: 'exact', head: true });

const { error, count, status } = response;

// VERIFICAÇÃO RIGOROSA
if (count === null && status === 204) {
  // ❌ Tabela NÃO existe (404 transformado em 204)
  tableExists = false;
} else if (error) {
  // ❌ Erro explícito
  tableExists = false;
} else if (status && status >= 400) {
  // ❌ HTTP 4xx/5xx
  tableExists = false;
} else if (count !== null || status === 200) {
  // ✅ Tabela EXISTE
  tableExists = true;
} else {
  // ⚠️ Indefinido (conservador)
  tableExists = false;
}
```

---

## 📊 Matriz de Verificação

| Cenário | count | status | error | Resultado |
|---------|-------|--------|-------|-----------|
| Tabela existe e vazia | `0` | `200` | `null` | ✅ EXISTE |
| Tabela existe com dados | `12` | `200` | `null` | ✅ EXISTE |
| Tabela NÃO existe | `null` | `204` | `null` | ❌ NÃO EXISTE |
| Sem permissão (RLS) | `null` | `200` | `{...}` | ❌ NÃO EXISTE |
| Schema diferente | `null` | `204` | `null` | ❌ NÃO EXISTE |

---

## 🎯 Onde a Lógica Está Aplicada

### **✅ Arquivos Corrigidos**

1. **`useModuleInstallation.ts`** (linha ~325-367)
   - Usado por: Todos os módulos externos
   - Método: Fallback individual rigoroso
   - Status: ✅ CORRIGIDO

2. **`useInstallation.ts`** (linha ~531-603)
   - Usado por: Core Database
   - Método: Verificação direta rigorosa
   - Status: ✅ CORRIGIDO

### **✅ Componentes que Usam os Hooks**

- `ModuleInstallationPanel.tsx` → `useModuleInstallation`
- `InstallationPage.tsx` → `useInstallation` (via submódulos)
- `CoreDatabaseInstaller.tsx` → `useInstallation` (legado)

---

## 🔄 Fluxo de Verificação Completo

```
┌─────────────────────────────────────────────────────────┐
│ INÍCIO: verify() chamado                                │
└─────────────────────────────────────────────────────────┘
                        │
                        ▼
           ┌────────────────────────────┐
           │ Tentar exec_sql +          │
           │ information_schema         │
           └────────────────────────────┘
                        │
           ┌────────────┴────────────┐
           │                         │
      SUCESSO                    FALHA/VAZIO
           │                         │
           ▼                         ▼
  ┌─────────────────┐    ┌─────────────────────┐
  │ Usar resultado  │    │ FALLBACK: Verificar │
  │ do info_schema  │    │ cada tabela         │
  └─────────────────┘    └─────────────────────┘
           │                         │
           └────────────┬────────────┘
                        ▼
           ┌────────────────────────────┐
           │ Para cada tabela:          │
           │                            │
           │ supabase.from(table)       │
           │   .select('*', {           │
           │     count: 'exact',        │
           │     head: true             │
           │   })                       │
           └────────────────────────────┘
                        │
                        ▼
           ┌────────────────────────────┐
           │ VERIFICAÇÃO RIGOROSA:      │
           │                            │
           │ if (count===null && status │
           │     === 204)               │
           │   → NÃO EXISTE             │
           │                            │
           │ else if (count!==null ||   │
           │     status===200)          │
           │   → EXISTE                 │
           └────────────────────────────┘
                        │
                        ▼
           ┌────────────────────────────┐
           │ Atualizar resultado:       │
           │ - tablesFound[]            │
           │ - tablesMissing[]          │
           │ - isInstalled (boolean)    │
           └────────────────────────────┘
                        │
                        ▼
           ┌────────────────────────────┐
           │ Salvar em localStorage     │
           │ com timestamp (TTL 5 min)  │
           └────────────────────────────┘
```

---

## ✅ Checklist de Consistência

**TODOS os templates implementam**:

- [x] Verificação rigorosa (count + status)
- [x] Detecção do bug Supabase (204 com count null)
- [x] Cache com TTL (5 minutos)
- [x] Logs detalhados no console
- [x] Fallback automático
- [x] Re-verificação após instalação
- [x] Botão "Limpar Cache"

---

## 🔧 Manutenção

### **Ao Criar Novo Módulo**

Basta usar `useModuleInstallation` e a verificação já funciona:

```typescript
const { verify, install } = useModuleInstallation(
  moduleId, 
  moduleName, 
  databaseConfig
);
```

**Não precisa** implementar lógica de verificação customizada!

### **Ao Atualizar Verificação**

Se precisar ajustar a lógica, edite em **2 lugares**:

1. `useModuleInstallation.ts` (linha ~325-367)
2. `useInstallation.ts` (linha ~531-603)

---

## 📚 Referências de Código

**Verificação Rigorosa**:
- `useModuleInstallation.ts:325-367` - Fallback individual
- `useInstallation.ts:531-603` - Verificação Core

**Cache com TTL**:
- `useModuleInstallation.ts:12-71` - Sistema de cache
- `useInstallation.ts:354-414` - Sistema de cache Core

**Instalação Automática**:
- `useModuleInstallation.ts:357-446` - Função install()
- `useInstallation.ts:873-906` - Função install() Core

---

**Desenvolvido por**: Baron Hub Team  
**Última Atualização**: 26 de Janeiro de 2025

