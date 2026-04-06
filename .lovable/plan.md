

## Diagnóstico

O erro `company_id é obrigatório` vem da Edge Function `marketing-strategy-generator` (linha 19). O código atual do MktPlanner.tsx **já envia** `company_id: companyId` (linha 108) e **já tem um guard** que impede a chamada se `companyId` for falsy (linha 79).

**Causa raiz**: A produção continua servindo o build de 17/03/2026 (confirmado nas investigações anteriores). Esse build antigo do MktPlanner provavelmente **não envia** `company_id` no body da requisição. A Edge Function, por sua vez, **já está atualizada** no servidor (deploy automático), então ela exige `company_id` mas o frontend antigo não o envia.

**Evidência**: Os logs da Edge Function mostram o POST retornando 500 com a mensagem "company_id é obrigatório" — confirmando que o body da requisição não contém o campo.

## Plano

### 1. Adicionar fallback defensivo na Edge Function

Mesmo que o frontend não envie `company_id`, a Edge Function pode tentar obtê-lo via `vw_core_user_companies` do usuário autenticado como fallback. Isso resolve o problema imediato em produção sem depender de um novo deploy do frontend.

**Arquivo**: `supabase/functions/marketing-strategy-generator/index.ts`
- Se `company_id` não vier no body, buscar a empresa padrão do usuário em `vw_core_user_companies` (primeira empresa associada)
- Manter o erro apenas se o usuário não tiver nenhuma empresa associada

### 2. Redeployar a Edge Function

A Edge Function atualizada será deployada automaticamente, resolvendo o erro mesmo com o frontend antigo em produção.

---

**Resultado**: O erro será corrigido imediatamente em produção, pois a Edge Function (que deploya automaticamente) passará a resolver o `company_id` sozinha quando o frontend não o enviar. Quando o frontend for republicado, ele continuará enviando `company_id` normalmente.

