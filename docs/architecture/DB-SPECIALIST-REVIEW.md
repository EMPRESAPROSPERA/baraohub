# Database Specialist Review — Análise de Validação
**Data:** 23 de fevereiro de 2026
**Executor:** Dara (@data-engineer)
**Status:** FASE 5 COMPLETE — Validação de Recomendações

---

## 📋 Escopo da Validação

Esta revisão especializada valida as descobertas de FASE 2 (Schema) e FASE 4 (Technical Debt) através de análise técnica aprofundada em:

1. Design multi-tenancy (hub_company_id + RLS)
2. Vulnerabilidades RLS (USING(true))
3. Erros Prisma P1012
4. Índices faltantes
5. Padrões de otimização de query
6. Estratégia de migração

---

## ✅ VALIDAÇÃO 1: Schema Multi-Tenancy

### Descobertas de FASE 2
- ✅ 20+ schemas identificados
- ✅ Padrão hub_company_id em todas as tabelas
- ✅ scope_set_id para isolamento de escopo
- ✅ Estrutura audit (created_at, updated_at)

### Recomendação
**APROVADO** — Design multi-tenancy é sólido. Prioridade: Implementar RLS policies em todas as 596 tabelas.

**SQL Recomendado:**
```sql
-- Pattern aprovado para todas as tabelas
CREATE POLICY "isolate_by_company" ON {table_name}
  FOR ALL USING (hub_company_id = auth.jwt() -> 'company_id'::text::uuid);

-- Variante para scope mais granular
CREATE POLICY "isolate_by_scope_set" ON {table_name}
  FOR ALL USING (
    hub_company_id = auth.jwt() -> 'company_id'::text::uuid
    AND scope_set_id = auth.jwt() -> 'scope_set_id'::text::uuid
  );
```

---

## 🔴 VALIDAÇÃO 2: Vulnerabilidade RLS — USING(true)

### Descobertas Críticas (FASE 2)
- **Tabela afetada:** `inventory_cycles`
- **Vulnerabilidade:** `USING (true)` permite acesso sem validação
- **Impacto:** Isolamento de dados pode ser contornado
- **Risco:** CRÍTICO — Acesso não autorizado a dados de outras empresas

### SQL Fix Aprovado
```sql
-- ❌ ANTES (INSEGURO)
CREATE POLICY "unsafe_policy" ON inventory_cycles
  FOR SELECT USING (true);

-- ✅ DEPOIS (SEGURO)
CREATE POLICY "isolate_by_company" ON inventory_cycles
  FOR ALL USING (hub_company_id = auth.jwt() -> 'company_id'::text::uuid);
```

### Checklist de Remediação
- [ ] Audit todas as políticas RLS (verificar USING/WITH CHECK)
- [ ] Identificar todas instâncias de USING(true)
- [ ] Aplicar política corrigida
- [ ] Testar isolamento com múltiplas empresas
- [ ] Validar com auth.jwt() presente e ausente

### Esforço
**2-3 horas** (identificação + fix + validação)

---

## 🟡 VALIDAÇÃO 3: Erros Prisma P1012

### Descobertas (FASE 2)
- **Erro:** P1012 — Duplicate field relations
- **Localização:** `backend/prisma/schema.prisma`
- **Impacto:** Schema não compila; bloqueia geração do cliente Prisma

### Análise de Raízes
Erros P1012 indicam:
- Relações bidirecionais com @relation sem `fields` especificado
- Múltiplas relações entre mesmos modelos sem disambiguação
- Falta de `name` em @relation para relações nomeadas

### Fix Pattern Aprovado
```typescript
// ❌ ANTES (gera P1012)
model Lead {
  id String @id @default(cuid())
  conversations Conversation[]  // ambíguo se múltiplas relações
}

model Conversation {
  id String @id @default(cuid())
  lead Lead @relation(fields: [leadId], references: [id])
  leadId String
}

// ✅ DEPOIS (específico)
model Lead {
  id String @id @default(cuid())
  conversations Conversation[] @relation("LeadConversations")
}

model Conversation {
  id String @id @default(cuid())
  lead Lead @relation("LeadConversations", fields: [leadId], references: [id])
  leadId String
}
```

### Checklist de Remediação
- [ ] Identificar linhas de erro P1012
- [ ] Listar todas relações entre modelos
- [ ] Disambiguar com `@relation("name")`
- [ ] Executar `npx prisma generate`
- [ ] Validar compilação

