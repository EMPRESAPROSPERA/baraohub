# Plano — Geração interna do preview do orçamento (sem webhook N8N)

## Objetivo

Substituir a chamada `fetch(webhookUrl)` do N8N por geração local em pdf-lib usando o template `generateWoodQuotationPDF` que já existe no projeto. Resolve definitivamente o "Failed to fetch" para qualquer perfil de usuário.

## O que já existe (não precisa criar)

- **Template visual completo**: `src/modules/comercial/vendas/_base/lib/MadereiraPDFTemplates.tsx` → `generateWoodQuotationPDF` (pdf-lib).
  - Header verde Barão das Madeiras + logo
  - Seções DADOS DO CLIENTE / DADOS DO PEDIDO
  - Tabela de itens com CÓDIGO, ITEM, MATERIAL, C/L/A, M³, DOF, UNID, QUANT, TOTAL
  - Caixa verde de TOTAL, forma de pagamento, validade, observações
  - Quebra de página automática
- **Biblioteca**: `pdf-lib` já instalada no `package.json`.

## Mudanças (apenas frontend, sem RLS, sem SQL, sem edge function)

### 1) `src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationN8NService.ts`

Reescrever `generatePreviewQuotePDF` para:
- **Não** chamar `getQuoteSettings` nem `fetch(webhookUrl)`.
- Mapear o `payload` recebido de `GenericReviewStep` para a interface `WoodQuotationPDFData` (`number`, `customer_*`, `quote_items[]`, `total`, `discount`, `payment_terms`, `observations`, `delivery_forecast`, `valid_until`, `seller_name`).
- Chamar `generateWoodQuotationPDF(data, 'download')` que retorna `Uint8Array`.
- Embrulhar em `new Blob([bytes], { type: 'application/pdf' })` e retornar.

Manter `generateRemoteQuotePDF` intacto (segue usando N8N para PDF "final" caso o admin use). O preview, que era o ponto de erro para usuários comuns, passa a ser 100% local.

### 2) `src/modules/comercial/vendas/_base/components/steps/GenericReviewStep.tsx`

Não precisa mudar a assinatura — continua chamando `generatePreviewQuotePDF(payload, hub_company_id)`. O `hub_company_id` passa a ser ignorado pelo serviço (já que não há mais consulta a settings).

Pequeno ajuste: como agora não há rede envolvida, o mapeamento de itens precisa enviar campos numéricos puros (não pré-formatados como string) para o template usar. Vou adaptar o payload do `handleGeneratePreview` para passar `unit_price`, `total_price`, `length`, `width`, `height`, `volume_m3`, `quantity` como números.

## Compatibilidade

- Cores verdes mantidas (padrão Madeiras).
- Logo `@/assets/barao-madeiras-logo.jpg` já está nos assets.
- Móveis **não tocado** (constraint freeze 26/04/2026) — este componente é exclusivo de `nicho/madereira`.

## Validação obrigatória pós-mudança

1. Superadmin → preview gera localmente, sem rede.
2. Admin → idem.
3. User com empresa → idem (problema original resolvido).
4. Manager com empresa → idem.
5. Sem internet/N8N offline → preview ainda funciona.
6. Móveis (`/comercial/orcamentos/lista` no nicho moveis) → sem regressão (componente não é compartilhado).
7. Botão "Baixar PDF" continua funcionando com o blob gerado localmente.

## O que NÃO muda

- `generateRemoteQuotePDF` (PDF final via N8N) → preservado.
- Configurações N8N na UI Admin → preservadas (continuam úteis para o PDF final).
- RLS / RPC / DB → nada tocado.
- Nicho Móveis → nada tocado.

Aprove para sair do plan mode e aplicar as duas alterações.
