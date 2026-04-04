

## Correções Finais para Liberação de Produção

### Resumo

Três alterações cirúrgicas para eliminar as últimas ressalvas.

---

### 1. `src/modules/plataforma/home/_base/hooks/useDashboardData.ts`

**Remover o bloco mock `useModuleKPIs`** (linhas 55-122).

**Verificação de dependência:** Confirmada segura.
- `Home.tsx` importa `useModuleKPIs` de `useHomeData.ts` (versão real com 18 queries) — não será afetado.
- Nenhum outro arquivo importa `useModuleKPIs` de `useDashboardData.ts`.
- O barrel `index.ts` faz `export * from './useDashboardData'` — após remoção, o export desaparece automaticamente. Não precisa editar o barrel.

**Estado final do arquivo:** Mantém `useDashboardMetrics` (re-export), `useDashboardNotifications` e `useUserProfile`. Remove apenas o hook mock e o import `useQuery`/`supabase` ficam necessários pelas funções restantes.

---

### 2. `src/app/AppShell.tsx`

**Remover linhas 236-242** — o bloco `<Route path={ROUTES.PRECIFICACAO_MOVEIS} ...>`.

Isso impede acesso por URL direta ao módulo placeholder.

---

### 3. `src/app/routes.ts` — Verificação de segurança

**Resultado:** `PRECIFICACAO_MOVEIS` é usado em apenas 2 locais:
- `routes.ts` linha 21 (definição da constante)
- `AppShell.tsx` linha 236 (rota que será removida)

Como o uso no AppShell será removido, a constante fica sem nenhum consumidor. **Seguro remover** também:
- Linha 21: `PRECIFICACAO_MOVEIS: '/precificacao-moveis',`
- Linha 49: `PrecificacaoMoveis: lazy(() => import("..."))` — a Page entry também fica órfã

**Nota:** O módulo permanece registrado no `moduleRegistry.ts` (com `precificacaoMoveisConfig`), mas isso não cria rota acessível — apenas registra metadata no module-loader. Não tocar no registry para manter estrutura intacta para ativação futura.

---

### O que NÃO será tocado

- CRM Kanban, Madeiras, banco, providers, bootstrap, vite.config
- `moduleRegistry.ts` (registro de metadata fica, sem impacto)
- Nenhum módulo de negócio

### Validação pós-implementação

1. `tsc --noEmit`
2. `vite build`
3. Confirmar que `/precificacao-moveis` retorna 404/NotFound
4. Confirmar que nenhum export/import do mock persiste
5. Veredicto final de produção

