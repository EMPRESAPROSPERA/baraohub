
## Decisão: Opção A — correção cirúrgica do título

Substituir **apenas o `<h1>` legado** em `src/modules/gestao/indicadores/nicho/madereira/pages/Indicadores.tsx` (linhas 162–164) por um título dinâmico baseado em `useCompanyScope()`.

### Mudança exata (1 arquivo, ~6 linhas)

1. Importar `useCompanyScope` no topo do arquivo (se ainda não estiver).
2. Derivar `companyCode` dentro do componente:
   ```tsx
   const { data: scope } = useCompanyScope();
   const empresaLabel =
     scope?.companyCode === 'MOVEIS' ? 'Barão dos Móveis'
     : scope?.companyCode === 'MADEIRAS' ? 'Barão das Madeiras'
     : 'Barão Hub';
   ```
3. Trocar o `<h1>` por:
   ```tsx
   <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
     {empresaLabel} – Indicadores
   </h1>
   ```
   *(o gradiente azul→roxo permanece, pois é só o "highlight" do título; não muda nenhum outro elemento visual da página.)*

### Por que essa é a escolha certa para produção agora

- **Risco mínimo**: 1 arquivo, só presentation. Não toca dados, RLS, queries, KPIs, rotas, `useCompanyScope`, nem qualquer lógica de Móveis (respeita o freeze de 26/04/2026 — é uma página do nicho madereira que é a rota oficial de Indicadores).
- **Resolve o bug visível**: a string "MP Especialista em Consórcio – Indicadores" desaparece em qualquer empresa, e passa a refletir a empresa ativa.
- **Não bloqueia o go-live**: as outras ocorrências legadas ("MP Consórcios ERP" em LoginPages, comentários de CSS, seed `app_name`) **não aparecem nesta tela** e podem ser limpas depois, sem urgência.

### Validação pós-deploy

- Abrir `/comercial/indicadores` com Móveis selecionado → header deve mostrar "Barão dos Móveis – Indicadores".
- Trocar empresa para Madeiras no seletor superior → header re-renderiza para "Barão das Madeiras – Indicadores".
- Build e typecheck passam (rodam automáticos).

### Fora de escopo (não será alterado nesta entrega)

- LoginPages legados, `theme.css`/`color-system.css` (comentários), `006_seeds.sql`, `Gestao.tsx`, criação de fachada por nicho para Indicadores. Tudo isso fica para um chamado separado quando você liberar.

Entregável: **1 commit, 1 arquivo, diff mínimo.**
