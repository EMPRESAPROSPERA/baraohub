# Plano — Verificação automatizada + manual do preview local

## Objetivo

Provar, de forma reproduzível, que `generatePreviewQuotePDF` gera o PDF do orçamento Madeireira **100% local** (zero `fetch`, zero Supabase) para os 4 perfis: `user`, `manager`, `admin`, `superadmin`.

## A) Teste automatizado (Vitest)

**Novo arquivo:** `src/modules/comercial/vendas/nicho/madereira/components/__tests__/WoodQuotationPreview.test.ts`

O setup Vitest já existe (`vitest.config.ts` + `src/core/test/setup.ts`). O teste:

1. **Mocka `globalThis.fetch`** com uma função que LANÇA erro se for invocada — qualquer chamada de rede falha o teste imediatamente.
2. **Mocka `@/integrations/supabase/client`** via `vi.mock` retornando um `Proxy` cujo acesso a qualquer método também lança erro — qualquer query Supabase falha o teste.
3. **Roda o mesmo payload realista 4 vezes** (uma por role), no formato exato que `GenericReviewStep.tsx` envia hoje:
   - `total_amount`/`total`/`unit_price`/`total_price` como **strings pt-BR** (`"3.456,78"`)
   - `created_at` como **`dd/MM/yyyy`**
   - Itens com aliases mistos: `product_sku`, `wood_essence`, `comprimento`/`largura`/`altura`, `quantidade`, `preco_unitario`, `valor_total`, `unidade`
4. **Asserts por execução:**
   - `fetchSpy` nunca chamado
   - `supabaseSpy` nunca chamado
   - Retorno é `Blob` com `type === "application/pdf"` e `size > 500`
   - Primeiros 4 bytes do Blob são `%PDF` (magic bytes válidos)
5. **Casos extras:**
   - Payload usando `quote_items` (em vez de `items`) → mesmo resultado.
   - Payload mínimo (sem itens, total 0) → ainda gera PDF, sem rede.

Como rodar:
```
bunx vitest run src/modules/comercial/vendas/nicho/madereira/components/__tests__/WoodQuotationPreview.test.ts
```

## B) Roteiro de verificação manual no app

Para cada um dos 4 perfis, repetir os mesmos passos:

1. Login com o usuário do perfil em `/auth/madeiras`.
2. Abrir DevTools → aba **Network**, filtro `Fetch/XHR`, e **limpar**.
3. Ir em **Comercial → Orçamentos → Novo orçamento**.
4. Selecionar cliente, adicionar 1 item de madeira com medidas, escolher forma de pagamento.
5. Avançar até a etapa **Revisão / Preview**.
6. Verificar:
   - O PDF aparece embutido na tela (sem toast de erro).
   - **Network**: nenhuma requisição para `*.n8n.*`, `webhook`, ou domínio externo de PDF.
   - Console: log `🧾 Gerando PREVIEW PDF localmente (sem webhook)` aparece.
7. Clicar em **Baixar PDF** → arquivo `.pdf` salva e abre corretamente.
8. Conferir visual: header verde Barão das Madeiras, dados do cliente, tabela de itens com totais.

Marcar OK na matriz:

| Perfil | Preview gerado | Sem requests externos | Download OK | Visual OK |
|---|---|---|---|---|
| superadmin | ☐ | ☐ | ☐ | ☐ |
| admin | ☐ | ☐ | ☐ | ☐ |
| manager | ☐ | ☐ | ☐ | ☐ |
| user | ☐ | ☐ | ☐ | ☐ |

## C) Regressão Móveis (constraint do freeze)

Bonus check rápido para garantir que nada vazou para Móveis:
- Login como admin de Móveis → **Comercial → Orçamentos** → criar preview de móveis.
- Confirmar que o fluxo de Móveis continua usando o caminho próprio (sem reaproveitar o gerador Madeira).

## Restrições mantidas

- Apenas **1 arquivo novo** (o teste). Nenhuma alteração em código de produção.
- Sem SQL, RLS, RPC, edge functions, ou Móveis.

Aprove para sair do plan mode e criar o arquivo de teste.
