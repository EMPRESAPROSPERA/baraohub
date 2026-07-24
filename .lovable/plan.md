
## Problema (mesmo nos dois nichos)

Endereço e telefone do cliente na Logística estão vindo de 4 fontes distintas, que discordam entre si:

1. **`mod_production.orders.delivery_address`** — quase sempre vazio, porque as RPCs de conversão (`generate_production_orders_from_quote` para Madeiras e `generate_production_order_v2_from_quote` para Móveis) **não** copiam endereço/telefone do cliente para a OS.
2. **Banco no momento da aprovação de QC** — cada nicho tem seu próprio caminho que relê `mod_crm.customers` e cria a entrega:
   - Madeiras: trigger `fn_create_delivery_from_order` (dispara quando OS vai para `finalizado`, mas **aborta se `order_id IS NULL`**, e hoje é sempre NULL).
   - Móveis: RPC `approve_moveis_quality` faz o mesmo COALESCE de endereço no banco.
3. **Frontend duplicando o passo 2** — `Producao.tsx` (Madeiras) faz um `INSERT` manual em `mod_logistics.deliveries` no branch de aprovação de QC, com fallback `'Endereço a definir'`. É um caminho paralelo ao trigger, que já quebrou histórico (duplicidade e endereço genérico).
4. **Logística re-buscando cliente ao renderizar** — `Logistica.tsx` (Madeiras), `MoveisDeliveryOrderPrint.tsx` e `DeliveryCard.tsx` batem novamente em `mod_comercial_clientes` + `mod_comercial_contacts` e sobrescrevem `delivery_address`/`customer_phone` no vôo. Cliente editou o cadastro depois? A entrega antiga muda também. Endereço divergente do que o vendedor combinou no orçamento? Ninguém percebe.

Além disso, `DeliveryCard` permite editar o endereço, produzindo uma 5ª versão persistida só na entrega.

## Objetivo

Uma única rota de dados:

```text
Orçamento (customer_id)
   │  RPC de conversão faz o SNAPSHOT do endereço/telefone
   ▼
mod_production.orders.delivery_address / customer_phone (fonte oficial)
   │  QC aprovado → COPIA para
   ▼
mod_logistics.deliveries.delivery_address / customer_phone (imutável a partir daqui)
   │
   ▼
Logística / Produção / Impressão leem SOMENTE este campo
```

O cadastro de cliente vira input apenas no ato da conversão. A partir daí, o endereço é dado do pedido — mudar o cadastro do cliente não mexe em pedidos já emitidos.

## Mudanças

### 1. Banco — snapshot no ato da conversão (uma migração cobrindo os dois nichos)

**Madeiras — `public.generate_production_orders_from_quote(p_quote_id uuid)`**
- Ao inserir cada linha em `mod_production.orders`, preencher:
  - `order_id` = pedido comercial vinculado ao orçamento (hoje fica NULL, e por isso a trigger `fn_create_delivery_from_order` nunca dispara).
  - `delivery_address` = `COALESCE(mod_crm.customers.address, CONCAT_WS(', ', street_name, number, neighborhood, city, state))`.
  - `customer_phone` = `mod_crm.customers.phone`.
- Idempotente: só preenche quando o campo está vazio (não sobrescreve overrides já persistidos).

**Móveis — `public.generate_production_order_v2_from_quote(p_quote_id uuid)`**
- Mesma coisa no `INSERT ... INTO mod_production.orders`: adicionar `delivery_address` e `customer_phone` a partir de `mod_crm.customers` (usando `mod_customer_id`/`customer_id`).
- No branch de "OS já existente" (linha ~96), também preencher esses campos quando estiverem nulos.

### 2. `fn_create_delivery_from_order` (Madeiras) — passar a respeitar o snapshot

Ajustar a trigger para:
- Preferir `NEW.delivery_address` quando não estiver vazio; só recompor de `mod_crm.customers` como fallback.
- Passar a preencher `customer_phone` na entrega (hoje não preenche).
- Continuar exigindo `NEW.order_id IS NOT NULL` (mas agora vai vir preenchido, graças à mudança 1).

### 3. `approve_moveis_quality` (Móveis) — passar a copiar da OS

