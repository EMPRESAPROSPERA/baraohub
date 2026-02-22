# Epic: RH-USER-CREATION-FIX-001

**ID**: RH-USER-CREATION-FIX-001
**Phase**: 3
**Status**: Ready
**Prioridade**: 🔴 CRÍTICA
**Estimativa**: 17 horas

---

## 📋 Descrição

Implementar Edge Function para criar usuários no Supabase Auth. Erro: "Erro ao criar usuário: Edge Function returned a non-2xx status code".

---

## 🎯 Objetivo de Negócio

- ✅ Cadastro de funcionários funcionando
- ✅ Usuários criados em Auth
- ✅ Integração backend + Edge Function
- ✅ Retry automático em caso de erro

---

## 📚 Stories Incluídas

| # | Story | Horas |
|---|-------|-------|
| 8.14 | Debug Edge Function | 4h |
| 8.15 | Implement EF | 6h |
| 8.16 | Backend Integration | 4h |
| 8.17 | QA End-to-End | 3h |

---

## ✅ Aceitação de Negócio

- [ ] Edge Function retorna 200 OK
- [ ] Usuários criados em Supabase Auth
- [ ] Email confirmado automaticamente
- [ ] Validação de entrada
- [ ] Error handling implementado
- [ ] Retry logic funcionando

---

## 📅 Timeline

| Fase | Estimativa |
|------|-----------|
| Debug | 1 dia |
| Implementação | 2 dias |
| Integração | 1 dia |
| QA | 1 dia |
| **Total** | **5 dias** |

---

## 👥 Responsáveis

- **@dev**: EF + backend
- **@qa**: Testes

---

## 🔗 Dependências

| Depende De | Bloqueia |
|-----------|----------|
| SCHEMA-ALIGNMENT-001 | RH-USER-PROFILES-FIX-001 |

---

## ⚠️ Riscos

- **Timeout**: Edge Functions podem ser lentas
- **Auth key**: Credenciais em ambiente
- **Conflito de email**: Validar duplicatas

---

## 📊 Métricas de Sucesso

- ✅ 100% requisições bem-sucedidas
- ✅ Usuários criados em Auth
- ✅ Retry funciona em caso de timeout

