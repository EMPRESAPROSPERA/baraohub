
Sim, correto. Esta alteração é **exclusiva do Barão dos Móveis**.

## Confirmação de escopo

**Afeta apenas Móveis:**
- `getDefaultMoveisTemplate()` em `DefaultTemplates.ts` — é o seed do template bordô (azul/Móveis no padrão de cores).
- O template "Modelo Oficial - Barão dos Móveis (Bordô)" que você importou.

**NÃO afeta Madeiras (verde):**
- `getDefaultWoodTemplate()` permanece intacto.
- Gerador de PDF verde de Madeiras permanece intacto.
- Orçamentos de Madeiras continuam com a estrutura atual de colunas.

**Sobre o `PDFRendererEngine.ts` (compartilhado):**
A lógica de concatenar "Medida: ..." na coluna de descrição é acionada **apenas quando o item tem o campo `measurement`/`medida` preenchido**. Se não houver medida (caso típico de Madeiras, que usa coluna própria), o comportamento atual é 100% preservado — sem regressão.

## Plano (mesma proposta anterior)

1. **`DefaultTemplates.ts`** → no `getDefaultMoveisTemplate()`:
   - Remover coluna `MEDIDA` (28mm).
   - Renomear `DESCRIÇÃO` → `DESCRIÇÃO/MEDIDA` e aumentar largura para 88mm.

2. **`PDFRendererEngine.ts`** → no `case 'table'`, índice de coluna 1:
   - Concatenar descrição + `\nMedida: <valor>` quando houver medida; senão, manter só descrição.

## Após aplicar
Reimportar "Modelo Oficial - Barão dos Móveis (Bordô)" em `/comercial/orcamentos/templates` (o template já gravado no banco tem a estrutura antiga) e marcar como padrão.

## Risco
Baixo. Móveis isolado; Madeiras intocado.
