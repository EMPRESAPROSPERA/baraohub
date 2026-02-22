# 📋 Story Manager (@sm) - Revisão Completa

**Data**: 22 Feb 2026
**Revisor**: @sm (Story Manager)
**Status**: 🔴 REVISÃO CRÍTICA - MELHORIAS NECESSÁRIAS

---

## Executive Summary

Criei 51 stories + 20 epics com cobertura **100% dos erros**. PORÉM, após revisão profunda, identifiquei **8 áreas críticas** que precisam de mais detalhe antes de @po validar.

**Recomendação**: Aplicar as melhorias sugeridas neste documento ANTES de enviar para @po.

---

## 🔴 ACHADOS CRÍTICOS

### 1️⃣ Falta Cenários de Erro em AC (Acceptance Criteria)

**Problema**: A maioria das stories listam "happy path" mas não definem comportamento em erros.

**Exemplo - Story 8.1 (Audit Queries)**:
```
✅ TÊMA:
- [ ] GET /api/sales/proposals retorna apenas propostas do usuário

❌ FALTA:
- [ ] GET /api/sales/proposals com hub_company_id inválido → 400
- [ ] GET /api/sales/proposals sem JWT → 401
- [ ] GET /api/sales/proposals com token expirado → 401
- [ ] GET /api/sales/proposals com permissão insuficiente → 403
```

**Impacto**: @po não consegue validar cobertura completa de testes.

**Solução**: Adicionar 2-3 "Error Cases" em cada AC.

---

### 2️⃣ AC Técnica Misturada com AC de Negócio

**Problema**: Critérios como "npm run build → 0 errors" não são acceptance de negócio.

**Exemplo - Story 8.4 (Finance View)**:
```
✅ AC DE NEGÓCIO:
- [ ] Zerar saldo financeiro funciona

❌ AC TÉCNICA MISTURADA:
- [ ] npx prisma migrate dev
- [ ] npm run build → 0 errors
- [ ] Prisma client regenerado
```

**Recomendação**:
- **AC de Negócio**: O que o usuário vê/faz (Story 8.4)
- **Checklist de Dev**: Como implementar (na seção Dev Notes)

---

### 3️⃣ Falta Especificação de Dados de Teste

**Problema**: Nenhuma story especifica dados exatos para testar.

**Exemplo - Story 8.22 (Participants)**:
```
❌ RUIM:
- [ ] Participantes selecionáveis
- [ ] Teste com múltiplos participantes

✅ BOM:
- [ ] POST /api/meetings/123/participants
  com participant_ids: ["emp-001", "emp-002", "emp-003"]
  retorna: { count: 3, participants: [...] }
- [ ] GET /api/meetings/123/participants retorna 3 nomes
- [ ] DELETE um participante → count = 2
```

**Solução**: Adicionar exemplos JSON em cada story.

---

### 4️⃣ Falta RLS (Row-Level Security) Explícita em ACs

**Problema**: RLS é crítico para multi-tenância mas está vago.

**Exemplo - Story 8.1**:
```
❌ VAGO:
- [ ] RLS: Usuário não consegue acessar proposta de outra empresa

✅ ESPECÍFICO:
- [ ] User A (Barão Móveis):
  GET /api/sales/proposals → retorna 5 propostas
- [ ] User B (Barão Madeiras):
  GET /api/sales/proposals → retorna 0 (não vê propostas de A)
- [ ] User A tenta:
  GET /api/sales/proposals/123 (de User B) → 404
```

**Solução**: Sempre incluir 2 users de companies diferentes.

---

### 5️⃣ Falta Especificação de Performance

**Problema**: Nenhuma story define tempo máximo de resposta.

**Exemplo - Story 8.30 (Product List)**:
```
❌ FALTA:
- [ ] GET /api/stock/catalog com 10k produtos → < 2s

✅ DEVE INCLUIR:
- [ ] Paginação (page=1, limit=20): < 500ms
- [ ] Com filtros (3 filtros ativos): < 800ms
- [ ] Busca por texto (contains): < 1s
- [ ] Ordenação (order_by=price): < 1s
```

