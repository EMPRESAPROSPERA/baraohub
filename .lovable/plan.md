## Escopo

Apenas Barão dos Móveis. Nada em Madeiras será tocado (constraint do projeto). Mudanças cirúrgicas e isoladas.

---

## Parte 1 — Aba de Consulta e Cadastro de Clientes (Comercial Móveis)

Hoje só existe "Novo Cliente" como modal disparado dentro do fluxo de orçamento (`NewCustomerModal`). Vamos disponibilizar consulta + cadastro em dois lugares, reutilizando 100% o componente existente.

### 1.A Página dedicada no menu Comercial Móveis
- Nova rota: `/comercial/clientes` (somente quando empresa ativa = Móveis).
- Novo arquivo: `src/modules/comercial/clientes/nicho/moveis/pages/ClientesMoveis.tsx`
  - Tabela com: nome, documento (CPF/CNPJ), telefone, e-mail, cidade/UF, último orçamento, ações.
  - Busca por nome/documento/telefone (debounced) + filtros simples (com/sem orçamento).
  - Paginação server-side (limite 50/pág) lendo de `vw_mod_crm_customers` (já sanitizada — constraint registrada).
  - Botão "Novo cliente" abre o `NewCustomerModal` existente.
  - Ações por linha: ver detalhes (modal read-only), editar (reabre o modal em modo edição), abrir histórico de orçamentos.
- Identidade visual: azul Móveis (segue regra global de cores).
- Registro no `routes` do nicho Móveis + entrada de menu lateral em Comercial.

### 1.B Aba dentro de Orçamentos (atalho)
- Em `/comercial/orcamentos` (apenas Móveis), adicionar uma `TabsTrigger` "Clientes" ao lado das abas atuais.
- O conteúdo da aba renderiza o mesmo componente `<ClientesMoveisPanel />` (extraído da página acima) para não duplicar lógica.
- "Novo Cliente" continua disponível dentro do wizard de orçamento — sem mudança nesse fluxo.

### Dados / Backend
- Leitura: `vw_mod_crm_customers` (já existe; mantém colunas permitidas).
- Escrita: usa o mesmo caminho do `NewCustomerModal` atual (já validado e com `hub_company_id` correto).
- Nenhuma migration nova. Nenhuma alteração de RLS.

---

## Parte 2 — Admin de Móveis pode gerenciar usuários

Hoje, em `Configuracoes.tsx`:
```
const isGroupAdmin = userProfile?.role === 'admin_grupo';
const isAdmin = isSuperAdmin || isGroupAdmin;
```
O papel oficial `admin` (1 dos 10 papéis oficiais) está fora do gate. Precisamos incluí-lo com **escopo restrito à empresa ativa**.

### 2.A Gate de acesso
- Trocar para: `isCompanyAdmin = mapAnyRoleToCoreRole(userProfile?.role) === 'admin'`
- `isAdmin = isSuperAdmin || isGroupAdmin || isCompanyAdmin`
- Para `isCompanyAdmin` (não superadmin, não admin_grupo): forçar `activeCompanyId` obrigatório em **todas** as queries e mutations. Sem empresa ativa → bloqueia ação com toast.

### 2.B Filtros de listagem
- `allUsers`: já filtra por `hub_company_id = activeCompanyId` quando não-superadmin. Estender essa condição para `isCompanyAdmin` também.
- `companies` no fluxo de aprovação: para `isCompanyAdmin`, retornar apenas a empresa ativa (não usar `get_user_accessible_companies` para listar todas).

### 2.C Ações habilitadas para `admin` (escopo Móveis ativa)
| Ação | Como | Restrição |
|---|---|---|
| **Criar usuário** | Reusa edge function existente `create-employee` (memória `employee-creation-edge-function`) | Força `hub_company_id = activeCompanyId`; papel inicial limitado aos 10 oficiais **exceto** `superadmin` e `admin_grupo` |
| **Aprovar pendentes** | `approveSpecificUserMutation` já existente | Só usuários cuja `hub_company_id === activeCompanyId` |
| **Bloquear / desbloquear (congelar)** | Mutation já existente que alterna `status` approved↔rejected | Mesma restrição de empresa |
| **Editar papel (role)** | Update em `core.profiles.role` + sincronizar `core_user_roles` se aplicável | Papel destino ≠ `superadmin`; usa `mapAnyRoleToCoreRole` antes do UPDATE (memória `legacy-role-mapping-requirement`) |

### 2.D Guard-rails de segurança
- Validação extra no frontend (defense in depth): antes de qualquer mutation, conferir `targetUser.hub_company_id === activeCompanyId` quando `isCompanyAdmin && !isSuperAdmin && !isGroupAdmin`.
- RLS atual em `core.profiles` (`profiles_hub_isolation`, cmd `*`) já cobre admin → nenhuma migration necessária.
- Botão "Criar superadmin" e edição cruzada de empresa permanecem ocultos para `admin`.
- Linha do próprio usuário não é editável/bloqueável (já existe verificação `user.user_id === userProfile.user_id` — manter).

### 2.E UI
- Aba "Usuários" e "Aprovação" passam a aparecer para `admin`. Título da aba mostra a empresa ativa para deixar claro o escopo ("Usuários — Barão dos Móveis").
- Badge "Escopo: Móveis" no header da aba quando `isCompanyAdmin && !isSuperAdmin`.

---

## Arquivos afetados

```text
NOVOS
  src/modules/comercial/clientes/nicho/moveis/pages/ClientesMoveis.tsx
  src/modules/comercial/clientes/nicho/moveis/components/ClientesMoveisPanel.tsx
  src/modules/comercial/clientes/nicho/moveis/hooks/useMoveisCustomers.ts

EDITADOS (cirúrgico)
  src/modules/comercial/vendas/nicho/moveis/pages/<página de orçamentos>  // adiciona TabsTrigger "Clientes" só p/ Móveis
  src/<arquivo de rotas/menu Móveis>                                       // registra /comercial/clientes + item de menu
  src/modules/plataforma/configuracoes/_base/pages/Configuracoes.tsx       // gate isCompanyAdmin + filtros por activeCompanyId + bloqueio de superadmin no select de role
```

---

## Garantias

- **Madeiras intocado** — nenhuma rota, hook, view, RLS ou componente compartilhado por Madeiras é alterado. A nova página vive em `clientes/nicho/moveis/`.
- **Móveis está em estado "congelado" desde 26/04/2026** (memória `freeze-go-live`): esta entrega é uma alteração explicitamente solicitada pelo usuário, fora do escopo do freeze automático — confirmar antes de eu implementar para não violar a regra.
- Sem migrations. Sem mexer em edge functions além de reaproveitar `create-employee`.
- Sem refator global, sem mudança de layout fora dos pontos descritos.

---

## Perguntas antes de implementar

1. **Freeze Móveis**: confirma que esta entrega pode quebrar o congelamento do nicho Móveis (registrado em memória)?
2. **Edição de papel**: o admin pode promover alguém a `manager` e `admin` (gerar mais admins), ou limitar até `manager`?
