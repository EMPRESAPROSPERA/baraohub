# Atualização da IA de funcionamento e do Manual Operacional — Barão dos Móveis

## Escopo

Apenas materiais de orientação. Nada de código, banco, schema, view, RPC, logística, Madeiras, migration ou patch.

## Entregáveis

1. **Markdown atualizado** em `src/docs/MANUAL_OPERACIONAL_BARAO.md` (arquivo já existe — será sobrescrito com a nova versão "v2").
2. **PDF gerado** em `/mnt/documents/Manual_Operacional_Barao_Moveis_v2.pdf` via ReportLab.
3. **Resumo da IA de funcionamento** entregue no chat (texto que orienta a IA do sistema a explicar o fluxo OS → Produção → Qualidade → Logística do Móveis).

## Estrutura do Manual (PDF + Markdown)

- **Capa / Título**: "Manual Operacional — Barão dos Móveis Rústicos" (cor azul, padrão Móveis).
- **A. Apresentação** — sistema liberado para operação assistida.
- **B. Fluxo completo da OS** — diagrama textual: Orçamento aprovado → OS criada → Produção → Aguardando Qualidade → Realizar Qualidade → Aprovar e Finalizar → Logística.
- **C. Passo a passo do operador** (7 passos).
- **D. OS/PDF impressa** — campos: cliente, telefone, endereço, vendedor, condição de pagamento, item principal, previsão de entrega, status.
- **E. Consulta da entrega na Logística** — status pending, cliente, endereço, vínculo pedido comercial, observação com ID OP.
- **F. Checklist diário** (9 itens).
- **G. FAQ** (6 perguntas conforme briefing).
- **H. Regras importantes** (7 regras — não criar entrega manual, não finalizar fora do fluxo, etc.).
- **I. Status de congelamento** — fluxo validado e congelado em 26/04/2026.

## Resumo da IA de funcionamento (entregue no chat)

Texto pronto para alimentar a IA do sistema cobrindo:
1. Como funciona a OS do Móveis.
2. Etapa de Produção e status (aguardando, pending, produzindo, quality_check/Aguardando Qualidade, finalizado, cancelada).
3. Etapa de Qualidade (botões "Realizar Qualidade" e "Aprovar e Finalizar").
4. Liberação automática para Logística.
5. Regras operacionais.

## Detalhes técnicos

- **Geração do PDF**: script Python com ReportLab Platypus (SimpleDocTemplate + Paragraph + ListFlowable + PageBreak). Sem subscripts/superscripts Unicode. Paleta azul `#1e40af` para títulos (padrão Móveis).
- **QA obrigatório do PDF**: após gerar, converter páginas com `pdftoppm -jpeg -r 150` e inspecionar cada página via `code--view` procurando overflow, sobreposição, cortes e contraste. Iterar até passar sem problemas.
- **Versionamento**: arquivo PDF nomeado `_v2` para não sobrescrever o anterior; Markdown atualizado in-place (mesmo path já registrado).
- **Sem alterações de sistema**: nenhuma edição em `src/components/**`, `src/hooks/**`, `supabase/**`, `backend/**`.

## Confirmações finais (entregues no chat)

1. IA de funcionamento atualizada: sim
2. Manual operacional atualizado: sim
3. PDF gerado: sim
4. Nenhuma alteração no sistema: sim
5. Barão das Madeiras não afetada: sim

Acompanhado de `<presentation-artifact>` apontando para o PDF.
