# 📘 Sistema de Instalação de Módulos - Baron Hub

## 📋 Índice

1. [Visão Geral](#visão-geral)
2. [Arquitetura do Sistema](#arquitetura-do-sistema)
3. [Sistema de Cache](#sistema-de-cache)
4. [Como Criar um Novo Módulo](#como-criar-um-novo-módulo)
5. [Hooks e Componentes](#hooks-e-componentes)
6. [Fluxo de Verificação](#fluxo-de-verificação)
7. [Troubleshooting](#troubleshooting)
8. [Checklist de Qualidade](#checklist-de-qualidade)

---

## 🎯 Visão Geral

O Sistema de Instalação de Módulos fornece uma estrutura **auto-contida**, **reutilizável** e **consistente** para:

- ✅ Verificar se um módulo está instalado no Supabase
- ✅ Exibir status de instalação (tabelas, colunas, dependências)
- ✅ Fornecer guias de instalação manual (SQL)
- ✅ Persistir resultados de verificação com TTL (Time To Live)
- ✅ Logs detalhados de todas as operações
- ✅ Interface unificada (Core Database + Módulos Externos)

---

## 🏗️ Arquitetura do Sistema

```
src/core/database/installer/
├── useInstallation.ts              # Hook para Core Database
├── useModuleInstallation.ts        # Hook genérico para módulos
├── InstallationPanel.tsx           # Componente UI unificado
├── ModuleInstallationPanel.tsx     # Wrapper para módulos
├── VerificationPanel.tsx           # Painel de status
├── ManualInstallationGuide.tsx     # Guia SQL manual
├── ProgressTracker.tsx             # Barra de progresso
├── LogConsole.tsx                  # Console de logs
└── migrations.ts                   # Imports de migrations SQL
```

### **Core Database (useInstallation)**
- **Propósito**: Gerenciar instalação do Core (profiles, settings, access_control, multi-tenancy)
- **Storage Key**: `baron-hub-db-verification`
- **Tabelas Esperadas**: 13 tabelas (profiles, settings, module_access_rules, access_levels, user_roles, audit_logs, hub_*)

### **Módulos (useModuleInstallation)**
- **Propósito**: Gerenciar qualquer módulo/submódulo (CRM, Vendas, Multi-Tenancy, etc.)
- **Storage Key**: `baron-hub-module-verification-${moduleId}`
- **Tabelas Esperadas**: Definidas em `databaseConfig.tables`

---

## 💾 Sistema de Cache

### **Funcionamento**

```typescript
interface CachedVerification {
  result: VerificationResult;  // Resultado da verificação
  timestamp: number;           // Quando foi salvo (Date.now())
}
```

### **TTL (Time To Live)**: 5 minutos

```typescript
const CACHE_TTL_MS = 5 * 60 * 1000; // 300.000ms = 5 minutos
```

### **Comportamento**

| Cenário | Comportamento |
|---------|---------------|
| **Carregamento Inicial (useEffect)** | Carrega cache SE válido (< 5 min), senão verifica banco |
| **Clique em "Verificar"** | **SEMPRE** verifica banco real, ignora cache completamente |
| **Cache Expirado** | Automaticamente removido e nova verificação é feita |
| **Limpar Cache Manual** | Usuário pode limpar com botão "🗑️ Limpar Cache e Recarregar" |

### **Logs de Debug**

O sistema imprime logs detalhados no console do navegador:

```javascript
// CACHE
[CACHE] ✅ Cache válido para multi-tenancy (idade: 45s)
[CACHE] ⏰ Cache expirado para multi-tenancy (idade: 320s)
[CACHE] 💾 Verificação salva para multi-tenancy
[CACHE] 🗑️ Cache removido para multi-tenancy

// VERIFICAÇÃO
[VERIFY] 🔍 Iniciando verificação REAL do banco para Multi-Tenancy
[VERIFY] ⚠️ IGNORANDO CACHE - Consultando Supabase diretamente
[VERIFY] 📋 Verificando 7 tabelas: ['hub_org_groups', ...]
[VERIFY] 🔎 Verificando tabela: hub_org_groups...
[VERIFY] ✅ Tabela hub_org_groups - EXISTE (0 registros)
[VERIFY] ❌ Tabela hub_companies - ERRO: does not exist
[VERIFY] 📊 Resultado final: {...}
[VERIFY] ❌ NÃO INSTALADO
```

### **Por Que o Erro Ocorreu?**

**PROBLEMA**: Cache antigo (antes do TTL) estava retornando "instalado" quando as tabelas não existiam.

**SOLUÇÃO**:
1. ✅ **TTL de 5 minutos** - Cache expira automaticamente
2. ✅ **verify() SEMPRE verifica banco real** - Ignora cache completamente
3. ✅ **Logs detalhados** - Console mostra exatamente o que está acontecendo
4. ✅ **Botão limpar cache** - Permite forçar limpeza manual

---

## 🆕 Como Criar um Novo Módulo

### **Passo 1: Definir DatabaseConfig**

```typescript
// src/modules/seu-modulo/config/database.config.ts

import { DatabaseConfig } from '@/core/module-loader/types';
import { MIGRATION_001 } from '../migrations/001_initial_schema.sql';

export const SEU_MODULO_DB_CONFIG: DatabaseConfig = {
  description: 'Descrição do seu módulo',
  
  // ⚠️ CRITICAL: Liste TODAS as tabelas que o módulo cria
  tables: [
    'sua_tabela_1',
    'sua_tabela_2',
    'sua_tabela_3'
  ],
  
  // ⚠️ CRITICAL: Liste todas as migrations em ORDEM
  migrations: [
    {
      id: '001',
      name: 'Schema Inicial',
      description: 'Cria tabelas principais',
      sqlContent: MIGRATION_001,
      category: 'schema' as const,
      status: 'pending' as const
    }
  ],
  
  // OPCIONAL: Caminho para documentação
  documentation: 'src/modules/seu-modulo/docs/INSTALLATION.md',
  
  // OPCIONAL: Dependências (IDs de outros módulos)
  dependencies: []
};
```

### **Passo 2: Criar Migration SQL**

```sql
-- src/modules/seu-modulo/migrations/001_initial_schema.sql

-- ========================================
-- Seu Módulo: Schema Inicial
-- ========================================

CREATE TABLE IF NOT EXISTS sua_tabela_1 (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ... outras tabelas ...

-- Índices
CREATE INDEX IF NOT EXISTS idx_sua_tabela_1_name 
  ON sua_tabela_1(name);

-- RLS Policies
ALTER TABLE sua_tabela_1 ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários podem ler suas próprias linhas"
  ON sua_tabela_1 FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- Grants
GRANT SELECT, INSERT, UPDATE, DELETE 
  ON sua_tabela_1 
  TO authenticated;
```

### **Passo 3: Exportar para module-loader**

```typescript
// src/modules/seu-modulo/config/index.ts

import { ModuleConfig } from '@/core/module-loader/types';
import { SEU_MODULO_DB_CONFIG } from './database.config';

export const seuModuloConfig: ModuleConfig = {
  id: 'seu-modulo',
  name: 'Seu Módulo',
  description: 'Descrição completa',
  icon: 'Package',
  path: '/seu-modulo',
  order: 100,
  
  // ⚠️ CRITICAL: Incluir databaseConfig
  databaseConfig: SEU_MODULO_DB_CONFIG,
  
  menu: [
    {
      id: 'seu-modulo-dashboard',
      label: 'Dashboard',
      path: '/seu-modulo/dashboard',
      icon: 'LayoutDashboard'
    }
  ]
};
```

### **Passo 4: Criar Página de Instalação**

```typescript
// src/modules/seu-modulo/pages/InstallationPage.tsx

import React from 'react';
import { ModuleInstallationPanel } from '@/core/database/installer/ModuleInstallationPanel';
import { SEU_MODULO_DB_CONFIG } from '../config/database.config';

export default function SeuModuloInstallationPage() {
  return (
    <div className="p-6">
      <ModuleInstallationPanel
        moduleId="seu-modulo"
        moduleName="Seu Módulo"
        databaseConfig={SEU_MODULO_DB_CONFIG}
        requiresCore={true}  // true se depende do Core
        dependencies={['crm', 'vendas']}  // IDs de dependências (opcional)
      />
    </div>
  );
}
```

### **Passo 5: Adicionar Rota**

```typescript
// src/modules/seu-modulo/routes.tsx

import { lazy } from 'react';

const InstallationPage = lazy(() => import('./pages/InstallationPage'));

export const seuModuloRoutes = [
  {
    path: '/seu-modulo/installation',
    element: <InstallationPage />
  }
];
```

---

## 🔧 Hooks e Componentes

### **useModuleInstallation(moduleId, moduleName, databaseConfig)**

```typescript
const {
  migrations,      // Lista de migrations com status
  logs,            // Array de logs (info, success, error, warning)
  isRunning,       // Boolean - verificação em andamento
  verification,    // VerificationResult | null
  verify,          // () => Promise<VerificationResult>
  clearLogs        // () => void
} = useModuleInstallation(moduleId, moduleName, databaseConfig);
```

### **ModuleVerificationResult**

```typescript
interface ModuleVerificationResult {
  isInstalled: boolean;                // true se TODAS as tabelas existem
  tablesFound: string[];               // ['tab1', 'tab2']
  tablesMissing: string[];             // ['tab3', 'tab4']
  tablesWithIssues: Array<{            // Tabelas com colunas faltando
    table: string;
    missingColumns: string[];
  }>;
}
```

### **InstallationPanel (Componente UI)**

```typescript
<InstallationPanel
  moduleName="Multi-Tenancy (Empresas)"
  moduleDescription="Estruturas para grupos organizacionais..."
  moduleIcon={<Building2 className="h-5 w-5 text-white" />}
  
  // Dados do módulo
  migrationsCount={1}
  tablesCount={7}
  requiresCore={true}
  dependencies={['base-system', 'access-control']}
  
  // Estado da verificação
  verification={verification}
  isVerifying={isRunning}
  onVerify={verify}
  
  // Pré-requisitos
  prerequisites={[
    { name: 'Core Database', met: true },
    { name: 'PostgreSQL 14+', met: true }
  ]}
  
  // Migrations e logs
  migrations={migrations}
  logs={logs}
  onClearLogs={clearLogs}
  isRunning={isRunning}
  
  // Documentação
  installerTitle="Multi-Tenancy Installer"
  installerDescription="Sistema de verificação e instalação..."
  documentationPath="src/core/database/docs/MULTI_TENANCY.md"
/>
```

---

## 🔄 Fluxo de Verificação

```
┌─────────────────────────────────────────────────────────────┐
│ 1. CARREGAMENTO DA PÁGINA                                   │
└─────────────────────────────────────────────────────────────┘
                           │
                           ▼
         ┌─────────────────────────────────┐
         │ useEffect([], ...) é executado  │
         └─────────────────────────────────┘
                           │
                           ▼
              ┌─────────────────────────┐
              │ Cache existe?           │
              └─────────────────────────┘
                 │                  │
           SIM   │                  │  NÃO
                 ▼                  ▼
      ┌────────────────────┐  ┌────────────────────┐
      │ TTL válido?        │  │ verify() é chamado │
      │ (< 5 min)          │  │                     │
      └────────────────────┘  └────────────────────┘
         │            │                    │
    SIM  │       NÃO  │                    ▼
         ▼            ▼         ┌────────────────────┐
   ┌─────────┐  ┌─────────┐    │ Consulta Supabase  │
   │ Usa     │  │ Remove  │    │ (cada tabela)      │
   │ cache   │  │ cache   │    └────────────────────┘
   └─────────┘  └─────────┘              │
         │            │                   ▼
         └────────────┴─────────────────────┐
                                            │
┌───────────────────────────────────────────▼───────┐
│ 2. USUÁRIO CLICA EM "VERIFICAR"                   │
└────────────────────────────────────────────────────┘
                           │
                           ▼
              ┌─────────────────────────┐
              │ verify() é chamado      │
              │ ⚠️ IGNORA CACHE         │
              └─────────────────────────┘
                           │
                           ▼
          ┌──────────────────────────────────┐
          │ Para cada tabela em expectedTables:│
          └──────────────────────────────────┘
                           │
                           ▼
         ┌──────────────────────────────────────┐
         │ supabase.from(table).select('*',    │
         │   { count: 'exact', head: true })   │
         └──────────────────────────────────────┘
                           │
                           ▼
              ┌─────────────────────────┐
              │ Erro?                   │
              └─────────────────────────┘
                 │                  │
           SIM   │                  │  NÃO
                 ▼                  ▼
    ┌──────────────────────┐  ┌──────────────────┐
    │ tablesMissing.push() │  │ tablesFound.push()│
    └──────────────────────┘  └──────────────────┘
                 │                   │
                 └───────────┬───────┘
                             │
                             ▼
           ┌──────────────────────────────────┐
           │ isInstalled = (tablesMissing === 0)│
           └──────────────────────────────────┘
                             │
                             ▼
           ┌──────────────────────────────────┐
           │ Salva resultado no localStorage  │
           │ com timestamp: Date.now()        │
           └──────────────────────────────────┘
                             │
                             ▼
           ┌──────────────────────────────────┐
           │ Atualiza UI (VerificationPanel)  │
           └──────────────────────────────────┘
```

---

## 🐛 Troubleshooting

### **Problema: Verificação mostra "instalado" mas tabelas não existem**

**Sintomas**:
- Verificação retorna `isInstalled: true`
- Query SQL no Supabase retorna 0 tabelas
- Logs mostram "✅ INSTALADO"

**Causas Possíveis**:

#### **Causa 1: Cache Antigo no localStorage**

**Solução**:
1. **Clique no botão "🗑️ Limpar Cache e Recarregar"** no alerta laranja
2. **OU** Abra DevTools → Console → Execute:
   ```javascript
   localStorage.clear();
   location.reload();
   ```
3. **OU** Aguarde 5 minutos (TTL do cache)

#### **Causa 2: Bug do Cliente Supabase (HTTP 404 → 204)**

**Problema Técnico**: 

Quando uma tabela **NÃO existe**, o servidor PostgreSQL/PostgREST retorna **HTTP 404**, mas o **cliente Supabase JS** transforma isso em:

```javascript
{
  error: null,        // ← Sem erro!
  count: null,        // ← Count null
  status: 204,        // ← 204 No Content (deveria ser 404)
  statusText: "No Content"
}
```

**Solução Implementada**:

O sistema agora detecta esse padrão específico:

```typescript
if (count === null && status === 204) {
  // Tabela NÃO existe (Supabase transformou 404 em 204)
  tableExists = false;
} else if (count !== null || status === 200) {
  // Tabela EXISTE
  tableExists = true;
}
```

Esta correção está aplicada em:
- ✅ `useModuleInstallation.ts` (todos os módulos)
- ✅ `useInstallation.ts` (Core Database)

**Referência**: 
- Network tab mostra: `HEAD .../settings 404 Not Found`
- Response object mostra: `status: 204, error: null`

---

### **Problema: Verificação muito lenta (>30s)**

**Causa**: Muitas tabelas sendo verificadas

**Solução**: Reduzir `expectedTables` para apenas as tabelas realmente críticas, ou implementar verificação em batch.

---

### **Problema: Erro "does not exist" mas tabela existe**

**Causas Possíveis**:
1. **RLS (Row Level Security)** bloqueando acesso
2. Tabela em schema diferente (não `public`)
3. Permissões insuficientes para o usuário

**Solução**:
```sql
-- Verificar schema
SELECT table_schema, table_name 
FROM information_schema.tables 
WHERE table_name = 'sua_tabela';

-- Verificar RLS
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'sua_tabela';

-- Verificar grants
SELECT grantee, privilege_type 
FROM information_schema.role_table_grants 
WHERE table_name = 'sua_tabela';
```

---

## ✅ Checklist de Qualidade

### **Antes de Criar um Módulo**

- [ ] DatabaseConfig completo (tables, migrations, dependencies)
- [ ] Migrations SQL testadas no Supabase SQL Editor
- [ ] Todas as tabelas listadas em `databaseConfig.tables`
- [ ] IDs de migrations únicos (001, 002, ...)
- [ ] RLS Policies configuradas
- [ ] Grants para `authenticated` role
- [ ] Documentação em markdown (opcional mas recomendado)

### **Antes de Commit**

- [ ] `npm run lint` sem erros
- [ ] `npm run build` com sucesso
- [ ] Teste manual da verificação (F12 → Console → verificar logs)
- [ ] Teste com cache vazio (limpar localStorage)
- [ ] Teste com cache antigo (salvar resultado falso e verificar)
- [ ] Teste instalação manual (copiar SQL, executar, verificar)

### **Logs de Verificação (DevTools Console)**

```javascript
// ✅ BOM - Logs detalhados aparecem
[VERIFY] 🔍 Iniciando verificação REAL do banco para Multi-Tenancy
[VERIFY] 📋 Verificando 7 tabelas: [...]
[VERIFY] 🔎 Verificando tabela: hub_org_groups...
[VERIFY] ✅ Tabela hub_org_groups - EXISTE (0 registros)
[VERIFY] 📊 Resultado final: {...}
[CACHE] 💾 Verificação salva para multi-tenancy

// ❌ RUIM - Sem logs ou logs faltando
// (indica que hooks não estão sendo usados corretamente)
```

---

## 📚 Referências

- **Core Database**: `src/core/database/installer/`
- **Módulos Existentes**: `src/modules/*/config/database.config.ts`
- **Module Loader**: `src/core/module-loader/`
- **Documentações de Módulos**: `src/core/database/docs/`
- **Credenciais Supabase**: `docs/SUPABASE_CREDENTIALS.md` - Sistema seguro de credenciais Supabase (Migration 012)

---

## 🔄 Versionamento

- **v1.0.0** (2025-01-26): Sistema inicial com cache TTL, logs de debug, e documentação completa
- **v1.1.0** (2025-11-07): Adicionada Migration 012 - Sistema Seguro de Credenciais Supabase

---

**Desenvolvido por**: Baron Hub Team  
**Última Atualização**: 26 de Janeiro de 2025

