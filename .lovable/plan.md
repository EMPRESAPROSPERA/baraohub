## Diagnóstico

No orçamento de **Móveis** (que reusa o `WoodQuotationCustomerStep`), ao clicar **Editar** no card do cliente, os Inputs de endereço aparecem vazios mesmo quando o cliente tem endereço salvo no banco.

### Causa raiz (mais provável)

O `WoodQuotationCustomerStep` faz:

```ts
setEditingCustomer(selectedCustomer);
```

`selectedCustomer` vem de `customers.find(c => c.id === selectedCustomerId)` onde `customers` é o resultado do hook `useCustomers(userCompany)`. O `SELECT` desse hook (em `src/modules/comercial/crm/nicho/madereira/hooks/useCustomers.ts`) **já lista** todos os campos de endereço (`street_name`, `number`, `neighborhood`, `city`, `state`, `zip_code`, `complement`, `block`, `lot`, `condominium`, `km`, `reference`) e a view `vw_mod_crm_customers` tem essas colunas.

A causa do "Inputs vazios" é uma das duas abaixo (ambas serão tratadas pelo plano):

1. **Cache antigo no React Query**: a `queryKey` é só `['customers', companyId]`. Quando o select foi ampliado com os campos de endereço (correção recente), o cache anterior, sem esses campos, ainda pode estar vivo (`staleTime: 5min`, `gcTime: 10min`). Resultado: `selectedCustomer` chega sem `street_name` etc., e os Inputs ficam vazios.
2. **Race entre `data.customer` (vindo do orçamento em edição) e `customers` carregado**: quando o orçamento existente é aberto, o `selectedCustomerId` chega antes da lista terminar de carregar; `customers.find()` retorna `undefined`; ao clicar Editar, `editingCustomer` recebe `undefined` (e os inputs ficam vazios). Isso já é parcialmente protegido pelo gating do card, mas ainda há janela de inconsistência se a lista de clientes não inclui o cliente do orçamento (ex.: cliente desativado, filtro `is_active = true` exclui).

## Correções propostas (2 arquivos, escopo cirúrgico)

### 1) Buscar o cliente diretamente quando entrar em edição — `WoodQuotationCustomerStep.tsx`

Em vez de depender exclusivamente da lista cacheada `customers.find()`, ao clicar **Editar** buscar o cliente direto da view `vw_mod_crm_customers` por `id` (uma única linha, rápido), e popular `editingCustomer` com o resultado fresco.

```ts
// novo handler
const handleStartEdit = async () => {
  setIsEditing(true);
  // Otimista: popula com o que já temos para feedback imediato
  if (selectedCustomer) setEditingCustomer(selectedCustomer);
  // Busca fresca para garantir TODOS os campos de endereço
  const { data, error } = await supabase
    .from('vw_mod_crm_customers')
    .select('id,name,document,phone,email,customer_type,street_type,street_name,number,complement,neighborhood,city,state,zip_code,block,lot,condominium,km,reference,phone_secondary,full_address')
    .eq('id', selectedCustomerId)
    .maybeSingle();
  if (!error && data) setEditingCustomer(data as Customer);
};
```

E trocar o `onClick` do botão "Editar" para chamar `handleStartEdit()` em vez do inline atual. Resolve a causa #1 e #2 simultaneamente — o dado mostrado no formulário sempre vem direto do banco.

### 2) Remover o filtro `is_active = true` do `SELECT` da listagem **só** quando há `selectedCustomerId` que não está na lista — alternativa mais simples

Não vamos mexer no SELECT geral (a lista de clientes para escolher continua filtrando ativos). A correção #1 já cobre o caso de cliente fora da lista.

### 3) Bumping da `queryKey` para invalidar caches velhos sem street_name — `useCustomers.ts`

Adicionar um sufixo de versão na `queryKey` para descartar caches antigos sem os novos campos:

```ts
queryKey: ['customers', 'v2-with-address', companyId],
```

Sem isso, usuários com a aba aberta há mais de 5 minutos continuam vendo o cache anterior. Mudança trivial, sem efeito colateral.

## Validação manual

1. **Móveis** — abrir um orçamento existente cujo cliente tenha endereço salvo (ex.: "Mario Augusto Rodrigues Azevedo" — verificado no banco com `street_name='Rua Francisco Rodrigues'`, `number='87'`, `neighborhood='Parque Campolim'`, `city='265'` (anomalia separada), `zip_code='18048-080'`). Clicar **Editar**: todos os Inputs devem vir preenchidos.
2. **Móveis** — criar um orçamento novo, selecionar o mesmo cliente, clicar Editar: idem.
3. **Madeiras** — repetir o teste: comportamento idêntico (mesmo componente).
4. Confirmar no console que não há erro de query e que a chamada `vw_mod_crm_customers?id=eq.<uuid>` retorna 200.

## Out of scope

- Anomalias nos próprios dados (ex.: campo `city` contendo `'265'`) — não é bug do formulário, é dado sujo no cadastro. Tratar em uma rodada separada de limpeza.
- Mudanças no fluxo de salvar (`handleSaveEdit`) — já aceita os campos, não precisa mudar.
- Não tocar em Madereira além do necessário (componente é compartilhado, mas a alteração é neutra para Madeiras).
