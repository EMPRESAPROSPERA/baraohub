# IMPACTO CRÍTICO: Stories 7.1-7.7 → Stories 8.1-8.67

## Pergunta: "As stories 7.1-7.7 interferem em algo nas stories 8.1-8.67?"

## RESPOSTA: **SIM - INTERFEREM CRITICAMENTE**

---

## 🔴 BLOQUEADORES CRÍTICOS

| Story | Tipo | Impacto em 8.x | Severidade |
|-------|------|----------------|-----------|
| **7.2** | Schema (product_variations) | 8.1, 8.30, 8.50-8.67 não compilam | 🔴 CRÍTICA |
| **7.4** | DTO (CreateProposalDto) | 8.1-8.4 herdam bugs de validação | 🔴 CRÍTICA |

---

## ⚠️ O QUE VAI QUEBRAR SEM 7.x

### 1. **Compilação (Prisma Schema)**
```
7.2 → Adiciona hub_company_id à product_variations
↓
8.30+ tenta usar schema
↓
❌ ERRO: Prisma não encontra hub_company_id
```

### 2. **Validação de Dados (DTOs)**
```
7.4 → Corrige CreateProposalDto (payment_terms @IsString)
↓
8.1-8.4 criam proposals
↓
❌ ERRO: payment_terms aceita "not-a-uuid" (validação silencia)
     ou amounts negativos são aceitos
```

### 3. **Segurança Multi-Tenant (RLS)**
```
7.1-7.7 → Adicionam RLS policies
↓
8.1, 8.30, 8.50+ esperam RLS funcionar
↓
❌ ERRO: User A consegue ver dados de User B (BREACH)
```

---

## 📊 Dependency Matrix

```
Story 8.x        Depende de 7.x     Bloqueador?
─────────────────────────────────────────────────
8.1 (Sales)      7.4 (CreateProposalDto)      SIM
8.2-8.7 (Sales)  7.3 (CreateCustomerDto)      SIM
8.30 (Products)  7.2 (hub_company_id schema)  SIM
8.50-8.67 (Inv)  7.2, 7.5 (schema + DTO)      SIM
8.10+ (General)  7.7 (RLS validation)         SIM
```

---

## 🎯 O QUE 7.1-7.7 FAZ

| Story | O Quê | Resultado |
|-------|-------|-----------|
| 7.1 | Audita schema desalinhado | Identifica 98 tabelas sem RLS |
| 7.2 | Adiciona hub_company_id a product_variations | Prisma schema sincronizado |
| 7.3 | Remove company_id legacy de CreateCustomerDto | DTOs type-safe |
| 7.4 | Corrige @IsUUID → @IsString em payment_terms | Validação correta |
| 7.5 | Adiciona @IsPositive em amounts | Dados válidos |
| 7.6 | Regenera Prisma client | Zero TypeScript errors |
| 7.7 | Valida RLS + DTOs + Compilação | Tudo OK |

---

## 🚀 SEQUÊNCIA OBRIGATÓRIA

```
Hoje (22 Feb):
├── ✓ 7.1 DONE
├── → 7.2 (EXECUTAR AGORA - 45 min) ← URGENTE
├── → 7.3 (EXECUTAR - 1 hora) ← URGENTE
├── → 7.4 (EXECUTAR - 45 min) ← URGENTE (payment_terms BUG)
├── ✓ 7.5 DONE
├── ✓ 7.6 DONE
└── ✓ 7.7 DONE

APENAS APÓS 7.x COMPLETO → ENTÃO 8.1-8.67
```

---

## 💡 SE IGNORARMOS 7.x

**Cenário: Iniciar 8.1 enquanto 7.2-7.4 ainda estão READY**

```
Dia 1: 8.1-8.7 começam
  ├── 8.1 tenta usar CreateProposalDto
  ├── payment_terms ainda tem BUG (@IsUUID)
  └── Aceita "not-a-uuid-string" silenciosamente

Dia 2-3: 8.30, 8.50+ começam
  ├── product_variations falta hub_company_id
  └── ❌ Prisma schema invalid error
       → Rework necessário

Dia 4-5: RLS policies não implementadas
  ├── User A consegue ver dados de User B
  └── ❌ SECURITY BREACH
       → Revert everything, fix RLS, retest

Custo: 3-5 dias PERDIDOS em rework + BREACH de segurança
```

---

## ✅ IMPACTO POSITIVO DE COMPLETAR 7.x

**Timeline correta: 7.x → VALIDAR → 8.x**

```
Hoje: 7.2, 7.3, 7.4 executados (2 horas)
  ├── 7.2 sincroniza schema
  ├── 7.3-7.4 corrigem DTOs
  └── 7.6-7.7 validam tudo

Amanhã: 8.1-8.67 iniciam com confiança
  ├── Schema correto ✓
  ├── DTOs validados ✓
  ├── RLS funcionando ✓
  └── Zero quebras surpresas

Custo: 0 dias perdidos
Ganho: Confiança arquitetural
```

---

## 🎓 LIÇÕES APRENDIDAS

### 7.1-7.7 Corrigiram:
1. **Segurança**: 98 tabelas sem RLS
2. **Tipo Safety**: DTOs com validadores errados
3. **Architecture**: Legacy company_id removido
4. **Compilação**: Prisma schema sincronizado

### 8.1-8.67 Assumem:
1. RLS funciona (isolamento de tenant)
2. DTOs validam dados (sem lixo)
3. Schema está correto (hub_company_id presente)
4. Backend compila (zero TS errors)

**Se 7.x não completa: 8.x herda tudo quebrado**

---

## 📋 CHECKLIST PARA @dev

- [ ] Completar Story 7.2 (45 min)
  - [ ] hub_company_id adicionado a product_variations
  - [ ] RLS policy criada
  - [ ] npx prisma generate passou

- [ ] Completar Story 7.3 (1 hora)
  - [ ] company_id removido de CreateCustomerDto
  - [ ] @CompanyScope() decorator aplicado
  - [ ] Testes passam

- [ ] Completar Story 7.4 (45 min)
  - [ ] payment_terms: @IsString() (não @IsUUID)
  - [ ] amounts: @IsPositive() adicionado
  - [ ] Enums QuoteType, ProposalStatus criados

- [ ] Validar 7.6-7.7
  - [ ] npm run build → 0 errors
  - [ ] npm run test → passing
  - [ ] RLS policies validadas

---

## 🎯 RECOMENDAÇÃO FINAL

**AÇÃO IMEDIATA**:
1. Completar 7.2 (hub_company_id schema)
2. Completar 7.3 (CreateCustomerDto fix)
3. Completar 7.4 (CreateProposalDto fix - payment_terms)
4. Validar 7.6-7.7 passam
5. **ENTÃO** iniciar 8.1-8.67

**NÃO iniciar 8.1-8.67 até 7.x estar 100% DONE**

---

## 📞 ESCALAÇÃO

Se houver dúvida sobre ordem de execução:
- **Arquitecto**: @architect (Aria)
- **Data Engineer**: @data-engineer (Dara)
- **QA**: @qa

---

**Data**: 22 Feb 2026
**Avaliação**: 🔴 BLOQUEADOR CRÍTICO - Execute 7.x antes de 8.x

