# ✅ MIGRATION 009 - CNPJ e Tipos de Empresa

**Data:** 27/10/2025  
**Status:** ✅ TRANSCRITA E INTEGRADA AO INSTALADOR  
**Método:** Inline SQL em `migrations.ts`

---

## 📋 **O QUE FOI FEITO:**

### ✅ **1. Migration TRANSCRITA para `migrations.ts`**

**Arquivo modificado:**
```
src/core/systems/database/installer/migrations.ts
```

**Adicionado:**
- ✅ Constante `MIGRATION_009_CNPJ_COMPANY_TYPES` (220 linhas inline)
- ✅ Entry no array `MIGRATIONS[]`
- ✅ Import no `useInstallation.ts`

**NÃO usa imports externos!** Todo SQL está **transcrito inline** como as outras migrations.

---

## 📊 **ESTRUTURA DA MIGRATION 009:**

### **SQL Inline (220 linhas):**
```typescript
export const MIGRATION_009_CNPJ_COMPANY_TYPES = `
  -- 1. Campo CNPJ em empresas
  -- 2. Campo CNPJ em unidades
  -- 3. Tabela core_hub_company_types
  -- 4. 8 tipos padrão inseridos
  -- 5. 4 índices criados
  -- 6. Trigger updated_at
  -- 7. 4 RLS policies
  -- 8. Validação automática
`;
```

### **Entry no Array:**
```typescript
{
  id: '009',
  name: 'CNPJ e Tipos de Empresa',
  description: 'Campos CNPJ para holdings e tabela de tipos customizáveis',
  category: 'schema',
  sql: MIGRATION_009_CNPJ_COMPANY_TYPES
}
```

---

## 🎯 **RESULTADO:**

### ✅ **No Instalador:**
```
┌─────────────────────────────────────────┐
│ Instalação do Core Database             │
└─────────────────────────────────────────┘

Migrations Disponíveis:
├─ 001: Core Schema ✅
├─ 002: Auth Setup ✅
├─ 003: Permissions Setup ✅
├─ 004: Module Access System ✅
├─ 005: Storage Buckets ✅
├─ 006: Seeds ✅
├─ 007: Hub Multi-Tenancy ✅
├─ 008: Documentation & Scripts ✅
└─ 009: CNPJ e Tipos de Empresa 🆕
```

---

## 📦 **CONTEÚDO DA MIGRATION 009:**

### **1. Campos CNPJ:**
```sql
ALTER TABLE core_hub_companies 
  ADD COLUMN cnpj VARCHAR(18) UNIQUE;

ALTER TABLE core_hub_business_units 
  ADD COLUMN cnpj VARCHAR(18) UNIQUE;
```

### **2. Tabela de Tipos:**
```sql
CREATE TABLE core_hub_company_types (
  id UUID PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  icon VARCHAR(50),
  color VARCHAR(50),
  is_system BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  metadata JSONB,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
);
```

### **3. 8 Tipos Padrão:**
```
✅ MOVEIS - Móveis e Decoração
✅ MAQUINAS - Máquinas e Equipamentos
✅ AGRO - Agronegócio
✅ TECNOLOGIA - Tecnologia
✅ VAREJO - Varejo
✅ SERVICOS - Serviços
✅ LOGISTICA - Logística e Transporte
✅ OUTROS - Outros
```

### **4. Proteções (RLS):**
```
✅ SELECT: Todos podem ver
✅ INSERT: Apenas admins
✅ UPDATE: Apenas admins
✅ DELETE: Apenas admins + is_system=false
```

### **5. Validação Automática:**
```sql
-- Ao final da migration, valida:
✅ Campo CNPJ criado?
✅ Tabela de tipos criada?
✅ 8 tipos inseridos?

Se falhar → EXCEPTION
Se passar → NOTICE de sucesso
```

---

## 🔄 **INTEGRAÇÃO NO INSTALADOR:**

### **Arquivos Modificados:**
```
✅ src/core/systems/database/installer/migrations.ts
   ├─ + export const MIGRATION_009_... (220 linhas)
   └─ + Entry no array MIGRATIONS[]

✅ src/core/systems/database/installer/useInstallation.ts
   ├─ + import MIGRATION_009_CNPJ_COMPANY_TYPES
   └─ + Entry no array MIGRATIONS[]
```

