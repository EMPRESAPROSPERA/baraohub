
# Sprint 3 — Redesenho Produção & OS (Barão dos Móveis Rústicos)

## 1. Diagnóstico técnico (auditoria leitura)

### Origem dos defeitos visuais
Tela atual: `src/modules/operacional/producao/nicho/madereira/pages/Producao.tsx` consumindo a view `public.vw_mod_production_orders` (alias `TABLES.PRODUCTION_ORDERS`) — usada por **ambos** os nichos.

Card atual: `components/ProductionOrderCard.tsx` linha 264-267:
```
Pedido: {order.order_number || order.quote_number || 'S/N'}
{order.customer_name || 'Cliente'} - {order.customer_id?.length === 36 ? 'OS - ' + order.product_name : (order.customer_name || 'Cliente') + ' - ' + order.product_name}
```

Problemas raiz confirmados via DB:

| Sintoma | Causa |
|---|---|
| `Cliente - Cliente - Pedido ORC...` | A view não expõe `customer_name`/`order_number`/`quote_number`. Fallback dispara duas vezes. |
| `Pedido: S/N` | RPC `generate_production_order_v2_from_quote` **não preenche** `customer_id`, `mod_customer_id`, `mod_quote_id`, `order_id`, `expected_finish_date`. Não há coluna `quote_number`/`order_number` na ordem. |
| `[CRM_QUOTE_V2:uuid]` visível | Mesma RPC grava o marker em `issue_notes`; card renderiza `issue_notes` cru numa caixa âmbar (linha 285-290). |
| `product_name = "Pedido ORC-..."` | RPC linha 46: `'Pedido ' || quote_number` é gravado como `product_name`. O nome real do item fica em `mod_production.order_items.product_name` ("MESA DESIGN - LISA"). |
| "Nenhuma etapa cadastrada" | RPC não cria `mod_production.order_steps`. Existem 10 templates em `step_templates` mas não são instanciados. |
| OS sem cliente/endereço/telefone | Ordem não tem FK de cliente populada; precisa lookup via `mod_quote_id → mod_crm_quotes.customer_id → vw_mod_crm_customers`. |

Dados reais existem (validei): `vw_mod_crm_customers` traz `name=IPANEMA CLUBE`, `street_type/street_name/number`, `phone`, `zip_code`, etc. `mod_crm_quote_items` traz `product_name`, `quantity` e `description` (JSON com `furniture_finish`, `measurement`).

## 2. Estratégia (escopo apenas Móveis)

**Não tocar Madeiras**: criar página/componentes paralelos no diretório `nicho/moveis` e rotear por `companyCode === 'MOVEIS'`. A página Madeiras atual continua intocada.

## 3. Mudanças

### 3.1 Banco — migration única
1. **Recriar `generate_production_order_v2_from_quote`** preenchendo todos os campos de vínculo:
   - `mod_quote_id := p_quote_id`
   - `customer_id := v_quote.customer_id`, `mod_customer_id := v_quote.customer_id`
   - `order_id := v_quote.order_id` (quando existir)
   - `expected_finish_date := v_quote.delivery_date` (ou `created_at + 15 dias` fallback)
   - `payment_terms := v_quote.payment_terms`
   - **Remover** marker `[CRM_QUOTE_V2:...]` de `issue_notes`. Regravar idempotência usando `WHERE mod_quote_id = p_quote_id` (mantém compatibilidade lendo o marker antigo só na lookup de existência).
   - `product_name`: continuar agregando como "Pedido X" mas a UI passa a usar `order_items` para nome real.
2. **Criar etapas padrão** após inserir a ordem:
   ```sql
   INSERT INTO mod_production.order_steps (production_order_id, hub_company_id, step_name, step_order)
   VALUES (..., 'Conferência do pedido', 1), ('Corte',2), ('Montagem',3),
          ('Lixamento',4), ('Acabamento',5), ('Pintura/Verniz',6),
          ('Revisão',7), ('Qualidade',8);
   ```
   Apenas para `hub_company_code = 'MOVEIS'` (ou sempre — etapas são genéricas o suficiente; aplicar **apenas** quando ordem for nova para não duplicar).
3. **View `vw_mod_production_orders_moveis`** (nova, isolada) expondo: `id, status, quote_number, order_number, customer_name, customer_phone, customer_full_address, item_name, item_finish, item_measurement, item_quantity, expected_finish_date, responsible_name, current_step_name, hub_company_id, dof_lote_id, total_pause_time_minutes, production_started_at, production_paused_at, production_finished_at, mod_quote_id` — fazendo joins com `mod_crm_quotes`, `vw_mod_crm_customers`, `mod_production.order_items`, `mod_production.order_steps`, `core.profiles`. **Não mexer na view existente**.
4. **Limpeza one-shot**: para ordens MOVEIS já criadas (apenas a ORC-2026-MOVV05TP existe hoje):
   - Limpar `issue_notes` (remover marker)
   - Popular `customer_id`, `mod_customer_id`, `mod_quote_id`, `expected_finish_date`
   - Criar 8 etapas padrão se faltantes

