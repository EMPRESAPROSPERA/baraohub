## Diagnóstico pontual

O erro continua porque a correção anterior usa a view errada dentro da Edge Function:

- O frontend envia corretamente `{ employeeId, companyId }` a partir do RH Madeiras.
- A Edge Function foi alterada para procurar o funcionário em `vw_mod_rh_employees`.
- Essa view **não existe** no banco atual.
- A view pública real usada pelo módulo RH é `vw_mod_rh_funcionarios`.
- Portanto, quando o botão chama a função por `employeeId`, a função falha ao consultar uma relação inexistente e retorna status não-2xx.

Isso explica por que:

- O envio de teste funciona: ele manda `email` direto e não passa pela consulta da view.
- O botão do card falha: ele manda `employeeId`, obrigando a função a resolver o e-mail pela view incorreta.

## Correção proposta

Escopo cirúrgico: somente a Edge Function `resend-employee-credentials`.

1. Trocar a consulta de `vw_mod_rh_employees` para `vw_mod_rh_funcionarios`.
2. Usar `employeeId` para buscar `email` e `user_id` na view correta.
3. Quando `companyId` vier no payload, aplicar também o filtro por `hub_company_id` para preservar isolamento da empresa.
4. Manter o fluxo que já funciona com `email` direto, sem mexer no botão de teste.
5. Manter o redirect para `/reset-password`:
   - `https://app.grupoobarao.com.br/reset-password` por padrão.
6. Melhorar a mensagem de erro retornada pela função quando o funcionário não tiver e-mail resolvido, para deixar claro que o problema é cadastro/dados e não Resend.
7. Reimplantar apenas a função `resend-employee-credentials`.
8. Validar com chamada direta à função usando um funcionário real da view `vw_mod_rh_funcionarios`.

## Fora de escopo

- Não alterar Barão dos Móveis.
- Não alterar UI do RH.
- Não alterar templates de e-mail.
- Não alterar Resend.
- Não alterar página `/reset-password`.
- Não alterar regras globais, rotas, autenticação ou banco.

## Observação sobre o redirect

O código da função já aponta para `/reset-password`. Se o e-mail ainda abrir outra página depois da função enviar com sucesso, a causa provável continua sendo a allow-list do Supabase Auth. A URL `https://app.grupoobarao.com.br/reset-password` precisa estar autorizada em Authentication > URL Configuration > Redirect URLs.