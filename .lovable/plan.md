
# Correção cirúrgica — Comercial Barão dos Móveis

## Decisão de escopo

A auditoria mostrou que a página `comercial/crm/nicho/madereira/pages/Comercial.tsx` já é, na prática, o **layout unificado** do Comercial (com tabs: Indicadores, Contatos, Orçamentos, Configurações). Quem está errado é:

1. O `useEffect` que força **qualquer** empresa a cair em `/comercial/indicadores`.
2. A aba "Indicadores" que, para Móveis (e na verdade para Madeiras também), renderiza um painel herdado da MP Consórcio (`CommercialIndicators` em `gestao/indicadores/nicho/madereira`).

Criar um novo entry-point Móveis exigiria mexer em muita coisa congelada. A correção mínima e segura é **branch por `companyCode` apenas dentro de `Comercial.tsx`**, ajustando duas coisas pequenas. **Não** vou tocar no facade, no `module.config.ts`, nem no componente `CommercialIndicators`. Madeiras continua com o comportamento atual.

## Mudanças

Arquivo único: `src/modules/comercial/crm/nicho/madereira/pages/Comercial.tsx`

### 1. Landing default por nicho

Hoje:
```ts
if (location.pathname === '/comercial' || location.pathname === '/comercial/') {
  navigate('/comercial/indicadores', { replace: true });
}
```

Passa a:
```ts
if (location.pathname === '/comercial' || location.pathname === '/comercial/') {
  const isMoveis = isMoveisCompanyCode(companyScopeData.companyCode);
  navigate(isMoveis ? '/comercial/orcamentos' : '/comercial/indicadores', { replace: true });
}
```

Mesmo ajuste no `activeTab` (fallback inicial vai para `'quotations'` quando Móveis).

### 2. Esconder a aba "Indicadores" para Móveis

A aba é o painel da MP Consórcio. Para Móveis, ela some do `TabsList` e o `TabsContent` correspondente não é renderizado. Madeiras continua vendo a aba exatamente como hoje (fora de escopo desta requisição mexer no painel de Madeiras).

Usar o helper já existente `isMoveisCompanyCode` (importado de `@/core/constants/companies`) para a checagem.

## O que NÃO vai mudar

- `CommercialModuleFacade.tsx` — fica como está (continua carregando o layout unificado).
- `module.config.ts` de Madeiras — rotas registradas continuam iguais; `/comercial/indicadores` segue existindo para Madeiras.
- `CommercialIndicators` / `IndicadoresPage` (painel MP Consórcio) — não removo, não renomeio, não movo. Avaliação fica para depois.
- Madeiras (verde) — comportamento idêntico ao atual.
- Banco, RLS, views, edge functions — nada.
- Móveis fora de `/comercial` — nada.
- Cores, layout global, módulos compartilhados — nada.

## Validação manual após o build

1. Logar como usuário com Barão dos Móveis ativo.
2. Clicar em **Comercial** no menu → deve cair em `/comercial/orcamentos` (Orçamentos Móveis em azul), nunca mais em `/comercial/indicadores`.
3. Conferir que a aba "Indicadores" não aparece no header quando Móveis está ativo.
4. Trocar para Barão das Madeiras → clicar em **Comercial** → deve continuar caindo em `/comercial/indicadores` com o mesmo painel de hoje (sem regressão).
5. Conferir que `/comercial/orcamentos`, `/comercial/clientes` e `/comercial/configuracoes` funcionam normalmente em ambas as empresas.

## Risco

Baixo. Edição cirúrgica em um único arquivo, com guard por `companyCode`. Nenhuma alteração afeta Madeiras nem dados.
