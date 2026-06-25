## Diagnóstico

A tela que aparece no print é o painel `src/modules/gestao/indicadores/nicho/madereira/pages/Indicadores.tsx` (KPIs "Mensagens Recebidas / Conversas / Chats sem Resposta / Fontes de Lead / Tempo de Resposta / Leads Ganhos / Leads Ativos…"). Apesar do título já ter sido tornado dinâmico ("Barão dos Móveis – Indicadores"), o conteúdo é o dashboard estilo MP Consórcio e não faz sentido para Móveis.

Pontos de entrada que ainda levam Móveis a essa tela:

1. **Rota direta em `src/app/AppShell.tsx`** (linhas 130‑134): `/comercial/indicadores` está declarada antes do wildcard, e em `MadeirasCommercialRoute` (linhas 48‑58) **qualquer empresa que não seja Madeiras** cai no `legacy={<Pages.IndicadoresPage />}` — exatamente o painel da reclamação.
2. **Item de menu em `src/modules/comercial/crm/nicho/madereira/config/menu.config.ts`** (linha 51‑56): item `comercial-indicadores` com `show: true`, visível para Móveis na sidebar.
3. **Resquício MP Consórcio em `src/modules/gestao/indicadores/nicho/comercial/`**: pasta inteira (`IndicadoresComercialModule.tsx`, hooks, components) — **ninguém importa**, confirmado por `rg`. É lixo legado seguro de remover.

Móveis também é o único nicho que cai em `MadeirasCommercialRoute` com `legacy = CRMPage` em `/comercial/crm`, mas o foco aqui é Indicadores conforme print.

## Mudanças (escopo cirúrgico — Móveis e código órfão)

### 1. `src/app/AppShell.tsx`
Em `MadeirasCommercialRoute`, trocar o fallback legado por um redirect explícito quando a empresa não for Madeiras:

```text
- if (isMadeirasCompany(...)) return <Pages.Comercial />;
- return <ModularLayout>{legacy}</ModularLayout>;
+ if (isMadeirasCompany(...)) return <Pages.Comercial />;
+ // Móveis (e qualquer outro nicho não-Madeiras): não pode cair na
+ // página legada de Indicadores/CRM (estilo MP Consórcio).
+ return <Navigate to="/comercial/orcamentos" replace />;
```

Resultado: `/comercial/indicadores` e `/comercial/crm` deixam de renderizar o painel para Móveis e mandam direto para Orçamentos (rota canônica de Móveis já definida em `Comercial.tsx`). Madeiras continua intacta.

### 2. `src/modules/comercial/crm/nicho/madereira/config/menu.config.ts`
Trocar `show: true` do item `comercial-indicadores` por uma função que esconde para Móveis lendo o `companyCode` ativo do `localStorage` (mesmo padrão usado no resto do app):

```text
show: () => {
  try {
    const code = (localStorage.getItem('activeCompanyCode') || '').toUpperCase();
    return code !== 'MOVEIS';
  } catch { return true; }
}
```

Madeiras continua vendo o item; Móveis nunca vê a referência no menu lateral.

### 3. Excluir resquício MP Consórcio (código morto)
Remover a pasta inteira `src/modules/gestao/indicadores/nicho/comercial/` (verificado: zero imports em `src/`). Garante que o nome "MP Consórcio Indicadores" não possa mais ser referenciado por engano em refatores futuros.

### 4. Limpar `src/core/hooks/usePrefetchRoute.ts`
Manter o prefetch de `/comercial/indicadores` apenas se for Madeiras seria sobre-engenharia; deixar como está — o prefetch só dispara navegação real, e Móveis nunca chega na tela porque o redirect da etapa 1 intercepta. **Sem alteração.**

## Fora de escopo

- Backend, RLS, edge functions, schema do banco, hooks de dados.
- Página Madeiras de Indicadores (`nicho/madereira/pages/Indicadores.tsx`) — continua intacta, é o painel oficial de Madeiras.
- Demais abas/rotas do Comercial Móveis (Orçamentos, Clientes, Configurações) — não tocadas.
- Outros módulos (Financeiro, Operacional, RH, etc.).

## Validação

- Build (`tsgo`) limpo no arquivo `AppShell.tsx` e `menu.config.ts`.
- Logado como Móveis:
  - Sidebar não exibe mais o item "Indicadores" em Comercial.
  - Digitar manualmente `/comercial/indicadores` redireciona para `/comercial/orcamentos`.
  - Entrar em "Comercial" pela home abre direto Orçamentos (já era o comportamento esperado e agora sem janela de flash no painel legado).
- Logado como Madeiras: nada muda — vê Indicadores no menu, navega normalmente, painel completo carrega.
