## Correção cirúrgica — alinhar `companyId` ao `companyCode` no wizard de Orçamento

**Escopo aprovado:** exceção pontual ao congelamento de Móveis. Mudança restrita à **propagação do `companyId`** para o `SalesQuotationDialog`. Sem tocar em schema, RLS, hooks de Móveis, lógica de orçamento, UI, layout ou Madeiras.

### Problema (recapitulando o diagnóstico já validado)

`SalesModule.tsx:318` passa `userCompany={companyScopeData?.companyId || ''}` enquanto o título/tema do dialog é decidido por `companyCode`. Durante a janela de carga (ou com `localStorage.currentCompanyId` desatualizado), `companyId` e `companyCode` podem divergir → wizard "Orçamento Móveis" lista clientes de Madeiras.

### Mudança proposta (1 arquivo, ~6 linhas)

**Arquivo:** `src/modules/comercial/vendas/nicho/madereira/SalesModule.tsx`

**O que muda:** antes de renderizar `<SalesQuotationDialog>`, derivar o `companyId` **a partir do `companyCode` ativo**, usando a `companiesList` já disponível no `useCompanyScope`. Se a lista ainda não carregou OU se `companyId` e `companyCode` não batem (ex.: companyId aponta para uma empresa cujo code ≠ ao code ativo), **não abrir o dialog** (mantém o botão habilitado mas o `open()` espera). Isso fecha o leak sem mudar nada do fluxo interno do wizard.

Pseudo-diff (somente a propagação, nada mais):

```tsx
// Já existe: const { data: companyScopeData } = useCompanyScope();
// Já existe: const companyCode = companyScopeData?.companyCode?.toUpperCase();

// NOVO: resolver companyId consistente com companyCode ativo
const companiesList = companyScopeData?.companies ?? []; // se não exposto, ler do hook
const resolvedCompanyId = React.useMemo(() => {
  const byCode = companiesList.find(c => c.code?.toUpperCase() === companyCode)?.id;
  return byCode || companyScopeData?.companyId || '';
}, [companiesList, companyCode, companyScopeData?.companyId]);

const scopeMismatch = !!companyScopeData?.companyId
  && !!resolvedCompanyId
  && companyScopeData.companyId !== resolvedCompanyId;

<SalesQuotationDialog
  open={isOpen && !scopeMismatch}
  onOpenChange={(val) => val ? open() : close()}
  userCompany={resolvedCompanyId}
  onSuccess={() => { refetch(); close(); }}
/>
```

Se `useCompanyScope` não expuser `companies` na interface pública atual, a alternativa equivalente (e ainda mais conservadora) é:

```tsx
// Não abrir o wizard enquanto companyId/companyCode divergirem.
// O usuário precisa "tocar" o seletor de empresa para reescrever localStorage.
const ready = !!companyScopeData?.companyId && !!companyCode;
<SalesQuotationDialog
  open={isOpen && ready}
  userCompany={companyScopeData?.companyId || ''}
  ...
/>
```

> Vou escolher entre as duas variantes **depois de ler** a interface real do `useCompanyScope` (já vi que ele computa `companiesList` internamente). Preferência pela primeira, que **corrige** o leak; a segunda apenas **bloqueia** o caso degenerado.

### O que NÃO muda

- ❌ Nada em `useCompanyScope.ts` (regra global, fora do escopo).
- ❌ Nada em `useCustomers.ts`.
- ❌ Nada em `SalesQuotationDialog.tsx` (assinatura da prop `userCompany` continua igual).
- ❌ Nada em `ClientesMoveisPanel.tsx`.
- ❌ Nada em Madeiras (o caminho `isWood` continua passando o mesmo `userCompany` que já passava — se houver fix, ele só estabiliza; não altera comportamento atual da Madeiras, que já estava correto).
- ❌ Sem migração SQL, sem RLS, sem edge function.

### Como vou validar antes de fechar

1. Confirmar via leitura que `useCompanyScope` expõe (ou pode expor sem refactor) a lista de empresas do usuário. Se não expuser, uso a variante "bloquear quando mismatch".
2. Build/typecheck automático do harness.
3. Verificação manual via Playwright headless (somente leitura) na rota de orçamentos:
   - cenário A: scope MOVEIS limpo → abrir wizard → contar linhas/badge "clientes encontrados" (esperado: ~529).
   - cenário B: simular `localStorage.currentCompanyId` = id MADEIRAS antes de MOVEIS terminar de carregar → abrir wizard → confirmar que **não** lista os 12 de Madeiras.
4. Confirmar no console que não há erro novo e que `queryKey` do React Query passa a usar o id MOVEIS.

### Riscos e mitigação

- **Risco:** bloquear demais a abertura do wizard se a heurística de "ready" for estrita. **Mitigação:** fallback para o comportamento atual após 1 ciclo de render quando `companiesList` não estiver disponível (ou seja, só bloqueia se realmente houver mismatch detectado).
- **Risco:** efeito colateral em Madeiras. **Mitigação:** a derivação por `companyCode` retorna exatamente o mesmo id que já é usado hoje quando não há mismatch, então comportamento estável da Madeiras é preservado.
- **Móveis congelado:** essa exceção fica documentada no changelog/PR e na memória de projeto (`freeze-go-live`), justificando vazamento de leitura cross-tenant como motivo.

### Entregáveis

- 1 commit, 1 arquivo (`SalesModule.tsx`), diff mínimo.
- Resposta final descrevendo exatamente o que mudou e confirmando que só o escopo de propagação foi tocado.

Confirma que posso executar exatamente isso?
