# Epic: RH-MEETINGS-SCHEDULING-FIX-001

**ID**: RH-MEETINGS-SCHEDULING-FIX-001
**Phase**: 3
**Status**: Ready
**Prioridade**: 🔴 CRÍTICA
**Estimativa**: 17 horas

---

## 📋 Descrição

Implementar agendamento de entrevistas com detecção de conflito de agenda.

---

## 🎯 Objetivo de Negócio

- ✅ Agendar entrevistas
- ✅ Detecção de conflito
- ✅ Reagendar funciona
- ✅ Cancelar com razão

---

## 📚 Stories Incluídas

| # | Story | Horas |
|---|-------|-------|
| 8.38 | Schema & DTOs | 3h |
| 8.39 | CRUD Backend | 5h |
| 8.40 | Frontend Integration | 6h |
| 8.41 | QA End-to-End | 3h |

---

## ✅ Aceitação de Negócio

- [ ] Agendamento criado
- [ ] Conflitos detectados
- [ ] Reagendar funciona
- [ ] Cancelar com razão
- [ ] RLS validada

---

## 📅 Timeline

| Fase | Estimativa |
|------|-----------|
| Backend | 2 dias |
| Frontend | 1 dia |
| QA | 1 dia |
| **Total** | **4 dias** |

---

## 👥 Responsáveis

- **@dev**: Backend + Frontend
- **@qa**: Testes

---

## 🔗 Dependências

| Depende De | Bloqueia |
|-----------|----------|
| RH-USER-PROFILES-FIX-001 | Nenhuma |

---

## ⚠️ Riscos

- **Conflito de horário**: Lógica complexa
- **Timezone**: Validar datas

---

## 📊 Métricas de Sucesso

- ✅ Agendamento funciona
- ✅ Conflitos detectados
- ✅ Frontend integrado