### **Dependências:**
```
Migration 009 depende de:
└─ Migration 007 (Hub Multi-Tenancy)
    └─ Porque altera tabelas core_hub_companies e core_hub_business_units
```

---

## 🎮 **COMO USAR NO INSTALADOR:**

### **Via Interface:**
```
1. /configuracoes/instalacao
2. Aba "Core Database"
3. Lista de migrations:
   └─ [009] CNPJ e Tipos de Empresa
4. Clicar "Instalar Migration 009"
5. ✅ Executado no banco!
```

### **Via "Instalar Tudo":**
```
1. Clicar "Iniciar Instalação"
2. Instalador executa 001 → 009 automaticamente
3. Migration 009 roda após 007
4. ✅ CNPJ e Tipos instalados!
```

---

## ⚠️ **IMPORTANTE:**

### **Migration JÁ APLICADA VIA MCP:**
```
✅ Já foi aplicada manualmente via MCP
✅ Banco já tem CNPJ e tipos
✅ Migration 009 usa IF NOT EXISTS
✅ Pode rodar de novo sem problemas (idempotente)
```

### **Status Atual:**
```
Banco de Dados:
├─ Campo CNPJ: ✅ Existe
├─ Tabela tipos: ✅ Existe
├─ 8 tipos padrão: ✅ Inseridos
└─ RLS: ✅ Configurado

Instalador:
├─ Migration 009: ✅ Transcrita
├─ Array MIGRATIONS: ✅ Atualizado
└─ Imports: ✅ Configurados
```

---

## 📊 **COMPARAÇÃO: Antes vs Depois**

### ❌ **ANTES:**
```typescript
const MIGRATIONS = [
  { id: '001', ... },
  { id: '002', ... },
  ...
  { id: '008', ... }
  // ❌ Sem migration de CNPJ
];
```

### ✅ **DEPOIS:**
```typescript
const MIGRATIONS = [
  { id: '001', ... },
  { id: '002', ... },
  ...
  { id: '008', ... },
  { id: '009', ... }  // ✅ CNPJ e Tipos
];
```

---

## 🎯 **VANTAGENS:**

### ✅ **Migration Inline:**
- ✅ Não depende de arquivo externo
- ✅ Versionado junto com o código
- ✅ Fácil de revisar no Git
- ✅ Compatível com instalador

### ✅ **Idempotente:**
```sql
IF NOT EXISTS (...) THEN
  ALTER TABLE ...
END IF;

ON CONFLICT (code) DO NOTHING;
```
**Pode rodar múltiplas vezes sem erro!**

### ✅ **Auto-validação:**
```sql
DO $$
BEGIN
  -- Valida se tudo foi criado
  IF NOT cnpj_field_exists THEN
    RAISE EXCEPTION 'Erro...';
  END IF;
END $$;
```
**Falha com mensagem clara se algo der errado!**

---

## 📚 **DOCUMENTAÇÃO RELACIONADA:**

1. **CNPJ_E_TIPOS_IMPLEMENTADOS.md**
   - Como usar CNPJ
   - Validação e formatação
   - Gerenciador de tipos

2. **AUDITORIA_MCP_COMPLETA.md**
   - Migration aplicada via MCP
   - Testes realizados
   - Status do banco

3. **CRUD_COMPLETO_EMPRESAS.md**
   - Sistema completo de empresas
   - CRUD de grupos, empresas, unidades

---

## ✅ **CONCLUSÃO:**

# 🎉 **MIGRATION 009 ADICIONADA AO INSTALADOR!**

**Status:**
- ✅ SQL transcrito inline (220 linhas)
- ✅ Adicionada ao array MIGRATIONS
- ✅ Import configurado
- ✅ Dependências definidas (007)
- ✅ Categoria: schema
- ✅ Idempotente (pode rodar múltiplas vezes)
- ✅ Auto-validação inclusa
- ✅ 0 erros de lint

**Banco:**
- ✅ Já aplicada via MCP
- ✅ CNPJ funcionando
- ✅ 8 tipos inseridos
- ✅ RLS ativo

**Interface:**
- ✅ Aparecerá no instalador
- ✅ Pode ser re-executada
- ✅ Validação automática

---

**Criado em:** 27/10/2025  
**Versão:** 3.0 - Holdings Completas  
**Método:** Transcrição inline (sem imports externos)  
**Status:** ✅ **IMPLEMENTADO E INTEGRADO**

