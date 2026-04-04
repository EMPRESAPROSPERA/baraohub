

## Correção Cirurgica: Imports Dinamicos -> Estaticos

### Causa confirmada

Dois imports dinamicos no caminho critico de startup falham quando o dev-server reinicia (`.env changed`) e o WebSocket HMR desconecta. O browser tenta buscar os modulos via HTTP e recebe erro, gerando tela branca permanente.

### Alteracoes exatas

**Arquivo 1: `src/app/providers.tsx`**
- Linha 1: remover `lazy` do import de React (manter `Suspense` pois e usado no `PublicAuthShell`)
- Linha 17: remover `const LazyAppShell = lazy(() => import('./AppShell')...)`
- Adicionar import estatico: `import { AppShell } from './AppShell';`
- Linha 118: trocar `<LazyAppShell />` por `<AppShell />`
- O `<Suspense>` ao redor pode ser mantido (nao causa dano) ou removido; manter e mais seguro para nao alterar comportamento

**Arquivo 2: `src/app/bootstrap.ts`**
- Adicionar import estatico no topo: `import { initializeApp } from '@/core/systems/bootstrap';`
- Linha 13: remover `const { initializeApp } = await import('@/core/systems/bootstrap');`
- Manter todo o resto da funcao `initializeBaraoHub()` intacto

### O que NAO sera tocado
- Nenhum outro arquivo
- Nenhum modulo de negocio
- Nenhum provider alem do ponto do AppShell
- `vite.config.ts` (reservado como fallback)
- Banco de dados
- Madeiras, document-editor

### Validacao pos-implementacao
1. `tsc --noEmit`
2. `vite build`
3. Smoke test nas 4 rotas: `/`, `/auth`, `/auth/moveis`, `/home`
4. Confirmar ausencia dos dois erros de dynamic import no console

