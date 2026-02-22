# Schema Audit Report - SCHEMA-AUDIT-001

**Data**: 21 de Fevereiro de 2026
**Executor**: @data-engineer (Dara)
**Story**: SCHEMA-AUDIT-001
**Status**: 🔴 AUDITORIA PENDENTE - AGUARDANDO EXECUÇÃO SQL

---

## 📊 Resumo Executivo

Este documento armazena resultados da auditoria de schema do Barão Hub.

**Objetivo**: Validar alinhamento entre:
- ✅ Prisma schema (`backend/prisma/schema.prisma`)
- ✅ Banco de dados Supabase (real)
- ✅ RLS policies
- ✅ Índices

**Status Atual**: Scripts SQL prontos em `docs/PROJECT_CONTEXT.md`, aguardando execução no Supabase SQL Editor.

---

## 🔧 Scripts a Executar

### Script 1: AUDIT_SCHEMA_ISSUES.sql
**Localização**: `docs/PROJECT_CONTEXT.md` (seção "SCRIPT 1")
**10 checks**: Verifica fields, types, nullability, constraints

**Checks Inclusos**:
1. [ ] product_variations tem hub_company_id?
2. [ ] stock_movements tem supplier_id?
3. [ ] catalog_item_measurements.schema_id é nullable?
4. [ ] Tabelas com hub_company_id existem?
5. [ ] RLS habilitado em tabelas críticas?
6. [ ] Índices existem?
7. [ ] FK constraints configuradas?
8. [ ] NOT NULL constraints OK?
9. [ ] Views existem?
10. [ ] Row counts por schema

