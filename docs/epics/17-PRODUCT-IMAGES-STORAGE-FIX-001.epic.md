# Epic: PRODUCT-IMAGES-STORAGE-FIX-001

**ID**: PRODUCT-IMAGES-STORAGE-FIX-001
**Phase**: 4
**Status**: Ready
**Prioridade**: 🔴 CRÍTICA
**Estimativa**: 16 horas

---

## 📋 Descrição

Implementar upload e storage de imagens de produtos. Erro: "Sem local para colocar foto do produto".

---

## 🎯 Objetivo de Negócio

- ✅ Upload funciona
- ✅ Armazenamento em Supabase Storage
- ✅ Gallery no frontend
- ✅ Delete de imagens

---

## 📚 Stories Incluídas

| # | Story | Horas |
|---|-------|-------|
| 8.46 | Upload Endpoint | 6h |
| 8.47 | Frontend Upload | 4h |
| 8.48 | QA Gallery | 3h |
| 8.49 | QA Error Cases | 3h |

---

## ✅ Aceitação de Negócio

- [ ] Upload funciona (JPG, PNG, WebP, max 5MB)
- [ ] Supabase Storage configurado
- [ ] Gallery exibida
- [ ] Delete funciona
- [ ] RLS validada

---

## 📅 Timeline

| Fase | Estimativa |
|------|-----------|
| Backend | 1 dia |
| Frontend | 1 dia |
| QA | 1 dia |
| **Total** | **3 dias** |

---

## 👥 Responsáveis

- **@dev**: Backend + Frontend
- **@qa**: Testes

---

## 🔗 Dependências

| Depende De | Bloqueia |
|-----------|----------|
| PRODUCT-LISTING-FIX-001 | Nenhuma |

---

## ⚠️ Riscos

- **Storage quota**: Monitorar uso
- **Performance**: CDN para imagens
- **Segurança**: RLS em Storage

---

## 📊 Métricas de Sucesso

- ✅ Upload funciona
- ✅ Gallery exibida
- ✅ Delete funciona

