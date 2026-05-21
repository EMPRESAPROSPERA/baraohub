# Manual completo + auditoria/ampliação da IA — Barão dos Móveis

## Escopo confirmado

- **Nicho:** apenas Barão dos Móveis (paleta azul).
- **Profundidade:** visão geral por módulo (1–2 páginas cada).
- **IA:** auditar `moveisHelpKnowledge.ts` atual e ampliar onde houver lacuna; entregar também texto-resumo consolidado.
- **Restrições:** zero alteração de código de sistema, banco, schema, view, RPC, fluxo, logística, Madeiras, Móveis (freeze 26/04/2026). Tudo que muda é **só documentação + base de conhecimento da IA de Funções** (arquivo de dados, não fluxo).

## Auditoria da IA atual (já levantada)

`src/modules/plataforma/home/_base/data/moveisHelpKnowledge.ts` — 47 tópicos cobrindo:
- Acesso (login, empresa, dashboard)
- Gestão Interna (reunião, plano 5W2H, tarefas)
- Marketing (campanha, métricas, demanda)
- Comercial (orçamento, PDF, aprovar, converter)
- Produção (OS, acompanhar, status, finalizar)
- Logística (acompanhar, status, rota, confirmar)
- RH (cadastro, presença, horas, indicadores)
- Estoque/Produtos/Fornecedores
- Financeiro (receita, despesa, fluxo, parcelas, plano de contas)
- Governança (fila revisão, auditoria, restrições, boas práticas)

**Lacunas identificadas a preencher (sem alterar nada do que já existe):**
- Fluxo de **Qualidade** explícito (botão **Realizar Qualidade** + **Aprovar e Finalizar**) e criação automática da entrega.
- **Pós-venda** (módulo `comercial/pos-venda`).
- **Indicações** (módulo `comercial/indicacoes`).
- **Indicadores / Direcionamento / Parceiros** (módulo `gestao`).
- **Integrações** e **Configurações** (módulo `plataforma`).
- **Catálogo** (operacional).
- Esclarecer o que está **oculto no Móveis**: CRM interno, Precificação Móveis, DOF, Atendimento (freeze) — para a IA orientar corretamente.

## Entregáveis

### 1. Ampliação da IA de Funções — `moveisHelpKnowledge.ts`

Acrescentar (sem remover nada) ~10 novos `KnowledgeEntry`:
- `producao-qualidade` — Realizar Qualidade + Aprovar e Finalizar (consolida o fluxo congelado).
- `producao-entrega-auto` — entrega nasce automaticamente em Logística após Aprovar e Finalizar.
- `posvenda-acompanhar` — como acompanhar pós-venda do cliente.
- `indicacoes-registrar` — registrar indicação.
- `gestao-indicadores` — onde ver KPIs gerais.
- `gestao-direcionamento` — direcionamento estratégico.
- `gestao-parceiros` — cadastro/visualização de parceiros.
- `plataforma-integracoes` — WhatsApp/n8n/Evo, configuração via Integrações.
- `plataforma-configuracoes` — empresa, usuários, papéis.
- `modulos-ocultos-moveis` — esclarece que CRM interno, Precificação Móveis, DOF e Atendimento não fazem parte do fluxo de Móveis.

> Esse arquivo é base de dados textual da IA de Funções (não é fluxo, não é banco, não é UI funcional). Não toca em nenhum hook, view, RPC ou componente operacional.

### 2. Manual em Markdown — `src/docs/MANUAL_OPERACIONAL_BARAO.md` (v3)

Sobrescreve o atual com estrutura completa de visão geral por módulo:

1. **Apresentação** + status de congelamento (26/04/2026).
2. **Como navegar** — login, seletor de empresa, dashboard.
3. **Comercial** — CRM externo, Orçamentos, Vendas/Pedidos, Pós-venda, Indicações.
4. **Produção** — OS, status, Qualidade, Aprovar e Finalizar.
5. **Logística** — entrega automática, status, rotas, confirmação.
6. **Estoque** — produtos, categorias, entradas, saídas, ajustes, conferência.
7. **Fornecedores** — cadastro e gestão.
8. **Financeiro** — receitas, despesas, fluxo de caixa, parcelas, plano de contas, DRE.
9. **RH** — cadastro de colaborador, presença, horas, indicadores.
10. **Marketing** — campanhas, métricas, demanda.
11. **Gestão** — reuniões, planos de ação 5W2H, indicadores, direcionamento, parceiros.
12. **Plataforma** — configurações, integrações, sistema.
13. **Módulos ocultos no Móveis** — CRM interno, Precificação Móveis, DOF, Atendimento (freeze).
14. **Checklist diário do operador**.
15. **FAQ consolidado**.
16. **Status de congelamento**.

### 3. PDF — `/mnt/documents/Manual_Operacional_Barao_Moveis_v3.pdf`

- Gerado com ReportLab Platypus, paleta azul `#1e40af`, A4, sumário no início.
- QA visual obrigatório: `pdftoppm -jpeg -r 110` + inspeção de **todas** as páginas via `code--view`. Iterar até passar limpo (sem overflow, sem corte, sem sobreposição).
- Versionamento `_v3` (mantém `_v2` intacto).

### 4. Resumo da IA (texto pronto para colar)

Bloco consolidado cobrindo todos os módulos visíveis para o operador, com regras e fluxos resumidos. Entregue no chat.

## O que NÃO será tocado

- Nenhum arquivo em `src/components/**`, `src/hooks/**`, `src/modules/**/components/**`, `src/modules/**/hooks/**`, `supabase/functions/**`, `supabase/migrations/**`, `backend/**`.
- Nenhuma view, RPC, trigger, RLS, schema.
- Nada do Madeiras. Nada do Atendimento. Nada de DOF. Nada de Precificação Móveis. Nada de CRM interno.
- Fluxo Produção → Qualidade → Logística permanece intocado (apenas documentado).

## Confirmações finais que entregarei

1. IA de funcionamento auditada + ampliada: sim/não
2. Manual operacional completo gerado (Markdown + PDF): sim/não
3. Cobertura de todos os módulos visíveis do Móveis: sim/não
4. Nenhuma alteração no sistema (código operacional/banco/fluxo): sim/não
5. Barão das Madeiras não afetada: sim/não
6. Móveis freeze respeitado: sim/não