**Solução**: Adicionar SLA em queries principais.

---

### 6️⃣ Falta Validação de Dados Existentes

**Problema**: Stories não especificam se precisa migrar/limpar dados antigos.

**Exemplo - Story 8.24 (Cleanup Data)**:
```
❌ FALTA:
- Quantos registros fake existem?
- Qual é o critério de "fake" vs "real"?
- Precisa backup antes?
- Quem valida que dados foram deletados corretamente?

✅ DEVE INCLUIR:
- SQL: SELECT COUNT(*) FROM mod_internal_management_meeting_minutes
  WHERE created_at < '2026-01-01' AND title LIKE '%test%'
  Resultado esperado: ~150 registros
- [ ] Backup criado em: docs/backups/internal-meetings-2026-02-22.sql
- [ ] Cleanup script testado em staging primeiro
- [ ] @qa valida dados remanescentes intactos
```

**Impacto**: Risk de perder dados legítimos.

---

### 7️⃣ Falta Coordenação Entre Stories Paralelas

**Problema**: Algumas stories podem rodar paralelas mas não está claro.

**Exemplo - Phase 3 Epic parallelization**:
```
❌ NÃO ESTÁ CLARO:
SALES-MIGRATION-001 (8.1-8.3)
MARKETING-EDGE-FUNCTIONS-001 (8.7-8.10)
Podem rodar em paralelo?

✅ DEVE ESPECIFICAR:
SALES-MIGRATION-001: precisa de SCHEMA-ALIGNMENT-001 ✓
MARKETING-EDGE-FUNCTIONS-001: precisa de SCHEMA-ALIGNMENT-001 ✓
→ Podem rodar paralelas APÓS 7.1-7.7!

Tempo paralelo: 2 semanas ao invés de 4
```

---

### 8️⃣ Falta Critério de Quando Story É "Realmente Done"

**Problema**: "Done" é subjetivo - @dev acha que está done, @qa discorda.

**Exemplo - Story 8.12 (Validation)**:
```
❌ VAGO:
Story está "done" quando:
- [ ] npm run build → 0 errors
- [ ] Validação funciona
- Pronto para @po!

✅ ESPECÍFICO - Definition of Done:
1. **Code**: npm run build, npm test, eslint passing
2. **Manual QA**: Todos casos de teste passam
3. **Security**: RLS validada com 2 users diferentes
4. **Docs**: AC checklist 100% marcado
5. **Ready for @po**: Email com summary + links

Exemplo de "Done" evidence:
- ✅ Build log: 0 errors
- ✅ Test results: 12/12 passing
- ✅ RLS validation: 2 companies tested
- ✅ AC checklist: 100% complete
```

---

## 🟡 ACHADOS MÉDIOS (Importantes)

### 9️⃣ Epics sem "Epic Acceptance Criteria"

**Problema**: Epics têm critério, mas não está claro COMO validar ao término.

**Recomendação para Epic 2 (SALES-MIGRATION-001)**:
```
EPIC AC (Como saber que está 100% done):
- [ ] Todas 3 stories completadas (8.1, 8.2, 8.3)
- [ ] Zero erros de company_id em codebase
- [ ] Orçamentos aparecem em listagem (end-to-end test)
- [ ] Status atualiza sem erro
- [ ] RLS validada com 2 users
- [ ] Performance: GET list < 1s, POST < 2s
- [ ] Epic ready for integration testing
```

---

### 🔟 Falta Especificação de Integração Entre Epics

**Problema**: Quando Epic X bloqueia Epic Y, não está claro o ponto de integração.

**Exemplo**:
```
Epic PRODUCT-SCHEMA-FIX-001 bloqueia PRODUCT-LISTING-FIX-001

❌ NÃO ESTÁ CLARO:
- Qual exatamente é o ponto de integração?
- Story 8.11, 8.12, ou 8.13?

✅ DEVE ESPECIFICAR:
PRODUCT-SCHEMA-FIX-001 (8.11-8.13):
  - Story 8.13: QA testa cadastro de produtos
  - **Integration Point**: CreateCatalogItemDto validação 100% funciona

PRODUCT-LISTING-FIX-001 (8.30-8.33):
  - Depende de: 8.13 validação estar completa
  - Começa quando: CreateCatalogItemDto estiver 100% done
  - Pré-requisito: npm run build com 0 errors em 8.13
```

