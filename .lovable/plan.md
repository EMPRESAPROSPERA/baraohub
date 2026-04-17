

# Plano: corrigir crash "Cannot read properties of undefined (reading 'companyId')" no Financeiro

## Causa raiz (confirmada)
Em `src/modules/financeiro/contas/pages/Financeiro.tsx` linha 39:

```ts
const { companyData } = useCompanyScope();   // ❌ errado
const effectiveCompanyId = companyData.companyId; // 💥 companyData é undefined
```

O hook `useCompanyScope()` retorna `{ data, isLoading, ... }` — não existe a chave `companyData`. Por isso `companyData` é `undefined` e ler `.companyId` lança o erro exato mostrado no print, derrubando a página inteira para o ErrorBoundary.

Logo abaixo, na linha 53, o mesmo arquivo já faz o destructuring **correto**:
```ts
const { data: companyData_scope, isAdmin, companies, setCompanyId } = useCompanyScope();
```
Ou seja, é só um erro de digitação na primeira chamada.

## Correção (cirúrgica, 1 linha)
Trocar a linha 39 por:
```ts
const { data: companyData } = useCompanyScope();
const effectiveCompanyId = companyData?.companyId ?? null;
```

E remover a chamada duplicada da linha 53 (renomear para reaproveitar o mesmo destructuring), evitando duas execuções do hook no mesmo componente:
```ts
const { data: companyData, isAdmin, companies, setCompanyId } = useCompanyScope();
```

Adicionar `?.` defensivo em `companyData?.companyId` para o caso de `data` vir momentaneamente vazio durante o primeiro render.

## Arquivos alterados
- `src/modules/financeiro/contas/pages/Financeiro.tsx` (apenas o bloco de inicialização — linhas ~39 e ~53)

## Escopo NÃO alterado
- Nada em Madeiras, auth, RLS, roteamento, hooks (`useCompanyScope`, `useCurrentCompany`), parser PagBank, importador, ou qualquer outro componente do Financeiro.

## Verificação
1. Abrir `/financeiro` (Móveis) → carrega sem ErrorBoundary.
2. Abas (Dashboard, Contas, Fluxo, DRE, Importar) renderizam normalmente.
3. Importador continua funcional (Bradesco e PagBank).
4. Madeiras `/financeiro` continua sem regressão (arquivo separado em `nicho/madereira/`).

