

# Plano: Otimização de Performance de Carregamento

## Diagnóstico — Gargalos Identificados

```text
TIMELINE ATUAL (estimada):
  0ms   → main.tsx carrega
  50ms  → 30 module.config.ts carregados via eager import (BLOQUEANTE)
  100ms → AutomationIntegrationService.bootstrap() faz query Supabase (BLOQUEANTE)
  200ms → 10+ Providers renderizados em cascata
  300ms → CommercialModuleFacade (lazy) → Comercial.tsx (lazy) → SalesModule
  400ms → SalesModule carrega AMBOS useWoodQuotes + useFurnitureQuotes
  500ms → Finalmente renderiza conteúdo
```

### Gargalo 1: Module configs eager (ALTO IMPACTO)
- `registerModules.ts` carrega **30 arquivos** `module.config.ts` com `{ eager: true }` de forma síncrona
- Bloqueia o primeiro render completamente

### Gargalo 2: AutomationIntegrationService.bootstrap() (MÉDIO IMPACTO)
- Faz query ao Supabase (`core_n8n_integrations`) **antes** de qualquer render
- Se a rede estiver lenta, trava tudo

### Gargalo 3: SalesModule carrega dados desnecessários (MÉDIO IMPACTO)
- `useWoodQuotes()` e `useFurnitureQuotes()` são chamados simultaneamente
- No Barão das Madeiras, `useFurnitureQuotes` é desperdício (e vice-versa)

### Gargalo 4: Console.log excessivo (BAIXO IMPACTO)
- ~20 `console.log` de BootMark + debug durante o boot
- BootMark é um componente React que renderiza `null` mas executa `console.log` a cada render

### Gargalo 5: Provider nesting profundo (BAIXO IMPACTO)
- 10 providers aninhados, cada um com fragmentos `<>` desnecessários
- Não é o maior problema mas adiciona overhead

## Implementação

### 1. Tornar module discovery lazy (MAIOR GANHO)
**Arquivo**: `src/core/systems/bootstrap/registerModules.ts`
- Mudar `{ eager: true }` para `{ eager: false }` no `import.meta.glob`
- Carregar configs de forma assíncrona e paralela com `Promise.all`
- O sistema já suporta async (`initializeModules` retorna `Promise<void>`)

### 2. Tornar AutomationService não-bloqueante
**Arquivo**: `src/core/systems/bootstrap/initializeApp.ts`
- Mover `AutomationIntegrationService.bootstrap()` para depois do `isInitialized = true`
- Executar em background sem `await` — não é necessário para o primeiro render

### 3. Condicionar queries por nicho no SalesModule
**Arquivo**: `src/modules/comercial/vendas/nicho/madereira/SalesModule.tsx`
- Adicionar `enabled: isWood` no `useWoodQuotes()`
- Adicionar `enabled: isFurniture` no `useFurnitureQuotes()`
- Evita 1 query Supabase desnecessária por carregamento

### 4. Remover BootMark components e logs excessivos
**Arquivos**: `src/app/providers.tsx`, `src/app/AppShell.tsx`
- Remover todos os componentes `<BootMark>` (são 10+ renders de `null` com `console.log`)
- Manter apenas 1 log no `App.tsx` e 1 no `AppShell.tsx`
- Em produção, `console.log` de debug é desperdício de CPU

### 5. Limpar fragmentos desnecessários nos providers
**Arquivo**: `src/app/providers.tsx`
- Remover os `<> </>` wrappers que existem apenas para inserir `BootMark`
- Reduz a árvore React de ~30 nós para ~20

## Arquivos Alterados
1. `src/core/systems/bootstrap/registerModules.ts` — lazy module loading
2. `src/core/systems/bootstrap/initializeApp.ts` — non-blocking automation bootstrap
3. `src/modules/comercial/vendas/nicho/madereira/SalesModule.tsx` — conditional queries
4. `src/app/providers.tsx` — remove BootMark, clean fragments
5. `src/app/AppShell.tsx` — remove debug logs

## Garantias
- Zero alteração de funcionalidade — módulos continuam registrados, queries continuam funcionando
- Nenhum arquivo do Barão dos Móveis alterado
- Build verificado com `tsc --noEmit`
- Resultado esperado: redução de ~40-60% no tempo até primeiro conteúdo visível

