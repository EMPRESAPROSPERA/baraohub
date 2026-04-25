
## Contexto

O botão "Ver endereço" em `WoodQuotationCustomerStep.tsx` chama `addressBlockRef.current?.scrollIntoView()`, mas o scroll nem sempre acontece porque:

1. O alvo está dentro de um container com `overflow-y-auto` próprio (linha 346). Quando a janela já cabe a página, `scrollIntoView` no documento não faz nada — é o container interno que precisa rolar.
2. No modo visual (sem `isEditing`), o bloco de endereço só renderiza dentro do mesmo painel scrollável; o botão dispara o scroll global, não o do container correto.
3. Em mobile (viewport estreito), o painel detalhes é montado em coluna e o `scrollIntoView({block:'start'})` colide com headers `sticky`, deixando o bloco escondido atrás do cabeçalho.
4. Não existe nenhum teste cobrindo o comportamento, então qualquer regressão passa despercebida.

## O que será feito

### 1. Corrigir o scroll do botão "Ver endereço"
Arquivo: `src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationCustomerStep.tsx`

- Substituir o `scrollIntoView` direto por uma função que:
  - Sobe pela árvore DOM a partir de `addressBlockRef.current` procurando o ancestral scrollável mais próximo (o `div` com `overflow-y-auto` na linha 346) e seta `scrollTop` para alinhar o bloco no topo, com `scroll-margin-top` (já presente via `scroll-mt-2`, será aumentado para `scroll-mt-4`).
  - Também chama `scrollIntoView({ block: 'start', behavior: 'smooth' })` como fallback para o viewport.
  - Tenta o foco no primeiro input de endereço se `isEditing` estiver ativo, garantindo visibilidade após teclado mobile.
- Adicionar atributo `data-testid="address-block"` no `<div ref={addressBlockRef}>` (linha 468) e `data-testid="ver-endereco-button"` no botão (linha 322), permitindo seleção determinística pelo teste.
- Garantir que o botão "Ver endereço" também esteja disponível **no modo edição** (hoje some quando `isEditing=true`), mudando o `<>` da linha 320 para sempre renderizá-lo, inclusive ao lado de "Cancelar/Salvar".

### 2. Configurar Vitest + Testing Library (caso ainda não exista)
- Adicionar `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom` em `devDependencies`.
- Criar `vitest.config.ts`, `src/test/setup.ts` e ajustar `tsconfig.app.json` conforme padrão do projeto (`frontend-testing-setup`).
- Adicionar script `"test": "vitest run"` em `package.json`.

### 3. Criar teste visual automatizado
Arquivo novo: `src/modules/comercial/vendas/nicho/madereira/components/__tests__/WoodQuotationCustomerStep.verEndereco.test.tsx`

Cobertura:
- **Desktop (1280x800)** modo visual: renderizar o componente com um cliente selecionado, clicar em "Ver endereço", verificar que `scrollIntoView` foi chamado no `data-testid="address-block"` e que o bloco está visível (`getByTestId('address-block')` no DOM e não `aria-hidden`).
- **Desktop modo edição**: ativar `isEditing`, clicar em "Ver endereço", validar que o foco vai para o primeiro input de endereço e que `scrollIntoView` é chamado.
- **Mobile (375x812)**: aplicar viewport via `window.innerWidth` + `matchMedia` mock, repetir os dois cenários acima.
- Mock de `useCustomers` retornando um cliente com endereço completo; mock de `Element.prototype.scrollIntoView` com `vi.fn()` para asserir chamadas.

### 4. Documentar como rodar
- Adicionar comando `npm test` no README curto da pasta de testes.

## Detalhes técnicos

```ts
// nova implementação resumida
const scrollToAddress = useCallback(() => {
  const el = addressBlockRef.current;
  if (!el) return;
  // ancestral scrollável
  let parent: HTMLElement | null = el.parentElement;
  while (parent && parent !== document.body) {
    const oy = getComputedStyle(parent).overflowY;
    if (oy === 'auto' || oy === 'scroll') {
      parent.scrollTo({ top: el.offsetTop - parent.offsetTop - 8, behavior: 'smooth' });
      break;
    }
    parent = parent.parentElement;
  }
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (isEditing) {
    requestAnimationFrame(() => {
      el.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
    });
  }
}, [isEditing]);
```

## Arquivos afetados
- editar: `src/modules/comercial/vendas/nicho/madereira/components/WoodQuotationCustomerStep.tsx`
- criar: `src/modules/comercial/vendas/nicho/madereira/components/__tests__/WoodQuotationCustomerStep.verEndereco.test.tsx`
- criar/editar (se ausentes): `vitest.config.ts`, `src/test/setup.ts`, `tsconfig.app.json`, `package.json`

## Validação
- `npm test` deve passar com 4 cenários verdes (visual/edição × desktop/mobile).
- Smoke manual: abrir um orçamento Móveis, clicar em "Ver endereço" no modo visual e no modo edição, em desktop e em mobile (DevTools 375px) — bloco deve aparecer no topo da área visível.
