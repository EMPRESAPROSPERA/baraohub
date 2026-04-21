

## Auditoria — tela branca + padrões recorrentes do sistema

### 1. Causa raiz da tela branca AGORA (P0)

Vite cache de pré-bundle foi destruído por reinício após mudança em `.env`:

```
13:41:50 [vite] .env changed, restarting server...
13:41:51 [vite] Pre-transform error: Failed to load url
        /node_modules/.vite/deps/react-dom_client.js?v=7bc82d6d
        Does the file exist?
```

Estado atual em `node_modules/.vite/`:
- `deps/` → **não existe**
- `deps_temp_1ed42129/` e `deps_temp_7e563e0f/` → órfãos do reinício abortado

Sem `react-dom_client.js`, **nada** carrega — `[BOOT 28/30/40]` nunca aparecem nos logs. Não é regressão de código (`StockRepository`, `useProductMutation`, etc. estão íntegros).

### 2. Causa raiz do padrão recorrente "tela branca / save quebra"

Levantamento da auditoria, em ordem de impacto:

| # | Padrão | Evidência | Efeito |
|---|---|---|---|
| A | Cache Vite frágil em reinícios | log atual + memory `chunk-load-recovery` | Tela branca total a cada `.env`/HMR pesado |
| B | 326 arquivos com `// @ts-nocheck` | grep no `src/` | Erros de schema (coluna/tabela) só aparecem em runtime, no save |
| C | Listas paralelas de "campos virtuais" | `useProductMutation.VIRTUAL_FIELDS` + destruturação em `StockRepository.upsertProduct` | Cada novo campo do wizard exige correção em 2 lugares — ciclo `dimensions → materials → measurements → item_categories` |
| D | `ErrorBoundary` não cobre pre-bundle fail | `ErrorBoundary.tsx` linhas 21-49 | Auto-reload só dispara em chunk dinâmico, não quando o root nem monta |
| E | Boot cego em prod | `OnScreenLogger` existe, **não está montado** em `App.tsx`/`AppProviders` | Quando dá branco, usuário não tem nada para reportar |
| F | Sem `manualChunks` | `vite.config.ts` linhas 24-32 (bloco comentado) | Build joga tudo num bundle só — uma corrupção quebra a app inteira |

### 3. Plano cirúrgico

#### P0 — Restaurar a tela agora (1 ação, 0 risco de código)

Limpar `node_modules/.vite` e reiniciar dev-server. Não toca em código.

```bash
rm -rf /dev-server/node_modules/.vite
# dev-server reinicia → Vite recria deps/ na primeira request
```

Validação: console mostra `[BOOT 01] → [BOOT 05]`, página `/auth/madeiras` renderiza o card.

Risco: nenhum. MADEIRAS e MOVEIS voltam juntos.

---

#### P1 — Estabilizações cirúrgicas (escopo restrito, sem refactor amplo)

**P1.1 — `ErrorBoundary` cobre pre-bundle fail do Vite**
- Arquivo: `src/core/ui/components/ErrorBoundary.tsx`
- Mudança: ampliar `isChunkLoadError` para detectar também `Failed to load url`, `Pre-transform error`, `.vite/deps`
- Tela passa a auto-recarregar (1x por 10s, regra já existente) em vez de ficar branca
- Risco: mínimo. Comportamento já controlado por throttle.
- Impacto MADEIRAS: zero (mesma camada compartilhada).

**P1.2 — `OnScreenLogger` opcional via querystring `?debug=1`**
- Arquivos: `src/main.tsx` ou `src/App.tsx`
- Montar `OnScreenLogger` somente quando `?debug=1` estiver na URL (sem mudar nada para usuários normais)
- Quando der branco de novo, usuário acessa `/auth/madeiras?debug=1` e te manda print das últimas 20 linhas de log
- Risco: nenhum. Não afeta render normal.

**P1.3 — Centralizar `VIRTUAL_FIELDS` numa fonte só**
- Hoje: `useProductMutation.ts` tem a lista, e `StockRepository.upsertProduct` re-destrutura manualmente os mesmos campos (linhas 140-177)
- Mudança: extrair `CATALOG_VIRTUAL_FIELDS` num módulo único (`src/modules/operacional/catalogo/comum/constants/virtualFields.ts`), importar nos dois pontos
- Próxima vez que aparecer "campo X não existe", corrige em 1 lugar
- Risco: baixo. Mesma lista, só deduplicada.
- Impacto MADEIRAS: neutro.

---

#### P2 — Endurecimento (não bloqueia nada, só melhora resiliência)

**P2.1 — `manualChunks` mínimo no Vite**
- Arquivo: `vite.config.ts`
- Separar `react`, `react-dom`, `react-router-dom`, `@tanstack/react-query`, `@supabase/supabase-js` em chunks independentes
- Corrupção localizada de um vendor não derruba a app inteira
- Risco: requer rebuild; pode mexer em ordem de carga. Aplicar fora de janela crítica.

**P2.2 — Roadmap para remover `// @ts-nocheck`**
- 326 arquivos. Não fazer agora.
- Listar em ordem por módulo (Catalogo, Estoque, Comercial, Marketing, …)
- Próximas iterações: remover `@ts-nocheck` apenas nos arquivos tocados naquela rodada

**P2.3 — JSONB para campos UI hoje virtuais (`furniture_specs`, `product_measurements`)**
- Já mapeado nas rodadas anteriores como "P1 da auditoria"
- Continua válido, mas **não é o que está quebrando agora**
- Aplicar quando o usuário pedir persistência real desses campos

### 4. O que NÃO está em escopo

- não tocar em orçamento, PDF, logística, dashboard
- não unificar MOVEIS/MADEIRAS
- não mexer em Atendimento, Marketing além do já registrado
- não criar tabelas novas
- não remover módulos
- nenhum refactor amplo

### 5. Ordem de execução proposta

1. P0 (limpar `.vite/`) — destrava o usuário em segundos
2. P1.1 + P1.2 — blindam contra a próxima ocorrência e dão visibilidade
3. P1.3 — encerra o ciclo de "campo virtual novo a cada save"
4. P2 fica para iterações futuras com aprovação separada

### 6. Validação após P0+P1

- `/auth/madeiras` renderiza
- `/auth/moveis` renderiza
- editar produto MOVEIS → salvar → toast de sucesso
- editar produto MADEIRAS → salvar → toast de sucesso
- forçar erro de chunk (rename de um arquivo `dist`) → ErrorBoundary recarrega 1x
- abrir `/auth/madeiras?debug=1` → painel verde aparece com `[BOOT ...]`