Ajustar a RPC para:
- Ler `delivery_address` e `customer_phone` **primeiro** de `v_production_order`; só cair para `mod_crm.customers` como fallback quando esses campos estiverem vazios (retrocompatibilidade com OS antigas).
- Mantém o resto do fluxo (idempotência, `status='finalizado'`, retorno).

### 4. Backfill (mesma migração)

Para OS já criadas sem `delivery_address`/`customer_phone`/`order_id`:
- Madeiras: recuperar o pedido/orçamento via marker `[CRM_QUOTE:<id>]` em `issue_notes` e preencher `order_id` + endereço a partir de `mod_crm.customers`.
- Móveis: preencher a partir de `crm_quote_id` (que a RPC já grava) + `mod_crm.customers`.
- Só atualiza colunas nulas/vazias — não mexe em OS que tenham dado próprio.

### 5. Frontend — remover as fontes duplicadas

**`src/modules/operacional/producao/nicho/madereira/pages/Producao.tsx`** (branch Madeiras, `action === 'approve'`):
- Remover o `INSERT` manual em `mod_logistics.deliveries`. A entrega passa a ser criada exclusivamente pela trigger `fn_create_delivery_from_order` quando a OS vai para `finalizado`. O branch Móveis desse arquivo já não cria entrega manual (é a RPC `approve_moveis_quality` que faz).

**`src/modules/operacional/logistica/nicho/madereira/pages/Logistica.tsx`**:
- Remover as queries em `mod_comercial_clientes` + `mod_comercial_contacts` e a `composeAddress` no enrich.
- Passar a exibir `delivery.delivery_address` e `delivery.customer_phone` diretamente.
- Enriquecimento passa a se limitar a: nome do cliente (só `id, name`) e OS (para o card de produção). Isso vale tanto para o branch Madeiras quanto Móveis dessa tela — nos dois casos o dado oficial vira a coluna da entrega.

**`src/modules/operacional/logistica/nicho/moveis/pages/MoveisDeliveryOrderPrint.tsx`**:
- Mesma remoção: consultas a `mod_comercial_clientes`/`mod_comercial_contacts` e o `composeAddress` saem. Impressão passa a usar apenas `delivery.delivery_address`, `delivery.customer_phone` e o `production_order` já retornado.

**`src/modules/operacional/logistica/nicho/madereira/components/DeliveryCard.tsx`**:
- Endereço/telefone passam a ser **somente leitura** por padrão, com um link "Corrigir endereço" que abre uma confirmação explícita. O valor corrigido persiste apenas na `mod_logistics.deliveries` e uma nota é adicionada em `notes` marcando o override manual. Assim preservamos o caso legítimo de correção em campo sem virar a 5ª fonte silenciosa.

## Validação após aplicar

1. Criar orçamento novo em **Madeiras** com endereço no cliente → converter em pedido → conferir `mod_production.orders.delivery_address` e `customer_phone` preenchidos.
2. Finalizar OS via QC "Aprovar" (Madeiras) → confirmar **uma única** entrega criada pela trigger, com endereço/telefone do pedido.
3. Criar orçamento novo em **Móveis** → aprovar/converter (`generate_production_order_v2_from_quote`) → conferir que a OS já nasce com endereço/telefone snapshotados.
4. Aprovar QC em Móveis (`approve_moveis_quality`) → confirmar que a entrega usa o endereço da OS, não uma releitura do cadastro.
5. Editar endereço no cadastro do cliente **depois** de emitir o pedido → entregas antigas permanecem com o endereço original.
6. Abrir Logística e Print de OS/Delivery nos dois nichos → endereço/telefone idênticos ao que aparece no orçamento/pedido, sem re-consulta em `mod_comercial_*`.

## Fora de escopo

- Alterar o formulário de orçamento ou o cadastro de clientes.
- Refatorar `mod_comercial_clientes` / `mod_comercial_contacts` como fontes globais.
- Mudar RLS, permissões ou o sistema de roles.
- Qualquer mudança no fluxo financeiro (a RPC de conversão de Madeiras também gera lançamentos, mas isso não é tocado aqui).