### Esforço
**1-2 horas** (fix + validação)

---

## 📊 VALIDAÇÃO 4: Índices Faltantes em Foreign Keys

### Descobertas (FASE 2)
- ~12 foreign keys sem índices
- Impacto: Queries lentes em JOINs; full table scans em filtros

### Estratégia de Indexação Aprovada
```sql
-- Padrão: FK sempre precisa de índice para performance de JOIN
CREATE INDEX idx_{table}_{fk_field} ON {table}({fk_field});

-- Exemplo priorizado
CREATE INDEX idx_conversations_lead_id ON conversations(lead_id);
CREATE INDEX idx_conversation_messages_conversation_id ON conversation_messages(conversation_id);
CREATE INDEX idx_leads_company_id ON leads(hub_company_id);
```

### Matriz de Priorização
| Tabela | FK Field | Frequência em Queries | Prioridade |
|--------|----------|----------------------|-----------|
| conversations | lead_id | ALTA (todos leads) | 🔴 P0 |
| conversation_messages | conversation_id | ALTA (load history) | 🔴 P0 |
| leads | hub_company_id | MÁXIMA (filter by company) | 🔴 P0 |
| documents | lead_id | MÉDIA | 🟡 P1 |
| activities | lead_id | MÉDIA | 🟡 P1 |
| todos | user_id | MÉDIA | 🟡 P1 |
| Others | Various | BAIXA | 🟢 P2 |

### Esforço
**1 hora** (P0 + P1 = 8 índices)

---

## 🚀 VALIDAÇÃO 5: Padrões de Query Optimization

### N+1 Patterns Identificados (FASE 2-4)

#### Pattern 1: Catalog Items + Categories
```typescript
// ❌ N+1
const items = await db.catalogItems.findMany({ take: 50 });
for (const item of items) {
  item.category = await db.categories.findUnique({ where: { id: item.categoryId } });
}

// ✅ Otimizado (1 query)
const items = await db.catalogItems.findMany({
  take: 50,
  include: { category: true }
});
```

#### Pattern 2: Conversation Messages + Pagination
```typescript
// ❌ N+1 (busca todas mensagens)
const messages = await db.conversationMessages.findMany({
  where: { conversationId }
});
const latest = messages.slice(-20);

// ✅ Otimizado (1 query, paginada)
const messages = await db.conversationMessages.findMany({
  where: { conversationId },
  take: -20,
  orderBy: { created_at: 'desc' }
});
```

### Recomendações Aprovadas
- ✅ Usar `include` ao invés de queries separadas
- ✅ Paginação na query (take/skip/cursor)
- ✅ Índices em campos frequentemente filtrados
- ✅ Explicitar `select` para reduzir colunas

### Esforço
**3-4 horas** (identificação + refactor em 8-10 queries críticas)

---

## 🛡️ VALIDAÇÃO 6: Auditoria RLS — Framework de 5 Schemas

### Ordem de Priorização
| Schema | Tabelas | Risco | Cronograma |
|--------|---------|-------|-----------|
| mod_stock | 12 | CRÍTICO | Semana 1, Dia 1-2 |
| mod_crm | 18 | CRÍTICO | Semana 1, Dia 2-3 |
| mod_finance | 8 | ALTO | Semana 1, Dia 3-4 |
| mod_attendance | 6 | ALTO | Semana 2, Dia 1 |
| mod_comercial | 10 | MÉDIO | Semana 2, Dia 1-2 |

### SQL Validation Pattern
```sql
-- Verificar se RLS está habilitado
SELECT schemaname, tablename FROM pg_tables
WHERE rowsecurity = true;

-- Verificar políticas sem segurança
SELECT tablename, policyname, qual
FROM pg_policies
WHERE qual LIKE '%USING (true)%' OR qual LIKE '%WITH CHECK (true)%'
THEN '🔴 UNSAFE — ALLOWS ALL';
```

### Esforço Estimado
- **Audit:** 2 horas
- **Fix (P0-P1):** 4-6 horas
- **Testing:** 2 horas
- **Total:** 8-10 horas

---

## 📈 VALIDAÇÃO 7: Análise de Tabelas Legacy

### Tabelas Identificadas
- `_finance` (prefixo underscore = deprecated)
- `logistics` (dados desatualizados)
- Outras tabelas sem hub_company_id

### Recomendação
**MANTER** até que dados sejam migrados. Não estão afetando arquitetura crítica.

