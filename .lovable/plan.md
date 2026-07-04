## Problema

Ao editar um lançamento no Financeiro (Barão dos Móveis) e mudar de entrada para saída, a tela quebra com:

```
ReferenceError: onRuleChange is not defined
  at PaymentTermsSelect ...
```

## Causa raiz

Em `src/modules/financeiro/_base/components/PaymentTermsSelect.tsx`:

- A prop `onRuleChange` está declarada na interface (linha 13).
- Mas **não** está sendo desestruturada na assinatura do componente (linha 17):
  ```ts
  export const PaymentTermsSelect = ({ value, onValueChange, methodId, onMethodChange, companyId }: PaymentTermsSelectProps) => {
  ```
- Dentro do `onValueChange` da condição de pagamento (linha 172) o código faz `if (rule && onRuleChange) onRuleChange(rule);` — como `onRuleChange` não foi extraído das props e não existe como variável no escopo, o JS lança `ReferenceError` assim que o usuário troca a condição (o que acontece quando o form recarrega ao mudar entrada↔saída).

## Correção (mínima e cirúrgica)

Adicionar `onRuleChange` à desestruturação de props do componente `PaymentTermsSelect`. Uma linha alterada, sem tocar em nenhum outro arquivo, sem mudanças de UI/negócio, sem impacto em Madeiras.

```ts
export const PaymentTermsSelect = ({ value, onValueChange, methodId, onMethodChange, onRuleChange, companyId }: PaymentTermsSelectProps) => {
```

## Escopo

- Arquivo único: `src/modules/financeiro/_base/components/PaymentTermsSelect.tsx`.
- Nenhuma mudança em schema, RLS, edge functions, nicho Móveis (congelado) ou Madeiras.
- Comportamento restaurado: ao selecionar a condição, o callback opcional `onRuleChange` é invocado como o `GenericPaymentStep` já espera.