### 3.2 Frontend — nova página Móveis

Estrutura nova (não tocar arquivos Madeiras):
```
src/modules/operacional/producao/nicho/moveis/
  pages/ProducaoMoveis.tsx
  components/
    MoveisProductionCard.tsx
    MoveisWorkOrderDialog.tsx       # OS completa
    MoveisWorkOrderPrint.tsx        # Layout A4 sem preço
    MoveisStepList.tsx              # Etapas com responsável/iniciar/concluir
    MoveisResponsibleSelect.tsx
  hooks/useMoveisProductionOrders.ts
  index.ts
```

**Roteamento condicional** em `src/modules/operacional/producao/nicho/madereira/pages/Producao.tsx` (único toque "shared"):
```tsx
const { data: companyData } = useCompanyScope();
if (companyData?.companyCode?.toUpperCase() === 'MOVEIS') {
  return <ProducaoMoveis />;
}
// resto inalterado (Madeiras)
```
Madeiras passa por isto sem mudança de comportamento.

### 3.3 Card operacional Móveis

Layout (largura completa, paleta azul Móveis):

```text
┌────────────────────────────────────────────────────────────────┐
│ [● Aguardando]  OS: OS-90562DC5         Previsão: 12/05/2026   │
│ Pedido: ORC-2026-MOVV05TP   Cliente: IPANEMA CLUBE             │
├────────────────────────────────────────────────────────────────┤
│ Item:        MESA DESIGN - LISA                                │
│ Acabamento:  ACABAMENTO LISO/APARELHADO                        │
│ Medida:      1 x 0.78 x 2     Quantidade: 2                    │
│ Responsável: Não definido     Próxima etapa: Conferência do… │
├────────────────────────────────────────────────────────────────┤
│ [Ver OS] [Imprimir OS] [Iniciar Produção] [Histórico]          │
└────────────────────────────────────────────────────────────────┘
```

Regras:
- Nunca renderizar `issue_notes` se começar com `[CRM_QUOTE` (filtro defensivo).
- Botão principal dinâmico:
  - `aguardando/pending` → "Iniciar Produção"
  - `produzindo` → "Continuar Produção"
  - todas etapas produtivas (1-7) concluídas → "Enviar para Qualidade"
  - status `quality_check` → badge "Aguardando Qualidade" (sem botão de ação)
- Se faltar `customer_name` ou `quote_number`: alerta amigável "Dados incompletos do pedido. Revise o vínculo com o orçamento." (sem UUID).

### 3.4 Modal "Ver OS" (`MoveisWorkOrderDialog`)
- Cabeçalho: OS nº, Pedido nº, Cliente, Telefone, Endereço completo, Previsão, Status, Responsável geral.
- Tabela de itens: Código (SKU) · Descrição · Acabamento · Medida · Quantidade · Observações. **Sem coluna de preço**.
- Lista de etapas (`MoveisStepList`):
  - Para cada `order_steps`: nome, responsável (select de `core.profiles`), status (pendente/em andamento/concluído), início, conclusão, textarea observação, botões `Iniciar` / `Concluir`.
  - Ao clicar Iniciar sem responsável: toast "Defina um responsável antes de iniciar esta etapa."
- Ações no rodapé: Imprimir OS (abre `MoveisWorkOrderPrint` em nova aba) · Definir responsável geral · Salvar progresso · Enviar para qualidade.

### 3.5 Impressão OS (`MoveisWorkOrderPrint`)
HTML A4 em rota dedicada `/producao/os/:id/print`. Mesmo padrão visual do orçamento Móveis (cabeçalho azul com logo), mas **sem preços** e **com etapas/responsáveis**.

## 4. Critérios de aceite (verificação manual após deploy)
- Card mostra `IPANEMA CLUBE`, `ORC-2026-MOVV05TP`, `MESA DESIGN - LISA`, `1 x 0.78 x 2`, `Quantidade 2`.
- Sem `UUID`, sem `[CRM_QUOTE_V2`, sem `Cliente - Cliente`, sem `S/N`.
- 8 etapas padrão visíveis no modal OS.
- "Iniciar Produção" sem responsável bloqueia com toast.
- Imprimir OS → A4 sem preço.
- Tela `/producao` em conta Madeiras renderiza arquivo antigo inalterado (regressão zero).

## 5. Fora de escopo
Logística, romaneio, qualidade avançada, ajustes em DOF/m³, alterações em Madeiras, alterações no PDF de orçamento.

Aguardando aprovação para implementar.