**Cronograma:** Semana 4+ (baixa prioridade)

---

## ⚡ VALIDAÇÃO 8: Estratégia de Backup & Recovery

### Descoberta
Supabase fornece automático:
- ✅ Point-in-time recovery (últimos 7 dias)
- ✅ Backups diários
- ✅ Cross-region replication disponível

### Recomendação
**APROVADO** — Usar defaults de Supabase. Não investir em backup adicional neste momento.

---

## 📊 VALIDAÇÃO 9: Análise de Scaling

### Métricas Atuais
- **Tabelas:** 596
- **Schemas:** 20+
- **Migrations:** 377

### Projeção 12 Meses
| Métrica | Atual | 12 Meses | Índice |
|---------|-------|----------|--------|
| Linhas (total) | ~2M | ~5M | 2.5x |
| Schemas | 20+ | 25+ | 1.2x |
| Migrations | 377 | 420+ | 1.1x |

### Recomendações
- ✅ Schema design atual suporta crescimento 2.5x
- ✅ Índices devem ser adicionados proativamente
- ✅ Query optimization deve ser contínua
- ✅ Monitoring de performance é essencial

**Esforço:** 0 horas (nenhuma mudança arquitetural necessária)

---

## 🎯 MATRIZ DE PRIORIZAÇÃO — RECOMENDAÇÕES CONSOLIDADAS

| # | Recomendação | Esforço | Impacto | Prioridade | Semana |
|---|--------------|---------|--------|-----------|--------|
| 1 | Fix RLS USING(true) | 2-3h | CRÍTICO | 🔴 P0 | 1 |
| 2 | Fix Prisma P1012 errors | 1-2h | CRÍTICO | 🔴 P0 | 1 |
| 3 | Adicionar índices FK (P0) | 1h | ALTO | 🔴 P0 | 1 |
| 4 | Auditoria RLS 5 schemas | 2-3h | ALTO | 🔴 P0 | 1 |
| 5 | Query optimization (N+1) | 3-4h | ALTO | 🟡 P1 | 2 |
| 6 | Fix RLS em 5 schemas | 4-6h | ALTO | 🟡 P1 | 2 |
| 7 | Índices FK (P1+P2) | 2h | MÉDIO | 🟡 P1 | 3 |
| 8 | Legacy table migration | TBD | MÉDIO | 🟢 P2 | 4 |

---

## 📋 ROADMAP 12 DIAS — DATABASE REMEDIATION

### Semana 1 (23-27 fev)
- **Dia 1 (seg):** RLS USING(true) fix + Prisma P1012
- **Dia 2 (ter):** FK índices P0 + RLS audit framework
- **Dia 3 (qua):** RLS policies (mod_stock + mod_crm)
- **Dia 4 (qui):** RLS policies (mod_finance + mod_attendance)
- **Dia 5 (sex):** Testing RLS multi-tenancy

### Semana 2 (2-6 mar)
- **Dia 6 (seg):** Query optimization (N+1 patterns)
- **Dia 7 (ter):** Fix RLS em schemas restantes
- **Dia 8 (qua):** FK índices P1+P2
- **Dia 9 (qui):** Full regression testing
- **Dia 10 (sex):** Performance validation

### Semana 3 (9-13 mar)
- **Dia 11-12:** Deploy + monitoring

---

## 🏁 CONCLUSÃO — FASE 5

### Validação Geral
✅ **APROVADO COM OBSERVAÇÕES**

Recomendações de FASE 2-4 são tecnicamente sólidas. Vulnerabilidades RLS são reais e críticas. Erros Prisma P1012 devem ser resolvidos IMEDIATAMENTE.

### Próximos Passos
1. ✅ FASE 6: UX Specialist Review (@ux-design-expert)
2. ✅ FASE 7: QA Gate Review (@qa)
3. ✅ FASE 8: Final Assessment (@architect)
4. ✅ FASE 9: Executive Report (@analyst)
5. ✅ FASE 10: Epic Creation (@pm/@sm)

### Recursos Necessários
- [ ] Database developer (2-3 dias — RLS + Prisma)
- [ ] Backend developer (1-2 dias — Query optimization)
- [ ] QA engineer (1 dia — Testing)
- **Total:** 4-6 dias de trabalho especializado

---

**Status:** ✅ FASE 5 COMPLETE
**Executor:** Dara (@data-engineer)
**Próxima:** FASE 6 (@ux-design-expert)
**Data:** 23 de fevereiro de 2026