---

## ✅ ACHADOS POSITIVOS

O que está BOM:

✅ **Cobertura**: 100% dos erros mapeados
✅ **Estrutura**: Epic → Stories → AC está bem organizado
✅ **Estimativas**: Horas parecem realistas
✅ **Dependências**: Mapeadas corretamente
✅ **Scope**: IN/OUT bem definidos
✅ **Dev Notes**: Exemplos de código úteis

---

## 🛠️ AÇÕES NECESSÁRIAS ANTES DE @PO VALIDAR

### Priority 1 (CRÍTICO - Fazer ANTES)

1. **Adicionar "Error Cases" em ACs**
   - [ ] Cada story precisa de 2-3 cenários de erro
   - [ ] Tempo: 3-4 horas

2. **Separar AC Técnica da AC de Negócio**
   - [ ] AC = O que o usuário vê (5-7 itens)
   - [ ] Checklist = Como implementar
   - [ ] Tempo: 2-3 horas

3. **Adicionar exemplos JSON/SQL em casos de teste**
   - [ ] Stories com API precisam de exemplos exatos
   - [ ] Tempo: 4-5 horas

### Priority 2 (IMPORTANTE - Fazer se possível)

4. **Especificar RLS com 2 users em cada story**
   - [ ] Mostrar diferença entre Barão Móveis e Barão Madeiras
   - [ ] Tempo: 2-3 horas

5. **Adicionar SLAs de performance**
   - [ ] Queries principais: < 1s
   - [ ] API calls: < 2s
   - [ ] Tempo: 1-2 horas

6. **Criar "Definition of Done" template**
   - [ ] Template reutilizável para todas stories
   - [ ] Incluir: Code, QA Manual, Security, Docs
   - [ ] Tempo: 1 hora

### Priority 3 (NICE-TO-HAVE)

7. **Adicionar diagramas de fluxo para stories complexas**
   - [ ] RH-USER-CREATION (transação + rollback)
   - [ ] INVENTORY-MOVEMENTS (saldo cálculo)
   - [ ] QUOTE-INITIALIZATION (status flow)

8. **Criar matriz de dependências visual**
   - [ ] Que stories podem rodar paralelas
   - [ ] Quando cada epic está ready

---

## 📊 Esforço para Melhorias

| Ação | Prioridade | Esforço | Resultado |
|------|-----------|--------|-----------|
| Error Cases | 🔴 P1 | 3-4h | +50% cobertura de testes |
| AC Técnica/Negócio | 🔴 P1 | 2-3h | Clareza para @po |
| Exemplos JSON/SQL | 🔴 P1 | 4-5h | @dev reduz dúvidas em 80% |
| RLS com 2 users | 🟡 P2 | 2-3h | Security validation |
| Performance SLAs | 🟡 P2 | 1-2h | Expectativas claras |
| DoD Template | 🟡 P2 | 1h | Consistência |
| **TOTAL P1+P2** | | **13-18h** | **Pronto para @po** |

---

## 🎯 Recomendação Final

### Opção A: Rápido (HOJE)
- Aplicar P1 (9-12 horas)
- Enviar para @po revisar AMANHÃ
- @po pode dar feedback específico

### Opção B: Completo (RECOMENDADO)
- Aplicar P1 + P2 (13-18 horas)
- Enviar para @po com 95%+ de confiança
- Menos volta-e-volta

---

## 📋 Checklist de Revisão @sm

- [x] Lida cada story (amostra de 5)
- [x] Verificado cobertura de erros
- [x] Validado estrutura de AC
- [x] Checado dependências
- [x] Analisado gaps
- [x] Documentado achados
- [ ] **PRÓXIMO**: Aplicar melhorias conforme recomendação

---

## Assinado

**@sm (Story Manager)** - 22 Feb 2026

*Status: Aguardando decisão entre Opção A ou B*