**Como Executar**:
1. Abrir Supabase SQL Editor (https://supabase.com → projeto Barão Hub)
2. Copiar conteúdo completo do Script 1 de `docs/PROJECT_CONTEXT.md`
3. Colar na janela SQL Editor
4. Clica "RUN"
5. Capturar output (screenshot)
6. Documentar resultados abaixo

---

### Script 2: VALIDATE_RLS_POLICIES.sql
**Localização**: `docs/PROJECT_CONTEXT.md` (seção "SCRIPT 2")
**9 testes de segurança**: Valida RLS configuração

**Testes Inclusos**:
1. [ ] RLS habilitado em tables críticas?
2. [ ] Nenhuma policy com USING (true)?
3. [ ] Nenhuma policy com WITH CHECK (true)?
4. [ ] Policies usam tenant filtering?
5. [ ] core_user_companies lookup funciona?
6. [ ] Indexes para RLS existem?
7. [ ] Policies on inventory_cycles?
8. [ ] Policies on inventory_count_items?
9. [ ] Summary de RLS status por table?

**Como Executar**:
1. Copiar conteúdo completo do Script 2
2. Colar em SQL Editor
3. Executar
4. Capturar output
5. Documentar abaixo

---

### Script 3: VALIDATE_VIEWS.sql
**Localização**: `docs/PROJECT_CONTEXT.md` (seção "SCRIPT 3")
**Views mapping**: Lista todas as views

**Verifica**:
1. [ ] Views em mod_stock schema?
2. [ ] Views em mod_crm schema?
3. [ ] Views em public schema?
4. [ ] Security INVOKER vs DEFINER?
5. [ ] Views com tenant filtering?
6. [ ] Views faltando?

**Como Executar**:
1. Copiar Script 3
2. Colar em SQL Editor
3. Executar
4. Capturar output
5. Documentar abaixo

---

## 📋 Resultados da Auditoria

### SCRIPT 1: AUDIT_SCHEMA_ISSUES - RESULTADOS

**Status**: ⏳ PENDENTE EXECUÇÃO

```sql
-- Copiar output aqui após executar Script 1
```

**Análise**:
- [ ] product_variations.hub_company_id: ___________
- [ ] stock_movements.supplier_id: ___________
- [ ] catalog_item_measurements.schema_id nullable: ___________
- [ ] RLS em tabelas críticas: ___________
- [ ] Índices OK: ___________

---

### SCRIPT 2: VALIDATE_RLS_POLICIES - RESULTADOS

**Status**: ⏳ PENDENTE EXECUÇÃO

```sql
-- Copiar output aqui após executar Script 2
```

**Análise RLS**:
- [ ] Nenhuma USING (true): ___________
- [ ] Nenhuma WITH CHECK (true): ___________
- [ ] Policies com tenant filtering: ___________
- [ ] inventory_cycles policies OK: ___________
- [ ] inventory_count_items policies OK: ___________

---

### SCRIPT 3: VALIDATE_VIEWS - RESULTADOS

**Status**: ⏳ PENDENTE EXECUÇÃO

```sql
-- Copiar output aqui após executar Script 3
```

**Views Encontradas**:
- mod_stock views: ___________
- mod_crm views: ___________
- public views: ___________
- Views faltando: ___________

---

## 🎯 Problemas Identificados (RESUMIDO DO BRIEFING ANTERIOR)

Com base no diagnóstico anterior, problemas ESPERADOS:

### 🔴 CRÍTICOS (Potenciais)

1. **product_variations falta hub_company_id** (se Script 1 confirmar)
   - Impacto: Variações de produto sem isolamento multi-tenant
   - Fix: Story 7.2 (SCHEMA-FIX-002)

2. **RLS vulnerabilities com USING (true)** (pode estar mitigado)
   - Impacto: Cross-tenant data access possível
   - Status: Migration 20260221000001 pode ter mitigado
   - Fix: Validar com Script 2

3. **Views faltando no schema cache** (potencial)
   - Impacto: Financeiro e outros módulos podem falhar
   - Exemplo: `mod_finance.vw_mod_finance_transactions`
   - Fix: Recriar views ou validar com Script 3

### 🟠 ALTOS (Potenciais)

4. **stock_movements sem supplier_id** (se faltando)
   - Impacto: Novo campo não documentado
   - Status: Migration 20260220 adicionou, mas Prisma pode estar desync
   - Fix: npx prisma generate

5. **catalog_item_measurements.schema_id NOT NULL** (pode estar fixed)
   - Impacto: Restrição rígida demais
   - Status: Migration 20260221000003 faz DROP NOT NULL
   - Fix: Validar, Prisma sync se necessário

---

## ✅ Próximos Passos

1. **Executar os 3 Scripts** (aprox 5-10 minutos cada)
   - [ ] Script 1 no Supabase SQL Editor
   - [ ] Script 2 no Supabase SQL Editor
   - [ ] Script 3 no Supabase SQL Editor

2. **Documentar Resultados** aqui mesmo neste arquivo
   - [ ] Copiar output de cada script
   - [ ] Analisar cada resultado
   - [ ] Marcar problemas encontrados

3. **Criar Relatório Final**
   - [ ] Status de cada check (✅/❌/⚠️)
   - [ ] Listagem de problemas
   - [ ] Priorização de fixes

4. **Notificar @architect**
   - Compartilhar relatório
   - Validar interpretação
   - Decidir stories que precisam rodar

---

## 📖 Referência

**Scripts SQL completos**: `docs/PROJECT_CONTEXT.md`
- Seção: "SCRIPT 1: AUDIT_SCHEMA_ISSUES.sql"
- Seção: "SCRIPT 2: VALIDATE_RLS_POLICIES.sql"
- Seção: "SCRIPT 3: VALIDATE_VIEWS.sql"

**Story**: `docs/stories/7.1.story.md`

**Contexto Técnico**: `docs/PROJECT_CONTEXT.md` (seção "Database & Prisma")

---

## 📝 Checklist de Execução

- [ ] Ler PROJECT_CONTEXT.md seção "SCRIPTS SQL"
- [ ] Abrir Supabase SQL Editor
- [ ] Copiar-colar Script 1
- [ ] Executar Script 1 → Capturar output
- [ ] Copiar-colar Script 2
- [ ] Executar Script 2 → Capturar output
- [ ] Copiar-colar Script 3
- [ ] Executar Script 3 → Capturar output
- [ ] Preencher resultados neste arquivo
- [ ] Analisar problemas
- [ ] Criar relatório final
- [ ] Notificar @architect
- [ ] Marcar story como completa

---

**Criado**: 21 Feb 2026
**Status**: 🔴 AUDITORIA PENDENTE
**Executor**: @data-engineer (Dara)
**Próximo**: Executar 3 scripts SQL + documentar resultados
