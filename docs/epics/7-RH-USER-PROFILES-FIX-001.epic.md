# Epic: RH-USER-PROFILES-FIX-001

**ID**: RH-USER-PROFILES-FIX-001
**Phase**: 3
**Status**: Ready
**Prioridade**: 🔴 CRÍTICA
**Estimativa**: 12 horas

---

## 📋 Descrição

Integrar criação de perfil de usuário ao cadastrar candidato. Erro: "Perfil de usuário não encontrado".

---

## 🎯 Objetivo de Negócio

- ✅ Perfis criados ao registrar
- ✅ Candidatos com perfil correto
- ✅ Funcionários com perfil correto
- ✅ Isolamento por tipo (CANDIDATE, EMPLOYEE)

---

## 📚 Stories Incluídas

| # | Story | Horas |
|---|-------|-------|
| 8.18 | Audit DTO | 3h |
| 8.19 | Integrate Profile Creation | 4h |
| 8.20 | QA Candidates | 3h |
| 8.21 | Employee Profiles | 3h |

---

## ✅ Aceitação de Negócio

- [ ] Perfis criados automaticamente
- [ ] ProfileType enum: CANDIDATE, EMPLOYEE
- [ ] Transação atômica (auth + profile)
- [ ] Rollback se falhar
- [ ] RLS policies

---

## 📅 Timeline

| Fase | Estimativa |
|------|-----------|
| Auditoria | 1 dia |
| Integração | 2 dias |
| QA | 1 dia |
| **Total** | **4 dias** |

---

## 👥 Responsáveis

- **@dev**: Integração
- **@qa**: Testes

---

## 🔗 Dependências

| Depende De | Bloqueia |
|-----------|----------|
| RH-USER-CREATION-FIX-001 | RH-MEETINGS-SCHEDULING-FIX-001 |

---

## ⚠️ Riscos

- **Transação falha**: Rollback automático
- **Dados órfãos**: Validar integridade

---

## 📊 Métricas de Sucesso

- ✅ 100% perfis criados
- ✅ Rollback funciona
- ✅ RLS validada

