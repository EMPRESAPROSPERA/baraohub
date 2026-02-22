# Epic: SCHEMA-ALIGNMENT-001

**ID**: SCHEMA-ALIGNMENT-001
**Phase**: 2
**Status**: Done ✅
**Prioridade**: 🔴 CRÍTICA
**Estimativa**: 30 horas
**Responsável**: @dev, @data-engineer

---

## 📋 Descrição

Sincronizar schema de produtos com hub_company_id para multi-tenância. Corrigir DTOs, migrations, validações e remover campos inválidos.

---

## 🎯 Objetivo de Negócio

- ✅ Garantir isolamento de dados entre Barão Móveis e Barão Madeiras
- ✅ Remover campos obsoletos que causam erros
- ✅ Validar corretamente tipos de dados (enums)
- ✅ Documentar schema corrigido

---

## 📚 Stories Incluídas

| # | Story | Descrição | Status |
|---|-------|-----------|--------|
| 7.1 | Create Schema Audit Report | Auditar schema completo | ✅ Done |
| 7.2 | Fix Product Schema DTOs | Corrigir CreateProductDto | ✅ Done |
| 7.3 | Fix Proposal DTOs | CreateProposalDto com enums | ✅ Done |
| 7.4 | Fix Stock Movement DTOs | CreateStockMovementDto | ✅ Done |
| 7.5 | Synchronize Prisma Schema | Sync schema.prisma | ✅ Done |
| 7.6 | Validate TypeScript Build | npm run build | ✅ Done |
| 7.7 | QA: Comprehensive Schema Validation | Testes RLS + DTOs | ✅ Done |

---

## ✅ Aceitação de Negócio

- [x] Schema auditado e documentado
- [x] Todos DTOs têm validadores (@IsString, @IsNumber, etc)
- [x] Enums criados para tipos (QuoteType, MovementType)
- [x] hub_company_id em todas tabelas
- [x] RLS policies validadas
- [x] npm run build → 0 errors
- [x] npm test → passing
- [x] Prisma client regenerado

---

## 📅 Timeline

| Fase | Data | Status |
|------|------|--------|
| **Planejamento** | 20 Feb 2026 | ✅ Complete |
| **Implementação** | 20-21 Feb 2026 | ✅ Complete |
| **QA** | 21-22 Feb 2026 | ✅ Complete |
| **Deploy** | 22 Feb 2026 | ✅ Complete |

---

## 👥 Responsáveis

- **@dev** (Dex): DTOs, validações, build
- **@data-engineer** (Dara): Schema, migrations
- **@qa** (River): Testes RLS, validação

---

## 🔗 Dependências

| Depende De | Bloqueia |
|-----------|----------|
| Nenhuma | SALES-MIGRATION-001, PRODUCT-SCHEMA-FIX-001, RH-USER-CREATION-FIX-001 |

---

## ⚠️ Riscos

| Risco | Probabilidade | Impacto | Mitigação |
|------|-------------|--------|-----------|
| Prisma schema inválido | Alta | Alto | Validar com `npx prisma validate` |
| RLS policies falhas | Média | Alto | Testar queries com diferentes users |
| Breaking changes | Média | Alto | Comunicar mudanças ao time |

---

## 📊 Métricas de Sucesso

- ✅ **0 errors** em npm run build
- ✅ **100% dos DTOs** com validadores
- ✅ **Todos testes** passando
- ✅ **Nenhum** dado exposto entre companies
- ✅ **100% aceitação** de negócio

---

## 📝 Notas

Este epic foi completo com sucesso na sessão anterior. Schema agora está sincronizado e pronto para os próximos épicos de remediação.

---

## 📌 Checklist de Conclusão

- [x] Todas stories completadas
- [x] Testes passando
- [x] Documentação atualizada
- [x] Deploy realizado
- [x] Equipe alinhada

