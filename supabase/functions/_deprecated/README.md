# 🚫 Deprecated Edge Functions

Esta pasta contém Edge Functions que foram **refatoradas e migradas para o backend NestJS**.

## Status
- ✅ Toda a lógica foi migrada para `backend/src/`
- ✅ Todos os endpoints estão funcionando na API
- ⏳ Aguardando validação em staging/produção antes de deletar permanentemente

## Funciones Arquivadas (21 total)

| Edge Function | Endpoint NestJS | Módulo | Status |
|---------------|-----------------|--------|--------|
| adapt-hook | POST /api/marketing/adapt-hook | Marketing | ✅ Migrada |
| analyze-campaign | POST /api/marketing/analyze | Marketing | ✅ Migrada |
| audit-logger | POST /api/audit/log | Audit | ✅ Migrada |
| bulk-send-messages | POST /api/evolution/bulk-send | Evolution | ✅ Migrada |
| content-mining-ai | POST /api/marketing/mine-content | Marketing | ✅ Migrada |
| copywriter-ai | POST /api/marketing/generate-copy | Marketing | ✅ Migrada |
| create-employee-user | POST /api/rh/employees-with-email | RH | ✅ Migrada |
| creative-generator | POST /api/marketing/generate-creative | Marketing | ✅ Migrada |
| evolution-send-message | POST /api/evolution/send-message | Evolution | ✅ Migrada |
| evo-proxy | POST /api/evolution/proxy | Evolution | ✅ Migrada |
| financial-assistant | POST /api/finance/assistant | Finance | ✅ Migrada |
| marketing-strategy | POST /api/marketing/strategy | Marketing | ✅ Migrada |
| marketing-strategy-generator | POST /api/marketing/generate-strategy-full | Marketing | ✅ Migrada |
| marketing-tracker | POST /api/marketing/track | Marketing | ✅ Migrada |
| n8n-message-webhook | POST /api/n8n/message-webhook | N8N | ✅ Migrada |
| n8n-proxy-webhook | POST /api/n8n/proxy-webhook | N8N | ✅ Migrada |
| n8n-test-connection | POST /api/n8n/test-connection | N8N | ✅ Migrada |
| n8n-webhook | POST /api/n8n/webhook | N8N | ✅ Migrada |
| pricing-ai-analysis | POST /api/products/analysis/pricing | Products | ✅ Migrada |
| resend-employee-credentials | POST /api/rh/resend-credentials | RH | ✅ Migrada |
| user-management | POST /api/rh/users/* (5 endpoints) | RH | ✅ Migrada |

## Próximas Ações

1. ✅ **Validar em Staging**: Rodar E2E tests contra os novos endpoints
2. ✅ **Comparar Performance**: Verificar latência vs Edge Functions
3. ✅ **Deploy em Produção**: Depois de validado
4. 🗑️ **Deletar Permanentemente**: Após 2-4 semanas de confirmação

## Referência Histórica

Para entender como uma função foi refatorada, consulte:
- Backend service em `backend/src/[module]/services/[function-name].service.ts`
- Controller endpoint em `backend/src/[module]/[module].controller.ts`
- DTOs em `backend/src/[module]/dto/[function-name].dto.ts`

---

**Data de Deprecação**: 2026-02-26
**Motivo**: Migração de Edge Functions Supabase para backend NestJS (eliminar vendor lock-in)
**Status**: Aguardando validação em staging
