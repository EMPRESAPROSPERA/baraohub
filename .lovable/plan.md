

## Auditoria End-to-End — Módulo Comercial (Móveis + Madeiras)

### Causa raiz "não consigo alterar o template"

O sistema tem **dois universos paralelos de PDF que nunca se cruzam**:

1. **Template oficial Móveis (bordô, com coluna MEDIDA)** — vive **hard-coded** em `QuotationPDFGenerator.tsx` usando `pdf-lib`. É exatamente o que `QuotationModule.handleGeneratePDF` chama para gerar todo orçamento Móveis.
2. **Aba "Templates" + PDF Designer / Smart Editor** — usa outro motor (`PDFRendererEngine` + `SmartPDFRenderer`) e grava em `mod_comercial_pdf_templates`. Tem `useDefaultTemplates` para marcar "padrão de orçamento", mas **nada lê esse default na hora de gerar o PDF real**.

Resultado: editar/criar template na aba Templates não altera nada nos orçamentos. Só o de Madeiras tem um seed (`getDefaultWoodTemplate`, layout verde) — Móveis não tem seed nenhum.

Adicionalmente, `useDefaultTemplates` grava em `vw_core_settings` com chave única global (`pdf_default_templates`) e particiona por company em JSON — funcional, mas frágil (concorrência sobrescreve outras empresas). Mantemos como está nesta entrega.

### Plano cirúrgico (apenas Comercial Móveis; Madeiras intacto)

#### 1. Seed do template oficial Móveis como template EDITÁVEL
- Criar `getDefaultMoveisTemplate()` em `DefaultTemplates.ts` reproduzindo o layout bordô com coluna **MEDIDA** (mesmo header, zebra creme, mesma ordem de colunas: CÓDIGO | DESCRIÇÃO | MEDIDA | QUANT. | UNITÁRIO | TOTAL).
- Em `PDFTemplateSelector.tsx`, adicionar opção "Importar Padrão Móveis (bordô)" no dropdown — apenas quando empresa for MOVEIS.
- Em `PDFTemplatesManager.tsx`, mostrar botão de "Importar Modelo Oficial" no estado vazio para usuários Móveis, criando o registro em `mod_comercial_pdf_templates`.

#### 2. Conectar template default ao gerador de PDF do orçamento
Em `QuotationModule.handleGeneratePDF`:
- Ler `useDefaultTemplates().defaultTemplates.quote` (já existe).
- Se houver template default selecionado E for do tipo `canvas` → usar `generatePDFFromTemplate(template.content, mockedData)`.
- Caso contrário → fallback para `generateQuotationPDF` (oficial hard-coded). Garante que orçamentos antigos continuam funcionando mesmo sem template default configurado.

#### 3. Auditoria do fluxo "Novo Orçamento" (Móveis)
Já corrigimos persistência de medidas e reset entre orçamentos. Validar o restante:
- **Cadastrar Cliente Novo** (`NewCustomerModal`): confirmar que `useCreateCustomer` grava em `vw_mod_crm_customers` com `hub_company_id` correto (regra de RLS) e que o ID retornado é selecionado automaticamente no formulário.
- **Selecionar cliente após criar**: garantir que `onCustomerCreated` propaga o `customerId` para o `selectedCustomerId` do form e fecha o modal.
- **Configurações que alimentam o orçamento**:
  - Datas padrão (`WoodQuotationDefaultDatesCard`) → usadas em `valid_until` / `delivery_forecast`.
  - Numeração automática (`SequenceSettingsCard`) → gerar `number` corretamente em rascunhos novos.
  - Forma de pagamento padrão (se houver) → preencher campo `payment_terms`.
- Validar que campos do PDF (`customer_phone`, `customer_address`, `customer_bairro`, `customer_cep`, `customer_cidade`, `customer_reference`, `seller_name`) chegam preenchidos a partir do customer + sessão.

#### 4. Auditoria do fluxo "Editar / Gerar PDF"
- Confirmar que `quote_items` carrega medidas (já corrigido na conversa anterior).
- Confirmar que ao gerar PDF, a coluna MEDIDA aparece tanto no template oficial quanto no template editável (mesmo nome de placeholder: `{{measurement}}`).
- Garantir que orçamento sem template default cai no oficial sem erro.

#### 5. Escopo preservado
- Madeiras (verde) intacto.
- Nenhuma migração de banco.
- Nenhum refactor global.
- Sem mexer em CRM externo, marketing, financeiro.
- Templates antigos da aba continuam editáveis pelo PDF Designer existente.

### Arquivos a editar
- `src/modules/comercial/vendas/nicho/madereira/utils/DefaultTemplates.ts` (adicionar seed Móveis)
- `src/modules/comercial/vendas/nicho/madereira/components/PDFTemplateSelector.tsx` (botão importar Móveis)
- `src/modules/comercial/vendas/nicho/madereira/components/PDFTemplatesManager.tsx` (CTA importar template oficial no empty state)
- `src/modules/comercial/vendas/nicho/madereira/components/QuotationModule.tsx` (ler default e usar `generatePDFFromTemplate` quando houver)
- Validação (sem edição esperada): `NewCustomerModal.tsx`, `useSalesQuotationForm.ts`, `useCustomers.ts`, `WoodQuotationDefaultDatesCard.tsx`, `SequenceSettingsCard.tsx`

### Validação final (manual, end-to-end)
1. **Novo Cliente** → criar PF e PJ → verificar que ambos aparecem na busca e são selecionáveis no orçamento.
2. **Configurações Comerciais** → ajustar prazo padrão e numeração → criar novo orçamento e ver os campos pré-preenchidos.
3. **Novo Orçamento Móveis** → adicionar 3 itens com medida → salvar → reabrir → confirmar itens e medidas presentes.
4. **Templates** → "Importar Padrão Móveis (bordô)" → editar (alterar título e cor de header) → marcar como padrão de Orçamento → gerar PDF do orçamento e ver alteração refletida.
5. **Sem template padrão** → remover marcação → gerar PDF → confirmar fallback para o oficial hard-coded sem quebrar.
6. **Madeiras** (smoke test) → criar orçamento e gerar PDF verde → não deve sofrer impacto.

### Risco
Médio. A integração do template editável com o gerador é nova; mantemos fallback para o oficial em todos os caminhos para zero regressão em orçamentos existentes. Madeiras isolado.

